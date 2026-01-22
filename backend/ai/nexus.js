const { GoogleGenerativeAI } = require("@google/generative-ai");
const dotenv = require("dotenv");

dotenv.config();

class NexusAI {
    constructor() {
        this.apiKey = process.env.GEMINI_API_KEY;
        if (this.apiKey && this.apiKey !== 'your_gemini_api_key_here') {
            const genAI = new GoogleGenerativeAI(this.apiKey);
            this.model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
            this.enabled = true;
        } else {
            console.warn("Nexus AI: GEMINI_API_KEY not found or invalid. Advanced analysis will be simulated.");
            this.enabled = false;
        }
    }

    async analyzeEmail(sender, subject, body) {
        if (!this.enabled) {
            return this.simulateAnalysis(sender, subject, body);
        }

        const prompt = `
      As a cybersecurity expert specializing in phishing detection, analyze the following email:
      Sender: ${sender}
      Subject: ${subject}
      Body: ${body}

      Provide your analysis in JSON format with the following fields:
      - riskScore: 0-100 (integer)
      - verdict: "safe", "suspicious", or "phishing"
      - analysis: A brief explanation of why you gave this verdict.
      - threatIndicators: An array of specific red flags found.
      - recommendedAction: What the user should do.
      - confidence: 0-1 (float)
    `;

        try {
            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            let text = response.text();

            // Extract JSON if it's wrapped in code blocks
            if (text.includes('```json')) {
                text = text.split('```json')[1].split('```')[0].trim();
            } else if (text.includes('```')) {
                text = text.split('```')[1].split('```')[0].trim();
            }

            return JSON.parse(text);
        } catch (error) {
            console.error("Nexus AI Analysis Error:", error);
            return this.simulateAnalysis(sender, subject, body);
        }
    }

    simulateAnalysis(sender, subject, body) {
        // Basic heuristic simulation when API is not available
        const text = `${subject} ${body}`.toLowerCase();
        const hasPhishWord = text.includes('password') || text.includes('urgent') || text.includes('verify');

        return {
            riskScore: hasPhishWord ? 75 : 15,
            verdict: hasPhishWord ? 'phishing' : 'safe',
            analysis: "Heuristic analysis detected patterns common in phishing emails.",
            threatIndicators: hasPhishWord ? ["Urgent language", "Request for credentials"] : [],
            recommendedAction: hasPhishWord ? "Do not click any links. Report and delete." : "Safe to proceed.",
            confidence: 0.85
        };
    }

    async chatbotResponse(query, context) {
        if (!this.enabled) {
            return "I'm currently in offline mode. Please provide a GEMINI_API_KEY in the .env file to enable my full intelligence.";
        }

        const prompt = `
      You are Nexus, the PhishGuard AI assistant. You help users stay safe from phishing and online threats.
      User Question: ${query}
      Current System Context: ${JSON.stringify(context || {})}
      
      Provide a helpful, professional, and technical yet accessible response.
    `;

        try {
            const result = await this.model.generateContent(prompt);
            return result.response.text();
        } catch (error) {
            return "I encountered an error while processing your request. Please try again later.";
        }
    }
}

module.exports = new NexusAI();
