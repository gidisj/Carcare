import { GoogleGenAI, Type } from '@google/genai';

// Initialize the Google GenAI client
// Note: process.env.API_KEY is pre-configured and available in the execution context.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '', vertexai: true });

export interface DiagnosisResult {
  estimatedCostRange: string;
  possibleCauses: string[];
  urgencyLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  technicianAdvice: string;
}

/**
 * Uses Gemini 2.5 Flash to analyze car symptoms and provide a smart diagnosis and price estimation.
 */
export async function diagnoseCarIssue(
  carDetails: string,
  serviceType: string,
  specialNotes: string
): Promise<DiagnosisResult> {
  try {
    const prompt = `
      You are an expert automotive technician advisor for "AutoCare OnDemand" in Oman.
      Analyze the following request and provide a structured diagnosis and price estimation in Omani Rials (OMR).
      
      Car Details: ${carDetails}
      Requested Service: ${serviceType}
      Customer Notes: ${specialNotes || 'None provided'}
      
      Provide realistic Omani market pricing (OMR) and professional advice.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            estimatedCostRange: {
              type: Type.STRING,
              description: 'Estimated price range in OMR (e.g., "OMR 25 - 35")'
            },
            possibleCauses: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'List of 2-3 possible causes or key inspection points'
            },
            urgencyLevel: {
              type: Type.STRING,
              description: 'Urgency level: Low, Medium, High, or Critical'
            },
            technicianAdvice: {
              type: Type.STRING,
              description: 'A friendly, professional 2-sentence advice for the customer or technician'
            }
          },
          required: ['estimatedCostRange', 'possibleCauses', 'urgencyLevel', 'technicianAdvice']
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text.trim()) as DiagnosisResult;
    }
    throw new Error('Empty response from Gemini');
  } catch (error) {
    console.error('Error in diagnoseCarIssue:', error);
    // Fallback response in case of API failure or key absence
    return {
      estimatedCostRange: 'OMR 20 - 45',
      possibleCauses: [
        'Standard wear and tear requiring on-site inspection',
        'Filter or fluid degradation matching vehicle age',
        'Battery voltage drop or terminal corrosion'
      ],
      urgencyLevel: 'Medium',
      technicianAdvice: 'Our mobile technician will perform a full digital diagnostic scan upon arrival to confirm exact requirements.'
    };
  }
}
