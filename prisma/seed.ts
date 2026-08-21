import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding data...')

  // 1. Users
  const citizen = await prisma.user.upsert({
    where: { email: 'sanika@example.com' },
    update: {},
    create: {
      role: 'CITIZEN',
      name: 'Sanika Jadhav',
      email: 'sanika@example.com',
      phone: '1234567890'
    },
  })

  await prisma.user.upsert({
    where: { email: 'muni001@civicproof.gov' },
    update: {},
    create: {
      role: 'MUNICIPALITY',
      name: 'Municipal Officer',
      email: 'muni001@civicproof.gov',
    },
  })

  // 2. Departments
  const roadDept = await prisma.department.create({
    data: { name: 'Road Maintenance', description: 'Handles potholes and road surface issues' }
  })
  const waterDept = await prisma.department.create({
    data: { name: 'Water & Drainage', description: 'Handles drainage and sewage issues' }
  })
  const electricalDept = await prisma.department.create({
    data: { name: 'Electrical Works', description: 'Handles streetlights and wiring' }
  })
  const sanitationDept = await prisma.department.create({
    data: { name: 'Sanitation', description: 'Handles garbage collection and disposal' }
  })

  // 3. Contractors
  const contractor = await prisma.contractor.upsert({
    where: { contractorId: 'CONT001' },
    update: {},
    create: {
      orgName: 'ABC Infrastructure Pvt. Ltd.',
      contractorId: 'CONT001',
      performanceScore: 78,
      jobsCompleted: 142,
      durableRepairs: 110,
      repeatFailures: 12,
      avgCompletion: '3.4 days',
      avgCostVariance: '-2.1%',
      evidenceCompliance: '98%',
      currentStatus: 'WATCH',
      expectedAvgDurability: 45,
      actualAvgDurability: 38,
      costPerDurableDay: 1142,
    },
  })

  const cont2 = await prisma.contractor.upsert({
    where: { contractorId: 'CONT002' },
    update: {},
    create: {
      orgName: 'Shree Constructions & Civils',
      contractorId: 'CONT002',
      performanceScore: 94,
      jobsCompleted: 318,
      durableRepairs: 305,
      repeatFailures: 3,
      avgCompletion: '2.1 days',
      avgCostVariance: '-4.3%',
      evidenceCompliance: '100%',
      currentStatus: 'GOOD',
      expectedAvgDurability: 45,
      actualAvgDurability: 53,
      costPerDurableDay: 500,
    },
  })

  await prisma.contractor.upsert({
    where: { contractorId: 'CONT003' },
    update: {},
    create: {
      orgName: 'Metro Road Works Ltd.',
      contractorId: 'CONT003',
      performanceScore: 85,
      jobsCompleted: 204,
      durableRepairs: 180,
      repeatFailures: 8,
      avgCompletion: '4.2 days',
      avgCostVariance: '+1.8%',
      evidenceCompliance: '96%',
      currentStatus: 'GOOD',
      expectedAvgDurability: 45,
      actualAvgDurability: 48,
      costPerDurableDay: 875,
    },
  })

  await prisma.contractor.upsert({
    where: { contractorId: 'CONT004' },
    update: {},
    create: {
      orgName: 'Ganesh Urban Infra',
      contractorId: 'CONT004',
      performanceScore: 61,
      jobsCompleted: 89,
      durableRepairs: 54,
      repeatFailures: 22,
      avgCompletion: '6.7 days',
      avgCostVariance: '+9.4%',
      evidenceCompliance: '78%',
      currentStatus: 'WATCH',
      expectedAvgDurability: 45,
      actualAvgDurability: 19,
      costPerDurableDay: 2210,
    },
  })

  await prisma.contractor.upsert({
    where: { contractorId: 'CONT005' },
    update: {},
    create: {
      orgName: 'Bharat Civil Solutions',
      contractorId: 'CONT005',
      performanceScore: 91,
      jobsCompleted: 267,
      durableRepairs: 251,
      repeatFailures: 5,
      avgCompletion: '2.8 days',
      avgCostVariance: '-1.5%',
      evidenceCompliance: '99%',
      currentStatus: 'GOOD',
      expectedAvgDurability: 45,
      actualAvgDurability: 62,
      costPerDurableDay: 403,
    },
  })

  await prisma.contractor.upsert({
    where: { contractorId: 'CONT006' },
    update: {},
    create: {
      orgName: 'NovaBuild Engineering',
      contractorId: 'CONT006',
      performanceScore: 72,
      jobsCompleted: 115,
      durableRepairs: 88,
      repeatFailures: 16,
      avgCompletion: '5.1 days',
      avgCostVariance: '+3.7%',
      evidenceCompliance: '89%',
      currentStatus: 'WATCH',
      expectedAvgDurability: 45,
      actualAvgDurability: 28,
      costPerDurableDay: 1786,
    },
  })

  // 4. Assets — with full intelligence data
  const roadAsset = await prisma.asset.upsert({
    where: { assetId: 'ROAD-W12-0042' },
    update: {},
    create: {
      assetId: 'ROAD-W12-0042',
      type: 'Road',
      location: 'Main Road, Ward 12',
      latitude: 19.0760,
      longitude: 72.8777,
      ward: 'Ward 12',
      issueCategory: 'Pothole / Road Damage',
      totalSpend: 124000,
      historyCount: 3,
      failureCount: 2,
      avgDurabilityDays: 21,
      status: 'CHRONIC_FAILURE',
      lastRepairDate: new Date(Date.now() - 18 * 24 * 60 * 60 * 1000), // 18 days ago
    }
  })

  const drainAsset = await prisma.asset.upsert({
    where: { assetId: 'DRAIN-W12-0105' },
    update: {},
    create: {
      assetId: 'DRAIN-W12-0105',
      type: 'Drainage',
      location: 'Ward 12, Near Main Road',
      latitude: 19.0762,
      longitude: 72.8779,
      ward: 'Ward 12',
      issueCategory: 'Drainage / Waterlogging',
      totalSpend: 15000,
      historyCount: 1,
      failureCount: 0,
      avgDurabilityDays: 90,
      status: 'NORMAL',
    }
  })

  const streetlightAsset = await prisma.asset.upsert({
    where: { assetId: 'LGT-W12-008' },
    update: {},
    create: {
      assetId: 'LGT-W12-008',
      type: 'Streetlight',
      location: 'Ward 12, Cross Road',
      ward: 'Ward 12',
      issueCategory: 'Street Lighting',
      totalSpend: 5000,
      historyCount: 2,
      failureCount: 0,
      avgDurabilityDays: 180,
      status: 'NORMAL',
    }
  })

  const sanitationAsset = await prisma.asset.upsert({
    where: { assetId: 'GARB-W9-002' },
    update: {},
    create: {
      assetId: 'GARB-W9-002',
      type: 'Garbage Collection Point',
      location: 'Ward 9, Market Area',
      ward: 'Ward 9',
      issueCategory: 'Solid Waste Management',
      totalSpend: 12000,
      historyCount: 5,
      failureCount: 1,
      avgDurabilityDays: 45,
      status: 'WATCH',
    }
  })

  // New assets for intelligence demo
  const road2Asset = await prisma.asset.upsert({
    where: { assetId: 'ROAD-W7-0019' },
    update: {},
    create: {
      assetId: 'ROAD-W7-0019',
      type: 'Road',
      location: 'Station Road, Ward 7',
      ward: 'Ward 7',
      issueCategory: 'Pothole / Road Damage',
      totalSpend: 210000,
      historyCount: 5,
      failureCount: 4,
      avgDurabilityDays: 17,
      status: 'CHRONIC_FAILURE',
      lastRepairDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    }
  })

  const bridgeAsset = await prisma.asset.upsert({
    where: { assetId: 'BRDG-W3-001' },
    update: {},
    create: {
      assetId: 'BRDG-W3-001',
      type: 'Bridge / Culvert',
      location: 'River Crossing, Ward 3',
      ward: 'Ward 3',
      issueCategory: 'Structural / Bridge',
      totalSpend: 450000,
      historyCount: 2,
      failureCount: 0,
      avgDurabilityDays: 120,
      status: 'NORMAL',
    }
  })

  // 5. Complaints
  // CP-4716 - REPORTED (the main demo complaint)
  const comp4716 = await prisma.complaint.upsert({
    where: { complaintNumber: 'CP-4716' },
    update: {},
    create: {
      complaintNumber: 'CP-4716',
      citizenId: citizen.id,
      issueType: 'Pothole',
      description: 'Large pothole near the main gate causing difficulty for two-wheelers. Gets worse after rain.',
      address: 'Main Road, Ward 12',
      latitude: 19.0760,
      longitude: 72.8777,
      status: 'REPORTED',
      assetId: roadAsset.id
    }
  })

  // CP-6395 - REOPENED (warranty failure demo)
  const comp6395 = await prisma.complaint.upsert({
    where: { complaintNumber: 'CP-6395' },
    update: {},
    create: {
      complaintNumber: 'CP-6395',
      citizenId: citizen.id,
      issueType: 'Pothole',
      description: 'The pothole patched last month has reopened after the rain.',
      address: 'Main Road, Ward 12',
      latitude: 19.0760,
      longitude: 72.8777,
      status: 'REOPENED',
      riskScore: 85,
      riskLevel: 'High',
      riskExplanation: 'Recurring issue on primary transit route. High risk of accidents.',
      assetId: roadAsset.id
    }
  })

  // CP-4527 - WORK_ORDER_CREATED (drainage)
  const comp4527 = await prisma.complaint.upsert({
    where: { complaintNumber: 'CP-4527' },
    update: {},
    create: {
      complaintNumber: 'CP-4527',
      citizenId: citizen.id,
      issueType: 'Drainage',
      description: 'Blocked drain causing waterlogging on the street.',
      address: 'Ward 12, Near Main Road',
      status: 'WORK_ORDER_CREATED',
      riskScore: 65,
      riskLevel: 'Medium',
      riskExplanation: 'Waterlogging may cause mosquito breeding and minor traffic delays.',
      assetId: drainAsset.id
    }
  })

  await prisma.workOrder.upsert({
    where: { workOrderNumber: 'WO-7150' },
    update: {},
    create: {
      workOrderNumber: 'WO-7150',
      complaintId: comp4527.id,
      assetId: drainAsset.id,
      departmentId: waterDept.id,
      contractorId: contractor.id,
      approvedCost: 12000,
      deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      repairScope: 'Clear blockage and repair broken drain cover',
      plannedIntervention: 'Standard Drain Clearance',
      status: 'ASSIGNED'
    }
  })

  // CP-1025 - RESOLVED (streetlight)
  await prisma.complaint.upsert({
    where: { complaintNumber: 'CP-1025' },
    update: {},
    create: {
      complaintNumber: 'CP-1025',
      citizenId: citizen.id,
      issueType: 'Streetlight',
      description: 'Streetlight has been flickering and is now completely off.',
      address: 'Ward 12',
      status: 'PROVISIONALLY_RESOLVED',
      riskScore: 40,
      riskLevel: 'Low',
      riskExplanation: 'Dark area may cause inconvenience, but low traffic street.',
      assetId: streetlightAsset.id
    }
  })

  // CP-1026 - ASSIGNED (garbage)
  await prisma.complaint.upsert({
    where: { complaintNumber: 'CP-1026' },
    update: {},
    create: {
      complaintNumber: 'CP-1026',
      citizenId: citizen.id,
      issueType: 'Garbage',
      description: 'Garbage has not been collected for 3 days. Overflowing bin.',
      address: 'Ward 9',
      status: 'ASSIGNED',
      riskScore: 35,
      riskLevel: 'Low',
      riskExplanation: 'Sanitation hazard if left longer.',
      assetId: sanitationAsset.id
    }
  })

  // 6. Historical Outcomes for ROAD-W12-0042 (demo intelligence data)
  const pastOutcome1 = await prisma.outcome.create({
    data: {
      assetId: roadAsset.id,
      interventionType: 'Surface Patch',
      approvedCost: 35000,
      actualCost: 33500,
      predictedDurability: 45,
      actualDurability: 24,
      warrantyFailure: true,
      recurrence: true,
      outcomeStatus: 'FAILURE',
      durabilityStatus: 'BELOW_EXPECTATION',
      repairVerifiedAt: new Date(Date.now() - 72 * 24 * 60 * 60 * 1000),
      recurrenceAt: new Date(Date.now() - 48 * 24 * 60 * 60 * 1000),
      createdAt: new Date(Date.now() - 72 * 24 * 60 * 60 * 1000),
    }
  })

  const pastOutcome2 = await prisma.outcome.create({
    data: {
      assetId: roadAsset.id,
      interventionType: 'Surface Patch',
      approvedCost: 42000,
      actualCost: 41200,
      predictedDurability: 45,
      actualDurability: 19,
      warrantyFailure: true,
      recurrence: true,
      outcomeStatus: 'FAILURE',
      durabilityStatus: 'BELOW_EXPECTATION',
      repairVerifiedAt: new Date(Date.now() - 44 * 24 * 60 * 60 * 1000),
      recurrenceAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
      createdAt: new Date(Date.now() - 44 * 24 * 60 * 60 * 1000),
    }
  })

  const pastOutcome3 = await prisma.outcome.create({
    data: {
      assetId: roadAsset.id,
      interventionType: 'Surface Patch',
      approvedCost: 47000,
      actualCost: 50300,
      predictedDurability: 45,
      actualDurability: 18,
      warrantyFailure: true,
      recurrence: true,
      outcomeStatus: 'FAILURE',
      durabilityStatus: 'BELOW_EXPECTATION',
      repairVerifiedAt: new Date(Date.now() - 22 * 24 * 60 * 60 * 1000),
      recurrenceAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      createdAt: new Date(Date.now() - 22 * 24 * 60 * 60 * 1000),
    }
  })

  // Generate a recommendation for CP-4716
  await prisma.repairRecommendation.upsert({
    where: { complaintId: comp4716.id },
    update: {},
    create: {
      complaintId: comp4716.id,
      assetId: roadAsset.id,
      recommendedIntervention: 'Drainage Inspection + Structural Resurfacing',
      reason: 'Surface patching has failed 3 consecutive times at this asset. Historical evidence suggests waterlogging caused by nearby drainage issues may be a contributing factor. Repeated surface repairs without addressing the underlying cause have resulted in consistently low durability (avg 21 days vs expected 45 days). A drainage inspection and structural resurfacing is recommended before another surface patch is commissioned.',
      historicalPattern: '3 previous Surface Patch repairs — Average durability: 21 days — 2 warranty failures',
      confidence: 78,
      supportingSignals: JSON.stringify([
        '5 drainage complaints within 100m',
        'High-traffic primary road',
        'Repeated waterlogging reports in Ward 12',
        '3 consecutive patch repairs failed within 30 days',
        'Average durability 21 days vs expected 45 days'
      ]),
    }
  })

  console.log('Seeding complete.')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
