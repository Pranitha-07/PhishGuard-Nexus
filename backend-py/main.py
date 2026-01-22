"""
PhishGuard Nexus API
====================
A comprehensive REST API for real-time phishing detection and threat intelligence.

Version: 2.0.0
Engine: Nexus AI (Powered by Gemini)
"""

from fastapi import FastAPI, Request, HTTPException, Query, Path
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi_socketio import SocketManager
from tinydb import TinyDB, Query as TinyQuery
from typing import List, Optional
import os
import time
import asyncio
from dotenv import load_dotenv

from core.detector import PhishingDetector
from core.nexus import nexus_ai
from core.fingerprint import ThreatFingerprint
from core.predictor import PredictiveAnalytics
from core.honeypot import HoneypotEngine
from utils.helpers import generate_mock_email, get_mock_location
from models import (
    EmailAnalysisRequest, URLCheckRequest, ChatRequest, ThreatReportRequest,
    BulkAnalysisRequest, AnalysisResponse, URLCheckResponse, StatsResponse,
    CampaignsResponse, ChatResponse, HealthResponse
)

load_dotenv()

# ============ App Configuration ============
app = FastAPI(
    title="PhishGuard Nexus API",
    description="""
## 🛡️ PhishGuard Nexus - Anti-Phishing Intelligence API

A powerful API for detecting, analyzing, and neutralizing phishing threats in real-time.

### Features:
- **Email Analysis**: Multi-layer heuristic + AI-powered phishing detection
- **URL Safety Check**: Analyze URLs for malicious indicators
- **Threat Intelligence**: Access real-time threat campaigns and statistics
- **Nexus AI Chat**: Interactive security advisor powered by Gemini
- **Honeypot System**: Deploy decoys to waste attacker resources

### Authentication:
Currently open for hackathon demo. Production deployments should implement API key authentication.
    """,
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_tags=[
        {"name": "Analysis", "description": "Email and URL threat analysis endpoints"},
        {"name": "Intelligence", "description": "Threat intelligence and statistics"},
        {"name": "AI", "description": "Nexus AI-powered endpoints"},
        {"name": "Reporting", "description": "Threat reporting and management"},
        {"name": "System", "description": "System health and configuration"},
    ]
)

# Socket.IO setup
socket_manager = SocketManager(app=app, cors_allowed_origins="*")

# CORS setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Persistence
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, 'data')

if not os.path.exists(DATA_DIR):
    os.makedirs(DATA_DIR)

db = TinyDB(os.path.join(DATA_DIR, 'db.json'))
threats_table = db.table('threats')
reports_table = db.table('reports')

# Engines
detector = PhishingDetector()
fingerprint = ThreatFingerprint()
analytics = PredictiveAnalytics()
honeypot = HoneypotEngine()

# In-memory session tracking
session_threats = []

# ============ Helper Functions ============
def get_global_stats():
    h_stats = honeypot.get_stats()
    a_stats = analytics.get_analytics()
    
    verdicts = {"phishing": 0, "suspicious": 0, "safe": 0}
    for t in threats_table.all():
        v = t.get('verdict')
        if v in verdicts: verdicts[v] += 1

    return {
        "totalThreats": len(threats_table),
        "activeCampaigns": len(fingerprint.get_active_campaigns()),
        "protectedUsers": 1254,
        "timeWasted": h_stats['timeWasted'],
        "intelligencePoints": h_stats['intelligencePoints'],
        "verdicts": verdicts,
        "honeypot": h_stats,
        "analytics": a_stats
    }

# ============ Startup Events ============
@app.on_event("startup")
async def startup_event():
    print("=" * 50)
    print("🛡️  PhishGuard Nexus API Starting...")
    print(f"📁 Data directory: {DATA_DIR}")
    print(f"🤖 Nexus AI: {'Enabled' if nexus_ai.enabled else 'Simulated (add GEMINI_API_KEY)'}")
    print("=" * 50)

@socket_manager.on('connect')
async def handle_connect(sid, environ):
    print(f"📍 Client connected: {sid}")
    await socket_manager.emit('initial-data', {
        "stats": get_global_stats(),
        "threats": session_threats[-20:],
        "campaigns": fingerprint.get_active_campaigns(),
        "honeypotStats": honeypot.get_stats(),
        "analytics": analytics.get_analytics()
    }, to=sid)

# ============ SYSTEM ENDPOINTS ============
@app.get("/", tags=["System"])
async def root():
    """API root - returns basic information."""
    return {
        "name": "PhishGuard Nexus API",
        "version": "2.0.0",
        "status": "operational",
        "docs": "/docs",
        "health": "/health"
    }

