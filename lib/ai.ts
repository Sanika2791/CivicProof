import { GoogleGenerativeAI } from '@google/generative-ai'

// Initialize the Gemini API if a key is provided
const apiKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GEMINI_API_KEY || ''
const genAI = new GoogleGenerativeAI(apiKey)

export interface AIAnalysisResult {
  issue_type: string
  severity: 'Low' | 'Medium' | 'High' | 'Critical'
  risk_score: number
  risk_explanation: string
}

const FALLBACK_ANALYSIS: AIAnalysisResult = {
  issue_type: 'Pothole',
  severity: 'High',
  risk_score: 87,
  risk_explanation: 'Large visible road damage on a high-traffic road. The issue may pose a higher risk to two-wheelers and requires priority attention.'
}

export async function analyzeComplaintImage(
  description: string,
  base64Image?: string,
  mimeType?: string
): Promise<AIAnalysisResult> {
  if (!apiKey) {
    console.warn('No Gemini API key provided. Using deterministic fallback analysis.')
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1500))
    return FALLBACK_ANALYSIS
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' })

    const prompt = `
    Analyze the provided civic issue (which may include a description and an image).
    Determine the most accurate categorization and risk level.

    Description provided by citizen: "${description}"

    Return the analysis STRICTLY as a JSON object matching this schema, without any markdown formatting or extra text:
    {
      "issue_type": "string (e.g. Pothole, Drainage, Streetlight)",
      "severity": "Low" | "Medium" | "High" | "Critical",
      "risk_score": integer between 0 and 100,
      "risk_explanation": "string briefly explaining the score and potential danger"
    }
    `

    const parts: any[] = [{ text: prompt }]

    if (base64Image && mimeType) {
      parts.push({
        inlineData: {
          data: base64Image.split(',')[1] || base64Image,
          mimeType
        }
      })
    }

    const result = await model.generateContent(parts)
    const response = await result.response
    let text = response.text()
    
    // Clean up potential markdown formatting from the response
    text = text.replace(/```json/g, '').replace(/```/g, '').trim()
    
    const parsed = JSON.parse(text)
    
    return {
      issue_type: parsed.issue_type || 'Unknown',
      severity: parsed.severity || 'Medium',
      risk_score: parsed.risk_score || 50,
      risk_explanation: parsed.risk_explanation || 'No explanation provided.'
    }
  } catch (error) {
    console.error('Error analyzing complaint with Gemini:', error)
    console.warn('Falling back to deterministic analysis due to error.')
    return FALLBACK_ANALYSIS
  }
}
