import prisma from '@/lib/prisma'

export type ContractorRangePreset = '1m' | '6m' | '1y' | 'all' | 'custom'

export interface ContractorFilterParams {
  range: ContractorRangePreset
  startDate?: string | null
  endDate?: string | null
  search?: string | null
}

function resolveContractorWindow(params: ContractorFilterParams) {
  const now = new Date()
  let end = new Date(now)
  end.setHours(23, 59, 59, 999)
  let start = new Date(0)

  if (params.range === 'custom' && params.startDate && params.endDate) {
    const s = new Date(params.startDate)
    const e = new Date(params.endDate)
    if (!Number.isNaN(s.getTime()) && !Number.isNaN(e.getTime())) {
      start = new Date(s)
      start.setHours(0, 0, 0, 0)
      end = new Date(e)
      end.setHours(23, 59, 59, 999)
    }
  } else if (params.range === '1m') {
    start = new Date(now)
    start.setMonth(start.getMonth() - 1)
    start.setHours(0, 0, 0, 0)
  } else if (params.range === '6m') {
    start = new Date(now)
    start.setMonth(start.getMonth() - 6)
    start.setHours(0, 0, 0, 0)
  } else if (params.range === '1y') {
    start = new Date(now)
    start.setFullYear(start.getFullYear() - 1)
    start.setHours(0, 0, 0, 0)
  } else {
    // 'all'
    start = new Date(2000, 0, 1)
  }

  return { start, end, range: params.range }
}

function inRange(d: Date | string | null | undefined, start: Date, end: Date): boolean {
  if (!d) return false
  const t = new Date(d).getTime()
  return t >= start.getTime() && t <= end.getTime()
}

