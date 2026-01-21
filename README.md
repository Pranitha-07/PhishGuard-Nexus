# PhishGuard Nexus

## 🛡️ Real-Time Collaborative Phishing Detection System

PhishGuard Nexus is a production-ready hackathon project that provides comprehensive phishing detection with community-based threat intelligence, AI-powered analysis, and honeypot engagement systems.

## 🌟 Key Features

### Multi-Layer Detection
- **Content Analysis**: Detects urgency, fear, and reward-based language patterns
- **Sender Analysis**: Identifies spoofed addresses and free email providers impersonating businesses
- **URL Analysis**: Detects shorteners, IP addresses, and suspicious keywords
- **Behavioral Context**: Validates email against user's expected activity
- **Known Threat Matching**: Fingerprint-based deduplication and campaign tracking

### Collaborative Protection
- Real-time threat broadcasting via WebSockets
- Instant protection for all connected users
- Community-based threat validation
- Shared threat signature database

### Honeypot System
- AI-powered honeypot bots that engage attackers
- Time wasting and intelligence gathering
- Realistic confused victim responses
- Attacker tactic extraction

### Predictive Analytics
- Attack pattern tracking and prediction
- Industry-targeted threat analysis
- Peak attack time prediction
- Threat trend visualization

### Real-Time Dashboard
- Live global attack map
- Streaming threat feed
- Campaign tracking
- System performance metrics
- 24-hour threat trends

## 📁 Project Structure

```
phishguard-nexus/
├── backend/                  # Node.js + Express API Server
│   ├── server.js            # Main server with Socket.io
│   ├── routes/              # API endpoints
│   │   ├── analysis.js      # Email analysis endpoints
│   │   ├── campaigns.js     # Campaign tracking
│   │   └── honeypot.js      # Honeypot management
│   ├── ai/                  # AI Detection Engines
│   │   ├── detector.js      # Main detection logic
│   │   ├── fingerprint.js   # Threat fingerprinting
│   │   ├── predictor.js     # Predictive analytics
│   │   └── honeypot.js      # Honeypot engine
│   ├── utils/
│   │   └── helpers.js       # Utility functions
│   └── package.json
│
├── dashboard/               # React Frontend
│   ├── src/
│   │   ├── App.jsx          # Main app component
│   │   ├── index.js         # Entry point
│   │   ├── components/      # UI Components
│   │   │   ├── GlobalMap.jsx
│   │   │   ├── ThreatFeed.jsx
│   │   │   ├── HoneypotMonitor.jsx
│   │   │   ├── CampaignTracker.jsx
│   │   │   └── PredictionEngine.jsx
│   │   └── styles/
│   │       └── App.css      # Dashboard styling
│   ├── public/
│   │   └── index.html
│   └── package.json
│
└── extension/               # Chrome Extension
    ├── manifest.json        # Extension config
    ├── popup/               # Popup UI
    │   ├── popup.html
    │   ├── popup.css
    │   └── popup.js
    ├── content/             # Gmail integration
    │   ├── gmail-scanner.js
    │   └── scanner.css
    ├── background/          # Service worker
    │   └── background.js
    └── assets/icons/        # Extension icons
```

## 🚀 Getting Started

### Prerequisites
- Node.js 14+ and npm
- Chrome browser
- A terminal/command prompt

### Installation & Running

#### 1. Backend Server
```bash
cd backend
npm install
npm start
```
The server will run on `http://localhost:5000`

#### 2. Dashboard
```bash
cd dashboard
npm install
npm start
```
The dashboard opens at `http://localhost:3000` in your browser

#### 3. Chrome Extension
1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (top right)
3. Click "Load unpacked"
4. Select the `extension` folder
5. The PhishGuard Nexus icon appears in your toolbar

## 📊 API Endpoints

### Analysis
- `POST /api/analysis/analyze` - Analyze email for phishing
- `POST /api/report-threat` - Report a confirmed threat
- `GET /api/analysis/feed` - Get recent threat feed

### Campaigns
- `GET /api/campaigns` - Get active campaigns
- `GET /api/campaigns/:id` - Get campaign details

### Honeypot
- `GET /api/honeypot/logs` - Get honeypot logs
- `GET /api/honeypot/activity` - Get recent activity
- `GET /api/honeypot/stats` - Get honeypot statistics
- `POST /api/honeypot/interact` - Deploy honeypot

### Statistics & Predictions
- `GET /api/stats` - Get global statistics
- `GET /api/threats` - Get threat statistics
- `GET /api/predictions` - Get analytics & predictions

### Testing
- `POST /api/test/analyze-sample` - Analyze sample phishing email

## 🧪 Testing the System

### Test via Dashboard
1. Open dashboard at `http://localhost:3000`
2. Stats cards show real-time data
3. Tabs show different views (Overview, Map, Threats, etc.)
4. WebSocket updates happen automatically

### Test via Backend API
```bash
# Analyze a sample phishing email
curl -X POST http://localhost:5000/api/test/analyze-sample \
  -H "Content-Type: application/json" \
  -d '{"type": "phishing"}'

# Get threat statistics
curl http://localhost:5000/api/stats

# Get predictions
curl http://localhost:5000/api/predictions
```

### Test via Extension
1. Go to Gmail (mail.google.com)
2. Extension popup shows threat stats
3. Paste email content in quick scan
4. Click "Scan Email" to analyze
5. View results with risk meter and indicators

## 🎯 Detection Scoring System

Risk scores combine multiple factors:

```
Total Risk = (Content × 35%) + (Behavior × 40%) + (URL × 25%) + (Sender × 10%)

Verdicts:
- 0-39:   Safe ✅
- 40-69:  Suspicious ⚠️
- 70-100: Phishing 🚨
```

