// New code
import { GoogleGenAI } from "@google/genai"

/**
 * Configures and returns the GoogleGenAI client instance.
 * It automatically looks for the GEMINI_API_KEY environment variable.
 */
export const configureGemini = (): GoogleGenAI => {
    // If you need to pass the key explicitly:
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY environment variable not set.")
    }
    
    // The apiKey parameter is typically only needed if you named the 
    // environment variable something *other* than GEMINI_API_KEY.
    // Otherwise, you can initialize it without arguments.
    const ai = new GoogleGenAI({ 
        apiKey: process.env.GEMINI_API_KEY 
    })
    
    return ai
}