import uuid
import random

class HoneypotEngine:
    def __init__(self):
        self.stats = {
            "totalDeployed": 0,
            "timeWasted": 0,
            "intelligencePoints": 0
        }
        self.active_honeypots = []

    def deploy_honeypot(self, email, signature):
        honeypot_id = str(uuid.uuid4())
        self.stats["totalDeployed"] += 1
        self.stats["intelligencePoints"] += 15
        self.stats["timeWasted"] += random.randint(5, 60)
        
        self.active_honeypots.append({
            "id": honeypot_id,
            "signature": signature,
            "threat": email.get('sender'),
            "subject": email.get('subject'),
            "status": "engaging"
        })
        return honeypot_id

    def get_stats(self):
        return {
            **self.stats,
            "activeHoneypots": self.active_honeypots[-10:]
        }
