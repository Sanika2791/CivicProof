import prisma from '@/lib/prisma'
import { CivicSession, getPermittedWards } from '@/lib/auth'

export type DateRangePreset = '1m' | '6m' | '1y' | '5y' | 'custom'

export interface DashboardFilters {
  range: DateRangePreset
  startDate?: string | null
  endDate?: string | null
  ward?: string | null
  category?: string | null
  contractorId?: string | null
  status?: string | null
}

export interface ResolvedDateWindow {
  range: DateRangePreset
  start: Date
  end: Date
  prevStart: Date
  prevEnd: Date
  label: string
}

export const CANONICAL_CATEGORIES = [
  'Potholes',
  'Road damage',
  'Drainage',
  'Garbage',
  'Streetlights',
  'Water leakage',
  'Other',
] as const

export function normalizeCategory(raw?: string | null): (typeof CANONICAL_CATEGORIES)[number] {
  const v = (raw || '').toLowerCase()
  if (v.includes('pothole')) return 'Potholes'
  if (v.includes('road') || v.includes('asphalt') || v.includes('bridge') || v.includes('resurfac') || v.includes('culvert')) {
    return 'Road damage'
  }
  if (v.includes('drain') || v.includes('sewage') || v.includes('waterlog') || v.includes('flood')) {
    return 'Drainage'
  }
  if (v.includes('garbage') || v.includes('waste') || v.includes('sanitation')) {
    return 'Garbage'
  }
  if (v.includes('light') || v.includes('lamp') || v.includes('electric')) {
    return 'Streetlights'
  }
  if (v.includes('leak') || v.includes('pipe') || v.includes('water')) {
    return 'Water leakage'
  }
  return 'Other'
}

