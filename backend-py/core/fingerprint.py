class ThreatFingerprint:
    def __init__(self):
        self.campaigns = {} # Map of signature -> campaign data

    def check_against_database(self, signature, db_threats):
        return any(t['signature'] == signature for t in db_threats)

    def register_threat(self, email, risk_score, verdict):
        # In a real system, we'd cluster signatures. 
        # For now, let's keep it simple.
        pass

    def get_active_campaigns(self):
        # Simulated campaigns
        return [
            {
                "id": "CAMP-001",
                "name": "Global Bank Phish",
                "riskLevel": "High",
                "targetSector": "Banking",
                "senderCount": 12,
                "status": "active"
            },
            {
                "id": "CAMP-002",
                "name": "Cloud Credential Theft",
                "riskLevel": "Critical",
                "targetSector": "Technology",
                "senderCount": 45,
                "status": "active"
            }
        ]