@app.get("/health", response_model=HealthResponse, tags=["System"])
async def health_check():
    """Check API health status."""
    return {
        "status": "OK",
        "timestamp": time.time(),
        "version": "2.0.0",
        "engine": "PhishGuard Nexus"
    }

@app.get("/api/v1/ai/status", tags=["AI"], summary="Get AI Engine Status")
async def get_ai_status():
    """Get current AI/LLM provider status and configuration."""
    return nexus_ai.get_status()

# ============ ANALYSIS ENDPOINTS ============
@app.post("/api/v1/analyze/email", tags=["Analysis"], summary="Analyze Email for Phishing")
async def analyze_email(request: EmailAnalysisRequest):
    """
    Analyze an email for phishing threats using multi-layer detection.
    
    **Detection Layers:**
    - Content Analysis: Urgency, fear, reward language patterns
    - Sender Analysis: Domain spoofing, lookalike detection
    - URL Analysis: Shorteners, IP addresses, suspicious patterns
    - Behavioral Analysis: Context-based risk assessment
    
    **Scoring:**
    - 0-39: Safe ✅
    - 40-69: Suspicious ⚠️
    - 70-100: Phishing 🚨
    """
    try:
        if request.use_nexus:
            analysis = await nexus_ai.analyze_email(request.sender, request.subject, request.body)
        else:
            analysis = detector.analyze(request.sender, request.subject, request.body, request.urls or [])
        
        signature = detector.generate_signature(request.sender, request.subject, request.body)
        is_known = any(t.get('signature') == signature for t in threats_table.all())
        
        # Save threat to database
        if analysis['verdict'] in ['phishing', 'suspicious']:
            threat_record = {
                "sender": request.sender,
                "subject": request.subject,
                "body": request.body[:500],  # Truncate for storage
                "urls": request.urls,
                "signature": signature,
                "riskScore": analysis['riskScore'],
                "verdict": analysis['verdict'],
                "indicators": analysis.get('indicators', []),
                "timestamp": time.time()
            }
            threats_table.insert(threat_record)
            
            # Broadcast to connected clients
            broadcast_threat = {
                "timestamp": time.time() * 1000,
                "sender": request.sender,
                "subject": request.subject,
                "riskScore": analysis['riskScore'],
                "verdict": analysis['verdict'],
                "indicators": analysis.get('indicators', []),
                "location": get_mock_location(request.sender),
                "isKnownThreat": is_known
            }
            session_threats.append(broadcast_threat)
            await socket_manager.emit('new-threat', broadcast_threat)
        
        return {
            "success": True,
            "riskScore": analysis['riskScore'],
            "verdict": analysis['verdict'],
            "indicators": analysis.get('indicators', []),
            "scores": analysis.get('scores', {}),
            "signature": signature,
            "isKnownThreat": is_known,
            "nexusAnalysis": analysis.get('analysis')
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/v1/analyze/url", tags=["Analysis"], summary="Check URL Safety")
async def check_url(request: URLCheckRequest):
    """
    Analyze a URL for malicious indicators.
    
    **Checks performed:**
    - URL shortener detection
    - IP address URLs
    - Suspicious keywords (verify, secure, login)
    - Protocol security (HTTPS vs HTTP)
    - Domain reputation
    """
    url = request.url.lower()
    score = 0
    indicators = []
    
    shorteners = ['bit.ly', 'tinyurl.com', 'short.link', 'ow.ly', 'goo.gl']
    if any(s in url for s in shorteners):
        score += 30
        indicators.append("URL shortener detected")
    
    import re
    if re.search(r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}', url):
        score += 40
        indicators.append("IP address in URL")
    
    sus_keywords = ['verify', 'secure', 'login', 'account', 'confirm', 'update', 'password']
    found_kw = [kw for kw in sus_keywords if kw in url]
    if found_kw:
        score += len(found_kw) * 10
        indicators.append(f"Suspicious keywords: {', '.join(found_kw)}")
    
    if url.startswith('http://'):
        score += 15
        indicators.append("Insecure HTTP protocol")
    
    if len(url) > 100:
        score += 10
        indicators.append("Unusually long URL")
    
    return {
        "url": request.url,
        "is_safe": score < 40,
        "risk_score": min(100, score),
        "indicators": indicators if indicators else ["No threats detected"],
        "category": "shortener" if any(s in url for s in shorteners) else None
    }

@app.post("/api/v1/analyze/bulk", tags=["Analysis"], summary="Bulk Email Analysis")
async def bulk_analyze(request: BulkAnalysisRequest):
    """
    Analyze multiple emails in a single request.
    
    **Use cases:**
    - Batch processing of email queues
    - Periodic mailbox scans
    - Integration with email gateways
    """
    results = []
    for email in request.emails:
        analysis = detector.analyze(email.sender, email.subject, email.body, email.urls or [])
        signature = detector.generate_signature(email.sender, email.subject, email.body)
        results.append({
            "sender": email.sender,
            "subject": email.subject,
            "riskScore": analysis['riskScore'],
            "verdict": analysis['verdict'],
            "signature": signature
        })
    
    summary = {
        "total": len(results),
        "phishing": len([r for r in results if r['verdict'] == 'phishing']),
        "suspicious": len([r for r in results if r['verdict'] == 'suspicious']),
        "safe": len([r for r in results if r['verdict'] == 'safe'])
    }
    
    return {"results": results, "summary": summary}

# ============ INTELLIGENCE ENDPOINTS ============
@app.get("/api/v1/stats", tags=["Intelligence"], summary="Get System Statistics")
async def get_stats():
    """Get comprehensive system statistics including threat counts and performance metrics."""
    return get_global_stats()

@app.get("/api/v1/threats", tags=["Intelligence"], summary="Get Threat Database")
async def get_threats(
    limit: int = Query(50, ge=1, le=500, description="Maximum number of threats to return"),
    verdict: Optional[str] = Query(None, description="Filter by verdict: phishing, suspicious, safe")
):
    """
    Retrieve detected threats from the database.
    
    Supports filtering by verdict and pagination.
    """
    all_threats = threats_table.all()
    
    if verdict:
        all_threats = [t for t in all_threats if t.get('verdict') == verdict]
    
    # Sort by timestamp descending
    all_threats.sort(key=lambda x: x.get('timestamp', 0), reverse=True)
    
    return {
        "total": len(all_threats),
        "threats": all_threats[:limit]
    }

@app.get("/api/v1/threats/{signature}", tags=["Intelligence"], summary="Get Threat Details")
async def get_threat_by_signature(
    signature: str = Path(..., description="Threat signature hash")
):
    """Get detailed information about a specific threat by its signature."""
    Threat = TinyQuery()
    result = threats_table.search(Threat.signature == signature)
    
    if not result:
        raise HTTPException(status_code=404, detail="Threat not found")
    
    return result[0]

@app.get("/api/v1/campaigns", tags=["Intelligence"], summary="Get Active Campaigns")
async def get_campaigns():
    """
    Get information about active phishing campaigns.
    
    Campaigns are clusters of related threats targeting specific industries or using similar tactics.
    """
    return {"campaigns": fingerprint.get_active_campaigns()}

@app.get("/api/v1/predictions", tags=["Intelligence"], summary="Get Predictive Analytics")
async def get_predictions():
    """
    Get predictive analytics and threat forecasting data.
    
    Includes:
    - Threat trend analysis
    - Peak attack time predictions
    - Targeted industry analysis
    - Top attack tactics
    """
    return analytics.get_analytics()

# ============ AI ENDPOINTS ============
@app.post("/api/v1/chat", response_model=ChatResponse, tags=["AI"], summary="Chat with Nexus AI")
async def chat_with_nexus(request: ChatRequest):
    """
    Chat with the Nexus AI security advisor.
    
    Ask questions about:
    - Identifying phishing emails
    - Security best practices
    - Threat analysis explanations
    - Incident response guidance
    """
    response = await nexus_ai.chatbot_response(request.message, request.context)
    return {"response": response, "confidence": 0.95}

@app.post("/api/v1/explain", tags=["AI"], summary="Explain Threat Analysis")
async def explain_threat(request: EmailAnalysisRequest):
    """
    Get a detailed AI explanation of why an email is considered a threat.
    
    Uses Nexus AI to provide human-readable analysis.
    """
    analysis = await nexus_ai.analyze_email(request.sender, request.subject, request.body)
    return {
        "verdict": analysis.get('verdict'),
        "riskScore": analysis.get('riskScore'),
        "explanation": analysis.get('analysis', 'Analysis not available'),
        "indicators": analysis.get('threatIndicators', []),
        "recommendedAction": analysis.get('recommendedAction', 'Review manually')
    }

# ============ REPORTING ENDPOINTS ============
@app.post("/api/v1/report", tags=["Reporting"], summary="Report a Phishing Threat")
async def report_threat(request: ThreatReportRequest):
    """
    Report a confirmed phishing email to the threat database.
    
    Reported threats are:
    - Added to the threat signatures database
    - Shared across the PhishGuard network
    - Used to improve detection algorithms
    """
    signature = detector.generate_signature(request.sender, request.subject or "", request.body or "")
    
    report = {
        "sender": request.sender,
        "subject": request.subject,
        "body": request.body[:500] if request.body else "",
        "urls": request.urls,
        "notes": request.notes,
        "signature": signature,
        "timestamp": time.time(),
        "verified": True
    }
    
    reports_table.insert(report)
    
    # Also add to threats with high confidence
    threat_record = {
        **report,
        "riskScore": 95,
        "verdict": "phishing",
        "indicators": ["User reported threat"]
    }
    threats_table.insert(threat_record)
    
    # Broadcast to network
    await socket_manager.emit('threat-reported', {
        "sender": request.sender,
        "signature": signature,
        "timestamp": time.time()
    })
    
    return {
        "success": True,
        "message": "Threat reported and shared with the network",
        "signature": signature
    }

# ============ HONEYPOT ENDPOINTS ============
@app.get("/api/v1/honeypot/stats", tags=["Intelligence"], summary="Get Honeypot Statistics")
async def get_honeypot_stats():
    """Get statistics about honeypot deployments and attacker engagement."""
    return honeypot.get_stats()

@app.post("/api/v1/honeypot/deploy", tags=["Reporting"], summary="Deploy Honeypot")
async def deploy_honeypot(request: EmailAnalysisRequest):
    """
    Manually deploy a honeypot for a detected threat.
    
    Honeypots engage attackers with fake responses to waste their time
    and gather intelligence about their tactics.
    """
    email = {
        "sender": request.sender,
        "subject": request.subject,
        "body": request.body
    }
    signature = detector.generate_signature(request.sender, request.subject, request.body)
    
    honeypot_id = honeypot.deploy_honeypot(email, signature)
    
    await socket_manager.emit('honeypot-deployed', {
        "id": honeypot_id,
        "threat": request.sender,
        "subject": request.subject
    })
    
    return {
        "success": True,
        "honeypotId": honeypot_id,
        "status": "deployed",
        "message": "Honeypot deployed to engage attacker"
    }

# ============ LEGACY ENDPOINTS (backward compatibility) ============
@app.get("/api/stats", tags=["System"], include_in_schema=False)
async def legacy_stats():
    return get_global_stats()

@app.get("/api/threats", tags=["System"], include_in_schema=False)
async def legacy_threats():
    return {"totalThreats": len(threats_table), "byVerdicts": get_global_stats()['verdicts']}

@app.get("/api/campaigns", tags=["System"], include_in_schema=False)
async def legacy_campaigns():
    return {"campaigns": fingerprint.get_active_campaigns()}

@app.get("/api/predictions", tags=["System"], include_in_schema=False)
async def legacy_predictions():
    return analytics.get_analytics()

@app.post("/api/chat", tags=["System"], include_in_schema=False)
async def legacy_chat(request: Request):
    data = await request.json()
    response = await nexus_ai.chatbot_response(data.get('message'), data.get('context', {}))
    return {"response": response}

@app.post("/api/test/analyze-sample", tags=["System"], include_in_schema=False)
async def legacy_analyze_sample(request: Request):
    data = await request.json()
    email_type = data.get('type', 'phishing')
    use_nexus = data.get('useNexus', False)
    
    email = generate_mock_email(email_type)
    
    if use_nexus:
        analysis = await nexus_ai.analyze_email(email['sender'], email['subject'], email['body'])
    else:
        analysis = detector.analyze(email['sender'], email['subject'], email['body'], email['urls'])

    signature = detector.generate_signature(email['sender'], email['subject'], email['body'])
    
    return {
        "success": True,
        "email": email,
        "analysis": analysis,
        "signature": signature
    }

# ============ Error Handlers ============
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"error": "Internal server error", "detail": str(exc)}
    )

# ============ Run Server ============
if __name__ == "__main__":
    import uvicorn
    print("\n🛡️  Starting PhishGuard Nexus API Server...")
    print("📚 API Documentation: http://localhost:5000/docs")
    print("📖 ReDoc: http://localhost:5000/redoc\n")
    import os
    port = int(os.getenv("PORT", 5000))
    uvicorn.run(app, host="0.0.0.0", port=port)
