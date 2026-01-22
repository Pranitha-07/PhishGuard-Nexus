import sys
import json
import asyncio
from core.detector import PhishingDetector

async def test():
    detector = PhishingDetector()
    try:
        result = detector.analyze(
            sender='mylapalliakash@learnflu.com',
            subject='MSME & SKILL INDIA CERTIFIED INTERNSHIP PROGRAM WITH TCS, GOOGLE & IBM',
            body='Apply here: https://forms.gle/v4FwbHHCwqownWBb8. Limited seats available.',
            urls=['https://forms.gle/v4FwbHHCwqownWBb8']
        )
        with open('prediction_result.txt', 'w') as f:
            json.dump(result, f, indent=2)
        print("Analysis complete")
    except Exception as e:
        with open('prediction_result.txt', 'w') as f:
            f.write(str(e))

if __name__ == "__main__":
    asyncio.run(test())
