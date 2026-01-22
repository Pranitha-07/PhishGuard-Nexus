"""
Nexus AI Engine - Multi-Provider LLM Integration
=================================================
Supports: Gemini, Ollama (Local), LM Studio, OpenAI-compatible APIs
"""

import os
import json
import aiohttp
from dotenv import load_dotenv

load_dotenv()

class NexusAI:
    """
    Multi-provider AI engine for PhishGuard Nexus.
    
    Supported Providers:
    - gemini: Google's Gemini API
    - ollama: Local LLM via Ollama (default: llama3.2)
    - lmstudio: LM Studio local server
    - openai: OpenAI-compatible APIs
    """
    
    def __init__(self):
        self.provider = os.getenv("LLM_PROVIDER", "ollama").lower()
        self.enabled = False
        self.model_name = None
        
        print(f"🤖 Initializing Nexus AI with provider: {self.provider}")
        
        if self.provider == "gemini":
            self._init_gemini()
        elif self.provider == "ollama":
            self._init_ollama()
        elif self.provider == "lmstudio":
            self._init_lmstudio()
        elif self.provider == "openai":
            self._init_openai()
        else:
            print(f"⚠️ Unknown provider '{self.provider}'. Falling back to simulation mode.")
            self.enabled = False
    
    def _init_gemini(self):
        """Initialize Google Gemini."""
        try:
            import google.generativeai as genai
            self.api_key = os.getenv("GEMINI_API_KEY")
            if self.api_key and self.api_key != 'your_gemini_api_key_here':
                genai.configure(api_key=self.api_key)
                self.model = genai.GenerativeModel('gemini-1.5-flash')
                self.model_name = "gemini-1.5-flash"
                self.enabled = True
                print(f"✅ Gemini initialized: {self.model_name}")
            else:
                print("⚠️ GEMINI_API_KEY not found. Simulation mode active.")
        except ImportError:
            print("⚠️ google-generativeai not installed. Run: pip install google-generativeai")
    
    def _init_ollama(self):
        """Initialize Ollama for local LLM inference."""
        self.ollama_url = os.getenv("OLLAMA_URL", "http://localhost:11434")
        self.model_name = os.getenv("OLLAMA_MODEL", "llama3.2")
        self.enabled = True
        print(f"✅ Ollama initialized: {self.model_name} @ {self.ollama_url}")
    
    def _init_lmstudio(self):
        """Initialize LM Studio local server."""
        self.lmstudio_url = os.getenv("LMSTUDIO_URL", "http://localhost:1234/v1")
        self.model_name = os.getenv("LMSTUDIO_MODEL", "local-model")
        self.enabled = True
        print(f"✅ LM Studio initialized @ {self.lmstudio_url}")
    
    def _init_openai(self):
        """Initialize OpenAI-compatible API."""
        self.openai_url = os.getenv("OPENAI_URL", "https://api.openai.com/v1")
        self.openai_key = os.getenv("OPENAI_API_KEY")
        self.model_name = os.getenv("OPENAI_MODEL", "gpt-3.5-turbo")
        if self.openai_key:
            self.enabled = True
            print(f"✅ OpenAI initialized: {self.model_name}")
        else:
            print("⚠️ OPENAI_API_KEY not found.")
    
    async def _call_ollama(self, prompt: str) -> str:
        """Call Ollama API for local LLM inference."""
        try:
            async with aiohttp.ClientSession() as session:
                async with session.post(
                    f"{self.ollama_url}/api/generate",
                    json={
                        "model": self.model_name,
                        "prompt": prompt,
                        "stream": False,
                        "options": {
                            "temperature": 0.7,
                            "num_predict": 500
                        }
                    },
                    timeout=aiohttp.ClientTimeout(total=60)
                ) as response:
                    if response.status == 200:
                        data = await response.json()
                        return data.get("response", "")
                    else:
                        print(f"Ollama error: {response.status}")
                        return None
        except aiohttp.ClientConnectorError:
            print(f"⚠️ Cannot connect to Ollama at {self.ollama_url}. Is it running?")
            return None
        except Exception as e:
            print(f"Ollama error: {e}")
            return None
    
    async def _call_lmstudio(self, prompt: str) -> str:
        """Call LM Studio API."""
        try:
            async with aiohttp.ClientSession() as session:
                async with session.post(
                    f"{self.lmstudio_url}/chat/completions",
                    json={
                        "model": self.model_name,
                        "messages": [{"role": "user", "content": prompt}],
                        "temperature": 0.7,
                        "max_tokens": 500
                    },
                    timeout=aiohttp.ClientTimeout(total=60)
                ) as response:
                    if response.status == 200:
                        data = await response.json()
                        return data["choices"][0]["message"]["content"]
                    return None
        except Exception as e:
            print(f"LM Studio error: {e}")
            return None
    
    async def _call_openai(self, prompt: str) -> str:
        """Call OpenAI-compatible API."""
        try:
            async with aiohttp.ClientSession() as session:
                async with session.post(
                    f"{self.openai_url}/chat/completions",
                    headers={"Authorization": f"Bearer {self.openai_key}"},
                    json={
                        "model": self.model_name,
                        "messages": [{"role": "user", "content": prompt}],
                        "temperature": 0.7,
                        "max_tokens": 500
                    },
                    timeout=aiohttp.ClientTimeout(total=30)
                ) as response:
                    if response.status == 200:
                        data = await response.json()
                        return data["choices"][0]["message"]["content"]
                    return None
        except Exception as e:
            print(f"OpenAI error: {e}")
            return None
    
    async def _call_gemini(self, prompt: str) -> str:
        """Call Gemini API."""
        try:
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e:
            print(f"Gemini error: {e}")
            return None
    
    async def _generate(self, prompt: str) -> str:
        """Route to appropriate LLM provider."""
        if not self.enabled:
            return None
        
        if self.provider == "gemini":
            return await self._call_gemini(prompt)
        elif self.provider == "ollama":
            return await self._call_ollama(prompt)
        elif self.provider == "lmstudio":
            return await self._call_lmstudio(prompt)
        elif self.provider == "openai":
            return await self._call_openai(prompt)
        return None
    
    def _parse_json_response(self, text: str) -> dict:
        """Extract JSON from LLM response."""
        if not text:
            return None
        try:
            # Try direct parse first
            return json.loads(text)
        except:
            pass
        
        # Extract from code blocks
        if '```json' in text:
            text = text.split('```json')[1].split('```')[0].strip()
        elif '```' in text:
            text = text.split('```')[1].split('```')[0].strip()
        
        try:
            return json.loads(text)
        except:
            return None

    async def analyze_email(self, sender: str, subject: str, body: str) -> dict:
        """Analyze email for phishing using configured LLM."""
        prompt = f"""You are a cybersecurity expert specializing in phishing detection.
Analyze this email and respond ONLY with valid JSON:

Sender: {sender}
Subject: {subject}
Body: {body}

Respond with this exact JSON structure:
{{
  "riskScore": <0-100 integer>,
  "verdict": "<safe|suspicious|phishing>",
  "analysis": "<brief explanation>",
  "threatIndicators": ["<indicator1>", "<indicator2>"],
  "recommendedAction": "<action to take>",
  "confidence": <0.0-1.0>
}}"""

        response = await self._generate(prompt)
        result = self._parse_json_response(response)
        
        if result:
            # Ensure required fields
            result.setdefault("riskScore", 50)
            result.setdefault("verdict", "suspicious")
            result.setdefault("analysis", response[:200] if response else "Analysis unavailable")
            result.setdefault("threatIndicators", [])
            result.setdefault("recommendedAction", "Review manually")
            result.setdefault("confidence", 0.8)
            return result
        
        return self.simulate_analysis(sender, subject, body)

    def simulate_analysis(self, sender: str, subject: str, body: str) -> dict:
        """Fallback heuristic analysis when LLM unavailable."""
        text = f"{subject} {body}".lower()
        has_phish = any(kw in text for kw in ['password', 'urgent', 'verify', 'suspended', 'click here'])
        
        return {
            "riskScore": 75 if has_phish else 15,
            "verdict": "phishing" if has_phish else "safe",
            "analysis": "Heuristic analysis (LLM unavailable). Detected keyword patterns.",
            "threatIndicators": ["Urgent language", "Request for credentials"] if has_phish else [],
            "recommendedAction": "Do not click any links. Report and delete." if has_phish else "Safe to proceed.",
            "confidence": 0.7
        }

    async def chatbot_response(self, query: str, context: dict = None) -> str:
        """Chat with Nexus AI security advisor."""
        prompt = f"""You are Nexus, the PhishGuard AI security assistant.
Help users stay safe from phishing and online threats.
Be helpful, professional, and provide actionable advice.

User Question: {query}
System Context: {json.dumps(context or {})}

Provide a clear, helpful response:"""

        response = await self._generate(prompt)
        
        if response:
            return response
        
        # Fallback response
        return f"""I'm currently running in offline mode ({self.provider} unavailable).

For phishing protection tips:
1. Always verify sender email addresses carefully
2. Don't click links in suspicious emails
3. Look for urgency tactics and fear language
4. When in doubt, contact the organization directly

Configure your LLM provider in the .env file to enable full AI capabilities."""

    def get_status(self) -> dict:
        """Get current AI engine status."""
        return {
            "provider": self.provider,
            "model": self.model_name,
            "enabled": self.enabled,
            "status": "online" if self.enabled else "offline"
        }


# Initialize the global Nexus AI instance
nexus_ai = NexusAI()
