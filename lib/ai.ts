import { GoogleGenerativeAI } from '@google/generative-ai'
import sharp from 'sharp'

const apiKey = process.env.GEMINI_API_KEY || ''
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null

export interface AIAnalysisResult {
  issue_type: string
  severity: 'Low' | 'Medium' | 'High' | 'Critical'
  risk_score: number
  risk_explanation: string
}

async function analyzeWithHeuristicsAndImage(
  description: string,
  base64Image?: string,
  reportedIssueType?: string | null,
  address?: string | null
): Promise<AIAnalysisResult> {
  const text = (description || '').toLowerCase()
  const addr = (address || '').toLowerCase()

  // 1. Determine issue type from description + citizen selection
  let issueType = reportedIssueType || 'Other'
  if (/pothole|crater|pit|asphalt|road\s*damage|crack/.test(text)) {
    issueType = text.includes('pothole') ? 'Pothole' : reportedIssueType || 'Road Damage'
  } else if (/drain|waterlog|flood|sewage|overflow|manhole|gutter/.test(text)) {
    issueType = 'Drainage'
  } else if (/light|lamp|dark|pole|flicker|wire|shock/.test(text)) {
    issueType = 'Streetlight'
  } else if (/garbage|trash|waste|bin|dump|smell|sanitation/.test(text)) {
    issueType = 'Garbage'
  } else if (/leak|pipe|burst|water\s*supply|tap/.test(text)) {
    issueType = 'Water Leakage'
  }

  // 2. Score risk from real description & location signals
  let score = 42
  const signals: string[] = []

  if (issueType === 'Pothole' || issueType === 'Road Damage') {
    score += 14
  } else if (issueType === 'Drainage' || issueType === 'Water Leakage') {
    score += 12
  } else if (issueType === 'Streetlight') {
    score += 8
  } else if (issueType === 'Garbage') {
    score += 6
  }

  if (/large|huge|deep|major|severe|broken|collapse|burst|flood/.test(text)) {
    score += 18
    signals.push('severe/extensive damage keywords')
  }
  if (/accident|danger|hazard|spark|electric|shock|two-wheeler|bike|pedestrian|traffic/.test(text)) {
    score += 16
    signals.push('direct commuter safety risk')
  }
  if (/main\s*road|highway|junction|cross|school|hospital|station|market/.test(`${text} ${addr}`)) {
    score += 12
    signals.push('high-traffic corridor')
  }
  if (/rain|water|monsoon|slip|reopen|again|recurring|days|weeks/.test(text)) {
    score += 8
    signals.push('weather/duration escalation')
  }

  // 3. Inspect real uploaded image stats if provided
  let imageNote = 'No image attached; assessed from citizen description.'
  if (base64Image) {
    try {
      const cleanB64 = base64Image.includes(',') ? base64Image.split(',')[1] : base64Image
      const buf = Buffer.from(cleanB64, 'base64')
      const [meta, stats] = await Promise.all([sharp(buf).metadata(), sharp(buf).stats()])
      const w = meta.width || 0
      const h = meta.height || 0
      const brightness = Math.round(stats.channels[0]?.mean ?? 128)
      const contrast = Math.round(stats.channels[0]?.stdev ?? 30)
      if (w >= 400 && h >= 300) {
        score += 4
        signals.push(`verified ${w}×${h} image evidence`)
      }
      if (brightness < 65 && issueType === 'Streetlight') {
        score += 10
        signals.push('low-light scene detected in photo')
      }
      if (contrast > 45) {
        score += 4
      }
      imageNote = `Image analyzed (${w}×${h}, brightness ${brightness}/255, contrast ${contrast}).`
    } catch {
      imageNote = 'Attached image could not be decoded for pixel stats.'
    }
  }

  score = Math.max(15, Math.min(98, Math.round(score)))
  const severity: AIAnalysisResult['severity'] =
    score >= 85 ? 'Critical' : score >= 68 ? 'High' : score >= 45 ? 'Medium' : 'Low'

  const risk_explanation = `${issueType} assessed at risk score ${score}/100 (${severity}). ${
    signals.length > 0 ? `Observed signals: ${signals.join(', ')}. ` : ''
  }${imageNote}`

  return {
    issue_type: issueType,
    severity,
    risk_score: score,
    risk_explanation,
  }
}

export async function analyzeComplaintImage(
  description: string,
  base64Image?: string,
  mimeType?: string,
  reportedIssueType?: string | null,
  address?: string | null
): Promise<AIAnalysisResult> {
  if (!genAI) {
    return analyzeWithHeuristicsAndImage(description, base64Image, reportedIssueType, address)
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' })

    const prompt = `Analyze the provided civic issue (description, citizen-selected category, location, and photo if attached).
Determine the accurate categorization and risk score based on real visual & textual evidence.

Citizen-selected category: "${reportedIssueType || 'Unknown'}"
Location/Address: "${address || 'Not provided'}"
Description: "${description}"

Return STRICTLY JSON with no markdown:
{
  "issue_type": "Pothole" | "Road Damage" | "Drainage" | "Garbage" | "Streetlight" | "Water Leakage" | "Other",
  "severity": "Low" | "Medium" | "High" | "Critical",
  "risk_score": integer 0-100,
  "risk_explanation": "concise explanation referencing visible image details and description"
}`

    const parts: any[] = [{ text: prompt }]

    if (base64Image && mimeType) {
      parts.push({
        inlineData: {
          data: base64Image.includes(',') ? base64Image.split(',')[1] : base64Image,
          mimeType,
        },
      })
    }

    const result = await model.generateContent(parts)
    const response = await result.response
    const text = response.text().replace(/```json/g, '').replace(/```/g, '').trim()
    const parsed = JSON.parse(text)

    return {
      issue_type: parsed.issue_type || reportedIssueType || 'Other',
      severity: parsed.severity || 'Medium',
      risk_score: Math.min(100, Math.max(0, Number(parsed.risk_score) || 50)),
      risk_explanation: parsed.risk_explanation || 'Analyzed by Gemini Vision.',
    }
  } catch (error) {
    console.error('Error analyzing complaint with Gemini, using image+NLP heuristic analysis:', error)
    return analyzeWithHeuristicsAndImage(description, base64Image, reportedIssueType, address)
  }
}