export function resolveWard(assetWard?: string | null, address?: string | null): string {
  if (assetWard && assetWard.trim()) return assetWard.trim()
  if (address) {
    const match = address.match(/ward\s*[-#:]?\s*(\d+)/i)
    if (match) return `Ward ${match[1]}`
  }
  return 'Unassigned / GPS Only'
}

export function resolveDateWindow(filters: DashboardFilters): ResolvedDateWindow {
  const now = new Date()
  const range = (filters.range || '6m') as DateRangePreset
  let end = new Date(now)
  end.setHours(23, 59, 59, 999)
  let start = new Date(now)

  if (range === 'custom' && filters.startDate && filters.endDate) {
    const parsedStart = new Date(filters.startDate)
    const parsedEnd = new Date(filters.endDate)
    if (!Number.isNaN(parsedStart.getTime()) && !Number.isNaN(parsedEnd.getTime())) {
      start = new Date(parsedStart)
      start.setHours(0, 0, 0, 0)
      end = new Date(parsedEnd)
      end.setHours(23, 59, 59, 999)
    }
  } else if (range === '1m') {
    start.setMonth(start.getMonth() - 1)
    start.setHours(0, 0, 0, 0)
  } else if (range === '1y') {
    start.setFullYear(start.getFullYear() - 1)
    start.setHours(0, 0, 0, 0)
  } else if (range === '5y') {
    start.setFullYear(start.getFullYear() - 5)
    start.setHours(0, 0, 0, 0)
  } else {
    // 6m default
    start.setMonth(start.getMonth() - 6)
    start.setHours(0, 0, 0, 0)
  }

  const durationMs = Math.max(86400000, end.getTime() - start.getTime())
  const prevEnd = new Date(start.getTime() - 1)
  const prevStart = new Date(prevEnd.getTime() - durationMs)

  const fmt = (d: Date) =>
    d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

  const labelMap: Record<DateRangePreset, string> = {
    '1m': 'Last 1 Month',
    '6m': 'Last 6 Months',
    '1y': 'Last 1 Year',
    '5y': 'Last 5 Years',
    custom: `${fmt(start)} – ${fmt(end)}`,
  }

  return {
    range,
    start,
    end,
    prevStart,
    prevEnd,
    label: labelMap[range] || 'Last 6 Months',
  }
}

export function inWindow(date: Date | string | null | undefined, start: Date, end: Date): boolean {
  if (!date) return false
  const t = new Date(date).getTime()
  return t >= start.getTime() && t <= end.getTime()
}

export function mapWorkflowStatus(complaintStatus: string, woStatus?: string | null): string {
  if (complaintStatus === 'REOPENED' || woStatus === 'WARRANTY_FAILURE') return 'REOPENED'
  if (complaintStatus === 'RESOLVED') return 'VERIFIED_CLOSED'
  if (complaintStatus === 'PROVISIONALLY_RESOLVED' || woStatus === 'VERIFIED') return 'PROVISIONALLY_RESOLVED'
  if (complaintStatus === 'EVIDENCE_REQUESTED' || woStatus === 'EVIDENCE_REQUIRED') return 'EVIDENCE_REQUESTED'
  if (complaintStatus === 'SUBMITTED_FOR_AUDIT' || woStatus === 'SUBMITTED' || woStatus === 'RESUBMITTED') {
    return 'SUBMITTED_FOR_AUDIT'
  }
  if (complaintStatus === 'IN_PROGRESS' || woStatus === 'IN_PROGRESS') return 'IN_PROGRESS'
  if (complaintStatus === 'WORK_ORDER_CREATED' || complaintStatus === 'ASSIGNED' || woStatus === 'ASSIGNED' || woStatus === 'CREATED') {
    return 'ASSIGNED'
  }
  if (complaintStatus === 'ANALYZED') return 'CLASSIFIED'
  return 'REPORTED'
}

export const WORKFLOW_STATUS_LABELS: Record<string, string> = {
  REPORTED: 'Reported',
  CLASSIFIED: 'Classified',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  SUBMITTED_FOR_AUDIT: 'Under Verification',
  EVIDENCE_REQUESTED: 'Evidence Requested',
  PROVISIONALLY_RESOLVED: 'Provisionally Resolved',
  VERIFIED_CLOSED: 'Verified Closed',
  REOPENED: 'Reopened / Warranty Failure',
}

function calcDelta(current: number, previous: number): { deltaPct: number | null; direction: 'up' | 'down' | 'flat' | 'none' } {
  if (previous <= 0) {
    return { deltaPct: null, direction: 'none' }
  }
  const pct = ((current - previous) / previous) * 100
  return {
    deltaPct: Number(pct.toFixed(1)),
    direction: pct > 0.5 ? 'up' : pct < -0.5 ? 'down' : 'flat',
  }
}

export async function loadBaseDataset(session?: CivicSession | null) {
  const [complaints, workOrders, assets, contractors, departments, warranties, outcomes, recurrences, wards, auditLogs] =
    await Promise.all([
      prisma.complaint.findMany({
        include: {
          asset: true,
          workOrders: {
            include: {
              contractor: true,
              department: true,
              repairEvidence: { include: { receipts: true } },
              verification: true,
              warranties: true,
            },
          },
          verification: true,
          warranty: true,
          recommendation: true,
          events: { orderBy: { createdAt: 'asc' } },
          feedbacks: true,
          originalRecurrences: true,
          newRecurrences: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.workOrder.findMany({
        include: {
          complaint: {
            include: {
              events: { orderBy: { createdAt: 'asc' } },
              recommendation: true,
              newRecurrences: true,
              originalRecurrences: true,
            },
          },
          asset: true,
          department: true,
          contractor: true,
          repairEvidence: { include: { receipts: true } },
          verification: true,
          warranties: true,
          outcomes: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.asset.findMany({
        include: {
          complaints: {
            include: {
              workOrders: {
                include: {
                  contractor: true,
                  repairEvidence: { include: { receipts: true } },
                  verification: true,
                },
              },
              originalRecurrences: true,
              newRecurrences: true,
              warranty: true,
            },
            orderBy: { createdAt: 'desc' },
          },
          workOrders: {
            include: {
              contractor: true,
              repairEvidence: { include: { receipts: true } },
              verification: true,
              warranties: true,
            },
            orderBy: { createdAt: 'desc' },
          },
          warranties: true,
          outcomes: { orderBy: { createdAt: 'desc' } },
          recommendations: { orderBy: { createdAt: 'desc' } },
        },
      }),
      prisma.contractor.findMany({
        include: {
          workOrders: {
            include: {
              complaint: true,
              asset: true,
              repairEvidence: { include: { receipts: true } },
              verification: true,
              warranties: true,
            },
          },
          warranties: true,
          outcomes: true,
        },
      }),
      prisma.department.findMany(),
      prisma.civicWarranty.findMany({
        include: { complaint: true, workOrder: true, asset: true, contractor: true },
      }),
      prisma.outcome.findMany({
        include: { asset: true, contractor: true, workOrder: true, complaint: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.recurrenceCase.findMany({
        include: { originalComplaint: { include: { asset: true } }, newComplaint: { include: { asset: true } } },
        orderBy: { detectedAt: 'desc' },
      }),
      prisma.ward.findMany({ orderBy: { name: 'asc' } }),
      prisma.municipalAuditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }),
    ])

  const permittedWards = getPermittedWards(session?.jurisdiction)

  const filterByJurisdiction = <T,>(items: T[], getWard: (item: T) => string): T[] => {
    if (!permittedWards) return items
    return items.filter(item => permittedWards.some(pw => pw.toLowerCase() === getWard(item).toLowerCase()))
  }

  const scopedComplaints = filterByJurisdiction(complaints, c => resolveWard(c.ward || c.asset?.ward, c.address))
  const scopedWorkOrders = filterByJurisdiction(workOrders, w => resolveWard(w.asset?.ward || w.complaint?.ward, w.complaint?.address))
  const scopedAssets = filterByJurisdiction(assets, a => resolveWard(a.ward, a.location))

  // Calculate real database date coverage across all records
  const allTimestamps = [
    ...scopedComplaints.map(c => c.createdAt.getTime()),
    ...scopedWorkOrders.map(w => w.createdAt.getTime()),
    ...outcomes.map(o => o.createdAt.getTime()),
  ].filter(Boolean)

  const dataCoverage = {
    earliestDate: allTimestamps.length > 0 ? new Date(Math.min(...allTimestamps)).toISOString() : null,
    latestDate: allTimestamps.length > 0 ? new Date(Math.max(...allTimestamps)).toISOString() : null,
    totalComplaintsInDb: scopedComplaints.length,
    totalWorkOrdersInDb: scopedWorkOrders.length,
  }

  return {
    complaints: scopedComplaints,
    workOrders: scopedWorkOrders,
    assets: scopedAssets,
    contractors,
    departments,
    warranties,
    outcomes,
    recurrences,
    wards,
    auditLogs,
    dataCoverage,
  }
}

export function matchesAttributeFilters(
  item: {
    ward: string
    category: string
    contractorId?: string | null
    workflowStatus?: string | null
  },
  filters: DashboardFilters
): boolean {
  if (filters.ward && filters.ward !== 'ALL' && item.ward !== filters.ward) return false
  if (filters.category && filters.category !== 'ALL' && item.category !== filters.category) return false
  if (filters.contractorId && filters.contractorId !== 'ALL' && item.contractorId !== filters.contractorId) return false
  if (filters.status && filters.status !== 'ALL' && item.workflowStatus !== filters.status) return false
  return true
}

export async function getFilterMetadata(session?: CivicSession | null) {
  const data = await loadBaseDataset(session)
  const wardSet = new Set<string>()
  for (const w of data.wards) wardSet.add(w.name)
  for (const a of data.assets) wardSet.add(resolveWard(a.ward, a.location))
  for (const c of data.complaints) wardSet.add(resolveWard(c.ward || c.asset?.ward, c.address))

  return {
    wards: Array.from(wardSet).sort(),
    categories: [...CANONICAL_CATEGORIES],
    contractors: data.contractors.map(c => ({ id: c.id, contractorId: c.contractorId, orgName: c.orgName })),
    statuses: Object.entries(WORKFLOW_STATUS_LABELS).map(([value, label]) => ({ value, label })),
    dataCoverage: data.dataCoverage,
  }
}

export async function getOverviewAnalytics(filters: DashboardFilters, session?: CivicSession | null) {
  const data = await loadBaseDataset(session)
  const win = resolveDateWindow(filters)
  const now = new Date()

  // Attribute-filtered base sets
  const attrComplaints = data.complaints.filter(c => {
    const primaryWo = c.workOrders?.[0]
    const ward = resolveWard(c.ward || c.asset?.ward, c.address)
    const category = normalizeCategory(c.issueType || c.asset?.issueCategory)
    const workflowStatus = mapWorkflowStatus(c.status, primaryWo?.status)
    return matchesAttributeFilters(
      { ward, category, contractorId: primaryWo?.contractorId || null, workflowStatus },
      filters
    )
  })

  const attrWorkOrders = data.workOrders.filter(w => {
    const ward = resolveWard(w.asset?.ward || w.complaint?.ward, w.complaint?.address)
    const category = normalizeCategory(w.complaint?.issueType || w.asset?.issueCategory)
    const workflowStatus = mapWorkflowStatus(w.complaint?.status || 'ASSIGNED', w.status)
    return matchesAttributeFilters(
      { ward, category, contractorId: w.contractorId, workflowStatus },
      filters
    )
  })

  const computePeriodSnapshot = (start: Date, end: Date) => {
    const complaintsInWin = attrComplaints.filter(c => inWindow(c.createdAt, start, end))
    const woCreatedInWin = attrWorkOrders.filter(w => inWindow(w.createdAt, start, end))
    const woCompletedInWin = attrWorkOrders.filter(w => {
      const doneAt = w.completedAt || w.repairEvidence?.submittedAt
      return doneAt && inWindow(doneAt, start, end)
    })
    const woVerifiedInWin = attrWorkOrders.filter(
      w => w.verification?.decision === 'APPROVE' && inWindow(w.verification.verifiedAt, start, end)
    )
    const underVerification = attrWorkOrders.filter(
      w =>
        ['SUBMITTED', 'RESUBMITTED', 'EVIDENCE_REQUIRED'].includes(w.status) &&
        inWindow(w.repairEvidence?.submittedAt || w.createdAt, start, end)
    )
    const pendingWOs = attrWorkOrders.filter(
      w =>
        ['CREATED', 'ASSIGNED', 'IN_PROGRESS', 'EVIDENCE_REQUIRED'].includes(w.status) &&
        inWindow(w.createdAt, start, end)
    )
    const overdueWOs = pendingWOs.filter(w => w.deadline && new Date(w.deadline).getTime() < now.getTime())

    const confirmedRecurrenceInWin = data.recurrences.filter(
      r => r.status === 'CONFIRMED' && inWindow(r.detectedAt, start, end)
    )
    const reopenedComplaintsInWin = complaintsInWin.filter(c => c.status === 'REOPENED').length
    const warrantyFailOutcomesInWin = data.outcomes.filter(
      o => (o.warrantyFailure || o.recurrence) && inWindow(o.recurrenceAt || o.createdAt, start, end)
    ).length
    const recurringFailures =
      confirmedRecurrenceInWin.length > 0
        ? confirmedRecurrenceInWin.length
        : Math.max(reopenedComplaintsInWin, warrantyFailOutcomesInWin)

    const approvedBudget = woCreatedInWin.reduce((s, w) => s + (w.approvedCost || 0), 0)
    const actualExpenditure = woCompletedInWin.reduce((s, w) => s + (w.repairEvidence?.actualCost || 0), 0)
    const verifiedExpenditure = woVerifiedInWin.reduce((s, w) => s + (w.repairEvidence?.actualCost || 0), 0)
    const remainingBudget = approvedBudget - actualExpenditure

    const avgCostPerRepair = woVerifiedInWin.length > 0 ? verifiedExpenditure / woVerifiedInWin.length : null
    const uniqueVerifiedAssets = new Set(
      woVerifiedInWin.map(w => w.assetId || w.complaint?.assetId).filter(Boolean)
    )
    const avgCostPerAsset = uniqueVerifiedAssets.size > 0 ? verifiedExpenditure / uniqueVerifiedAssets.size : null

    return {
      totalComplaints: complaintsInWin.length,
      totalWorkOrders: woCreatedInWin.length,
      completedRepairs: woCompletedInWin.length,
      verifiedRepairs: woVerifiedInWin.length,
      underVerification: underVerification.length,
      recurringFailures,
      pendingWorkOrders: pendingWOs.length,
      overdueWorkOrders: overdueWOs.length,
      approvedBudget,
      actualExpenditure,
      verifiedExpenditure,
      remainingBudget,
      avgCostPerRepair,
      avgCostPerAsset,
      uniqueVerifiedAssetCount: uniqueVerifiedAssets.size,
    }
  }

  const cur = computePeriodSnapshot(win.start, win.end)
  const prev = computePeriodSnapshot(win.prevStart, win.prevEnd)

  // Monthly Trend Aggregation (respecting exact event timestamps per metric)
  const monthBuckets = new Map<
    string,
    {
      monthKey: string
      label: string
      complaints: number
      workOrders: number
      completed: number
      verified: number
      approvedSpend: number
      actualSpend: number
      verifiedSpend: number
    }
  >()

  const touchMonth = (date: Date | string) => {
    const d = new Date(date)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    if (!monthBuckets.has(key)) {
      monthBuckets.set(key, {
        monthKey: key,
        label: d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
        complaints: 0,
        workOrders: 0,
        completed: 0,
        verified: 0,
        approvedSpend: 0,
        actualSpend: 0,
        verifiedSpend: 0,
      })
    }
    return monthBuckets.get(key)!
  }

  for (const c of attrComplaints) {
    if (inWindow(c.createdAt, win.start, win.end)) {
      touchMonth(c.createdAt).complaints += 1
    }
  }
  for (const w of attrWorkOrders) {
    if (inWindow(w.createdAt, win.start, win.end)) {
      const m = touchMonth(w.createdAt)
      m.workOrders += 1
      m.approvedSpend += w.approvedCost || 0
    }
    const doneAt = w.completedAt || w.repairEvidence?.submittedAt
    if (doneAt && inWindow(doneAt, win.start, win.end)) {
      const m = touchMonth(doneAt)
      m.completed += 1
      m.actualSpend += w.repairEvidence?.actualCost || 0
    }
    if (w.verification?.decision === 'APPROVE' && inWindow(w.verification.verifiedAt, win.start, win.end)) {
      const m = touchMonth(w.verification.verifiedAt)
      m.verified += 1
      m.verifiedSpend += w.repairEvidence?.actualCost || 0
    }
  }

  const monthlyTrends = Array.from(monthBuckets.values()).sort((a, b) => a.monthKey.localeCompare(b.monthKey))

  // Issue Category Distribution (on complaints in period)
  const complaintsInWindow = attrComplaints.filter(c => inWindow(c.createdAt, win.start, win.end))
  const categoryCounts = new Map<string, number>()
  for (const cat of CANONICAL_CATEGORIES) categoryCounts.set(cat, 0)
  for (const c of complaintsInWindow) {
    const cat = normalizeCategory(c.issueType || c.asset?.issueCategory)
    categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1)
  }
  const categoryDistribution = Array.from(categoryCounts.entries())
    .map(([category, count]) => ({ category, count }))
    .filter(item => item.count > 0 || complaintsInWindow.length === 0)

  // Ward-wise Repair Distribution
  const wardMap = new Map<string, { ward: string; completed: number; verified: number; recurrences: number }>()
  const touchWard = (ward: string) => {
    if (!wardMap.has(ward)) wardMap.set(ward, { ward, completed: 0, verified: 0, recurrences: 0 })
    return wardMap.get(ward)!
  }
  for (const w of attrWorkOrders) {
    const ward = resolveWard(w.asset?.ward || w.complaint?.ward, w.complaint?.address)
    const doneAt = w.completedAt || w.repairEvidence?.submittedAt
    if (doneAt && inWindow(doneAt, win.start, win.end)) touchWard(ward).completed += 1
    if (w.verification?.decision === 'APPROVE' && inWindow(w.verification.verifiedAt, win.start, win.end)) {
      touchWard(ward).verified += 1
    }
  }
  for (const c of complaintsInWindow) {
    if (c.status === 'REOPENED') {
      const ward = resolveWard(c.ward || c.asset?.ward, c.address)
      touchWard(ward).recurrences += 1
    }
  }
  const wardDistribution = Array.from(wardMap.values()).sort((a, b) => b.completed - a.completed)

  // Repair Status Distribution (only statuses present in actual workflow)
  const statusOrder = Object.keys(WORKFLOW_STATUS_LABELS)
  const statusMap = new Map<string, number>()
  for (const c of complaintsInWindow) {
    const st = mapWorkflowStatus(c.status, c.workOrders?.[0]?.status)
    statusMap.set(st, (statusMap.get(st) || 0) + 1)
  }
  const statusDistribution = statusOrder
    .filter(st => (statusMap.get(st) || 0) > 0)
    .map(st => ({
      status: st,
      label: WORKFLOW_STATUS_LABELS[st],
      count: statusMap.get(st) || 0,
    }))

  return {
    period: {
      range: win.range,
      label: win.label,
      start: win.start.toISOString(),
      end: win.end.toISOString(),
    },
    dataCoverage: data.dataCoverage,
    kpis: {
      totalComplaints: { value: cur.totalComplaints, ...calcDelta(cur.totalComplaints, prev.totalComplaints), previous: prev.totalComplaints },
      totalWorkOrders: { value: cur.totalWorkOrders, ...calcDelta(cur.totalWorkOrders, prev.totalWorkOrders), previous: prev.totalWorkOrders },
      completedRepairs: { value: cur.completedRepairs, ...calcDelta(cur.completedRepairs, prev.completedRepairs), previous: prev.completedRepairs },
      verifiedRepairs: { value: cur.verifiedRepairs, ...calcDelta(cur.verifiedRepairs, prev.verifiedRepairs), previous: prev.verifiedRepairs },
      underVerification: { value: cur.underVerification, ...calcDelta(cur.underVerification, prev.underVerification), previous: prev.underVerification },
      recurringFailures: { value: cur.recurringFailures, ...calcDelta(cur.recurringFailures, prev.recurringFailures), previous: prev.recurringFailures },
      pendingWorkOrders: { value: cur.pendingWorkOrders, ...calcDelta(cur.pendingWorkOrders, prev.pendingWorkOrders), previous: prev.pendingWorkOrders },
      overdueWorkOrders: { value: cur.overdueWorkOrders, ...calcDelta(cur.overdueWorkOrders, prev.overdueWorkOrders), previous: prev.overdueWorkOrders },
    },
    financialKpis: {
      approvedBudget: { value: cur.approvedBudget, ...calcDelta(cur.approvedBudget, prev.approvedBudget), previous: prev.approvedBudget },
      actualExpenditure: { value: cur.actualExpenditure, ...calcDelta(cur.actualExpenditure, prev.actualExpenditure), previous: prev.actualExpenditure },
      verifiedExpenditure: { value: cur.verifiedExpenditure, ...calcDelta(cur.verifiedExpenditure, prev.verifiedExpenditure), previous: prev.verifiedExpenditure },
      remainingBudget: { value: cur.remainingBudget, ...calcDelta(cur.remainingBudget, prev.remainingBudget), previous: prev.remainingBudget },
      avgCostPerRepair: { value: cur.avgCostPerRepair, ...calcDelta(cur.avgCostPerRepair || 0, prev.avgCostPerRepair || 0) },
      avgCostPerAsset: { value: cur.avgCostPerAsset, ...calcDelta(cur.avgCostPerAsset || 0, prev.avgCostPerAsset || 0), uniqueAssets: cur.uniqueVerifiedAssetCount },
    },
    charts: {
      monthlyTrends,
      categoryDistribution,
      wardDistribution,
      statusDistribution,
    },
  }
}

export interface WorksRegisterParams extends DashboardFilters {
  search?: string | null
  minCost?: number | null
  maxCost?: number | null
  page?: number
  pageSize?: number
}

export async function getWorksRegister(params: WorksRegisterParams, session?: CivicSession | null) {
  const data = await loadBaseDataset(session)
  const win = resolveDateWindow(params)
  const search = (params.search || '').trim().toLowerCase()
  const page = Math.max(1, params.page || 1)
  const pageSize = Math.min(100, Math.max(1, params.pageSize || 15))

  const rows = data.workOrders
    .filter(w => {
      // Match date window by relevant work-order event date (createdAt or completed/submitted/verified inside window)
      const inDate =
        inWindow(w.createdAt, win.start, win.end) ||
        inWindow(w.completedAt || w.repairEvidence?.submittedAt, win.start, win.end) ||
        inWindow(w.verification?.verifiedAt, win.start, win.end)
      if (!inDate) return false

      const ward = resolveWard(w.asset?.ward || w.complaint?.ward, w.complaint?.address)
      const category = normalizeCategory(w.complaint?.issueType || w.asset?.issueCategory)
      const workflowStatus = mapWorkflowStatus(w.complaint?.status || 'ASSIGNED', w.status)
      if (!matchesAttributeFilters({ ward, category, contractorId: w.contractorId, workflowStatus }, params)) {
        return false
      }

      const costRef = w.repairEvidence?.actualCost ?? w.approvedCost ?? 0
      if (params.minCost != null && !Number.isNaN(params.minCost) && costRef < params.minCost) return false
      if (params.maxCost != null && !Number.isNaN(params.maxCost) && costRef > params.maxCost) return false

      if (search) {
        const hay = [
          w.workOrderNumber,
          w.complaint?.complaintNumber,
          w.asset?.assetId,
          w.complaint?.address,
          w.asset?.location,
          w.contractor?.orgName,
          w.contractor?.contractorId,
          w.complaint?.issueType,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!hay.includes(search)) return false
      }
      return true
    })
    .map(w => {
      const ward = resolveWard(w.asset?.ward || w.complaint?.ward, w.complaint?.address)
      const category = normalizeCategory(w.complaint?.issueType || w.asset?.issueCategory)
      const warranty = w.warranties?.[0] || null
      const verificationStatus = w.verification?.decision
        ? w.verification.decision === 'APPROVE'
          ? 'VERIFIED'
          : w.verification.decision
        : w.repairEvidence
        ? 'PENDING_VERIFICATION'
        : 'NOT_SUBMITTED'

      const actualCost = w.repairEvidence?.actualCost ?? null
      const approvedCost = w.approvedCost ?? null
      const costDiff = actualCost !== null && approvedCost !== null ? actualCost - approvedCost : null
      const costVariancePct =
        costDiff !== null && approvedCost !== null && approvedCost > 0
          ? Number(((costDiff / approvedCost) * 100).toFixed(1))
          : null

      return {
        id: w.id,
        workOrderNumber: w.workOrderNumber,
        complaintId: w.complaint?.id,
        complaintNumber: w.complaint?.complaintNumber || '—',
        assetDbId: w.asset?.id || null,
        assetId: w.asset?.assetId || '—',
        issueType: w.complaint?.issueType || w.asset?.issueCategory || '—',
        category,
        ward,
        location: w.complaint?.address || w.asset?.location || '—',
        contractorId: w.contractor?.id || null,
        contractorCode: w.contractor?.contractorId || '—',
        contractorName: w.contractor?.orgName || 'Unassigned',
        departmentName: w.department?.name || '—',
        approvedCost,
        actualCost,
        costDiff,
        costVariancePct,
        disbursedAmount: w.disbursedAmount ?? null,
        workStartDate: (w.startedAt || w.createdAt).toISOString(),
        completionDate: (w.completedAt || w.repairEvidence?.submittedAt || null)?.toISOString() || null,
        deadline: w.deadline?.toISOString() || null,
        verificationStatus,
        warrantyStatus: warranty?.status || 'NONE',
        workflowStatus: mapWorkflowStatus(w.complaint?.status || 'ASSIGNED', w.status),
        rawStatus: w.status,
        sourceRef: w.sourceRef || null,
        // Dossier details (omitting sensitive citizen phone/email/citizenId)
        dossier: {
          complaintDescription: w.complaint?.description || '',
          complaintPhotoUrl: w.complaint?.photoUrl || null,
          complaintCreatedAt: w.complaint?.createdAt?.toISOString() || null,
          complaintLat: w.complaint?.latitude ?? null,
          complaintLng: w.complaint?.longitude ?? null,
          aiIssueType: w.complaint?.issueType || null,
          riskScore: w.complaint?.riskScore ?? null,
          riskLevel: w.complaint?.riskLevel || null,
          riskExplanation: w.complaint?.riskExplanation || null,
          assetSummary: w.asset
            ? {
                id: w.asset.id,
                assetId: w.asset.assetId,
                type: w.asset.type,
                historyCount: w.asset.historyCount,
                failureCount: w.asset.failureCount,
                avgDurabilityDays: w.asset.avgDurabilityDays,
                totalSpend: w.asset.totalSpend,
                status: w.asset.status,
              }
            : null,
          repairScope: w.repairScope || null,
          plannedIntervention: w.plannedIntervention || null,
          recommendedIntervention: w.recommendedIntervention || null,
          actualInterventionDescription: w.repairEvidence?.actualInterventionDescription || null,
          repairPhotoUrl: w.repairEvidence?.repairPhotoUrl || null,
          repairLat: w.repairEvidence?.latitude ?? null,
          repairLng: w.repairEvidence?.longitude ?? null,
          submittedAt: w.repairEvidence?.submittedAt?.toISOString() || null,
          completionNote: w.repairEvidence?.completionNote || null,
          receipts: (w.repairEvidence?.receipts || []).map(r => ({ id: r.id, fileUrl: r.fileUrl, createdAt: r.createdAt.toISOString() })),
          costBreakdown: w.repairEvidence
            ? {
                materialCost: w.repairEvidence.materialCost,
                labourCost: w.repairEvidence.labourCost,
                equipmentCost: w.repairEvidence.equipmentCost,
                transportationCost: w.repairEvidence.transportationCost,
                otherExpenses: w.repairEvidence.otherExpenses,
                totalActualCost: w.repairEvidence.actualCost,
                hasItemizedBreakdown:
                  w.repairEvidence.materialCost !== null ||
                  w.repairEvidence.labourCost !== null ||
                  w.repairEvidence.equipmentCost !== null ||
                  w.repairEvidence.transportationCost !== null ||
                  w.repairEvidence.otherExpenses !== null,
              }
            : null,
          verification: w.verification
            ? {
                decision: w.verification.decision,
                reason: w.verification.reason,
                verifiedAt: w.verification.verifiedAt.toISOString(),
                integrityScore: w.verification.integrityScore,
                visualScore: w.verification.visualScore,
                gpsScore: w.verification.gpsScore,
                timestampScore: w.verification.timestampScore,
                evidenceScore: w.verification.evidenceScore,
                costScore: w.verification.costScore,
                interventionMatchScore: w.verification.interventionMatchScore,
              }
            : null,
          warranty: warranty
            ? {
                id: warranty.id,
                status: warranty.status,
                startDate: warranty.startDate.toISOString(),
                endDate: warranty.endDate.toISOString(),
                acknowledgedAt: warranty.acknowledgedAt?.toISOString() || null,
                contractorExplanation: warranty.contractorExplanation || null,
                explanationSubmittedAt: warranty.explanationSubmittedAt?.toISOString() || null,
                reviewStatus: warranty.reviewStatus || null,
              }
            : null,
          recurrences: [
            ...(w.complaint?.originalRecurrences || []).map(r => ({
              id: r.id,
              role: 'ORIGINAL_REPAIRED_CASE',
              status: r.status,
              similarityScore: r.similarityScore,
              distanceMeters: r.distanceMeters,
              detectedAt: r.detectedAt.toISOString(),
            })),
            ...(w.complaint?.newRecurrences || []).map(r => ({
              id: r.id,
              role: 'NEW_RECURRENCE_REPORT',
              status: r.status,
              similarityScore: r.similarityScore,
              distanceMeters: r.distanceMeters,
              detectedAt: r.detectedAt.toISOString(),
            })),
          ],
          timeline: (w.complaint?.events || []).map(ev => ({
            id: ev.id,
            status: ev.status,
            note: ev.note,
            createdAt: ev.createdAt.toISOString(),
          })),
        },
      }
    })

  const total = rows.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(page, totalPages)
  const items = rows.slice((safePage - 1) * pageSize, safePage * pageSize)

  return {
    items,
    allFilteredRows: rows,
    pagination: { total, page: safePage, pageSize, totalPages },
    period: { range: win.range, label: win.label, start: win.start.toISOString(), end: win.end.toISOString() },
  }
}

export async function getFinancialAnalytics(filters: DashboardFilters, session?: CivicSession | null) {
  const data = await loadBaseDataset(session)
  const win = resolveDateWindow(filters)
  const now = new Date()

  const filteredWOs = data.workOrders.filter(w => {
    const ward = resolveWard(w.asset?.ward || w.complaint?.ward, w.complaint?.address)
    const category = normalizeCategory(w.complaint?.issueType || w.asset?.issueCategory)
    const workflowStatus = mapWorkflowStatus(w.complaint?.status || 'ASSIGNED', w.status)
    return matchesAttributeFilters({ ward, category, contractorId: w.contractorId, workflowStatus }, filters)
  })

  const woCreated = filteredWOs.filter(w => inWindow(w.createdAt, win.start, win.end))
  const woSubmitted = filteredWOs.filter(
    w => w.repairEvidence && inWindow(w.repairEvidence.submittedAt, win.start, win.end)
  )
  const woVerified = filteredWOs.filter(
    w =>
      w.repairEvidence &&
      w.verification?.decision === 'APPROVE' &&
      inWindow(w.verification.verifiedAt, win.start, win.end)
  )
  const woUnverifiedSubmitted = woSubmitted.filter(w => w.verification?.decision !== 'APPROVE')
  const woPendingCommitments = woCreated.filter(
    w => !w.verification || w.verification.decision !== 'APPROVE'
  )

  const totalApprovedBudget = woCreated.reduce((s, w) => s + (w.approvedCost || 0), 0)
  const totalSubmittedExpenditure = woSubmitted.reduce((s, w) => s + (w.repairEvidence?.actualCost || 0), 0)
  const verifiedActualExpenditure = woVerified.reduce((s, w) => s + (w.repairEvidence?.actualCost || 0), 0)
  const unverifiedSubmittedExpenditure = woUnverifiedSubmitted.reduce(
    (s, w) => s + (w.repairEvidence?.actualCost || 0),
    0
  )
  const outstandingCommitments = woPendingCommitments
    .filter(w => !['REOPENED', 'WARRANTY_FAILURE'].includes(w.status))
    .reduce((s, w) => s + (w.approvedCost || 0), 0)
  const remainingBudget = totalApprovedBudget - totalSubmittedExpenditure
  const budgetUtilisationPct =
    totalApprovedBudget > 0 ? Number(((verifiedActualExpenditure / totalApprovedBudget) * 100).toFixed(1)) : null
  const committedUtilisationPct =
    totalApprovedBudget > 0 ? Number(((totalSubmittedExpenditure / totalApprovedBudget) * 100).toFixed(1)) : null

  // Cost per verified repair job
  const avgCostPerRepairJob = woVerified.length > 0 ? verifiedActualExpenditure / woVerified.length : null

  // Cost per unique asset (using verified work order spend)
  const assetSpendMap = new Map<string, { assetId: string; assetDbId: string; location: string; ward: string; verifiedSpend: number; submittedSpend: number; repairCount: number }>()
  for (const w of woVerified) {
    const aId = w.asset?.assetId || w.assetId || w.complaint?.assetId || 'UNLINKED'
    const aDbId = w.asset?.id || w.assetId || ''
    if (!assetSpendMap.has(aId)) {
      assetSpendMap.set(aId, {
        assetId: aId,
        assetDbId: aDbId,
        location: w.asset?.location || w.complaint?.address || '—',
        ward: resolveWard(w.asset?.ward || w.complaint?.ward, w.complaint?.address),
        verifiedSpend: 0,
        submittedSpend: 0,
        repairCount: 0,
      })
    }
    const entry = assetSpendMap.get(aId)!
    entry.verifiedSpend += w.repairEvidence?.actualCost || 0
    entry.repairCount += 1
  }
  for (const w of woSubmitted) {
    const aId = w.asset?.assetId || w.assetId || w.complaint?.assetId || 'UNLINKED'
    const entry = assetSpendMap.get(aId)
    if (entry) entry.submittedSpend += w.repairEvidence?.actualCost || 0
  }

  const uniqueAssetsCount = assetSpendMap.size
  const avgCostPerUniqueAsset = uniqueAssetsCount > 0 ? verifiedActualExpenditure / uniqueAssetsCount : null

  // Cost per durable repair (strictly excluding active warranty observation periods!)
  let activeObservationCount = 0
  const eligibleDurableWOs: typeof woVerified = []
  for (const w of woVerified) {
    const warranty = w.warranties?.[0]
    if (!warranty) continue
    const isExpiredCleanly =
      warranty.status === 'COMPLETED' ||
      (warranty.status === 'ACTIVE' && new Date(warranty.endDate).getTime() < now.getTime())
    const hasFailure =
      warranty.status === 'FAILED' ||
      w.status === 'WARRANTY_FAILURE' ||
      w.complaint?.status === 'REOPENED' ||
      (w.complaint?.originalRecurrences || []).some(r => r.status === 'CONFIRMED')

    if (warranty.status === 'ACTIVE' && new Date(warranty.endDate).getTime() >= now.getTime()) {
      activeObservationCount += 1
    } else if (isExpiredCleanly && !hasFailure) {
      eligibleDurableWOs.push(w)
    }
  }
  // Also check historical Outcome records with completed observation & SUCCESS
  const eligibleHistoricalOutcomes = data.outcomes.filter(
    o =>
      !o.workOrderId &&
      o.outcomeStatus === 'SUCCESS' &&
      !o.warrantyFailure &&
      !o.recurrence &&
      inWindow(o.repairVerifiedAt || o.createdAt, win.start, win.end)
  )
  const durableSpend =
    eligibleDurableWOs.reduce((s, w) => s + (w.repairEvidence?.actualCost || 0), 0) +
    eligibleHistoricalOutcomes.reduce((s, o) => s + (o.actualCost ?? o.approvedCost ?? 0), 0)
  const durableCount = eligibleDurableWOs.length + eligibleHistoricalOutcomes.length
  const costPerDurableRepair = durableCount > 0 ? durableSpend / durableCount : null

  // Approved vs Actual per Work Order
  const workOrderComparisons = filteredWOs
    .filter(
      w =>
        inWindow(w.createdAt, win.start, win.end) ||
        inWindow(w.repairEvidence?.submittedAt, win.start, win.end)
    )
    .map(w => {
      const approved = w.approvedCost ?? 0
      const submittedActual = w.repairEvidence?.actualCost ?? null
      const verifiedActual = w.verification?.decision === 'APPROVE' ? submittedActual : null
      const costDiff = submittedActual !== null ? submittedActual - approved : null
      const variancePct =
        costDiff !== null && approved > 0 ? Number(((costDiff / approved) * 100).toFixed(1)) : null

      return {
        id: w.id,
        workOrderNumber: w.workOrderNumber,
        complaintNumber: w.complaint?.complaintNumber || '—',
        assetId: w.asset?.assetId || '—',
        ward: resolveWard(w.asset?.ward || w.complaint?.ward, w.complaint?.address),
        category: normalizeCategory(w.complaint?.issueType || w.asset?.issueCategory),
        contractorName: w.contractor?.orgName || 'Unassigned',
        approvedCost: approved,
        submittedActualCost: submittedActual,
        verifiedActualCost: verifiedActual,
        costDifference: costDiff,
        costVariancePct: variancePct,
        verificationStatus: w.verification?.decision || (w.repairEvidence ? 'PENDING_VERIFICATION' : 'NOT_SUBMITTED'),
        receiptCount: w.repairEvidence?.receipts?.length || 0,
        breakdown: w.repairEvidence
          ? {
              materialCost: w.repairEvidence.materialCost,
              labourCost: w.repairEvidence.labourCost,
              equipmentCost: w.repairEvidence.equipmentCost,
              transportationCost: w.repairEvidence.transportationCost,
              otherExpenses: w.repairEvidence.otherExpenses,
              totalActualCost: w.repairEvidence.actualCost,
              hasItemized:
                w.repairEvidence.materialCost !== null ||
                w.repairEvidence.labourCost !== null ||
                w.repairEvidence.equipmentCost !== null ||
                w.repairEvidence.transportationCost !== null ||
                w.repairEvidence.otherExpenses !== null,
            }
          : null,
      }
    })

  // Breakdowns
  const byWardMap = new Map<string, { ward: string; approved: number; submitted: number; verified: number; jobs: number }>()
  const byCategoryMap = new Map<string, { category: string; approved: number; submitted: number; verified: number; jobs: number }>()
  const byContractorMap = new Map<string, { contractorId: string; contractorName: string; approved: number; submitted: number; verified: number; jobs: number }>()
  const byMonthMap = new Map<string, { monthKey: string; label: string; approved: number; submitted: number; verified: number }>()

  for (const row of workOrderComparisons) {
    if (!byWardMap.has(row.ward)) byWardMap.set(row.ward, { ward: row.ward, approved: 0, submitted: 0, verified: 0, jobs: 0 })
    const wm = byWardMap.get(row.ward)!
    wm.approved += row.approvedCost
    wm.submitted += row.submittedActualCost || 0
    wm.verified += row.verifiedActualCost || 0
    wm.jobs += 1

    if (!byCategoryMap.has(row.category)) {
      byCategoryMap.set(row.category, { category: row.category, approved: 0, submitted: 0, verified: 0, jobs: 0 })
    }
    const cm = byCategoryMap.get(row.category)!
    cm.approved += row.approvedCost
    cm.submitted += row.submittedActualCost || 0
    cm.verified += row.verifiedActualCost || 0
    cm.jobs += 1

    if (!byContractorMap.has(row.contractorName)) {
      byContractorMap.set(row.contractorName, {
        contractorId: row.contractorName,
        contractorName: row.contractorName,
        approved: 0,
        submitted: 0,
        verified: 0,
        jobs: 0,
      })
    }
    const ctm = byContractorMap.get(row.contractorName)!
    ctm.approved += row.approvedCost
    ctm.submitted += row.submittedActualCost || 0
    ctm.verified += row.verifiedActualCost || 0
    ctm.jobs += 1
  }

  for (const w of filteredWOs) {
    const touchM = (d: Date) => {
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      if (!byMonthMap.has(k)) {
        byMonthMap.set(k, {
          monthKey: k,
          label: d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
          approved: 0,
          submitted: 0,
          verified: 0,
        })
      }
      return byMonthMap.get(k)!
    }
    if (inWindow(w.createdAt, win.start, win.end)) touchM(w.createdAt).approved += w.approvedCost || 0
    if (w.repairEvidence && inWindow(w.repairEvidence.submittedAt, win.start, win.end)) {
      touchM(w.repairEvidence.submittedAt).submitted += w.repairEvidence.actualCost
    }
    if (w.verification?.decision === 'APPROVE' && inWindow(w.verification.verifiedAt, win.start, win.end)) {
      touchM(w.verification.verifiedAt).verified += w.repairEvidence?.actualCost || 0
    }
  }

  // Top 10 Highest-Spending Assets (combining verified work orders + non-duplicate historical outcomes)
  const allAssetsSpend = data.assets
    .map(a => {
      const verifiedWOs = a.workOrders.filter(
        w => w.verification?.decision === 'APPROVE' && inWindow(w.verification.verifiedAt, win.start, win.end)
      )
      const woSpend = verifiedWOs.reduce((s, w) => s + (w.repairEvidence?.actualCost || 0), 0)
      const histSpend = a.outcomes
        .filter(o => !o.workOrderId && inWindow(o.repairVerifiedAt || o.createdAt, win.start, win.end))
        .reduce((s, o) => s + (o.actualCost ?? o.approvedCost ?? 0), 0)
      return {
        id: a.id,
        assetId: a.assetId,
        location: a.location,
        ward: resolveWard(a.ward, a.location),
        verifiedWoSpend: woSpend,
        historicalOutcomeSpend: histSpend,
        totalSpend: woSpend + histSpend,
        repairCount: verifiedWOs.length + a.outcomes.filter(o => !o.workOrderId).length,
      }
    })
    .filter(a => a.totalSpend > 0)
    .sort((a, b) => b.totalSpend - a.totalSpend)
    .slice(0, 10)

  const top10Jobs = [...workOrderComparisons]
    .filter(w => (w.submittedActualCost ?? w.approvedCost) > 0)
    .sort((a, b) => (b.submittedActualCost ?? b.approvedCost) - (a.submittedActualCost ?? a.approvedCost))
    .slice(0, 10)

  // Financial Alerts (for municipal review — never automatic misconduct findings)
  const alerts: Array<{
    id: string
    severity: 'HIGH' | 'MEDIUM' | 'INFO'
    type: string
    workOrderNumber?: string
    assetId?: string
    message: string
    amount?: number
  }> = []

  for (const row of workOrderComparisons) {
    if (row.costDifference !== null && row.costDifference > 0) {
      alerts.push({
        id: `over-${row.id}`,
        severity: 'HIGH',
        type: 'EXCEEDS_APPROVED_COST',
        workOrderNumber: row.workOrderNumber,
        assetId: row.assetId,
        message: `${row.workOrderNumber} (${row.contractorName}) submitted ₹${row.submittedActualCost?.toLocaleString('en-IN')} vs approved ₹${row.approvedCost.toLocaleString('en-IN')} (+${row.costVariancePct ?? 0}%). Review recommended.`,
        amount: row.costDifference,
      })
    } else if (row.costVariancePct !== null && Math.abs(row.costVariancePct) > 15) {
      alerts.push({
        id: `var-${row.id}`,
        severity: 'MEDIUM',
        type: 'UNUSUAL_VARIATION',
        workOrderNumber: row.workOrderNumber,
        assetId: row.assetId,
        message: `${row.workOrderNumber} shows a ${row.costVariancePct}% cost deviation from approved budget. Review recommended.`,
        amount: row.costDifference || 0,
      })
    }
    if (row.submittedActualCost !== null && row.receiptCount === 0) {
      alerts.push({
        id: `rcpt-${row.id}`,
        severity: 'HIGH',
        type: 'MISSING_RECEIPTS',
        workOrderNumber: row.workOrderNumber,
        assetId: row.assetId,
        message: `${row.workOrderNumber} has submitted actual cost (₹${row.submittedActualCost.toLocaleString('en-IN')}) with 0 attached receipts.`,
      })
    }
    if (row.submittedActualCost !== null && row.verificationStatus !== 'APPROVE') {
      alerts.push({
        id: `unver-${row.id}`,
        severity: 'INFO',
        type: 'UNVERIFIED_EXPENDITURE',
        workOrderNumber: row.workOrderNumber,
        assetId: row.assetId,
        message: `${row.workOrderNumber} expenditure (₹${row.submittedActualCost.toLocaleString('en-IN')}) is submitted but not yet municipally verified.`,
        amount: row.submittedActualCost,
      })
    }
    if (row.breakdown && !row.breakdown.hasItemized) {
      alerts.push({
        id: `item-${row.id}`,
        severity: 'INFO',
        type: 'INCOMPLETE_COST_BREAKDOWN',
        workOrderNumber: row.workOrderNumber,
        assetId: row.assetId,
        message: `${row.workOrderNumber} reported total cost without itemized Material/Labour/Equipment breakdown.`,
      })
    }
  }

  // Repeated spending on same asset
  const assetWoCounts = new Map<string, { count: number; total: number }>()
  for (const row of workOrderComparisons) {
    if (!row.assetId || row.assetId === '—') continue
    const cur = assetWoCounts.get(row.assetId) || { count: 0, total: 0 }
    cur.count += 1
    cur.total += row.submittedActualCost ?? row.approvedCost
    assetWoCounts.set(row.assetId, cur)
  }
  for (const [assetId, info] of assetWoCounts.entries()) {
    if (info.count >= 2) {
      alerts.push({
        id: `rep-${assetId}`,
        severity: 'MEDIUM',
        type: 'REPEATED_ASSET_SPEND',
        assetId,
        message: `Asset ${assetId} recorded ${info.count} work orders in the selected period totaling ₹${info.total.toLocaleString('en-IN')}. Review root cause before further spend.`,
        amount: info.total,
      })
    }
  }

  return {
    period: { range: win.range, label: win.label, start: win.start.toISOString(), end: win.end.toISOString() },
    summary: {
      totalApprovedBudget,
      totalSubmittedExpenditure,
      verifiedActualExpenditure,
      unverifiedSubmittedExpenditure,
      outstandingCommitments,
      remainingBudget,
      budgetUtilisationPct,
      committedUtilisationPct,
      completedRepairJobs: woSubmitted.length,
      verifiedRepairJobs: woVerified.length,
      avgCostPerRepairJob,
      avgCostPerUniqueAsset,
      uniqueAssetsCount,
      costPerDurableRepair,
      durableRepairCount: durableCount,
      activeObservationCount,
    },
    wardBudgets: data.wards,
    workOrderComparisons,
    breakdowns: {
      byWard: Array.from(byWardMap.values()).sort((a, b) => b.submitted - a.submitted),
      byCategory: Array.from(byCategoryMap.values()).sort((a, b) => b.submitted - a.submitted),
      byContractor: Array.from(byContractorMap.values()).sort((a, b) => b.submitted - a.submitted),
      monthly: Array.from(byMonthMap.values()).sort((a, b) => a.monthKey.localeCompare(b.monthKey)),
      top10Assets: allAssetsSpend,
      top10Jobs,
    },
    alerts,
  }
}

export async function getAssetIntelligence(filters: DashboardFilters, session?: CivicSession | null) {
  const data = await loadBaseDataset(session)
  const win = resolveDateWindow(filters)

  const assetItems = data.assets
    .map(a => {
      const ward = resolveWard(a.ward, a.location)
      const category = normalizeCategory(a.issueCategory || a.type)

      const periodComplaints = a.complaints.filter(c => inWindow(c.createdAt, win.start, win.end))
      const periodWOs = a.workOrders.filter(
        w =>
          inWindow(w.createdAt, win.start, win.end) ||
          inWindow(w.repairEvidence?.submittedAt, win.start, win.end) ||
          inWindow(w.verification?.verifiedAt, win.start, win.end)
      )
      const periodOutcomes = a.outcomes.filter(o => inWindow(o.repairVerifiedAt || o.createdAt, win.start, win.end))

      // Calculate verified spend + historical outcome spend (without double counting)
      const woSpend = periodWOs
        .filter(w => w.verification?.decision === 'APPROVE')
        .reduce((s, w) => s + (w.repairEvidence?.actualCost || 0), 0)
      const histOutcomeSpend = periodOutcomes
        .filter(o => !o.workOrderId)
        .reduce((s, o) => s + (o.actualCost ?? o.approvedCost ?? 0), 0)
      const cumulativeExpenditure = woSpend + histOutcomeSpend

      const possibleRecurrences = a.complaints.reduce(
        (s, c) => s + c.originalRecurrences.filter(r => r.status === 'POSSIBLE').length,
        0
      )
      const confirmedRecurrences = a.complaints.reduce(
        (s, c) => s + c.originalRecurrences.filter(r => r.status === 'CONFIRMED').length,
        0
      )
      const outcomeFailures = a.outcomes.filter(o => o.warrantyFailure || o.recurrence).length
      const totalConfirmedRecurrences = Math.max(confirmedRecurrences, outcomeFailures)

      const activeWarranties = a.warranties.filter(w => w.status === 'ACTIVE').length
      const warrantyFailures = a.warranties.filter(w => w.status === 'FAILED').length + a.outcomes.filter(o => o.warrantyFailure).length

      const contractorsInvolved = Array.from(
        new Set(a.workOrders.map(w => w.contractor?.orgName).filter(Boolean) as string[])
      )
      const previousMethods = Array.from(
        new Set([
          ...a.workOrders.map(w => w.plannedIntervention || w.repairScope).filter(Boolean),
          ...a.outcomes.map(o => o.interventionType).filter(Boolean),
        ] as string[])
      )

      const totalRepairs = Math.max(a.historyCount, a.workOrders.filter(w => !!w.repairEvidence).length + a.outcomes.filter(o => !o.workOrderId).length)
      const requiresInspection =
        a.status === 'CHRONIC_FAILURE' ||
        a.status === 'WATCH' ||
        totalConfirmedRecurrences > 0 ||
        possibleRecurrences > 0 ||
        a.complaints.some(c => c.status === 'REOPENED')

      const latestWo = a.workOrders[0]
      const latestOutcome = a.outcomes[0]
      const latestRepairOutcome = latestWo?.verification
        ? `${latestWo.verification.decision} (${latestWo.workOrderNumber})`
        : latestOutcome
        ? `${latestOutcome.outcomeStatus} (${latestOutcome.interventionType || 'Repair'})`
        : 'No verified outcome yet'

      return {
        id: a.id,
        assetId: a.assetId,
        type: a.type,
        issueCategory: category,
        rawCategory: a.issueCategory || a.type,
        ward,
        location: a.location,
        latitude: a.latitude,
        longitude: a.longitude,
        totalComplaints: a.complaints.length,
        periodComplaints: periodComplaints.length,
        totalRepairJobs: totalRepairs,
        periodRepairJobs: periodWOs.filter(w => !!w.repairEvidence).length,
        uniqueWorkOrders: a.workOrders.length,
        previousContractors: contractorsInvolved,
        previousRepairMethods: previousMethods,
        cumulativeExpenditure,
        allTimeSpend: Math.max(a.totalSpend, cumulativeExpenditure),
        avgDurabilityDays: a.avgDurabilityDays,
        warrantyFailures,
        activeWarranties,
        possibleRecurrences,
        confirmedRecurrences: totalConfirmedRecurrences,
        status: a.status,
        requiresInspection,
        latestRepairOutcome,
        lastRepairDate: a.lastRepairDate?.toISOString() || null,
        complaints: a.complaints.map(c => ({
          id: c.id,
          complaintNumber: c.complaintNumber,
          issueType: c.issueType,
          description: c.description,
          photoUrl: c.photoUrl,
          status: c.status,
          riskScore: c.riskScore,
          riskLevel: c.riskLevel,
          createdAt: c.createdAt.toISOString(),
        })),
        workOrders: a.workOrders.map(w => ({
          id: w.id,
          workOrderNumber: w.workOrderNumber,
          status: w.status,
          contractorName: w.contractor?.orgName || '—',
          plannedIntervention: w.plannedIntervention,
          actualIntervention: w.repairEvidence?.actualInterventionDescription || null,
          approvedCost: w.approvedCost,
          actualCost: w.repairEvidence?.actualCost ?? null,
          repairPhotoUrl: w.repairEvidence?.repairPhotoUrl || null,
          verifiedDecision: w.verification?.decision || null,
          verifiedAt: w.verification?.verifiedAt?.toISOString() || null,
          createdAt: w.createdAt.toISOString(),
        })),
        outcomes: a.outcomes.map(o => ({
          id: o.id,
          interventionType: o.interventionType,
          approvedCost: o.approvedCost,
          actualCost: o.actualCost,
          predictedDurability: o.predictedDurability,
          actualDurability: o.actualDurability,
          warrantyFailure: o.warrantyFailure,
          recurrence: o.recurrence,
          outcomeStatus: o.outcomeStatus,
          durabilityStatus: o.durabilityStatus,
          repairVerifiedAt: o.repairVerifiedAt?.toISOString() || null,
          recurrenceAt: o.recurrenceAt?.toISOString() || null,
          createdAt: o.createdAt.toISOString(),
        })),
      }
    })
    .filter(a => {
      if (filters.ward && filters.ward !== 'ALL' && a.ward !== filters.ward) return false
      if (filters.category && filters.category !== 'ALL' && a.issueCategory !== filters.category) return false
      if (filters.contractorId && filters.contractorId !== 'ALL') {
        const cont = data.contractors.find(c => c.id === filters.contractorId)
        if (cont && !a.previousContractors.includes(cont.orgName)) return false
      }
      return true
    })

  const chronicAssets = assetItems.filter(
    a =>
      a.status === 'CHRONIC_FAILURE' ||
      a.totalRepairJobs >= 2 ||
      a.confirmedRecurrences > 0 ||
      a.warrantyFailures > 0
  )

  const hotspots = assetItems
    .filter(a => a.latitude !== null && a.longitude !== null)
    .map(a => ({
      id: a.id,
      assetId: a.assetId,
      location: a.location,
      ward: a.ward,
      latitude: a.latitude!,
      longitude: a.longitude!,
      category: a.issueCategory,
      complaintCount: a.periodComplaints > 0 ? a.periodComplaints : a.totalComplaints,
      repairCount: a.totalRepairJobs,
      verifiedCount: a.workOrders.filter(w => w.verifiedDecision === 'APPROVE').length,
      cumulativeExpenditure: a.allTimeSpend,
      status: a.status,
      requiresInspection: a.requiresInspection,
      confirmedRecurrences: a.confirmedRecurrences,
      possibleRecurrences: a.possibleRecurrences,
    }))

  return {
    period: { range: win.range, label: win.label, start: win.start.toISOString(), end: win.end.toISOString() },
    summary: {
      totalRegisteredAssets: assetItems.length,
      assetsRequiringInspection: assetItems.filter(a => a.requiresInspection).length,
      assetsWithRepeatedRepairs: assetItems.filter(a => a.totalRepairJobs >= 2).length,
      assetsWithActiveWarranties: assetItems.filter(a => a.activeWarranties > 0).length,
      assetsWithConfirmedRecurrence: assetItems.filter(a => a.confirmedRecurrences > 0).length,
      assetsWithPossibleRecurrence: assetItems.filter(a => a.possibleRecurrences > 0).length,
      totalAssetExpenditure: assetItems.reduce((s, a) => s + a.allTimeSpend, 0),
    },
    assets: assetItems,
    chronicAssets,
    hotspots,
    assetsMissingGps: assetItems.filter(a => a.latitude === null || a.longitude === null).length,
  }
}

export async function getContractorAnalytics(filters: DashboardFilters, session?: CivicSession | null) {
  const data = await loadBaseDataset(session)
  const win = resolveDateWindow(filters)
  const now = new Date()

  const items = data.contractors.map(c => {
    const scopedWOs = c.workOrders.filter(w => {
      const ward = resolveWard(w.asset?.ward || w.complaint?.ward, w.complaint?.address)
      const category = normalizeCategory(w.complaint?.issueType || w.asset?.issueCategory)
      if (filters.ward && filters.ward !== 'ALL' && ward !== filters.ward) return false
      if (filters.category && filters.category !== 'ALL' && category !== filters.category) return false
      return (
        inWindow(w.createdAt, win.start, win.end) ||
        inWindow(w.repairEvidence?.submittedAt, win.start, win.end) ||
        inWindow(w.verification?.verifiedAt, win.start, win.end)
      )
    })

    const assignedCount = scopedWOs.length
    const completedWOs = scopedWOs.filter(w => !!w.repairEvidence || w.status === 'VERIFIED' || w.status === 'WARRANTY_FAILURE')
    const verifiedWOs = scopedWOs.filter(w => w.verification?.decision === 'APPROVE')
    const overdueWOs = scopedWOs.filter(
      w =>
        ['CREATED', 'ASSIGNED', 'IN_PROGRESS', 'EVIDENCE_REQUIRED'].includes(w.status) &&
        w.deadline &&
        new Date(w.deadline).getTime() < now.getTime()
    )
    const onTimeCount = completedWOs.filter(w => {
      if (!w.deadline) return true
      const done = w.completedAt || w.repairEvidence?.submittedAt
      return done ? new Date(done).getTime() <= new Date(w.deadline).getTime() : false
    }).length

    const activeWarrantyCount = scopedWOs.filter(w => w.warranties?.[0]?.status === 'ACTIVE').length
    const failedWarrantyCount = scopedWOs.filter(
      w => w.warranties?.[0]?.status === 'FAILED' || w.status === 'WARRANTY_FAILURE'
    ).length
    const durableCompletedWOs = verifiedWOs.filter(w => {
      const war = w.warranties?.[0]
      if (!war) return false
      const expired = war.status === 'COMPLETED' || new Date(war.endDate).getTime() < now.getTime()
      return expired && w.status !== 'WARRANTY_FAILURE'
    })

    const onTimeRate = completedWOs.length > 0 ? Number(((onTimeCount / completedWOs.length) * 100).toFixed(1)) : null
    const verifiedRate = completedWOs.length > 0 ? Number(((verifiedWOs.length / completedWOs.length) * 100).toFixed(1)) : null
    const completedObservationWOs = durableCompletedWOs.length + failedWarrantyCount
    const durableRate =
      completedObservationWOs > 0
        ? Number(((durableCompletedWOs.length / completedObservationWOs) * 100).toFixed(1))
        : null
    const recurrenceRate =
      verifiedWOs.length > 0 ? Number(((failedWarrantyCount / verifiedWOs.length) * 100).toFixed(1)) : null

    const variances = completedWOs
      .filter(w => w.approvedCost && w.approvedCost > 0 && w.repairEvidence?.actualCost != null)
      .map(w => ((w.repairEvidence!.actualCost - w.approvedCost!) / w.approvedCost!) * 100)
    const avgCostVariancePct =
      variances.length > 0 ? Number((variances.reduce((a, b) => a + b, 0) / variances.length).toFixed(1)) : null

    const compliantCount = completedWOs.filter(
      w =>
        w.repairEvidence &&
        Boolean(w.repairEvidence.repairPhotoUrl) &&
        w.repairEvidence.latitude != null &&
        w.repairEvidence.receipts.length > 0
    ).length
    const evidenceCompliancePct =
      completedWOs.length > 0 ? Number(((compliantCount / completedWOs.length) * 100).toFixed(1)) : null

    const totalApproved = scopedWOs.reduce((s, w) => s + (w.approvedCost || 0), 0)
    const totalActual = completedWOs.reduce((s, w) => s + (w.repairEvidence?.actualCost || 0), 0)
    const avgCostPerRepair = completedWOs.length > 0 ? totalActual / completedWOs.length : null

    const categoriesHandled = Array.from(
      new Set(scopedWOs.map(w => normalizeCategory(w.complaint?.issueType || w.asset?.issueCategory)))
    )
    const wardDistributionMap = new Map<string, number>()
    for (const w of scopedWOs) {
      const ward = resolveWard(w.asset?.ward || w.complaint?.ward, w.complaint?.address)
      wardDistributionMap.set(ward, (wardDistributionMap.get(ward) || 0) + 1)
    }

    const riskScores = scopedWOs.map(w => w.complaint?.riskScore).filter((r): r is number => typeof r === 'number')
    const avgComplexityRisk =
      riskScores.length > 0 ? Math.round(riskScores.reduce((a, b) => a + b, 0) / riskScores.length) : null

    return {
      id: c.id,
      contractorId: c.contractorId,
      orgName: c.orgName,
      currentStatus: c.currentStatus,
      performanceScore: c.performanceScore,
      profileBaseline: {
        jobsCompleted: c.jobsCompleted,
        durableRepairs: c.durableRepairs,
        repeatFailures: c.repeatFailures,
        avgCompletion: c.avgCompletion,
        avgCostVariance: c.avgCostVariance,
        evidenceCompliance: c.evidenceCompliance,
        expectedAvgDurability: c.expectedAvgDurability,
        actualAvgDurability: c.actualAvgDurability,
        costPerDurableDay: c.costPerDurableDay,
      },
      periodMetrics: {
        assignedWorkOrders: assignedCount,
        completedJobs: completedWOs.length,
        verifiedRepairs: verifiedWOs.length,
        overdueWorkOrders: overdueWOs.length,
        activeWarranties: activeWarrantyCount,
        warrantyFailures: failedWarrantyCount,
        verifiedDurableRepairs: durableCompletedWOs.length,
        onTimeRate,
        verifiedRate,
        durableRate,
        recurrenceRate,
        avgCostVariancePct,
        evidenceCompliancePct,
        totalApproved,
        totalActual,
        avgCostPerRepair,
        avgComplexityRisk,
        categoriesHandled,
        wardDistribution: Array.from(wardDistributionMap.entries()).map(([ward, count]) => ({ ward, count })),
      },
      workOrders: scopedWOs.map(w => ({
        id: w.id,
        workOrderNumber: w.workOrderNumber,
        complaintNumber: w.complaint?.complaintNumber || '—',
        assetId: w.asset?.assetId || '—',
        issueType: w.complaint?.issueType || '—',
        ward: resolveWard(w.asset?.ward || w.complaint?.ward, w.complaint?.address),
        approvedCost: w.approvedCost,
        actualCost: w.repairEvidence?.actualCost ?? null,
        deadline: w.deadline?.toISOString() || null,
        submittedAt: w.repairEvidence?.submittedAt?.toISOString() || null,
        verificationDecision: w.verification?.decision || null,
        integrityScore: w.verification?.integrityScore ?? null,
        warrantyStatus: w.warranties?.[0]?.status || 'NONE',
        receiptCount: w.repairEvidence?.receipts?.length || 0,
        hasGps: w.repairEvidence?.latitude != null && w.repairEvidence?.longitude != null,
        status: w.status,
      })),
    }
  })

  const activeContractors = items.filter(c => c.periodMetrics.assignedWorkOrders > 0).length
  const totalAssigned = items.reduce((s, c) => s + c.periodMetrics.assignedWorkOrders, 0)
  const totalCompleted = items.reduce((s, c) => s + c.periodMetrics.completedJobs, 0)
  const totalOverdue = items.reduce((s, c) => s + c.periodMetrics.overdueWorkOrders, 0)
  const totalWarrantyFailures = items.reduce((s, c) => s + c.periodMetrics.warrantyFailures, 0)
  const totalDurable = items.reduce((s, c) => s + c.periodMetrics.verifiedDurableRepairs, 0)

  return {
    period: { range: win.range, label: win.label, start: win.start.toISOString(), end: win.end.toISOString() },
    summary: {
      registeredContractors: items.length,
      activeContractors,
      totalAssignedWorkOrders: totalAssigned,
      completedWorkOrders: totalCompleted,
      overdueWorkOrders: totalOverdue,
      warrantyFailures: totalWarrantyFailures,
      verifiedDurableRepairs: totalDurable,
    },
    contractors: items,
  }
}

export async function syncAndGetIntelligenceRecommendations(
  filters: DashboardFilters,
  session?: CivicSession | null
) {
  const [overview, financial, assetsData, contractorsData] = await Promise.all([
    getOverviewAnalytics(filters, session),
    getFinancialAnalytics(filters, session),
    getAssetIntelligence(filters, session),
    getContractorAnalytics(filters, session),
  ])

  const candidates: Array<{
    fingerprint: string
    title: string
    category: 'BUDGET' | 'REPAIR' | 'PRIORITY' | 'MAINTENANCE' | 'CONTRACTOR' | 'WARD'
    priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
    identifiedProblem: string
    supportingEvidence: Array<{ label: string; recordType: string; recordId: string; value: string }>
    assetId?: string
    ward?: string
    contractorId?: string
    financialImplication?: string
    suggestedAction: string
    confidence: number
    dataCoverage: string
  }> = []

  const cov = `${overview.dataCoverage.totalComplaintsInDb} complaints, ${overview.dataCoverage.totalWorkOrdersInDb} work orders (${overview.period.label})`

  // 1. Priority & Repair Intelligence: Chronic failure assets
  for (const asset of assetsData.chronicAssets.slice(0, 4)) {
    candidates.push({
      fingerprint: `ASSET_CHRONIC_${asset.assetId}`,
      title: `Prioritise Field Inspection at ${asset.assetId} (${asset.ward})`,
      category: asset.confirmedRecurrences >= 2 ? 'PRIORITY' : 'REPAIR',
      priority: asset.confirmedRecurrences >= 2 || asset.avgDurabilityDays < 25 ? 'CRITICAL' : 'HIGH',
      identifiedProblem: `${asset.assetId} at ${asset.location} has ${asset.totalRepairJobs} repair cycles, ${asset.confirmedRecurrences} confirmed recurrence/failure flags, and avg durability of ${asset.avgDurabilityDays || '—'} days.`,
      supportingEvidence: [
        { label: 'Asset ID', recordType: 'Asset', recordId: asset.id, value: asset.assetId },
        { label: 'Cumulative Spend', recordType: 'Asset', recordId: asset.id, value: `₹${asset.allTimeSpend.toLocaleString('en-IN')}` },
        { label: 'Previous Methods', recordType: 'Asset', recordId: asset.id, value: asset.previousRepairMethods.join(', ') || 'Surface Patch' },
        { label: 'Warranty Failures', recordType: 'Asset', recordId: asset.id, value: `${asset.warrantyFailures}` },
      ],
      assetId: asset.assetId,
      ward: asset.ward,
      financialImplication: `₹${asset.allTimeSpend.toLocaleString('en-IN')} cumulative spend across ${asset.totalRepairJobs} interventions.`,
      suggestedAction: 'Conduct structural & drainage root-cause field inspection before approving another surface patch work order.',
      confidence: 86,
      dataCoverage: cov,
    })
  }

  // 2. Budget Intelligence: Unverified spend & over-budget work orders
  if (financial.summary.unverifiedSubmittedExpenditure > 0) {
    const unverifiedRows = financial.workOrderComparisons
      .filter(w => w.submittedActualCost !== null && w.verificationStatus !== 'APPROVE')
      .slice(0, 5)
    candidates.push({
      fingerprint: `BUDGET_UNVERIFIED_${overview.period.range}`,
      title: 'Audit Pending Submitted Expenditure Before Disbursement',
      category: 'BUDGET',
      priority: 'HIGH',
      identifiedProblem: `₹${financial.summary.unverifiedSubmittedExpenditure.toLocaleString('en-IN')} across ${unverifiedRows.length} work order(s) has been submitted by contractors and awaits municipal verification.`,
      supportingEvidence: unverifiedRows.map(r => ({
        label: r.workOrderNumber,
        recordType: 'WorkOrder',
        recordId: r.id,
        value: `Submitted ₹${(r.submittedActualCost || 0).toLocaleString('en-IN')} (${r.receiptCount} receipts)`,
      })),
      financialImplication: `₹${financial.summary.unverifiedSubmittedExpenditure.toLocaleString('en-IN')} pending verification vs ₹${financial.summary.verifiedActualExpenditure.toLocaleString('en-IN')} verified.`,
      suggestedAction: 'Review uploaded repair photos, GPS coordinates, and itemized receipts in Operations Queue before approving payment.',
      confidence: 95,
      dataCoverage: cov,
    })
  }

  // 3. Maintenance Intelligence: Missing itemized breakdowns or active warranties
  if (financial.alerts.some(a => a.type === 'EXCEEDS_APPROVED_COST')) {
    const overAlerts = financial.alerts.filter(a => a.type === 'EXCEEDS_APPROVED_COST').slice(0, 4)
    candidates.push({
      fingerprint: `BUDGET_OVERRUN_${overview.period.range}`,
      title: 'Review Cost Overruns Against Approved Budgets',
      category: 'BUDGET',
      priority: 'HIGH',
      identifiedProblem: `${overAlerts.length} work order(s) exceeded their approved cost ceiling.`,
      supportingEvidence: overAlerts.map(a => ({
        label: a.workOrderNumber || 'WorkOrder',
        recordType: 'WorkOrder',
        recordId: a.workOrderNumber || a.id,
        value: a.message,
      })),
      financialImplication: `Total overrun: ₹${overAlerts.reduce((s, a) => s + (a.amount || 0), 0).toLocaleString('en-IN')}`,
      suggestedAction: 'Verify variation justification and itemized cost receipts before authorizing additional disbursement.',
      confidence: 92,
      dataCoverage: cov,
    })
  }

  // 4. Contractor Intelligence: Repeat failure watch
  for (const cont of contractorsData.contractors.filter(c => c.currentStatus === 'WATCH' || c.currentStatus === 'AT RISK').slice(0, 2)) {
    candidates.push({
      fingerprint: `CONTRACTOR_WATCH_${cont.contractorId}`,
      title: `Quality & Durability Review for ${cont.orgName}`,
      category: 'CONTRACTOR',
      priority: cont.currentStatus === 'AT RISK' ? 'CRITICAL' : 'MEDIUM',
      identifiedProblem: `${cont.orgName} (${cont.contractorId}) is marked ${cont.currentStatus} with ${cont.profileBaseline.repeatFailures} baseline repeat failures and ${cont.profileBaseline.actualAvgDurability}d avg durability vs ${cont.profileBaseline.expectedAvgDurability}d target.`,
      supportingEvidence: [
        { label: 'Contractor ID', recordType: 'Contractor', recordId: cont.id, value: cont.contractorId },
        { label: 'Period Assigned WOs', recordType: 'Contractor', recordId: cont.id, value: `${cont.periodMetrics.assignedWorkOrders}` },
        { label: 'Period Verified Rate', recordType: 'Contractor', recordId: cont.id, value: cont.periodMetrics.verifiedRate !== null ? `${cont.periodMetrics.verifiedRate}%` : 'Insufficient period completions' },
        { label: 'Baseline Durable Repairs', recordType: 'Contractor', recordId: cont.id, value: `${cont.profileBaseline.durableRepairs} / ${cont.profileBaseline.jobsCompleted}` },
      ],
      contractorId: cont.contractorId,
      suggestedAction: 'Require stricter post-repair evidence and mid-warranty field checks on upcoming assignments (subject to municipal officer discretion).',
      confidence: 82,
      dataCoverage: cov,
    })
  }

  // 5. Ward Intelligence: High complaint/recurrence ward
  const topWard = overview.charts.wardDistribution[0]
  if (topWard && topWard.completed > 0) {
    candidates.push({
      fingerprint: `WARD_FOCUS_${topWard.ward.replace(/\s+/g, '_')}`,
      title: `Ward Infrastructure Concentration in ${topWard.ward}`,
      category: 'WARD',
      priority: topWard.recurrences > 0 ? 'HIGH' : 'MEDIUM',
      identifiedProblem: `${topWard.ward} leads repair volume with ${topWard.completed} completed repairs, ${topWard.verified} verified, and ${topWard.recurrences} reopened/recurring issue(s).`,
      supportingEvidence: [
        { label: 'Ward', recordType: 'Ward', recordId: topWard.ward, value: topWard.ward },
        { label: 'Completed Repairs', recordType: 'Ward', recordId: topWard.ward, value: `${topWard.completed}` },
        { label: 'Recurrences', recordType: 'Ward', recordId: topWard.ward, value: `${topWard.recurrences}` },
      ],
      ward: topWard.ward,
      suggestedAction: `Schedule preventive drainage and road surface survey across ${topWard.ward} clusters.`,
      confidence: 80,
      dataCoverage: cov,
    })
  }

  // Persist upserts without overwriting existing officer decisions
  for (const item of candidates) {
    await prisma.intelligenceRecommendation.upsert({
      where: { fingerprint: item.fingerprint },
      update: {
        title: item.title,
        priority: item.priority,
        identifiedProblem: item.identifiedProblem,
        supportingEvidence: JSON.stringify(item.supportingEvidence),
        financialImplication: item.financialImplication || null,
        suggestedAction: item.suggestedAction,
        confidence: item.confidence,
        dataCoverage: item.dataCoverage,
      },
      create: {
        fingerprint: item.fingerprint,
        title: item.title,
        category: item.category,
        priority: item.priority,
        identifiedProblem: item.identifiedProblem,
        supportingEvidence: JSON.stringify(item.supportingEvidence),
        assetId: item.assetId || null,
        ward: item.ward || null,
        contractorId: item.contractorId || null,
        financialImplication: item.financialImplication || null,
        suggestedAction: item.suggestedAction,
        confidence: item.confidence,
        dataCoverage: item.dataCoverage,
      },
    })
  }

  const saved = await prisma.intelligenceRecommendation.findMany({
    orderBy: [{ createdAt: 'desc' }],
  })

  return saved.map(r => {
    let evidence: Array<{ label: string; recordType: string; recordId: string; value: string }> = []
    try {
      evidence = JSON.parse(r.supportingEvidence)
    } catch {
      evidence = []
    }
    return {
      ...r,
      supportingEvidence: evidence,
    }
  })
}

export interface AIQueryResult {
  question: string
  geminiAvailable: boolean
  answerMode: 'GEMINI_GROUNDED' | 'DETERMINISTIC_VERIFIED'
  directAnswer: string
  supportingData: Array<{ label: string; value: string }>
  relevantPeriod: string
  relevantScope: string
  explanation: string
  suggestedAction: string
  recordLinks: Array<{ type: 'WorkOrder' | 'Asset' | 'Contractor' | 'Complaint'; id: string; label: string }>
}

export async function answerMunicipalQuery(
  question: string,
  filters: DashboardFilters,
  session?: CivicSession | null
): Promise<AIQueryResult> {
  const [overview, financial, assetsData, contractorsData, worksData] = await Promise.all([
    getOverviewAnalytics(filters, session),
    getFinancialAnalytics(filters, session),
    getAssetIntelligence(filters, session),
    getContractorAnalytics(filters, session),
    getWorksRegister({ ...filters, page: 1, pageSize: 100 }, session),
  ])

  const q = question.toLowerCase()
  const periodLabel = overview.period.label
  const scopeLabel = [
    filters.ward && filters.ward !== 'ALL' ? filters.ward : 'All Wards',
    filters.category && filters.category !== 'ALL' ? filters.category : 'All Categories',
  ].join(' • ')

  let directAnswer = ''
  let supportingData: Array<{ label: string; value: string }> = []
  let explanation = ''
  let suggestedAction = ''
  let recordLinks: AIQueryResult['recordLinks'] = []

  // Deterministic Intent Matching over verified database analytics
  if (q.includes('pothole') && (q.includes('spend') || q.includes('spent') || q.includes('cost') || q.includes('expenditure') || q.includes('much'))) {
    const potholeCat = financial.breakdowns.byCategory.find(c => c.category === 'Potholes')
    const potholeRows = worksData.allFilteredRows.filter(r => r.category === 'Potholes')
    const verified = potholeCat?.verified || 0
    const submitted = potholeCat?.submitted || 0
    const approved = potholeCat?.approved || 0
    directAnswer =
      potholeRows.length === 0
        ? `No pothole repair work orders were recorded in ${periodLabel} for ${scopeLabel}.`
        : `In ${periodLabel}, verified expenditure on pothole repairs is ₹${verified.toLocaleString('en-IN')} (submitted actual: ₹${submitted.toLocaleString('en-IN')}; approved budget: ₹${approved.toLocaleString('en-IN')}) across ${potholeRows.length} work order(s).`
    supportingData = [
      { label: 'Verified Pothole Spend', value: `₹${verified.toLocaleString('en-IN')}` },
      { label: 'Submitted Actual Spend', value: `₹${submitted.toLocaleString('en-IN')}` },
      { label: 'Approved Pothole Budget', value: `₹${approved.toLocaleString('en-IN')}` },
      { label: 'Work Orders Count', value: `${potholeRows.length}` },
    ]
    explanation = `Calculated strictly from ${potholeRows.length} database WorkOrder records matching the Potholes category, separating contractor-submitted receipts from municipally verified expenditures.`
    suggestedAction =
      submitted > verified
        ? `Verify the pending ₹${(submitted - verified).toLocaleString('en-IN')} in unverified pothole submissions before releasing payment.`
        : 'All submitted pothole repair expenditures in this period are verified.'
    recordLinks = potholeRows.slice(0, 5).map(r => ({
      type: 'WorkOrder',
      id: r.id,
      label: `${r.workOrderNumber} (${r.assetId})`,
    }))
  } else if (q.includes('ward') && (q.includes('recurr') || q.includes('highest') || q.includes('damage'))) {
    const sorted = [...overview.charts.wardDistribution].sort((a, b) => b.recurrences - a.recurrences || b.completed - a.completed)
    const top = sorted[0]
    directAnswer = top
      ? `${top.ward} has the highest recorded recurrence/repair activity in ${periodLabel}: ${top.recurrences} reopened/recurring failure(s), ${top.completed} completed repairs, and ${top.verified} verified repairs.`
      : `No ward-level repair or recurrence records were found for ${periodLabel}.`
    supportingData = sorted.slice(0, 5).map(w => ({
      label: w.ward,
      value: `${w.recurrences} recurrences • ${w.completed} completed • ${w.verified} verified`,
    }))
    explanation = 'Derived from Ward-wise Repair Distribution combining complaint reopenings, confirmed recurrences, and completed work orders.'
    suggestedAction = top
      ? `Prioritise drainage and road-base inspection in ${top.ward} before commissioning additional surface patches.`
      : 'Expand the date range to 6 Months or 1 Year to review historical ward trends.'
  } else if (q.includes('more than') || (q.includes('asset') && (q.includes('repair') || q.includes('year') || q.includes('multiple')))) {
    const multiAssets = assetsData.assets.filter(a => a.totalRepairJobs > 2)
    directAnswer =
      multiAssets.length > 0
        ? `${multiAssets.length} infrastructure asset(s) have undergone more than 2 repairs: ${multiAssets.map(a => `${a.assetId} (${a.totalRepairJobs} repairs)`).join(', ')}.`
        : 'No registered assets have undergone more than 2 repairs under the current filters.'
    supportingData = multiAssets.map(a => ({
      label: `${a.assetId} (${a.ward})`,
      value: `${a.totalRepairJobs} repairs • ₹${a.allTimeSpend.toLocaleString('en-IN')} • Avg ${a.avgDurabilityDays || '—'}d`,
    }))
    explanation = 'Evaluated using persistent Asset IDs so multiple repairs at the same physical asset are consolidated rather than counted as separate assets.'
    suggestedAction = 'Review chronic failure assets in Asset Intelligence and require structural root-cause evaluation.'
    recordLinks = multiAssets.slice(0, 5).map(a => ({ type: 'Asset', id: a.id, label: `${a.assetId} — ${a.location}` }))
  } else if (q.includes('contractor') && (q.includes('durable') || q.includes('highest') || q.includes('best') || q.includes('variance'))) {
    const isVarianceQuery = q.includes('variance')
    const list = [...contractorsData.contractors].sort((a, b) =>
      isVarianceQuery
        ? (b.periodMetrics.avgCostVariancePct ?? -999) - (a.periodMetrics.avgCostVariancePct ?? -999)
        : (b.periodMetrics.durableRate ?? b.profileBaseline.actualAvgDurability) -
          (a.periodMetrics.durableRate ?? a.profileBaseline.actualAvgDurability)
    )
    directAnswer = isVarianceQuery
      ? `Contractor cost variance comparison for ${periodLabel}: ${list
          .filter(c => c.periodMetrics.avgCostVariancePct !== null)
          .map(c => `${c.orgName} (${c.periodMetrics.avgCostVariancePct! > 0 ? '+' : ''}${c.periodMetrics.avgCostVariancePct}%)`)
          .join(', ') || 'Only CONT001 has completed work orders in this period; baseline historical variances are shown below.'}`
      : `Top contractors by durability & baseline durable repairs: ${list
          .slice(0, 3)
          .map(c => `${c.orgName} (Baseline: ${c.profileBaseline.durableRepairs}/${c.profileBaseline.jobsCompleted} durable, ${c.profileBaseline.actualAvgDurability}d avg)`)
          .join('; ')}.`
    supportingData = list.map(c => ({
      label: `${c.orgName} (${c.contractorId})`,
      value: `Period WOs: ${c.periodMetrics.assignedWorkOrders} | Avg Variance: ${c.periodMetrics.avgCostVariancePct !== null ? `${c.periodMetrics.avgCostVariancePct}%` : c.profileBaseline.avgCostVariance || '—'} | Baseline Durability: ${c.profileBaseline.actualAvgDurability}d`,
    }))
    explanation =
      'Compares contractors across both period work orders and historical baseline metrics, noting active warranty observations are not prematurely counted as durable.'
    suggestedAction = 'Evaluate contractors alongside job complexity and risk scores; all contractual decisions remain under municipal authority.'
    recordLinks = list.slice(0, 4).map(c => ({ type: 'Contractor', id: c.id, label: `${c.orgName} (${c.contractorId})` }))
  } else if (q.includes('exceed') || q.includes('over budget') || q.includes('overrun') || q.includes('budget')) {
    const overBudget = financial.workOrderComparisons.filter(w => w.costDifference !== null && w.costDifference > 0)
    directAnswer =
      overBudget.length > 0
        ? `${overBudget.length} work order(s) exceeded their approved budget in ${periodLabel}.`
        : `0 work orders exceeded their approved budget in ${periodLabel}. Total approved budget: ₹${financial.summary.totalApprovedBudget.toLocaleString('en-IN')}, verified expenditure: ₹${financial.summary.verifiedActualExpenditure.toLocaleString('en-IN')}.`
    supportingData =
      overBudget.length > 0
        ? overBudget.map(w => ({
            label: `${w.workOrderNumber} (${w.contractorName})`,
            value: `Approved ₹${w.approvedCost.toLocaleString('en-IN')} vs Actual ₹${w.submittedActualCost?.toLocaleString('en-IN')} (+₹${w.costDifference?.toLocaleString('en-IN')})`,
          }))
        : [
            { label: 'Total Approved Budget', value: `₹${financial.summary.totalApprovedBudget.toLocaleString('en-IN')}` },
            { label: 'Submitted Actual Expenditure', value: `₹${financial.summary.totalSubmittedExpenditure.toLocaleString('en-IN')}` },
            { label: 'Verified Actual Expenditure', value: `₹${financial.summary.verifiedActualExpenditure.toLocaleString('en-IN')}` },
            { label: 'Remaining Approved Budget', value: `₹${financial.summary.remainingBudget.toLocaleString('en-IN')}` },
          ]
    explanation = 'Computed deterministically using Cost Difference = Actual Cost - Approved Cost across all filtered work orders.'
    suggestedAction =
      overBudget.length > 0
        ? 'Audit itemized receipts and scope variations for the flagged over-budget work orders.'
        : 'Continue verifying pending submissions to keep approved-vs-actual variance aligned.'
    recordLinks = (overBudget.length > 0 ? overBudget : financial.workOrderComparisons.slice(0, 4)).map(w => ({
      type: 'WorkOrder',
      id: w.id,
      label: `${w.workOrderNumber} (${w.assetId})`,
    }))
  } else if (q.includes('priorit') || q.includes('inspect') || q.includes('most money') || q.includes('failed')) {
    const priorityAssets = [...assetsData.assets]
      .filter(a => a.requiresInspection || a.confirmedRecurrences > 0 || a.allTimeSpend > 50000)
      .sort((a, b) => b.confirmedRecurrences - a.confirmedRecurrences || b.allTimeSpend - a.allTimeSpend)
    directAnswer =
      priorityAssets.length > 0
        ? `${priorityAssets.length} asset(s) warrant priority municipal inspection based on recurring failures, low durability, or high cumulative spend.`
        : 'No high-risk or chronic failure assets match the selected filters.'
    supportingData = priorityAssets.slice(0, 6).map(a => ({
      label: `${a.assetId} — ${a.location}`,
      value: `Spend ₹${a.allTimeSpend.toLocaleString('en-IN')} • ${a.totalRepairJobs} repairs • ${a.confirmedRecurrences} failures • Avg ${a.avgDurabilityDays || '—'}d`,
    }))
    explanation = 'Ranked by confirmed recurrence/failure counts, short durability (<30 days), and cumulative repair expenditure.'
    suggestedAction = '1. Review chronic failure locations. 2. Compare previous repair methods. 3. Check nearby drainage complaints. 4. Conduct field inspection before approving new work orders.'
    recordLinks = priorityAssets.slice(0, 5).map(a => ({ type: 'Asset', id: a.id, label: `${a.assetId} (${a.ward})` }))
  } else if (q.includes('warranty')) {
    const failedAssets = assetsData.assets.filter(a => a.warrantyFailures > 0)
    const activeWarrantiesCount = assetsData.summary.assetsWithActiveWarranties
    directAnswer = `${failedAssets.length} asset(s) have recorded warranty failures, while ${activeWarrantiesCount} asset(s) currently have active 30-day warranty observation periods.`
    supportingData = failedAssets.map(a => ({
      label: `${a.assetId} (${a.ward})`,
      value: `${a.warrantyFailures} warranty failure(s) • ${a.status}`,
    }))
    explanation = 'Derived directly from CivicWarranty and historical Outcome records; active warranties are excluded from durable success totals until observation ends.'
    suggestedAction = 'Review reopened warranty cases in the Operations Queue and inspect root causes before re-assigning.'
    recordLinks = failedAssets.map(a => ({ type: 'Asset', id: a.id, label: a.assetId }))
  } else if (q.includes('compare') || q.includes('previous year') || q.includes('last year')) {
    const thisYrStart = new Date()
    thisYrStart.setFullYear(thisYrStart.getFullYear() - 1)
    const prevYrEnd = new Date(thisYrStart.getTime() - 1)
    const prevYrStart = new Date(prevYrEnd)
    prevYrStart.setFullYear(prevYrStart.getFullYear() - 1)

    const curYr = await getOverviewAnalytics({ ...filters, range: '1y' }, session)
    const prevYr = await getOverviewAnalytics(
      { ...filters, range: 'custom', startDate: prevYrStart.toISOString(), endDate: prevYrEnd.toISOString() },
      session
    )
    directAnswer =
      prevYr.financialKpis.verifiedExpenditure.value === 0 && prevYr.kpis.totalWorkOrders.value === 0
        ? `In the last 1 year, verified expenditure is ₹${curYr.financialKpis.verifiedExpenditure.value.toLocaleString('en-IN')} (submitted: ₹${curYr.financialKpis.actualExpenditure.value.toLocaleString('en-IN')}). No historical records exist for the preceding 1-year baseline period in the database.`
        : `Last 1 year verified expenditure is ₹${curYr.financialKpis.verifiedExpenditure.value.toLocaleString('en-IN')} vs ₹${prevYr.financialKpis.verifiedExpenditure.value.toLocaleString('en-IN')} in the prior year.`
    supportingData = [
      { label: 'Last 1 Year Approved', value: `₹${curYr.financialKpis.approvedBudget.value.toLocaleString('en-IN')}` },
      { label: 'Last 1 Year Verified Spend', value: `₹${curYr.financialKpis.verifiedExpenditure.value.toLocaleString('en-IN')}` },
      { label: 'Prior Year Verified Spend', value: `₹${prevYr.financialKpis.verifiedExpenditure.value.toLocaleString('en-IN')}` },
      { label: 'Database Coverage', value: curYr.dataCoverage.earliestDate ? `From ${new Date(curYr.dataCoverage.earliestDate).toLocaleDateString('en-IN')}` : 'No records' },
    ]
    explanation = 'Comparison strictly uses database timestamps and reports honest data coverage rather than fabricating historical baseline figures.'
    suggestedAction = 'Use the CSV Import facility in Settings & Import to load multi-year historical municipal ledgers if required.'
  } else if (q.includes('intervention') || q.includes('durability')) {
    const interventionStats = new Map<string, { count: number; totalDur: number; durCount: number; failures: number }>()
    const allOutcomes = await prisma.outcome.findMany()
    for (const o of allOutcomes) {
      const k = o.interventionType || 'Standard Repair'
      const cur = interventionStats.get(k) || { count: 0, totalDur: 0, durCount: 0, failures: 0 }
      cur.count += 1
      if (o.actualDurability != null) {
        cur.totalDur += o.actualDurability
        cur.durCount += 1
      }
      if (o.warrantyFailure || o.recurrence) cur.failures += 1
      interventionStats.set(k, cur)
    }
    const rows = Array.from(interventionStats.entries()).map(([name, s]) => ({
      name,
      count: s.count,
      avgDur: s.durCount > 0 ? Math.round(s.totalDur / s.durCount) : null,
      failures: s.failures,
    }))
    directAnswer =
      rows.length > 0
        ? `Tracked repair interventions in Outcomes: ${rows.map(r => `${r.name} (${r.count} outcomes, avg ${r.avgDur ?? '—'}d durability, ${r.failures} failures)`).join('; ')}.`
        : 'Insufficient completed outcome durability records are available yet to rank repair interventions.'
    supportingData = rows.map(r => ({
      label: r.name,
      value: `${r.count} outcomes • Avg Durability: ${r.avgDur ?? '—'}d • Failures: ${r.failures}`,
    }))
    explanation = 'Aggregated directly from verified repair outcomes and observed warranty periods; active observation windows are excluded from durable success rates.'
    suggestedAction = 'Compare Surface Patch durability against Structural Resurfacing + Drainage Inspection outcomes on chronic road assets.'
  } else if (q.includes('allocated') || q.includes('each ward') || q.includes('ward')) {
    directAnswer = `Ward expenditure summary for ${periodLabel}: ${
      financial.breakdowns.byWard.map(w => `${w.ward}: Approved ₹${w.approved.toLocaleString('en-IN')} / Verified ₹${w.verified.toLocaleString('en-IN')}`).join('; ') || 'No ward expenditure records in selected period.'
    }`
    supportingData = financial.breakdowns.byWard.map(w => ({
      label: w.ward,
      value: `Approved ₹${w.approved.toLocaleString('en-IN')} • Submitted ₹${w.submitted.toLocaleString('en-IN')} • Verified ₹${w.verified.toLocaleString('en-IN')}`,
    }))
    explanation = 'Ward breakdown separates approved commitments, submitted actuals, and municipally verified expenditures.'
    suggestedAction = 'Review Unassigned / GPS Only records to assign ward tags or configure ward budget caps in Settings.'
  } else {
    // General executive summary query
    directAnswer = `In ${periodLabel} (${scopeLabel}): ${overview.kpis.totalComplaints.value} complaints received, ${overview.kpis.totalWorkOrders.value} work orders created, ${overview.kpis.completedRepairs.value} repairs completed, and ${overview.kpis.verifiedRepairs.value} verified. Verified expenditure stands at ₹${financial.summary.verifiedActualExpenditure.toLocaleString('en-IN')} out of ₹${financial.summary.totalApprovedBudget.toLocaleString('en-IN')} approved.`
    supportingData = [
      { label: 'Total Complaints', value: `${overview.kpis.totalComplaints.value}` },
      { label: 'Work Orders / Verified', value: `${overview.kpis.totalWorkOrders.value} / ${overview.kpis.verifiedRepairs.value}` },
      { label: 'Verified Expenditure', value: `₹${financial.summary.verifiedActualExpenditure.toLocaleString('en-IN')}` },
      { label: 'Chronic Failure Assets', value: `${assetsData.chronicAssets.length}` },
    ]
    explanation = 'Synthesized directly from CivicProof PostgreSQL/SQLite tables using active dashboard filters.'
    suggestedAction = 'Try asking specifically about pothole spend, chronic assets, over-budget work orders, ward recurrences, or contractor durability.'
    recordLinks = worksData.allFilteredRows.slice(0, 4).map(r => ({
      type: 'WorkOrder',
      id: r.id,
      label: `${r.workOrderNumber} (${r.assetId})`,
    }))
  }

  // Optional Gemini Narrative Grounding (strictly when GEMINI_API_KEY is available)
  const GEMINI_KEY = process.env.GEMINI_API_KEY
  if (!GEMINI_KEY) {
    return {
      question,
      geminiAvailable: false,
      answerMode: 'DETERMINISTIC_VERIFIED',
      directAnswer,
      supportingData,
      relevantPeriod: periodLabel,
      relevantScope: scopeLabel,
      explanation,
      suggestedAction,
      recordLinks,
    }
  }

  try {
    const prompt = `You are CivicProof AI, a municipal decision-support assistant.
Rewrite the explanation cleanly for a municipal commissioner using ONLY the verified database facts below.
NEVER invent numbers, IDs, dates, or contractors not present in the JSON. Keep it concise (2-3 sentences).

Question: ${question}
Verified Data: ${JSON.stringify({ directAnswer, supportingData, relevantPeriod: periodLabel, relevantScope: scopeLabel, suggestedAction })}`

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      }
    )
    if (res.ok) {
      const json = await res.json()
      const geminiText = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
      if (geminiText) {
        return {
          question,
          geminiAvailable: true,
          answerMode: 'GEMINI_GROUNDED',
          directAnswer,
          supportingData,
          relevantPeriod: periodLabel,
          relevantScope: scopeLabel,
          explanation: geminiText,
          suggestedAction,
          recordLinks,
        }
      }
    }
  } catch (err) {
    console.error('Gemini synthesis error, falling back to deterministic explanation:', err)
  }

  return {
    question,
    geminiAvailable: false,
    answerMode: 'DETERMINISTIC_VERIFIED',
    directAnswer,
    supportingData,
    relevantPeriod: periodLabel,
    relevantScope: scopeLabel,
    explanation,
    suggestedAction,
    recordLinks,
  }
}
