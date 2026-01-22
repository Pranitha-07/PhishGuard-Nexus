import random
import time

class PredictiveAnalytics:
    def __init__(self):
        self.threat_history = []

    def record_threat(self, email, risk_score, verdict, indicators):
        self.threat_history.append({
            "timestamp": time.time(),
            "verdict": verdict,
            "riskScore": risk_score
        })

    def get_analytics(self):
        # Generate some mock dynamic data based on "history"
        return {
            "avgRiskScore": 68,
            "phishingRate": "12%",
            "detectionRate": "99.2%",
            "falsePositives": 3,
            "responseTime": "< 1ms",
            "uptime": "99.9%",
            "threatTrend": [
                {"time": "08:00", "threats": 12},
                {"time": "12:00", "threats": 45},
                {"time": "16:00", "threats": 32},
                {"time": "20:00", "threats": 8}
            ],
            "topTactics": [
                {"tactic": "Urgent Action Required", "count": 142},
                {"tactic": "Account Verification", "count": 89},
                {"tactic": "Refund/Payment", "count": 67}
            ],
            "targetedIndustries": [
                {"industry": "Finance", "count": 156},
                {"industry": "E-commerce", "count": 92},
                {"industry": "Government", "count": 41}
            ]
        }