### Content Analysis (0-100 points)
- Urgency keywords: +15 points each
- Fear keywords: +20 points each
- Reward keywords: +12 points each
- ALL CAPS sections: +8 points each
- Excessive punctuation: +5 points each

### Sender Analysis (0-100 points)
- Free email impersonating business: +40
- Excessive numbers in address: +20
- Lookalike domain: +60
- Unusual TLD: +10

### URL Analysis (0-100 points)
- URL shortener: +30
- IP address instead of domain: +40
- Suspicious keywords: +20
- Domain mismatch: +15
- HTTP on sensitive action: +15
- Very long URL: +10

### Behavioral Analysis (0-100 points)
- Delivery without order: +40
- Bank alert without activity: +35
- Password reset without request: +40
- Payment without subscription: +35

## 🍯 Honeypot System

The honeypot engine deploys AI bots that:

1. **Engage Attackers**: Respond with realistic confused victim messages
2. **Waste Time**: String along attackers for extended periods
3. **Gather Intelligence**: Extract IP addresses, tactics, and patterns
4. **Track Campaigns**: Monitor attacker behavior over time

Honeypots generate realistic responses like:
- "Your link isn't working, can you resend?"
- "My antivirus is blocking it"
- "I entered my details but nothing happened"
- "Is this legitimate? Can you verify your identity?"

## 🔄 Real-Time Features

### WebSocket Events

**From Server:**
```javascript
// New threat detected and broadcast
socket.on('new-threat', (threat) => {
  // { sender, subject, riskScore, verdict, indicators, timestamp }
});

// Honeypot deployed on threat
socket.on('honeypot-deployed', (data) => {
  // { id, threat, subject }
});

// Initial data on connection
socket.on('initial-data', (data) => {
  // { stats, threats, campaigns, honeypotStats, analytics }
});
```

**From Client:**
```javascript
// No explicit events needed - dashboard subscribes to all
socket.emit('connect');
```

## 📈 Analytics & Predictions

The predictive engine provides:

- **Threat Trends**: 24-hour attack timeline
- **Top Tactics**: Most common attack methods
- **Target Industries**: Which industries are targeted most
- **Peak Attack Times**: When attackers are most active
- **Risk Predictions**: Expected threat level for next period
- **Performance Metrics**: Detection rate, false positives, response time

## 🔒 Security & Privacy

- No external API keys required
- All processing done locally
- No data sent to third parties
- In-memory storage (rebuilds on restart)
- CORS enabled for localhost development

## 🎨 UI/UX Design

### Dashboard Theme
- Dark gradient background (purple/slate theme)
- Glassmorphism cards with backdrop blur
- Smooth animations and transitions
- Responsive grid layouts
- Color-coded risk levels
- Real-time stat updates

### Extension UI
- Compact 380px wide popup
- Quick scan interface
- Recent alerts list
- Color-coded results
- Professional styling

## 🛠️ Technology Stack

**Backend:**
- Node.js + Express
- Socket.io for real-time communication
- Crypto for fingerprinting
- In-memory data structures

**Frontend:**
- React 18
- Socket.io-client for real-time updates
- Axios for HTTP requests
- CSS3 with gradients and animations
- Responsive design

**Extension:**
- Manifest V3
- Content script for Gmail integration
- Service worker background script
- Chrome Storage API

## 📝 Example Usage

### Sample Phishing Email Analysis
```json
{
  "sender": "support@gmail.com",
  "subject": "URGENT: Verify Your PayPal Account Immediately",
  "body": "Your PayPal account has been suspended...",
  "urls": ["https://bit.ly/paypal-verify"]
}
```

**Result:**
```json
{
  "riskScore": 92,
  "verdict": "phishing",
  "indicators": [
    "Urgency/fear language detected",
    "Suspicious sender address",
    "Malicious URLs detected"
  ],
  "scores": {
    "content": 65,
    "sender": 40,
    "url": 90,
    "behavior": 30
  }
}
```

## 🎓 What You Learn

- Full-stack web development (Node.js, React)
- WebSocket real-time communication
- Machine learning-style pattern detection
- Chrome extension development
- Security and threat detection concepts
- Data analysis and visualization

## 🏆 Hackathon Features

✅ **Production Ready**: Complete, working system
✅ **Impressive**: Real-time collaboration and analytics
✅ **Functional**: All components integrated and working
✅ **Scalable**: Can handle many threats in real-time
✅ **Documented**: Well-commented code with clear structure
✅ **Responsive**: Works on desktop and mobile

## 📚 Additional Notes

- Threat data is stored in memory; resets when server restarts
- Extension works best with Gmail open in a tab
- Dashboard polls backend every 5 seconds for updates
- Honeypots simulate interactions for 20-60 minutes each
- Campaign grouping is based on sender domain and threat patterns

## 🚨 Demo Flow

1. Start backend server (shows "Server running" message)
2. Start dashboard (connects to backend via Socket.io)
3. Load extension in Chrome
4. Analyze test emails via dashboard API or extension
5. Watch real-time updates appear across all components
6. See honeypots deploy and gather intelligence
7. View analytics and predictions

## 📞 Support

For issues or questions:
1. Check console for error messages
2. Verify backend is running on port 5000
3. Check dashboard connection status
4. Review network tab in DevTools

## ⚖️ Legal Notice

This tool is for educational and security research purposes. Use responsibly and ensure you comply with all applicable laws and regulations.

---

**Built for Hackathon 🚀**
**Production-Grade Phishing Detection System**
