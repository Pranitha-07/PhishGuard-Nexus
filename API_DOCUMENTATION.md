# 🛡️ PhishGuard Nexus API Documentation

## Overview

The PhishGuard Nexus API provides comprehensive phishing detection and threat intelligence capabilities through a RESTful interface. All endpoints return JSON responses.

**Base URL:** `http://localhost:5000`

**Interactive Docs:** 
- Swagger UI: `http://localhost:5000/docs`
- ReDoc: `http://localhost:5000/redoc`

---

## Authentication

Currently open for hackathon demonstration. Production deployments should implement API key or OAuth2 authentication.

---

## Endpoints

### 🔍 Analysis Endpoints

#### POST `/api/v1/analyze/email`
Analyze an email for phishing threats using multi-layer detection.

**Request Body:**
```json
{
  "sender": "security@paypa1-support.com",
  "subject": "Urgent: Verify your account",
  "body": "Click here to verify your identity immediately.",
  "urls": ["http://bit.ly/suspicious-link"],
  "use_nexus": false
}
```

**Response:**
```json
{
  "success": true,
  "riskScore": 85,
  "verdict": "phishing",
  "indicators": [
    "Urgency/fear language detected",
    "Suspicious sender address",
    "Malicious URLs detected"
  ],
  "scores": {
    "content": 45,
    "sender": 60,
    "url": 70,
    "behavior": 30
  },
  "signature": "abc123...",
  "isKnownThreat": false,
  "nexusAnalysis": null
}
```

**Verdicts:**
- `safe` (0-39): No significant threats detected
- `suspicious` (40-69): Some warning signs present
- `phishing` (70-100): High-risk phishing attempt

---

#### POST `/api/v1/analyze/url`
Check a URL for malicious indicators.

**Request Body:**
```json
{
  "url": "http://bit.ly/suspicious-link"
}
```

**Response:**
```json
{
  "url": "http://bit.ly/suspicious-link",
  "is_safe": false,
  "risk_score": 45,
  "indicators": [
    "URL shortener detected",
    "Insecure HTTP protocol"
  ],
  "category": "shortener"
}
```

---

#### POST `/api/v1/analyze/bulk`
Analyze multiple emails in a single request.

**Request Body:**
```json
{
  "emails": [
    {
      "sender": "alert@bank.com",
      "subject": "Account Alert",
      "body": "Please verify your account...",
      "urls": []
    },
    {
      "sender": "newsletter@company.com",
      "subject": "Weekly Update",
      "body": "Here's your weekly summary...",
      "urls": []
    }
  ]
}
```

**Response:**
```json
{
  "results": [...],
  "summary": {
    "total": 2,
    "phishing": 1,
    "suspicious": 0,
    "safe": 1
  }
}
```

---

### 📊 Intelligence Endpoints

#### GET `/api/v1/stats`
Get comprehensive system statistics.

**Response:**
```json
{
  "totalThreats": 156,
  "activeCampaigns": 3,
  "protectedUsers": 1254,
  "timeWasted": 240,
  "intelligencePoints": 890,
  "verdicts": {
    "phishing": 89,
    "suspicious": 45,
    "safe": 22
  }
}
```

---

#### GET `/api/v1/threats`
Retrieve detected threats from the database.

**Query Parameters:**
- `limit` (int, default=50): Max threats to return (1-500)
- `verdict` (string, optional): Filter by verdict

**Example:** `GET /api/v1/threats?limit=10&verdict=phishing`

---

#### GET `/api/v1/threats/{signature}`
Get detailed information about a specific threat.

---

#### GET `/api/v1/campaigns`
Get information about active phishing campaigns.

**Response:**
```json
{
  "campaigns": [
    {
      "id": "CAMP-001",
      "name": "Global Bank Phish",
      "riskLevel": "High",
      "targetSector": "Banking",
      "senderCount": 12,
      "status": "active"
    }
  ]
}
```

---

#### GET `/api/v1/predictions`
Get predictive analytics and threat forecasting.

---

### 🤖 AI Endpoints

#### POST `/api/v1/chat`
Chat with the Nexus AI security advisor.

**Request Body:**
```json
{
  "message": "How can I identify a phishing email?",
  "context": {}
}
```

**Response:**
```json
{
  "response": "There are several key indicators to look for...",
  "confidence": 0.95
}
```

---

#### POST `/api/v1/explain`
Get a detailed AI explanation of threat analysis.

**Request Body:**
```json
{
  "sender": "suspicious@domain.com",
  "subject": "You've won!",
  "body": "Click here to claim your prize..."
}
```

---

### 📝 Reporting Endpoints

#### POST `/api/v1/report`
Report a confirmed phishing threat.

**Request Body:**
```json
{
  "sender": "phishing@attacker.com",
  "subject": "Fake Alert",
  "body": "This is a phishing email...",
  "urls": ["http://malicious.site"],
  "notes": "Received from compromised account"
}
```

---

#### POST `/api/v1/honeypot/deploy`
Manually deploy a honeypot for a threat.

---

#### GET `/api/v1/honeypot/stats`
Get honeypot deployment statistics.

---

### ⚙️ System Endpoints

#### GET `/health`
Check API health status.

**Response:**
```json
{
  "status": "OK",
  "timestamp": 1705912345.123,
  "version": "2.0.0",
  "engine": "PhishGuard Nexus"
}
```

---

## Error Handling

All errors return a JSON response with the following structure:

```json
{
  "error": "Error type",
  "detail": "Detailed error message"
}
```

**HTTP Status Codes:**
- `200`: Success
- `400`: Bad Request (invalid input)
- `404`: Not Found
- `500`: Internal Server Error

---

## Rate Limiting

Currently no rate limiting for hackathon demo. Production should implement:
- 100 requests/minute for analysis endpoints
- 1000 requests/minute for intelligence endpoints

---

## WebSocket Events

Connect to `ws://localhost:5000/socket.io` for real-time updates.

**Events:**
- `new-threat`: Emitted when a new threat is detected
- `honeypot-deployed`: Emitted when a honeypot is activated
- `threat-reported`: Emitted when a user reports a threat
- `initial-data`: Sent on connection with current stats

---

## Code Examples

### Python
```python
import requests

# Analyze an email
response = requests.post(
    "http://localhost:5000/api/v1/analyze/email",
    json={
        "sender": "alert@suspicious.com",
        "subject": "Urgent Action Required",
        "body": "Click here to verify your account...",
        "urls": ["http://bit.ly/verify"]
    }
)

result = response.json()
print(f"Verdict: {result['verdict']}, Risk: {result['riskScore']}")
```

### JavaScript
```javascript
const response = await fetch('http://localhost:5000/api/v1/analyze/email', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    sender: 'alert@suspicious.com',
    subject: 'Urgent Action Required',
    body: 'Click here to verify your account...',
    urls: ['http://bit.ly/verify']
  })
});

const result = await response.json();
console.log(`Verdict: ${result.verdict}, Risk: ${result.riskScore}`);
```

### cURL
```bash
curl -X POST http://localhost:5000/api/v1/analyze/email \
  -H "Content-Type: application/json" \
  -d '{
    "sender": "alert@suspicious.com",
    "subject": "Urgent Action Required",
    "body": "Click here to verify your account...",
    "urls": ["http://bit.ly/verify"]
  }'
```

---

## Support

For issues or questions:
- Check the interactive docs at `/docs`
- Review the source code in `backend-py/`
- Open an issue on GitHub

**Version:** 2.0.0 (Nexus Edition)
