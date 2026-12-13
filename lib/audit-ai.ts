import crypto from 'crypto'
import { readFile } from 'fs/promises'
import { existsSync } from 'fs'
import { join, normalize } from 'path'
import sharp from 'sharp'

export interface ImageForensics {
  exists: boolean
  fileSizeBytes: number
  sha256: string | null
  width: number | null
  height: number | null
  format: string | null
  sharpnessScore: number // 0-100
  brightnessMean: number // 0-255
  contrastStdDev: number
  qualityLabel: 'High Quality' | 'Acceptable' | 'Low Resolution' | 'Poor / Blurry' | 'Missing'
  lumaGrid32: Uint8Array | null // 32x32 greyscale
  rgbGrid16: Uint8Array | null // 16x16x3 rgb
  mimeType: string
  buffer: Buffer | null
}

export interface AuditAnalysisResult {
  workOrderId: string
  analyzedAt: string
  analysisMode: 'GEMINI_VISION_PLUS_FORENSICS' | 'FORENSIC_IMAGE_AND_DATA_ANALYSIS'
  geminiAvailable: boolean
  recommendation: 'APPROVE_RECOMMENDED' | 'MANUAL_REVIEW_RECOMMENDED' | 'REOPEN_RECOMMENDED'
  recommendationBanner: string
  isExactDuplicateImage: boolean
  isVisuallyUnchanged: boolean
  metrics: {
    gpsMatchLabel: string
    gpsDistanceMeters: number | null
    gpsStatus: 'VERIFIED' | 'NEARBY' | 'MISMATCH' | 'MISSING'
    timestampLabel: string
    timestampStatus: 'CONSISTENT' | 'LATE' | 'ANOMALY'
    imageQualityLabel: string
    similarityPercent: number | null
    similarityLabel: string
    visualChangeStatus: 'REPAIRED_CHANGE_DETECTED' | 'IDENTICAL_DUPLICATE' | 'MINIMAL_CHANGE' | 'DIFFERENT_SCENE' | 'NO_BEFORE_PHOTO' | 'MISSING_AFTER_PHOTO'
  }
  interventionMatch: {
    status: 'MATCH' | 'PARTIAL_MATCH' | 'MISMATCH' | 'UNAVAILABLE'
    scoreOutOf10: number
    planned: string | null
    actual: string | null
    note: string
  }
  scores: {
    visual: number
    gps: number
    timestamp: number
    evidence: number
    cost: number
    interventionMatch: number
    integrity: number
  }
  aiSummary: string
  findings: Array<{ severity: 'CRITICAL' | 'WARNING' | 'OK'; label: string }>
}

export function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function resolvePublicFilePath(urlOrPath?: string | null): string | null {
  if (!urlOrPath) return null
  const trimmed = urlOrPath.trim()
  if (!trimmed || trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:')) {
    return null
  }
  const rel = trimmed.replace(/^\/+/, '')
  const full = normalize(join(process.cwd(), 'public', rel))
  const publicRoot = normalize(join(process.cwd(), 'public'))
  if (!full.startsWith(publicRoot)) return null
  return existsSync(full) ? full : null
}

function guessMimeType(pathOrUrl: string): string {
  const lower = pathOrUrl.toLowerCase()
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.webp')) return 'image/webp'
  return 'image/jpeg'
}

