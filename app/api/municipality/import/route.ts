import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { recordAuditLog, requireMunicipalitySession } from '@/lib/auth'

interface ImportRowInput {
  workOrderNumber: string
  complaintNumber?: string
  assetId: string
  issueCategory: string
  ward?: string
  location: string
  contractorCode?: string
  contractorName?: string
  approvedCost: string | number
  actualCost?: string | number
  workStartDate: string
  completionDate?: string
  status?: string
  repairScope?: string
  sourceRef?: string
}

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireMunicipalitySession(request)
  if (errorResponse) return errorResponse

  try {
    const batches = await prisma.importBatch.findMany({
      orderBy: { createdAt: 'desc' },
      take: 30,
    })
    return NextResponse.json({ batches })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const { session, errorResponse } = await requireMunicipalitySession(request)
  if (errorResponse) return errorResponse

  try {
    const body = await request.json()
    const fileName = String(body.fileName || 'historical-import.csv')
    const rows = Array.isArray(body.rows) ? (body.rows as ImportRowInput[]) : []
    const fieldMapping = body.fieldMapping || {}

    if (rows.length === 0) {
      return NextResponse.json({ error: 'No rows provided for import.' }, { status: 400 })
    }

    const errors: Array<{ row: number; workOrderNumber?: string; message: string }> = []
    let importedCount = 0
    let skippedDuplicateCount = 0

    const batch = await prisma.importBatch.create({
      data: {
        fileName,
        importedBy: session!.userId,
        totalRows: rows.length,
        importedCount: 0,
        skippedDuplicateCount: 0,
        errorCount: 0,
        fieldMappingJson: JSON.stringify(fieldMapping),
      },
    })

    for (let idx = 0; idx < rows.length; idx++) {
      const rowNum = idx + 1
      const r = rows[idx]
      const woNum = String(r.workOrderNumber || '').trim()
      const assetCode = String(r.assetId || '').trim()
      const location = String(r.location || '').trim()
      const issueCategory = String(r.issueCategory || '').trim() || 'Road damage'
      const sourceRef = String(r.sourceRef || woNum).trim()

      if (!woNum) {
        errors.push({ row: rowNum, message: 'Missing required Work Order ID.' })
        continue
      }
      if (!assetCode) {
        errors.push({ row: rowNum, workOrderNumber: woNum, message: 'Missing required Asset ID.' })
        continue
      }
      if (!location) {
        errors.push({ row: rowNum, workOrderNumber: woNum, message: 'Missing required Location.' })
        continue
      }

      const startDate = new Date(r.workStartDate)
      if (Number.isNaN(startDate.getTime())) {
        errors.push({ row: rowNum, workOrderNumber: woNum, message: `Invalid Work Start Date: "${r.workStartDate}"` })
        continue
      }

      let compDate: Date | null = null
      if (r.completionDate && String(r.completionDate).trim() !== '') {
        compDate = new Date(r.completionDate)
        if (Number.isNaN(compDate.getTime())) {
          errors.push({ row: rowNum, workOrderNumber: woNum, message: `Invalid Completion Date: "${r.completionDate}"` })
          continue
        }
      }

      const approvedCost = Number(r.approvedCost)
      if (Number.isNaN(approvedCost) || approvedCost < 0) {
        errors.push({ row: rowNum, workOrderNumber: woNum, message: `Invalid Approved Cost: "${r.approvedCost}"` })
        continue
      }

      let actualCost: number | null = null
      if (r.actualCost !== undefined && r.actualCost !== null && String(r.actualCost).trim() !== '') {
        const parsedActual = Number(r.actualCost)
        if (Number.isNaN(parsedActual) || parsedActual < 0) {
          errors.push({ row: rowNum, workOrderNumber: woNum, message: `Invalid Actual Cost: "${r.actualCost}"` })
          continue
        }
        actualCost = parsedActual
      }

      // Duplicate check by workOrderNumber or sourceRef
      const existingWO = await prisma.workOrder.findFirst({
        where: {
          OR: [{ workOrderNumber: woNum }, { sourceRef }],
        },
      })
      if (existingWO) {
        skippedDuplicateCount += 1
        continue
      }

      // Match contractor if specified
      let contractorId: string | null = null
      if (r.contractorCode || r.contractorName) {
        const matchedCont = await prisma.contractor.findFirst({
          where: {
            OR: [
              ...(r.contractorCode ? [{ contractorId: String(r.contractorCode).trim().toUpperCase() }] : []),
              ...(r.contractorName ? [{ orgName: String(r.contractorName).trim() }] : []),
            ],
          },
        })
        if (!matchedCont) {
          errors.push({
            row: rowNum,
            workOrderNumber: woNum,
            message: `Unknown contractor reference: "${r.contractorCode || r.contractorName}"`,
          })
          continue
        }
        contractorId = matchedCont.id
      }

      // Upsert or link Asset by persistent Asset ID
      const ward = r.ward?.trim() || null
      const asset = await prisma.asset.upsert({
        where: { assetId: assetCode },
        update: {},
        create: {
          assetId: assetCode,
          type: issueCategory.toLowerCase().includes('drain') ? 'Drainage' : issueCategory.toLowerCase().includes('light') ? 'Streetlight' : 'Road',
          location,
          ward,
          issueCategory,
          status: 'NORMAL',
        },
      })

      const compNumber = String(r.complaintNumber || `CP-IMP-${woNum}`).trim()
      let complaint = await prisma.complaint.findUnique({ where: { complaintNumber: compNumber } })
      if (!complaint) {
        const isVerified = (r.status || '').toUpperCase().includes('VERIFIED')
        const isReopened = (r.status || '').toUpperCase().includes('REOPEN')
        complaint = await prisma.complaint.create({
          data: {
            complaintNumber: compNumber,
            issueType: issueCategory,
            description: r.repairScope || `Historical work order imported from ${fileName}`,
            address: location,
            ward,
            assetId: asset.id,
            status: isReopened ? 'REOPENED' : isVerified ? 'RESOLVED' : actualCost !== null ? 'SUBMITTED_FOR_AUDIT' : 'WORK_ORDER_CREATED',
            sourceRef,
            createdAt: startDate,
          },
        })
      }

      const rawStatus = (r.status || '').toUpperCase()
      const woStatus = rawStatus.includes('VERIFIED')
        ? 'VERIFIED'
        : rawStatus.includes('REOPEN') || rawStatus.includes('FAIL')
        ? 'WARRANTY_FAILURE'
        : actualCost !== null
        ? 'SUBMITTED'
        : 'ASSIGNED'

      const workOrder = await prisma.workOrder.create({
        data: {
          workOrderNumber: woNum,
          complaintId: complaint.id,
          assetId: asset.id,
          contractorId,
          approvedCost,
          startedAt: startDate,
          completedAt: compDate,
          repairScope: r.repairScope || 'Imported historical record',
          status: woStatus,
          sourceRef,
          importBatchId: batch.id,
          createdAt: startDate,
        },
      })

      if (actualCost !== null) {
        const evidence = await prisma.repairEvidence.create({
          data: {
            workOrderId: workOrder.id,
            actualCost,
            repairPhotoUrl: '/uploads/imported-record.png',
            completionNote: `Imported historical record (${sourceRef})`,
            status: woStatus === 'VERIFIED' ? 'VERIFIED' : 'SUBMITTED',
            submittedAt: compDate || startDate,
          },
        })

        if (woStatus === 'VERIFIED') {
          await prisma.verificationResult.create({
            data: {
              complaintId: complaint.id,
              workOrderId: workOrder.id,
              municipalityUserId: session!.userId,
              integrityScore: 90,
              visualScore: 90,
              gpsScore: 90,
              timestampScore: 90,
              evidenceScore: 90,
              costScore: actualCost <= approvedCost ? 95 : 75,
              decision: 'APPROVE',
              reason: `Verified historical record imported from ${fileName}`,
              verifiedAt: compDate || startDate,
            },
          })

          // Update asset cumulative spend & repair count
          await prisma.asset.update({
            where: { id: asset.id },
            data: {
              totalSpend: { increment: actualCost },
              historyCount: { increment: 1 },
              lastRepairDate: compDate || startDate,
            },
          })
        } else {
          void evidence
        }
      }

      importedCount += 1
    }

    const updatedBatch = await prisma.importBatch.update({
      where: { id: batch.id },
      data: {
        importedCount,
        skippedDuplicateCount,
        errorCount: errors.length,
        errorsJson: errors.length > 0 ? JSON.stringify(errors) : null,
      },
    })

    await recordAuditLog({
      actorId: session!.userId,
      actorRole: session!.role,
      action: 'CSV_IMPORT',
      entityType: 'ImportBatch',
      entityId: batch.id,
      details: {
        fileName,
        totalRows: rows.length,
        importedCount,
        skippedDuplicateCount,
        errorCount: errors.length,
      },
    })

    return NextResponse.json({
      success: true,
      batch: updatedBatch,
      errors,
    })
  } catch (error: any) {
    console.error('CSV import error:', error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}
