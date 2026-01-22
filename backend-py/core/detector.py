import re
import hashlib

class PhishingDetector:
    def __init__(self):
        self.urgency_keywords = [
            'urgent', 'immediately', 'suspended', 'verify now', 'verify account',
            'confirm identity', 'act now', 'hurry', 'limited time', 'expire',
            'expires', 'confirm', 'validate', 'activate', 'deactivate'
        ]

        self.fear_keywords = [
            'blocked', 'fraud', 'unauthorized', 'compromised', 'unusual activity',
            'suspicious', 'illegal', 'violation', 'alert', 'warning', 'action required',
            'critical', 'danger', 'attack', 'breach', 'malware', 'virus', 'hacked'
        ]

        self.reward_keywords = [
            'prize', 'winner', 'congratulations', 'claim', 'free', 'bonus',
            'reward', 'money', 'cash', 'won', 'selected', 'lucky', 'benefit'
        ]

        self.free_email_providers = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'aol.com']
        self.url_shorteners = ['bit.ly', 'tinyurl.com', 'short.link', 'ow.ly', 'goo.gl', 'shortened.link', 'forms.gle', 'docs.google.com/forms']
        self.known_business_domains = [
            'apple.com', 'microsoft.com', 'google.com', 'amazon.com', 'paypal.com',
            'netflix.com', 'linkedin.com', 'facebook.com', 'twitter.com', 'uber.com',
            'airbnb.com', 'dropbox.com', 'github.com', 'slack.com', 'stripe.com'
        ]
        
        # New category for job scams
        self.scam_keywords = [
            'internship', 'job offer', 'hiring', 'work from home', 'part time', 'skills', 
            'training program', 'placement', 'stipend', 'certified', 'msme', 'skill india'
        ]

    def analyze(self, sender, subject, body, urls=None, user_context=None):
        if urls is None: urls = []
        if user_context is None: user_context = {}
        
        try:
            content_score = self.analyze_content(subject, body)
            sender_score = self.analyze_sender(sender)
            url_score = self.analyze_urls(urls, sender)
            behavior_score = self.analyze_behavior(body, user_context)

            # Weighted scoring
            risk_score = round(
                (content_score * 0.35) +
                (behavior_score * 0.40) +
                (url_score * 0.25) +
                (sender_score * 0.10)
            )

            verdict = self.get_verdict(risk_score)
            indicators = self.get_top_indicators(content_score, sender_score, url_score, behavior_score)

            return {
                "riskScore": min(100, risk_score),
                "verdict": verdict,
                "indicators": indicators,
                "scores": {
                    "content": content_score,
                    "sender": sender_score,
                    "url": url_score,
                    "behavior": behavior_score
                }
            }
        except Exception as e:
            print(f"Detection error: {e}")
            return {
                "riskScore": 0,
                "verdict": 'unknown',
                "indicators": ['Analysis error'],
                "scores": { "content": 0, "sender": 0, "url": 0, "behavior": 0 }
            }

    def analyze_content(self, subject, body):
        score = 0
        text = f"{subject} {body}".lower()

        # Count urgency keywords
        urgency_matches = [kw for kw in self.urgency_keywords if kw in text]
        score += len(urgency_matches) * 15

        # Count fear keywords
        fear_matches = [kw for kw in self.fear_keywords if kw in text]
        score += len(fear_matches) * 20

        # Count reward keywords
        reward_matches = [kw for kw in self.reward_keywords if kw in text]
        score += len(reward_matches) * 12

        # Count scam keywords (New)
        scam_matches = [kw for kw in self.scam_keywords if kw in text]
        score += len(scam_matches) * 10

        # Check for ALL CAPS (5+ letters)
        caps_blocks = len(re.findall(r'[A-Z]{5,}', f"{subject} {body}"))
        score += caps_blocks * 8

        # Check for excessive punctuation
        punctuation = len(re.findall(r'[!]{2,}|[\?]{2,}', text))
        score += punctuation * 5

        # Check for placeholders
        if '[' in text and ']' in text:
            score += 15

        return min(100, score)

    def analyze_sender(self, sender):
        score = 0
        if not sender: return 50

        sender_lower = sender.lower()
        parts = sender_lower.split('@')
        domain = parts[1] if len(parts) > 1 else ''

        # Free email posing as business
        is_free = any(free in domain for free in self.free_email_providers)
        if is_free:
            business_kw = ['bank', 'paypal', 'amazon', 'apple', 'microsoft', 'support', 'security', 'admin']
            if any(kw in sender_lower for kw in business_kw):
                score += 40

        # Numbers in sender
        numbers = len(re.findall(r'\d', sender))
        if numbers > 3: score += 20

        # Lookalike domains
        lookalikes = ['paypa1', 'amaz0n', 'appl3', 'goog1e']
        if any(lk in domain for lk in lookalikes):
            score += 60

        # Unusual TLD
        common_tlds = r'\.(com|org|net|edu|gov|co\.uk|de|fr|jp)$'
        if not re.search(common_tlds, domain):
            score += 10

        return min(100, score)

    def analyze_urls(self, urls, sender):
        score = 0
        if not urls: return 0

        for url in urls:
            url_lower = url.lower()

            # Shorteners
            if any(s in url_lower for s in self.url_shorteners):
                score += 30

            # IP address in URL
            if re.search(r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}', url):
                score += 40

            # Suspicious keywords in URL
            sus_kw = ['verify', 'secure', 'login', 'account', 'confirm', 'update']
            if any(kw in url_lower for kw in sus_kw):
                score += 20

            # Domain mismatch
            if sender:
                parts = sender.split('@')
                sender_domain = parts[1] if len(parts) > 1 else None
                if sender_domain and sender_domain not in url_lower:
                    score += 15

            # Insecure protocol for sensitive actions
            if url_lower.startswith('http://') and any(kw in url_lower for kw in ['login', 'verify', 'account']):
                score += 15

            if len(url) > 100: score += 10

        return min(100, score)

    def analyze_behavior(self, body, user_context):
        score = 0
        if not user_context: return 30
        
        body_lower = body.lower()

        patterns = [
            (['shipment', 'delivery', 'tracking'], 'recentOrder', 40),
            (['bank', 'account', 'transaction'], 'recentBankActivity', 35),
            (['password', 'reset', 'change password'], 'requestedPasswordReset', 40),
            (['billing', 'payment', 'subscription'], 'hasSubscription', 35)
        ]

        for keywords, context_key, points in patterns:
            if any(kw in body_lower for kw in keywords):
                if not user_context.get(context_key, False):
                    score += points

        return min(100, score)

    def get_verdict(self, score):
        if score >= 70: return 'phishing'
        if score >= 40: return 'suspicious'
        return 'safe'

    def get_top_indicators(self, content, sender, url, behavior):
        indicators = []
        if content >= 40: indicators.append('Urgency/fear language detected')
        if sender >= 40: indicators.append('Suspicious sender address')
        if url >= 30: indicators.append('Malicious URLs detected')
        if behavior >= 35: indicators.append('Unexpected account activity')

        if not indicators:
            indicators.append('No indicators found')
        
        return indicators[:3]

    def generate_signature(self, sender, subject, body):
        normalized = f"{sender}|{subject}|{body}".lower()
        return hashlib.sha256(normalized.encode()).hexdigest()