export async function inspectImageFile(urlOrPath?: string | null): Promise<ImageForensics> {
  const empty: ImageForensics = {
    exists: false,
    fileSizeBytes: 0,
    sha256: null,
    width: null,
    height: null,
    format: null,
    sharpnessScore: 0,
    brightnessMean: 0,
    contrastStdDev: 0,
    qualityLabel: 'Missing',
    lumaGrid32: null,
    rgbGrid16: null,
    mimeType: 'image/jpeg',
    buffer: null,
  }

  if (!urlOrPath) return empty

  let buffer: Buffer | null = null
  let mimeType = guessMimeType(urlOrPath)

  if (urlOrPath.startsWith('data:image/')) {
    const match = urlOrPath.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/)
    if (match) {
      mimeType = match[1]
      buffer = Buffer.from(match[2], 'base64')
    }
  } else {
    const diskPath = resolvePublicFilePath(urlOrPath)
    if (diskPath) {
      buffer = await readFile(diskPath)
    }
  }

  if (!buffer || buffer.length === 0) return empty

  try {
    const sha256 = crypto.createHash('sha256').update(buffer).digest('hex')
    const image = sharp(buffer)
    const [meta, stats, lumaRes, rgbRes, edgeRes] = await Promise.all([
      image.metadata(),
      image.stats(),
      sharp(buffer).resize(32, 32, { fit: 'fill' }).greyscale().raw().toBuffer(),
      sharp(buffer).resize(16, 16, { fit: 'fill' }).removeAlpha().raw().toBuffer(),
      sharp(buffer)
        .resize(128, 128, { fit: 'inside' })
        .greyscale()
        .convolve({ width: 3, height: 3, kernel: [0, -1, 0, -1, 4, -1, 0, -1, 0] })
        .stats(),
    ])

    const width = meta.width || 0
    const height = meta.height || 0
    const brightnessMean = stats.channels[0]?.mean ?? 128
    const contrastStdDev = stats.channels[0]?.stdev ?? 40
    const laplacianStdev = edgeRes.channels[0]?.stdev ?? 15
    const sharpnessScore = Math.min(100, Math.max(5, Math.round((laplacianStdev / 32) * 100)))

    let qualityLabel: ImageForensics['qualityLabel'] = 'Acceptable'
    if (width < 320 || height < 240) {
      qualityLabel = 'Low Resolution'
    } else if (sharpnessScore < 20 || brightnessMean < 25 || brightnessMean > 240 || contrastStdDev < 12) {
      qualityLabel = 'Poor / Blurry'
    } else if (width >= 900 && height >= 700 && sharpnessScore >= 45 && contrastStdDev >= 25) {
      qualityLabel = 'High Quality'
    }

    return {
      exists: true,
      fileSizeBytes: buffer.length,
      sha256,
      width,
      height,
      format: meta.format || null,
      sharpnessScore,
      brightnessMean: Math.round(brightnessMean),
      contrastStdDev: Math.round(contrastStdDev),
      qualityLabel,
      lumaGrid32: new Uint8Array(lumaRes),
      rgbGrid16: new Uint8Array(rgbRes),
      mimeType,
      buffer,
    }
  } catch (err) {
    console.error('Image forensic inspection error:', err)
    return empty
  }
}

export function computePerceptualSimilarity(a: ImageForensics, b: ImageForensics): {
  similarityPercent: number
  centerChangePercent: number
  colorSimilarityPercent: number
} {
  if (!a.lumaGrid32 || !b.lumaGrid32) {
    return { similarityPercent: 0, centerChangePercent: 100, colorSimilarityPercent: 0 }
  }

  // Cosine / normalized MAD similarity on 32x32 luminance
  let madSum = 0
  let centerMadSum = 0
  let centerCount = 0
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const idx = y * 32 + x
      const diff = Math.abs(a.lumaGrid32[idx] - b.lumaGrid32[idx])
      madSum += diff
      if (x >= 8 && x < 24 && y >= 8 && y < 24) {
        centerMadSum += diff
        centerCount++
      }
    }
  }
  const lumaSim = Math.max(0, Math.min(100, (1 - madSum / (1024 * 255)) * 100))
  const centerChangePercent = Math.max(0, Math.min(100, (centerMadSum / (Math.max(1, centerCount) * 255)) * 100))

  // RGB color distribution similarity on 16x16x3
  let colorSim = lumaSim
  if (a.rgbGrid16 && b.rgbGrid16 && a.rgbGrid16.length === b.rgbGrid16.length) {
    let rgbDiff = 0
    for (let i = 0; i < a.rgbGrid16.length; i++) {
      rgbDiff += Math.abs(a.rgbGrid16[i] - b.rgbGrid16[i])
    }
    colorSim = Math.max(0, Math.min(100, (1 - rgbDiff / (a.rgbGrid16.length * 255)) * 100))
  }

  const combined = Math.round((lumaSim * 0.6 + colorSim * 0.4) * 10) / 10
  return {
    similarityPercent: Math.round(combined),
    centerChangePercent: Math.round(centerChangePercent),
    colorSimilarityPercent: Math.round(colorSim),
  }
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'before', 'after', 'deadline', 'work', 'done', 'completed', 'repair',
  'issue', 'area', 'site', 'as', 'approved', 'standard', 'please', 'near', 'road', 'on', 'in', 'to',
])

function extractMeaningfulTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length >= 3 && !STOPWORDS.has(t))
}

function evaluateInterventionMatch(planned?: string | null, actual?: string | null) {
  if (!planned && !actual) {
    return {
      status: 'UNAVAILABLE' as const,
      scoreOutOf10: 6,
      planned: null,
      actual: null,
      note: 'No planned or actual intervention description recorded.',
    }
  }
  if (!planned || !actual) {
    return {
      status: 'MISMATCH' as const,
      scoreOutOf10: 4,
      planned: planned || null,
      actual: actual || null,
      note: !actual
        ? 'Contractor did not describe the actual intervention performed.'
        : 'No planned intervention baseline recorded to compare against.',
    }
  }

  const pTokens = extractMeaningfulTokens(planned)
  const aTokens = extractMeaningfulTokens(actual)

  if (aTokens.length === 0) {
    return {
      status: 'MISMATCH' as const,
      scoreOutOf10: 2,
      planned,
      actual,
      note: `Submitted work ("${actual}") is too vague and does not mention specific repair actions.`,
    }
  }

  if (pTokens.length === 0) {
    // Planned text only had generic words like "repair before deadline"
    return {
      status: aTokens.length >= 2 ? ('PARTIAL_MATCH' as const) : ('MISMATCH' as const),
      scoreOutOf10: aTokens.length >= 2 ? 7 : 3,
      planned,
      actual,
      note: `Planned scope "${planned}" lacks technical keywords; contractor noted "${actual}". Manual review advised.`,
    }
  }

  const overlap = pTokens.filter(t => aTokens.some(a => a.includes(t) || t.includes(a)))
  const ratio = overlap.length / pTokens.length
  if (ratio >= 0.5) {
    return {
      status: 'MATCH' as const,
      scoreOutOf10: ratio >= 0.8 ? 10 : 9,
      planned,
      actual,
      note: `Intervention matches approved scope (${overlap.join(', ')}).`,
    }
  }
  if (overlap.length >= 1) {
    return {
      status: 'PARTIAL_MATCH' as const,
      scoreOutOf10: 6,
      planned,
      actual,
      note: `Partial scope overlap (${overlap.join(', ')}) — verify full scope completion.`,
    }
  }
  return {
    status: 'MISMATCH' as const,
    scoreOutOf10: 3,
    planned,
    actual,
    note: `Submitted work ("${actual}") does not match approved intervention ("${planned}").`,
  }
}

