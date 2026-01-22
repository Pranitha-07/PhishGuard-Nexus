import random

def generate_mock_email(type='phishing'):
    scenarios = {
        'phishing': [
            {
                "sender": "security@paypa1-support.com",
                "subject": "Urgent: Unusual activity on your account",
                "body": "We noticed a login from a new device. Please [verify your identity] immediately to avoid suspension.",
                "urls": ["http://paypa1-verify.io/login"]
            },
            {
                "sender": "admin@microsoft-security-alert.net",
                "subject": "Password Reset Confirmation",
                "body": "Your password was successfully changed. If you didn't do this, [revert it here].",
                "urls": ["https://bit.ly/secure-ms-revert"]
            }
        ],
        'safe': [
            {
                "sender": "newsletter@github.com",
                "subject": "This week in your repositories",
                "body": "Here is a summary of the activity in the repositories you follow.",
                "urls": ["https://github.com/notifications"]
            }
        ]
    }
    
    pool = scenarios.get(type, scenarios['phishing'])
    return random.choice(pool)

def get_mock_location(sender):
    locations = ["San Francisco, US", "London, UK", "New York, US", "Tokyo, JP", "Frankfurt, DE"]
    return random.choice(locations)
