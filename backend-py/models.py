from pydantic import BaseModel, Field
from typing import List, Optional
from enum import Enum

class VerdictEnum(str, Enum):
    safe = "safe"
    suspicious = "suspicious"
    phishing = "phishing"

# ============ Request Models ============

class EmailAnalysisRequest(BaseModel):
    """Request model for analyzing an email for phishing threats."""
    sender: str = Field(..., description="Email sender address", example="security@paypa1-support.com")
    subject: str = Field(..., description="Email subject line", example="Urgent: Verify your account")
    body: str = Field(..., description="Email body content", example="Click here to verify your identity immediately.")
    urls: Optional[List[str]] = Field(default=[], description="List of URLs found in the email")
    use_nexus: Optional[bool] = Field(default=False, description="Use Gemini AI for deep analysis")

class URLCheckRequest(BaseModel):
    """Request model for checking a URL for malicious indicators."""
    url: str = Field(..., description="URL to analyze", example="http://bit.ly/suspicious-link")

class ChatRequest(BaseModel):
    """Request model for chatting with the Nexus AI security advisor."""
    message: str = Field(..., description="User's security question", example="How can I identify a phishing email?")
    context: Optional[dict] = Field(default={}, description="Additional context for the AI")

class ThreatReportRequest(BaseModel):
    """Request model for reporting a confirmed phishing threat."""
    sender: str = Field(..., description="Sender of the phishing email")
    subject: Optional[str] = Field(default="", description="Subject line")
    body: Optional[str] = Field(default="", description="Email body")
    urls: Optional[List[str]] = Field(default=[], description="Malicious URLs")
    notes: Optional[str] = Field(default="", description="Additional notes from the reporter")

class BulkAnalysisRequest(BaseModel):
    """Request model for analyzing multiple emails at once."""
    emails: List[EmailAnalysisRequest] = Field(..., description="List of emails to analyze")

# ============ Response Models ============

class ScoreBreakdown(BaseModel):
    content: int = Field(..., description="Content analysis score (0-100)")
    sender: int = Field(..., description="Sender analysis score (0-100)")
    url: int = Field(..., description="URL analysis score (0-100)")
    behavior: int = Field(..., description="Behavioral analysis score (0-100)")

class AnalysisResponse(BaseModel):
    """Response model for email analysis."""
    success: bool
    risk_score: int = Field(..., description="Overall risk score (0-100)")
    verdict: VerdictEnum = Field(..., description="Final verdict: safe, suspicious, or phishing")
    indicators: List[str] = Field(..., description="List of detected threat indicators")
    scores: ScoreBreakdown = Field(..., description="Breakdown of individual scores")
    signature: str = Field(..., description="Unique threat signature for tracking")
    is_known_threat: bool = Field(..., description="Whether this matches a known threat pattern")
    nexus_analysis: Optional[str] = Field(default=None, description="Detailed AI analysis (if Nexus enabled)")

class URLCheckResponse(BaseModel):
    """Response model for URL safety check."""
    url: str
    is_safe: bool
    risk_score: int
    indicators: List[str]
    category: Optional[str] = Field(default=None, description="URL category if identified")

class StatsResponse(BaseModel):
    """Response model for system statistics."""
    total_threats: int
    active_campaigns: int
    protected_users: int
    time_wasted: int
    intelligence_points: int
    verdicts: dict

class CampaignInfo(BaseModel):
    id: str
    name: str
    risk_level: str
    target_sector: str
    sender_count: int
    status: str

class CampaignsResponse(BaseModel):
    """Response model for active threat campaigns."""
    campaigns: List[CampaignInfo]

class ChatResponse(BaseModel):
    """Response model for Nexus AI chat."""
    response: str
    confidence: Optional[float] = None

class HealthResponse(BaseModel):
    """Response model for health check."""
    status: str
    timestamp: float
    version: str = "2.0.0"
    engine: str = "PhishGuard Nexus"