async function runGeminiMultimodalAudit(params: {
  before: ImageForensics
  after: ImageForensics
  issueType: string
  description: string
  plannedIntervention: string | null
  actualIntervention: string | null
  isExactDuplicate: boolean
  similarityPercent: number | null
}): Promise<{ summary: string; visual_repair_verified: boolean; visual_score: number } | null> {
  const key = process.env.GEMINI_API_KEY
  if (!key || !params.after.buffer) return null

  try {
    const parts: any[] = [
      {
        text: `You are a strict municipal infrastructure audit AI inspecting Before and After repair evidence photos.
Issue Type: ${params.issueType}
Citizen Description: ${params.description}
Planned Intervention: ${params.plannedIntervention || 'Standard Repair'}
Contractor Claimed Work: ${params.actualIntervention || 'Not specified'}
Forensic Duplicate Check: exactDuplicate=${params.isExactDuplicate}, pixelSimilarity=${params.similarityPercent ?? 'unknown'}%

Compare the BEFORE image (first, if provided) and AFTER image (second).
Determine whether real physical repair work is visible in the AFTER photo, or whether it is the same/unchanged damage or unrelated image.
Respond STRICTLY as JSON:
{
  "visual_repair_verified": boolean,
  "visual_score": integer 0-100,
  "summary": "concise 2-sentence forensic observation citing visual differences or lack thereof"
}`,
      },
    ]

    if (params.before.buffer) {
      parts.push({
        inlineData: {
          mimeType: params.before.mimeType,
          data: params.before.buffer.toString('base64'),
        },
      })
    }
    parts.push({
      inlineData: {
        mimeType: params.after.mimeType,
        data: params.after.buffer.toString('base64'),
      },
    })

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts }] }),
      }
    )
    if (!res.ok) return null
    const json = await res.json()
    const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text || ''
    const cleaned = raw.replace(/```json/g, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(cleaned)
    return {
      visual_repair_verified: Boolean(parsed.visual_repair_verified),
      visual_score: Math.min(100, Math.max(0, Number(parsed.visual_score) || 50)),
      summary: String(parsed.summary || '').trim(),
    }
  } catch (e) {
    console.error('Gemini multimodal audit error:', e)
    return null
  }
}

export async function analyzeWorkOrderAudit(workOrder: {
  id: string
  workOrderNumber: string
  createdAt: Date
  deadline: Date | null
  approvedCost: number | null
  plannedIntervention: string | null
  repairScope: string | null
  complaint: {
    issueType: string
    description: string
    photoUrl: string | null
    latitude: number | null
    longitude: number | null
    createdAt: Date
  }
  repairEvidence: {
    actualCost: number
    repairPhotoUrl: string
    latitude: number | null
    longitude: number | null
    completionNote: string | null
    actualInterventionDescription: string | null
    submittedAt: Date
    materialCost: number | null
    labourCost: number | null
    equipmentCost: number | null
    transportationCost: number | null
    otherExpenses: number | null
    receipts: Array<{ id: string; fileUrl: string }>
  } | null
}): Promise<AuditAnalysisResult> {
  const findings: AuditAnalysisResult['findings'] = []
  const ev = workOrder.repairEvidence
  const comp = workOrder.complaint

  // 1. Visual Forensics
  const [beforeImg, afterImg] = await Promise.all([
    inspectImageFile(comp.photoUrl),
    inspectImageFile(ev?.repairPhotoUrl),
  ])

  let isExactDuplicateImage = false
  let isVisuallyUnchanged = false
  let similarityPercent: number | null = null
  let similarityLabel = 'N/A'
  let visualScore = 0
  let visualChangeStatus: AuditAnalysisResult['metrics']['visualChangeStatus'] = 'MISSING_AFTER_PHOTO'

  if (!afterImg.exists) {
    visualScore = 0
    visualChangeStatus = 'MISSING_AFTER_PHOTO'
    similarityLabel = 'No after photo'
    findings.push({ severity: 'CRITICAL', label: 'Contractor repair photo is missing or unreadable on disk.' })
  } else if (!beforeImg.exists) {
    visualChangeStatus = 'NO_BEFORE_PHOTO'
    similarityLabel = 'No before photo to compare'
    visualScore = afterImg.qualityLabel === 'Poor / Blurry' ? 42 : afterImg.qualityLabel === 'Low Resolution' ? 52 : 62
    findings.push({ severity: 'WARNING', label: 'No citizen before-photo available; visual before/after comparison limited.' })
  } else {
    isExactDuplicateImage = Boolean(beforeImg.sha256 && afterImg.sha256 && beforeImg.sha256 === afterImg.sha256)
    const sim = computePerceptualSimilarity(beforeImg, afterImg)
    similarityPercent = isExactDuplicateImage ? 100 : sim.similarityPercent

    if (isExactDuplicateImage || similarityPercent >= 95) {
      isVisuallyUnchanged = true
      visualChangeStatus = 'IDENTICAL_DUPLICATE'
      visualScore = isExactDuplicateImage ? 5 : 14
      similarityLabel = isExactDuplicateImage
        ? '100% EXACT DUPLICATE FILE'
        : `${similarityPercent}% identical (unchanged scene)`
      findings.push({
        severity: 'CRITICAL',
        label: isExactDuplicateImage
          ? 'Contractor uploaded the EXACT SAME image file (matching SHA-256 hash) as the citizen complaint.'
          : `After photo is ${similarityPercent}% perceptually identical to Before photo (center change only ${sim.centerChangePercent}%) — repair appears unperformed.`,
      })
    } else if (similarityPercent >= 84 && sim.centerChangePercent < 10) {
      isVisuallyUnchanged = true
      visualChangeStatus = 'MINIMAL_CHANGE'
      visualScore = 38
      similarityLabel = `${similarityPercent}% match (minimal surface change)`
      findings.push({
        severity: 'WARNING',
        label: `Very high visual similarity (${similarityPercent}%) with minimal change (${sim.centerChangePercent}%) in the damaged center region.`,
      })
    } else if (similarityPercent < 28) {
      visualChangeStatus = 'DIFFERENT_SCENE'
      visualScore = 58
      similarityLabel = `${similarityPercent}% match (different angle/scene)`
      findings.push({
        severity: 'WARNING',
        label: `Low visual background overlap (${similarityPercent}%) between Before and After photos — verify framing matches site.`,
      })
    } else {
      visualChangeStatus = 'REPAIRED_CHANGE_DETECTED'
      const qualityBonus = afterImg.qualityLabel === 'High Quality' ? 92 : afterImg.qualityLabel === 'Acceptable' ? 84 : 68
      visualScore = Math.min(96, Math.round(qualityBonus - (sim.centerChangePercent < 8 ? 10 : 0)))
      similarityLabel = `${similarityPercent}% context match • ${sim.centerChangePercent}% surface change`
      findings.push({
        severity: 'OK',
        label: `Visual surface change detected (${sim.centerChangePercent}% change in repair zone while retaining ${similarityPercent}% scene context).`,
      })
    }
  }

  // 2. GPS Check
  let gpsDistanceMeters: number | null = null
  let gpsScore = 40
  let gpsStatus: AuditAnalysisResult['metrics']['gpsStatus'] = 'MISSING'
  let gpsMatchLabel = 'GPS Missing'

  if (comp.latitude != null && comp.longitude != null && ev?.latitude != null && ev?.longitude != null) {
    gpsDistanceMeters = Math.round(haversineMeters(comp.latitude, comp.longitude, ev.latitude, ev.longitude))
    if (gpsDistanceMeters <= 35) {
      gpsScore = 100
      gpsStatus = 'VERIFIED'
      gpsMatchLabel = `Verified (${gpsDistanceMeters}m)`
      findings.push({ severity: 'OK', label: `Repair GPS matches citizen report within ${gpsDistanceMeters}m.` })
    } else if (gpsDistanceMeters <= 120) {
      gpsScore = 82
      gpsStatus = 'NEARBY'
      gpsMatchLabel = `Nearby (${gpsDistanceMeters}m)`
      findings.push({ severity: 'OK', label: `Repair GPS is ${gpsDistanceMeters}m from reported coordinates.` })
    } else {
      gpsScore = gpsDistanceMeters <= 350 ? 48 : 18
      gpsStatus = 'MISMATCH'
      gpsMatchLabel = `Mismatch (${gpsDistanceMeters}m away)`
      findings.push({ severity: 'CRITICAL', label: `Repair GPS is ${gpsDistanceMeters}m away from the citizen complaint coordinates.` })
    }
  } else {
    findings.push({ severity: 'WARNING', label: 'Missing GPS coordinates on complaint or repair submission.' })
  }

  // 3. Timestamp Integrity
  let timestampScore = 50
  let timestampStatus: AuditAnalysisResult['metrics']['timestampStatus'] = 'ANOMALY'
  let timestampLabel = 'Not submitted'

  if (ev?.submittedAt) {
    const subMs = new Date(ev.submittedAt).getTime()
    const woMs = new Date(workOrder.createdAt).getTime()
    const compMs = new Date(comp.createdAt).getTime()
    if (subMs < woMs || subMs < compMs) {
      timestampScore = 20
      timestampStatus = 'ANOMALY'
      timestampLabel = 'Before WO creation'
      findings.push({ severity: 'CRITICAL', label: 'Repair submission timestamp precedes work order creation.' })
    } else if (workOrder.deadline && subMs > new Date(workOrder.deadline).getTime()) {
      timestampScore = 72
      timestampStatus = 'LATE'
      const lateDays = Math.max(1, Math.round((subMs - new Date(workOrder.deadline).getTime()) / 86400000))
      timestampLabel = `Late (+${lateDays}d)`
      findings.push({ severity: 'WARNING', label: `Submitted ${lateDays} day(s) after work-order deadline.` })
    } else {
      timestampScore = 100
      timestampStatus = 'CONSISTENT'
      const hrs = Math.max(0.1, (subMs - woMs) / 3600000)
      timestampLabel = hrs < 24 ? `Consistent (${hrs.toFixed(1)}h)` : `Consistent (${Math.round(hrs / 24)}d)`
      findings.push({ severity: 'OK', label: 'Submission chronology is consistent and within deadline.' })
    }
  }

  // 4. Evidence Quality Score
  let evidenceScore = 0
  if (afterImg.exists) evidenceScore += 35
  if (afterImg.qualityLabel === 'High Quality') evidenceScore += 18
  else if (afterImg.qualityLabel === 'Acceptable') evidenceScore += 14
  else if (afterImg.exists) evidenceScore += 6
  const receiptCount = ev?.receipts?.length || 0
  if (receiptCount >= 1) evidenceScore += 30
  else findings.push({ severity: 'WARNING', label: 'No cost receipts uploaded by contractor.' })
  if (ev?.completionNote && ev.completionNote.trim().length >= 10) evidenceScore += 10
  const hasItemized =
    ev != null &&
    (ev.materialCost != null ||
      ev.labourCost != null ||
      ev.equipmentCost != null ||
      ev.transportationCost != null ||
      ev.otherExpenses != null)
  if (hasItemized) evidenceScore += 7
  evidenceScore = Math.min(100, evidenceScore)

  // 5. Cost Consistency Score
  let costScore = 50
  const approved = workOrder.approvedCost ?? 0
  const actual = ev?.actualCost ?? 0
  if (!ev) {
    costScore = 0
  } else if (approved <= 0) {
    costScore = 60
  } else {
    const diffPct = ((actual - approved) / approved) * 100
    if (actual <= approved && actual >= approved * 0.4) {
      costScore = 96
      findings.push({ severity: 'OK', label: `Submitted cost ₹${actual.toLocaleString('en-IN')} is within approved ₹${approved.toLocaleString('en-IN')}.` })
    } else if (diffPct > 0 && diffPct <= 10) {
      costScore = 78
      findings.push({ severity: 'WARNING', label: `Cost is +${diffPct.toFixed(1)}% above approved ceiling.` })
    } else if (diffPct > 10 && diffPct <= 25) {
      costScore = 54
      findings.push({ severity: 'WARNING', label: `Moderate cost overrun (+${diffPct.toFixed(1)}%).` })
    } else if (diffPct > 25) {
      costScore = 25
      findings.push({ severity: 'CRITICAL', label: `Significant cost overrun (+${diffPct.toFixed(1)}% over approved budget).` })
    } else {
      costScore = 65
      findings.push({ severity: 'WARNING', label: `Submitted cost is unusually low (${diffPct.toFixed(1)}% vs approved).` })
    }
  }

  // 6. Intervention Match
  const interventionMatch = evaluateInterventionMatch(
    workOrder.plannedIntervention || workOrder.repairScope,
    ev?.actualInterventionDescription
  )
  if (interventionMatch.status === 'MISMATCH') {
    findings.push({ severity: 'WARNING', label: interventionMatch.note })
  }

  // Optional Gemini Multimodal Vision enhancement (never overrides exact-duplicate guardrail)
  const geminiResult = await runGeminiMultimodalAudit({
    before: beforeImg,
    after: afterImg,
    issueType: comp.issueType,
    description: comp.description,
    plannedIntervention: workOrder.plannedIntervention || workOrder.repairScope,
    actualIntervention: ev?.actualInterventionDescription || null,
    isExactDuplicate: isExactDuplicateImage,
    similarityPercent,
  })

  if (geminiResult && !isExactDuplicateImage && !(similarityPercent !== null && similarityPercent >= 95)) {
    visualScore = Math.round(visualScore * 0.4 + geminiResult.visual_score * 0.6)
  }

  // Overall Integrity Score (computed strictly from visual, GPS, timestamp, evidence & cost — intervention match excluded)
  let integrity = Math.round(
    visualScore * 0.34 +
      gpsScore * 0.20 +
      timestampScore * 0.14 +
      evidenceScore * 0.18 +
      costScore * 0.14
  )

  // Hard Guardrail: identical / visually unchanged photos MUST NOT score high or recommend approval
  let recommendation: AuditAnalysisResult['recommendation'] = 'APPROVE_RECOMMENDED'
  let recommendationBanner = 'VERIFICATION RECOMMENDED'

  if (isExactDuplicateImage || isVisuallyUnchanged || visualScore < 30) {
    integrity = Math.min(integrity, isExactDuplicateImage ? 34 : 44)
    recommendation = 'REOPEN_RECOMMENDED'
    recommendationBanner = isExactDuplicateImage
      ? 'REJECTION RECOMMENDED — DUPLICATE IMAGE'
      : 'REJECTION / RE-INSPECTION RECOMMENDED'
  } else if (integrity < 72 || gpsStatus === 'MISMATCH' || receiptCount === 0) {
    recommendation = 'MANUAL_REVIEW_RECOMMENDED'
    recommendationBanner = 'MANUAL REVIEW / MORE EVIDENCE RECOMMENDED'
  }

  // Dynamic AI Summary (never static)
  const summaryParts: string[] = []
  if (isExactDuplicateImage) {
    summaryParts.push(
      `CRITICAL: The contractor's After photo is an exact byte-for-byte duplicate of the citizen's Before photo (SHA-256 match, 100% identical). No repair change is evidenced.`
    )
  } else if (isVisuallyUnchanged) {
    summaryParts.push(
      `WARNING: Visual comparison shows ${similarityPercent}% similarity with minimal change in the damaged region. Repair completion cannot be confirmed from these photos.`
    )
  } else if (geminiResult?.summary) {
    summaryParts.push(geminiResult.summary)
  } else if (beforeImg.exists && afterImg.exists) {
    summaryParts.push(
      `Visual analysis detected ${similarityLabel} between Before (${beforeImg.width}×${beforeImg.height}) and After (${afterImg.width}×${afterImg.height}, ${afterImg.qualityLabel}) photos.`
    )
  } else {
    summaryParts.push(`After photo quality is ${afterImg.qualityLabel}; before-photo comparison was not available.`)
  }

  summaryParts.push(
    `GPS is ${gpsMatchLabel}; submission timing is ${timestampLabel}; ${receiptCount} receipt(s) attached.`
  )
  if (interventionMatch.status !== 'MATCH') {
    summaryParts.push(interventionMatch.note)
  }

  return {
    workOrderId: workOrder.id,
    analyzedAt: new Date().toISOString(),
    analysisMode: geminiResult ? 'GEMINI_VISION_PLUS_FORENSICS' : 'FORENSIC_IMAGE_AND_DATA_ANALYSIS',
    geminiAvailable: Boolean(process.env.GEMINI_API_KEY),
    recommendation,
    recommendationBanner,
    isExactDuplicateImage,
    isVisuallyUnchanged,
    metrics: {
      gpsMatchLabel,
      gpsDistanceMeters,
      gpsStatus,
      timestampLabel,
      timestampStatus,
      imageQualityLabel: afterImg.exists ? `${afterImg.qualityLabel} (${afterImg.width}×${afterImg.height})` : 'Missing',
      similarityPercent,
      similarityLabel,
      visualChangeStatus,
    },
    interventionMatch,
    scores: {
      visual: visualScore,
      gps: gpsScore,
      timestamp: timestampScore,
      evidence: evidenceScore,
      cost: costScore,
      interventionMatch: interventionMatch.scoreOutOf10,
      integrity,
    },
    aiSummary: summaryParts.join(' '),
    findings,
  }
}
