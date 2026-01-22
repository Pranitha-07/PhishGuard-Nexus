from core.detector import PhishingDetector
import json

detector = PhishingDetector()
result = detector.analyze(
    sender='mylapalliakash@learnflu.com',
    subject='MSME & SKILL INDIA CERTIFIED INTERNSHIP PROGRAM WITH TCS, GOOGLE & IBM',
    body='Apply here: https://forms.gle/v4FwbHHCwqownWBb8',
    urls=['https://forms.gle/v4FwbHHCwqownWBb8']
)
print(json.dumps(result, indent=2))