export async function getContractorPerformanceData(
  contractorDbId: string,
  params: ContractorFilterParams
) {
  const contractor = await prisma.contractor.findUnique({
    where: { id: contractorDbId },
  })
  if (!contractor) return null

  const win = resolveContractorWindow(params)
  const now = new Date()

  const [allWorkOrders, allOutcomes] = await Promise.all([
    prisma.workOrder.findMany({
      where: { contractorId: contractorDbId },
      include: {
        complaint: {
          include: {
            originalRecurrences: true,
            newRecurrences: true,
            feedbacks: true,
          },
        },
        asset: true,
        department: true,
        repairEvidence: { include: { receipts: true } },
        verification: true,
        warranties: true,
        outcomes: true,
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.outcome.findMany({
      where: { contractorId: contractorDbId },
      include: { asset: true, workOrder: true },
      orderBy: { createdAt: 'desc' },
    }),
  ])

  // Filter work orders by relevant event date inside window
  const workOrders = allWorkOrders.filter(w => {
    if (params.range === 'all') return true
    return (
      inRange(w.createdAt, win.start, win.end) ||
      inRange(w.completedAt || w.repairEvidence?.submittedAt, win.start, win.end) ||
      inRange(w.verification?.verifiedAt, win.start, win.end)
    )
  })

  // 1. Assigned & Completed Work Orders (counting work orders, never complaints)
  const totalAssignedWorkOrders = workOrders.length
  const completedWOs = workOrders.filter(
    w =>
      Boolean(w.repairEvidence) ||
      ['SUBMITTED', 'RESUBMITTED', 'VERIFIED', 'WARRANTY_FAILURE'].includes(w.status)
  )
  const jobsCompleted = completedWOs.length

  // 2. Verified Repairs (actual municipal APPROVE verification)
  const verifiedWOs = workOrders.filter(w => w.verification?.decision === 'APPROVE')
  const verifiedRepairs = verifiedWOs.length

  // 3. Durable Repairs & Repeat Failures (excluding active warranty observation windows!)
  let durableRepairs = 0
  let activeObservationCount = 0
  let repeatFailures = 0
  let durableSpend = 0
  let durableObservedDays = 0

  for (const w of verifiedWOs) {
    const war = w.warranties?.[0]
    const linkedRecurrence = (w.complaint?.originalRecurrences || []).some(r => r.status === 'CONFIRMED')
    const failed =
      w.status === 'WARRANTY_FAILURE' ||
      w.complaint?.status === 'REOPENED' ||
      war?.status === 'FAILED' ||
      linkedRecurrence

    if (failed) {
      repeatFailures += 1
      continue
    }

    if (war) {
      const endTs = new Date(war.endDate).getTime()
      const startTs = new Date(war.startDate).getTime()
      const isCompletedObs = war.status === 'COMPLETED' || endTs < now.getTime()
      if (isCompletedObs) {
        durableRepairs += 1
        durableSpend += w.repairEvidence?.actualCost ?? w.approvedCost ?? 0
        durableObservedDays += Math.max(1, Math.round((endTs - startTs) / 86400000))
      } else {
        activeObservationCount += 1
      }
    }
  }

  // Also include non-duplicate completed failures in workOrders not yet verified
  for (const w of workOrders) {
    if (w.verification?.decision !== 'APPROVE' && w.status === 'WARRANTY_FAILURE') {
      repeatFailures += 1
    }
  }

  // 4. On-Time Completion Rate
  const eligibleDeadlineWOs = completedWOs.filter(w => Boolean(w.deadline))
  const onTimeCount = eligibleDeadlineWOs.filter(w => {
    const doneAt = w.completedAt || w.repairEvidence?.submittedAt
    return doneAt ? new Date(doneAt).getTime() <= new Date(w.deadline!).getTime() : false
  }).length
  const onTimeCompletionRate =
    eligibleDeadlineWOs.length > 0
      ? Number(((onTimeCount / eligibleDeadlineWOs.length) * 100).toFixed(1))
      : null

  // 5. Average Cost Variance
  const varianceEligible = completedWOs.filter(
    w => w.approvedCost && w.approvedCost > 0 && w.repairEvidence?.actualCost != null
  )
  const varianceValues = varianceEligible.map(
    w => ((w.repairEvidence!.actualCost - w.approvedCost!) / w.approvedCost!) * 100
  )
  const avgCostVariancePct =
    varianceValues.length > 0
      ? Number((varianceValues.reduce((a, b) => a + b, 0) / varianceValues.length).toFixed(1))
      : null

  // 6. Evidence Compliance
  const compliantWOs = completedWOs.filter(
    w =>
      w.repairEvidence &&
      Boolean(w.repairEvidence.repairPhotoUrl) &&
      w.repairEvidence.latitude != null &&
      w.repairEvidence.receipts.length > 0
  )
  const evidenceCompliancePct =
    completedWOs.length > 0
      ? Number(((compliantWOs.length / completedWOs.length) * 100).toFixed(1))
      : null

  // 7. Actual vs Expected Durability (ONLY completed observation records, NOT active warranties)
  const periodOutcomes = allOutcomes.filter(
    o =>
      (params.range === 'all' || inRange(o.repairVerifiedAt || o.createdAt, win.start, win.end)) &&
      o.outcomeStatus !== 'PENDING' &&
      o.actualDurability !== null
  )
  const expectedAvgDurabilityObserved =
    periodOutcomes.length > 0
      ? Math.round(
          periodOutcomes.reduce((s, o) => s + (o.predictedDurability ?? contractor.expectedAvgDurability), 0) /
            periodOutcomes.length
        )
      : null
  const actualAvgDurabilityObserved =
    periodOutcomes.length > 0
      ? Math.round(periodOutcomes.reduce((s, o) => s + (o.actualDurability ?? 0), 0) / periodOutcomes.length)
      : null
  const durabilityTargetMetPct =
    periodOutcomes.length > 0
      ? Number(
          (
            (periodOutcomes.filter(
              o => (o.actualDurability ?? 0) >= (o.predictedDurability ?? contractor.expectedAvgDurability)
            ).length /
              periodOutcomes.length) *
            100
          ).toFixed(1)
        )
      : null

  // Cost per Durable Day (aligned with Municipal Financial Analytics: verified durable spend / observed durable days)
  const costPerDurableDayPeriod =
    durableObservedDays > 0 ? Math.round(durableSpend / durableObservedDays) : null

  // Monthly Trends (6 series)
  const monthMap = new Map<
    string,
    {
      monthKey: string
      label: string
      completed: number
      verified: number
      durable: number
      failures: number
      varianceSum: number
      varianceCount: number
      actualDurSum: number
      expectedDurSum: number
      durCount: number
    }
  >()

  const touchMonth = (d: Date | string) => {
    const dt = new Date(d)
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`
    if (!monthMap.has(key)) {
      monthMap.set(key, {
        monthKey: key,
        label: dt.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
        completed: 0,
        verified: 0,
        durable: 0,
        failures: 0,
        varianceSum: 0,
        varianceCount: 0,
        actualDurSum: 0,
        expectedDurSum: 0,
        durCount: 0,
      })
    }
    return monthMap.get(key)!
  }

  for (const w of completedWOs) {
    const doneAt = w.completedAt || w.repairEvidence?.submittedAt
    if (doneAt) {
      const m = touchMonth(doneAt)
      m.completed += 1
      if (w.approvedCost && w.approvedCost > 0 && w.repairEvidence?.actualCost != null) {
        m.varianceSum += ((w.repairEvidence.actualCost - w.approvedCost) / w.approvedCost) * 100
        m.varianceCount += 1
      }
    }
  }
  for (const w of verifiedWOs) {
    if (w.verification?.verifiedAt) {
      touchMonth(w.verification.verifiedAt).verified += 1
    }
    const war = w.warranties?.[0]
    const linkedRecurrence = (w.complaint?.originalRecurrences || []).find(r => r.status === 'CONFIRMED')
    if (war) {
      const endTs = new Date(war.endDate).getTime()
      if (war.status === 'FAILED' || w.status === 'WARRANTY_FAILURE' || linkedRecurrence) {
        touchMonth(linkedRecurrence?.detectedAt || war.endDate).failures += 1
      } else if (war.status === 'COMPLETED' || endTs < now.getTime()) {
        touchMonth(war.endDate).durable += 1
      }
    }
  }
  for (const o of periodOutcomes) {
    const m = touchMonth(o.repairVerifiedAt || o.createdAt)
    m.actualDurSum += o.actualDurability ?? 0
    m.expectedDurSum += o.predictedDurability ?? contractor.expectedAvgDurability
    m.durCount += 1
  }

  const trends = Array.from(monthMap.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map(m => ({
      monthKey: m.monthKey,
      label: m.label,
      completed: m.completed,
      verified: m.verified,
      durable: m.durable,
      failures: m.failures,
      avgCostVariancePct: m.varianceCount > 0 ? Number((m.varianceSum / m.varianceCount).toFixed(1)) : 0,
      actualDurability: m.durCount > 0 ? Math.round(m.actualDurSum / m.durCount) : 0,
      expectedDurability: m.durCount > 0 ? Math.round(m.expectedDurSum / m.durCount) : 0,
    }))

  // Searchable Work Order Performance History
  const q = (params.search || '').trim().toLowerCase()
  const historyRows = workOrders
    .filter(w => {
      if (!q) return true
      const hay = [
        w.workOrderNumber,
        w.complaint?.complaintNumber,
        w.complaint?.issueType,
        w.complaint?.address,
        w.asset?.assetId,
        w.asset?.location,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
    .map(w => {
      const war = w.warranties?.[0] || null
      const out = w.outcomes?.[0] || null
      const verifiedAt = w.verification?.verifiedAt || null
      const completedAt = w.completedAt || w.repairEvidence?.submittedAt || null
      const isFailure =
        w.status === 'WARRANTY_FAILURE' ||
        w.complaint?.status === 'REOPENED' ||
        war?.status === 'FAILED' ||
        (w.complaint?.originalRecurrences || []).some(r => r.status === 'CONFIRMED')

      const warrantyEnd = war ? new Date(war.endDate) : null
      const warrantyStart = war ? new Date(war.startDate) : null
      const observedDays =
        out?.actualDurability != null
          ? out.actualDurability
          : war && warrantyStart && warrantyEnd && (war.status === 'COMPLETED' || warrantyEnd.getTime() < now.getTime()) && !isFailure
          ? Math.max(1, Math.round((warrantyEnd.getTime() - warrantyStart.getTime()) / 86400000))
          : null

      const performanceOutcome = isFailure
        ? 'FAILURE'
        : war && warrantyEnd && (war.status === 'COMPLETED' || warrantyEnd.getTime() < now.getTime()) && w.verification?.decision === 'APPROVE'
        ? 'DURABLE_SUCCESS'
        : war && war.status === 'ACTIVE'
        ? 'ACTIVE_OBSERVATION'
        : w.verification?.decision === 'APPROVE'
        ? 'VERIFIED'
        : w.repairEvidence
        ? 'PENDING_VERIFICATION'
        : 'IN_PROGRESS'

      const actualCost = w.repairEvidence?.actualCost ?? null
      const approvedCost = w.approvedCost ?? null
      const costVariancePct =
        actualCost !== null && approvedCost !== null && approvedCost > 0
          ? Number((((actualCost - approvedCost) / approvedCost) * 100).toFixed(1))
          : null

      return {
        id: w.id,
        workOrderNumber: w.workOrderNumber,
        complaintNumber: w.complaint?.complaintNumber || '—',
        issueType: w.complaint?.issueType || '—',
        location: w.complaint?.address || w.asset?.location || '—',
        assetId: w.asset?.assetId || '—',
        completionDate: completedAt?.toISOString() || null,
        expectedDurabilityDays: out?.predictedDurability ?? (war ? 30 : contractor.expectedAvgDurability),
        actualDurabilityDays: observedDays,
        verificationStatus: w.verification?.decision || (w.repairEvidence ? 'PENDING' : 'NOT_SUBMITTED'),
        warrantyStatus: war
          ? isFailure
            ? 'FAILED'
            : warrantyEnd && warrantyEnd.getTime() < now.getTime()
            ? 'COMPLETED'
            : war.status
          : 'NONE',
        performanceOutcome,
        detail: {
          department: w.department?.name || '—',
          repairScope: w.repairScope || '—',
          plannedIntervention: w.plannedIntervention || '—',
          actualIntervention: w.repairEvidence?.actualInterventionDescription || '—',
          approvedCost,
          actualCost,
          costVariancePct,
          beforePhotoUrl: w.complaint?.photoUrl || null,
          afterPhotoUrl: w.repairEvidence?.repairPhotoUrl || null,
          receipts: (w.repairEvidence?.receipts || []).map(r => r.fileUrl),
          verification: w.verification
            ? {
                decision: w.verification.decision,
                reason: w.verification.reason,
                verifiedAt: verifiedAt?.toISOString() || null,
                integrityScore: w.verification.integrityScore,
                visualScore: w.verification.visualScore,
                gpsScore: w.verification.gpsScore,
                timestampScore: w.verification.timestampScore,
                evidenceScore: w.verification.evidenceScore,
                costScore: w.verification.costScore,
              }
            : null,
          warranty: war
            ? {
                id: war.id,
                startDate: war.startDate.toISOString(),
                endDate: war.endDate.toISOString(),
                status: war.status,
              }
            : null,
          recurrences: (w.complaint?.originalRecurrences || []).map(r => ({
            id: r.id,
            status: r.status,
            similarityScore: r.similarityScore,
            distanceMeters: r.distanceMeters,
            detectedAt: r.detectedAt.toISOString(),
          })),
          contributionNote: isFailure
            ? 'Recorded as a warranty/recurrence failure — negatively impacts recurrence rate and score.'
            : performanceOutcome === 'DURABLE_SUCCESS'
            ? 'Completed verification and 30-day observation cleanly — counts toward verified durable repairs.'
            : performanceOutcome === 'ACTIVE_OBSERVATION'
            ? 'Verified and currently under 30-day warranty observation — not yet counted as durable.'
            : 'Pending completion or municipal verification.',
        },
      }
    })

  // 8. Real Performance Insights (4F) — never generated from insufficient data
  const insights: Array<{ id: string; severity: 'WARNING' | 'INFO' | 'POSITIVE'; title: string; detail: string }> = []
  if (contractor.actualAvgDurability > 0 && contractor.actualAvgDurability < contractor.expectedAvgDurability) {
    insights.push({
      id: 'durability-below-target',
      severity: 'WARNING',
      title: 'Baseline repair durability is below expected target',
      detail: `Historical average durability is ${contractor.actualAvgDurability} days against an expected target of ${contractor.expectedAvgDurability} days.`,
    })
  }
  const pendingVerificationCount = completedWOs.filter(w => !w.verification).length
  if (pendingVerificationCount > 0) {
    insights.push({
      id: 'pending-verification',
      severity: 'INFO',
      title: `${pendingVerificationCount} completed job(s) awaiting municipal verification`,
      detail: 'Submitted evidence and receipts are queued for municipal officer audit.',
    })
  }
  if (evidenceCompliancePct !== null && evidenceCompliancePct < 95) {
    insights.push({
      id: 'evidence-compliance',
      severity: 'WARNING',
      title: 'Evidence submissions need improvement',
      detail: `Period evidence compliance is ${evidenceCompliancePct}% (requires repair photo, GPS coordinates, and at least one receipt).`,
    })
  }
  if (repeatFailures > 0 || contractor.repeatFailures > 0) {
    const failedAssets = Array.from(
      new Set(
        historyRows
          .filter(r => r.performanceOutcome === 'FAILURE' && r.assetId !== '—')
          .map(r => r.assetId)
      )
    )
    insights.push({
      id: 'repeat-failures',
      severity: 'WARNING',
      title: 'Repeat failures recorded on infrastructure assets',
      detail:
        failedAssets.length > 0
          ? `Warranty/recurrence failures occurred on ${failedAssets.join(', ')}.`
          : `Contractor profile records ${contractor.repeatFailures} historical repeat failure(s) across ${contractor.jobsCompleted} completed jobs.`,
    })
  }
  if (jobsCompleted < 3 && insights.length === 0) {
    insights.push({
      id: 'insufficient-period-data',
      severity: 'INFO',
      title: 'Insufficient period sample size for trend insights',
      detail: `Only ${jobsCompleted} completed work order(s) exist in this date window. Expand the date filter to All Available Records to review more history.`,
    })
  }

  // Breakdown components without unsupported weights
  const breakdownComponents = [
    {
      component: 'Work Completion',
      value: `${jobsCompleted} / ${totalAssignedWorkOrders} assigned in period`,
      baseline: `${contractor.jobsCompleted} total historical jobs`,
      explanation: 'Counts assigned work orders where repair evidence has been submitted.',
    },
    {
      component: 'On-Time Performance',
      value: onTimeCompletionRate !== null ? `${onTimeCompletionRate}% (${onTimeCount}/${eligibleDeadlineWOs.length})` : 'Insufficient data',
      baseline: contractor.avgCompletion || '—',
      explanation: 'Percentage of completed work orders submitted on or before their work-order deadline.',
    },
    {
      component: 'Repair Quality (Verification Rate)',
      value: jobsCompleted > 0 ? `${Math.round((verifiedRepairs / jobsCompleted) * 100)}% (${verifiedRepairs}/${jobsCompleted})` : 'Insufficient data',
      baseline: `Score ${contractor.performanceScore}/100`,
      explanation: 'Share of completed work orders approved by municipal audit.',
    },
    {
      component: 'Durability',
      value:
        actualAvgDurabilityObserved !== null
          ? `${actualAvgDurabilityObserved}d vs ${expectedAvgDurabilityObserved}d expected`
          : activeObservationCount > 0
          ? `Observing (${activeObservationCount} active warranty)`
          : 'Insufficient data',
      baseline: `${contractor.actualAvgDurability}d / ${contractor.expectedAvgDurability}d target`,
      explanation: 'Measured only from completed observation periods; active warranties are excluded.',
    },
    {
      component: 'Recurrence History',
      value: `${repeatFailures} failure(s) in period`,
      baseline: `${contractor.repeatFailures} historical repeat failures`,
      explanation: 'Confirmed recurrences and warranty failures linked to this contractor’s work orders.',
    },
    {
      component: 'Evidence Compliance',
      value: evidenceCompliancePct !== null ? `${evidenceCompliancePct}% (${compliantWOs.length}/${completedWOs.length})` : 'Insufficient data',
      baseline: contractor.evidenceCompliance || '—',
      explanation: 'Submissions containing repair photo, GPS coordinates, and uploaded receipts.',
    },
    {
      component: 'Cost Efficiency',
      value: avgCostVariancePct !== null ? `${avgCostVariancePct > 0 ? '+' : ''}${avgCostVariancePct}%` : 'Insufficient data',
      baseline: contractor.avgCostVariance || '—',
      explanation: 'Mean percentage difference between contractor actual cost and approved budget.',
    },
  ]

  return {
    contractor: {
      id: contractor.id,
      contractorId: contractor.contractorId,
      orgName: contractor.orgName,
      currentStatus: contractor.currentStatus,
      performanceScore: contractor.performanceScore,
      baseline: {
        jobsCompleted: contractor.jobsCompleted,
        durableRepairs: contractor.durableRepairs,
        repeatFailures: contractor.repeatFailures,
        avgCompletion: contractor.avgCompletion,
        avgCostVariance: contractor.avgCostVariance,
        evidenceCompliance: contractor.evidenceCompliance,
        expectedAvgDurability: contractor.expectedAvgDurability,
        actualAvgDurability: contractor.actualAvgDurability,
        costPerDurableDay: contractor.costPerDurableDay,
      },
    },
    kpis: {
      overallPerformanceScore: contractor.performanceScore,
      totalAssignedWorkOrders,
      jobsCompleted,
      verifiedRepairs,
      durableRepairs,
      activeObservationCount,
      repeatFailures,
      onTimeCompletionRate,
      onTimeSampleSize: eligibleDeadlineWOs.length,
      avgCostVariancePct,
      varianceSampleSize: varianceEligible.length,
      evidenceCompliancePct,
      costPerDurableDayPeriod,
      durableObservedDays,
    },
    durabilityAnalytics: {
      expectedAvgDays: expectedAvgDurabilityObserved ?? contractor.expectedAvgDurability,
      actualAvgDays: actualAvgDurabilityObserved,
      baselineExpectedDays: contractor.expectedAvgDurability,
      baselineActualDays: contractor.actualAvgDurability,
      differenceDays:
        actualAvgDurabilityObserved !== null && expectedAvgDurabilityObserved !== null
          ? actualAvgDurabilityObserved - expectedAvgDurabilityObserved
          : contractor.actualAvgDurability - contractor.expectedAvgDurability,
      pctMeetingTarget: durabilityTargetMetPct,
      observedOutcomeCount: periodOutcomes.length,
      activeObservationCount,
    },
    trends,
    breakdownComponents,
    history: historyRows,
    insights,
  }
}

export async function getContractorWarrantiesData(
  contractorDbId: string,
  filters: {
    statusFilter?: string | null
    search?: string | null
    startDate?: string | null
    endDate?: string | null
  }
) {
  const now = new Date()

  const [warranties, notifications] = await Promise.all([
    prisma.civicWarranty.findMany({
      where: { contractorId: contractorDbId },
      include: {
        complaint: {
          include: {
            feedbacks: { orderBy: { createdAt: 'desc' } },
            originalRecurrences: {
              include: { newComplaint: true },
              orderBy: { detectedAt: 'desc' },
            },
          },
        },
        workOrder: {
          include: {
            department: true,
            repairEvidence: { include: { receipts: true } },
            verification: true,
          },
        },
        asset: true,
      },
      orderBy: { startDate: 'desc' },
    }),
    prisma.notification.findMany({
      where: {
        roleTarget: 'CONTRACTOR',
        OR: [{ contractorId: contractorDbId }, { contractorId: null }],
      },
      orderBy: { createdAt: 'desc' },
      take: 40,
    }),
  ])

  const enriched = warranties.map(w => {
    const startMs = new Date(w.startDate).getTime()
    const endMs = new Date(w.endDate).getTime()
    const totalDurationDays = Math.max(1, Math.round((endMs - startMs) / 86400000))
    const daysElapsed = Math.max(0, Math.min(totalDurationDays, Math.floor((now.getTime() - startMs) / 86400000)))
    const daysRemaining = Math.max(0, Math.ceil((endMs - now.getTime()) / 86400000))
    const progressPct = Math.min(100, Math.max(0, Math.round((daysElapsed / totalDurationDays) * 100)))

    const recurrences = w.complaint?.originalRecurrences || []
    const hasConfirmedRecurrence = recurrences.some(r => r.status === 'CONFIRMED')
    const hasPossibleRecurrence = recurrences.some(r => r.status === 'POSSIBLE')
    const isFailed =
      w.status === 'FAILED' ||
      w.workOrder?.status === 'WARRANTY_FAILURE' ||
      w.complaint?.status === 'REOPENED' ||
      hasConfirmedRecurrence
    const isCompletedObservation = !isFailed && (w.status === 'COMPLETED' || endMs < now.getTime())
    const isActive = !isFailed && !isCompletedObservation
    const isExpiringSoon = isActive && daysRemaining <= 7
    const isPendingReview =
      w.reviewStatus === 'PENDING_MUNICIPAL_REVIEW' ||
      w.workOrder?.status === 'EVIDENCE_REQUIRED' ||
      w.workOrder?.status === 'RESUBMITTED' ||
      (isFailed && w.reviewStatus !== 'RESOLVED')

    const computedStatus = isFailed
      ? 'WARRANTY_FAILURE'
      : isCompletedObservation
      ? 'COMPLETED_OBSERVATION'
      : isExpiringSoon
      ? 'EXPIRING_SOON'
      : 'ACTIVE'

    return {
      id: w.id,
      warrantyCode: `WAR-${w.id.slice(-6).toUpperCase()}`,
      workOrderDbId: w.workOrderId,
      workOrderNumber: w.workOrder?.workOrderNumber || '—',
      workOrderStatus: w.workOrder?.status || '—',
      complaintDbId: w.complaintId,
      complaintNumber: w.complaint?.complaintNumber || '—',
      assetId: w.asset?.assetId || '—',
      issueType: w.complaint?.issueType || '—',
      location: w.complaint?.address || w.asset?.location || '—',
      verificationDate: w.workOrder?.verification?.verifiedAt?.toISOString() || w.startDate.toISOString(),
      startDate: w.startDate.toISOString(),
      endDate: w.endDate.toISOString(),
      totalDurationDays,
      daysElapsed,
      daysRemaining: isCompletedObservation || isFailed ? 0 : daysRemaining,
      progressPct: isCompletedObservation ? 100 : progressPct,
      dbStatus: w.status,
      computedStatus,
      isExpiringSoon,
      isPendingReview,
      hasRecurrence: recurrences.length > 0 || isFailed,
      hasConfirmedRecurrence,
      hasPossibleRecurrence,
      acknowledgedAt: w.acknowledgedAt?.toISOString() || null,
      acknowledgedBy: w.acknowledgedBy || null,
      contractorExplanation: w.contractorExplanation || null,
      explanationSubmittedAt: w.explanationSubmittedAt?.toISOString() || null,
      reviewStatus: w.reviewStatus || (isFailed ? 'PENDING_MUNICIPAL_REVIEW' : 'NONE'),
      detail: {
        complaintDescription: w.complaint?.description || '',
        beforePhotoUrl: w.complaint?.photoUrl || null,
        afterPhotoUrl: w.workOrder?.repairEvidence?.repairPhotoUrl || null,
        plannedIntervention: w.workOrder?.plannedIntervention || w.workOrder?.repairScope || 'Standard Repair',
        actualIntervention: w.workOrder?.repairEvidence?.actualInterventionDescription || null,
        approvedCost: w.workOrder?.approvedCost ?? null,
        actualCost: w.workOrder?.repairEvidence?.actualCost ?? null,
        receipts: (w.workOrder?.repairEvidence?.receipts || []).map(r => r.fileUrl),
        verification: w.workOrder?.verification
          ? {
              decision: w.workOrder.verification.decision,
              reason: w.workOrder.verification.reason,
              integrityScore: w.workOrder.verification.integrityScore,
              verifiedAt: w.workOrder.verification.verifiedAt.toISOString(),
            }
          : null,
        feedbacks: (w.complaint?.feedbacks || []).map(fb => ({
          id: fb.id,
          feedbackType: fb.feedbackType,
          description: fb.description,
          photoUrl: fb.photoUrl,
          createdAt: fb.createdAt.toISOString(),
        })),
        recurrences: recurrences.map(r => ({
          id: r.id,
          status: r.status,
          similarityScore: r.similarityScore,
          distanceMeters: r.distanceMeters,
          issueMatch: r.issueMatch,
          warrantyActive: r.warrantyActive,
          detectedAt: r.detectedAt.toISOString(),
          newComplaintNumber: r.newComplaint?.complaintNumber || '—',
          newComplaintPhotoUrl: r.newComplaint?.photoUrl || null,
          newComplaintAddress: r.newComplaint?.address || null,
        })),
      },
    }
  })

  // Summary KPIs across ALL warranties of this contractor
  const summary = {
    totalWarranties: enriched.length,
    activeWarranties: enriched.filter(w => w.computedStatus === 'ACTIVE' || w.computedStatus === 'EXPIRING_SOON').length,
    expiringSoon: enriched.filter(w => w.isExpiringSoon).length,
    completedObservations: enriched.filter(w => w.computedStatus === 'COMPLETED_OBSERVATION').length,
    warrantyFailures: enriched.filter(w => w.computedStatus === 'WARRANTY_FAILURE').length,
    pendingReview: enriched.filter(w => w.isPendingReview).length,
  }

  // Apply status, search & date filters
  const q = (filters.search || '').trim().toLowerCase()
  const statusFilter = (filters.statusFilter || 'ALL').toUpperCase()
  const startBound = filters.startDate ? new Date(filters.startDate) : null
  const endBound = filters.endDate ? new Date(filters.endDate) : null
  if (startBound && !Number.isNaN(startBound.getTime())) startBound.setHours(0, 0, 0, 0)
  if (endBound && !Number.isNaN(endBound.getTime())) endBound.setHours(23, 59, 59, 999)

  const filtered = enriched.filter(w => {
    if (statusFilter === 'ACTIVE' && w.computedStatus !== 'ACTIVE' && w.computedStatus !== 'EXPIRING_SOON') return false
    if (statusFilter === 'EXPIRING_SOON' && !w.isExpiringSoon) return false
    if (statusFilter === 'COMPLETED' && w.computedStatus !== 'COMPLETED_OBSERVATION') return false
    if (statusFilter === 'RECURRENCE' && !w.hasRecurrence) return false
    if (statusFilter === 'FAILED' && w.computedStatus !== 'WARRANTY_FAILURE') return false
    if (statusFilter === 'PENDING_REVIEW' && !w.isPendingReview) return false

    if (startBound && !Number.isNaN(startBound.getTime()) && new Date(w.startDate).getTime() < startBound.getTime()) return false
    if (endBound && !Number.isNaN(endBound.getTime()) && new Date(w.startDate).getTime() > endBound.getTime()) return false

    if (q) {
      const hay = [w.warrantyCode, w.workOrderNumber, w.complaintNumber, w.assetId, w.location, w.issueType]
        .join(' ')
        .toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  // Combine persisted contractor notifications + live expiring-soon alerts
  const liveNotifications = [
    ...notifications.map(n => ({
      id: n.id,
      type: n.type || 'NOTICE',
      message: n.message,
      read: n.read,
      warrantyId: n.warrantyId || enriched.find(w => w.workOrderDbId === n.workOrderId)?.id || null,
      workOrderId: n.workOrderId,
      createdAt: n.createdAt.toISOString(),
      persisted: true,
    })),
    ...enriched
      .filter(w => w.isExpiringSoon)
      .map(w => ({
        id: `exp-${w.id}`,
        type: 'WARRANTY_EXPIRING',
        message: `Warranty ${w.warrantyCode} (${w.workOrderNumber}) expires in ${w.daysRemaining} day(s).`,
        read: false,
        warrantyId: w.id,
        workOrderId: w.workOrderDbId,
        createdAt: w.endDate,
        persisted: false,
      })),
  ]

  return {
    summary,
    warranties: filtered,
    notifications: liveNotifications,
  }
}
