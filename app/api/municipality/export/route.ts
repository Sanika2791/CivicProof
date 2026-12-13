import { NextRequest, NextResponse } from 'next/server'
import { recordAuditLog, requireMunicipalitySession } from '@/lib/auth'
import { getWorksRegister } from '@/lib/intelligence'
import { parseDashboardFilters } from '@/lib/filter-params'

function csvEscape(val: unknown): string {
  if (val === null || val === undefined) return ''
  let s = String(val)
  // Neutralize spreadsheet formula injection
  if (/^[=+\-@]/.test(s)) s = `'${s}`
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

export async function GET(request: NextRequest) {
  const { session, errorResponse } = await requireMunicipalitySession(request)
  if (errorResponse) return errorResponse

  try {
    const sp = request.nextUrl.searchParams
    const filters = parseDashboardFilters(sp)
    const minCostStr = sp.get('minCost')
    const maxCostStr = sp.get('maxCost')

    const result = await getWorksRegister(
      {
        ...filters,
        search: sp.get('search'),
        minCost: minCostStr !== null && minCostStr !== '' ? Number(minCostStr) : null,
        maxCost: maxCostStr !== null && maxCostStr !== '' ? Number(maxCostStr) : null,
        page: 1,
        pageSize: 5000,
      },
      session
    )

    const headers = [
      'Work Order ID',
      'Complaint ID',
      'Asset ID',
      'Issue Category',
      'Ward',
      'Location',
      'Assigned Contractor',
      'Department',
      'Approved Cost (INR)',
      'Actual Cost (INR)',
      'Cost Variance (%)',
      'Work Start Date',
      'Completion Date',
      'Verification Status',
      'Warranty Status',
      'Workflow Status',
    ]

    const lines = [headers.map(csvEscape).join(',')]
    for (const row of result.allFilteredRows) {
      lines.push(
        [
          row.workOrderNumber,
          row.complaintNumber,
          row.assetId,
          row.category,
          row.ward,
          row.location,
          row.contractorName,
          row.departmentName,
          row.approvedCost ?? '',
          row.actualCost ?? '',
          row.costVariancePct ?? '',
          row.workStartDate,
          row.completionDate ?? '',
          row.verificationStatus,
          row.warrantyStatus,
          row.workflowStatus,
        ]
          .map(csvEscape)
          .join(',')
      )
    }

    await recordAuditLog({
      actorId: session!.userId,
      actorRole: session!.role,
      action: 'CSV_EXPORT',
      entityType: 'WorkOrder',
      entityId: `export-${Date.now()}`,
      details: { rowCount: result.allFilteredRows.length, filters },
    })

    const csvContent = lines.join('\r\n')
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="civicproof-works-register-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    })
  } catch (error: any) {
    console.error('CSV export error:', error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}
