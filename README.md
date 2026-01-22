# 🛡️ PhishGuard Nexus

### Next-Gen Collaborative Phishing Detection & Intelligence System

PhishGuard Nexus is a comprehensive cybersecurity platform designed to protect users and organizations from sophisticated phishing attacks through real-time collaboration, AI-driven analysis, and active threat engagement.

---

## 🚀 Key Features

### 🧠 Multi-LLM AI Intelligence
Powered by your choice of **local LLMs** (Ollama, LM Studio) or **cloud APIs** (Gemini, OpenAI), our advanced detection engine goes beyond simple regex. It analyzes the linguistic intent, emotional weight, and structural patterns of emails to identify even the most subtle social engineering attempts.

### 🌐 Real-Time Defense Nexus
When a threat is detected on any client, the signature is instantly shared across the entire network via WebSockets. One interception protects everyone.

### 🍯 Active Honeypot Intelligence
Don't just block; engage. Our AI-driven honeypots bait attackers into wasting their time on non-existent targets, while we extract their IP addresses, tactics, and toolsets.

### 📧 Gmail Integration (Chrome Extension)
Real-time phishing detection directly in your Gmail inbox using **Manifest V3** and **DOM Mutation Observers**.

### 📊 Advanced Command Center
A stunning, high-performance dashboard featuring:
- **Live Threat Map**: Watch global attacks in real-time.
- **Predictive Analytics**: Forecasting next-gen attack vectors.
- **Security Advisor Chat**: Ask Nexus AI about any security concern.
- **Deep Analyzer**: Manual inspection tool for high-risk communications.

---

## 🛠️ Project Structure

```
PhishGuard-Nexus/
├── backend/          # Node.js & Express server (alternative)
├── backend-py/       # Python FastAPI server (recommended)
├── dashboard/        # React-based web application
└── extension/        # Chrome Extension (Manifest V3)
```

---

## 🏁 Quick Start

### 1. Prerequisites
- **Python 3.9+** (for Python backend)
- **Node.js v16+** (for dashboard)
- **Ollama** (recommended for local AI) - [Download](https://ollama.ai)
- Gemini API Key (optional, for cloud AI)

### 2. Start Ollama (Local AI)
```bash
# Download and install Ollama, then:
ollama serve
ollama pull llama3.2
```

### 3. Start Backend

#### Option A: Python Backend (RECOMMENDED)
```bash
cd backend-py
pip install -r requirements.txt
# Edit .env to configure your LLM provider
python main.py
```

#### Option B: Node.js Backend
```bash
cd backend
npm install
npm start
```

### 4. Start Dashboard
```bash
cd dashboard
npm install
npm start
```

### 5. Access the Application
- **Dashboard**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **API Docs**: http://localhost:5000/docs

---

## 🔌 Chrome Extension

### Features
- **Manifest V3** compliant for modern Chrome
- **Gmail DOM Mutation Observers** for real-time email detection
- **Automatic phishing analysis** when opening emails
- **Visual warning banners** for dangerous/suspicious emails
- **Popup dashboard** with stats and settings
- **Context menu** for scanning selected text/links
- **Desktop notifications** for phishing alerts

### Installation
1. Open Chrome and navigate to `chrome://extensions`
2. Enable **Developer mode** (toggle in top-right)
3. Click **Load unpacked**
4. Select the `/extension` folder from this project
5. Pin the extension to your toolbar

### How It Works
1. When you open Gmail, the extension injects content scripts
2. MutationObservers detect when you open/navigate to emails
3. Email content is extracted (sender, subject, body, URLs)
4. Content is sent to the PhishGuard backend for AI analysis
5. Results are displayed as visual banners in Gmail
6. Threats are logged and notifications are shown

### Extension Structure
```
extension/
├── manifest.json           # Manifest V3 configuration
├── background/
│   └── service-worker.js   # Background service worker
├── content/
│   ├── gmail-observer.js   # DOM Mutation Observers
│   ├── email-analyzer.js   # Email analysis logic
│   ├── ui-injector.js      # Gmail UI injection
│   └── phishguard-styles.css
├── popup/
│   ├── popup.html          # Extension popup
│   ├── popup.css
│   └── popup.js
└── assets/
    └── icons/              # Extension icons (SVG)
```

---

## ⚙️ Configuration

### Python Backend (.env)
```env
# Choose your LLM provider: ollama, lmstudio, gemini, openai
LLM_PROVIDER=ollama

# Ollama Configuration (local)
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2

# LM Studio Configuration (local)
LMSTUDIO_URL=http://localhost:1234/v1
LMSTUDIO_MODEL=local-model

# Gemini Configuration (cloud)
GEMINI_API_KEY=your-api-key-here

# OpenAI-compatible Configuration
OPENAI_URL=https://api.openai.com/v1
OPENAI_API_KEY=your-api-key-here
OPENAI_MODEL=gpt-4
```

---

## 🎨 Design Philosophy
PhishGuard Nexus uses a **"Cyber-Glass"** design language—combining the transparency and depth of Glassmorphism with a high-contrast dark palette and vibrant purple/blue gradients to symbolize cutting-edge intelligence and security.

---

## 🛡️ Privacy & Security
- **Local AI First**: Use Ollama for 100% on-device analysis
- **Zero Data Harvesting**: We track threat signatures, not personal data
- **Open Standards**: Built on modern, secure web technologies
- **No Cloud Required**: Works entirely offline with local LLMs

---

## 📡 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Backend health check |
| `/api/v1/analyze/email` | POST | Analyze email for phishing |
| `/api/v1/analyze/url` | POST | Analyze URL for threats |
| `/api/v1/chat` | POST | Chat with Nexus AI |
| `/api/v1/stats` | GET | Get threat statistics |
| `/api/v1/ai/status` | GET | Check AI provider status |

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for complete API reference.

---

## 🏆 Hackathon Edition
Created for the future of decentralized security. PhishGuard Nexus is more than a product; it's a movement towards a safer, more intelligent internet.

**Version:** 2.0.0 (Nexus Edition)  
**Status:** ✅ Production Ready  
**Built with:** Python, FastAPI, React, Chrome Extensions, Ollama
