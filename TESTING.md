# PhishGuard Nexus - Sample Test Data

This directory contains sample test data and example files for testing PhishGuard Nexus.

## Sample Phishing Emails

### Example 1: PayPal Phishing
**From:** support@gmail.com
**Subject:** URGENT: Verify Your PayPal Account Immediately
**Body:**
```
Your PayPal account has been suspended due to unusual activity.
Click here IMMEDIATELY to verify your identity: https://bit.ly/paypal-verify
Your account will be permanently closed in 24 hours if not verified.
URGENT - ACT NOW!
```

**Expected Result:**
- Risk Score: 90+
- Verdict: PHISHING
- Indicators: Urgency/fear language, suspicious sender, URL shortener

---

### Example 2: Amazon Delivery Scam
**From:** no-reply@amazon-security.co.uk
**Subject:** ACTION REQUIRED: Confirm Your Amazon Payment Method
**Body:**
```
Dear Valued Customer,
We detected unauthorized access to your Amazon account from 192.168.1.1.
VERIFY NOW: https://192.168.1.100/amazon/verify
This is CRITICAL. Do NOT share this link.
If this wasn't you, update your password immediately.
```

**Expected Result:**
- Risk Score: 85+
- Verdict: PHISHING
- Indicators: IP addresses in URLs, urgency, suspicious domain

---

### Example 3: Microsoft Office 365
**From:** alerts@microsoft.net (free email impersonating Microsoft)
**Subject:** Re-confirm Your Microsoft Account Credentials
**Body:**
```
CONFIRM YOUR ACCOUNT INFORMATION NOW
To ensure the security of your Office 365 account, we need you to
verify your login credentials. Please click below:
https://verify-microsoft.net/auth
This is required within 24 hours.
```

**Expected Result:**
- Risk Score: 88+
- Verdict: PHISHING
- Indicators: Free email impersonating business, credential harvesting, urgency

---

### Example 4: Banking Fraud Alert (Suspicious)
**From:** security@bank.example.net
**Subject:** Alert: Unusual Activity on Your Account
**Body:**
```
We've detected unusual activity on your account.
Please log in to review recent transactions.
https://yourbank.example.com/verify
If this wasn't you, contact us immediately.
```

**Expected Result:**
- Risk Score: 55-65
- Verdict: SUSPICIOUS
- Indicators: Request to verify credentials, domain slightly mismatched

---

### Example 5: Netflix Billing
**From:** billing@netflix123.net
**Subject:** Your Subscription Renewal - Payment Method Update Required
**Body:**
```
Hi! Your Netflix subscription payment failed.
Update your payment method here: https://verify-netflix.click/renewal
Your access will be suspended in 48 hours without a valid payment method.
Update Now: [link]
```

**Expected Result:**
- Risk Score: 80+
- Verdict: PHISHING
- Indicators: Payment request, urgency, suspicious domain, shortener

---

### Example 6: LinkedIn Jobs Scam
**From:** jobs@linkedin-careers.com
**Subject:** Congratulations! You've Been Selected for a Job Interview
**Body:**
```
CONGRATULATIONS!
You've been selected for an exclusive job opportunity.
Click here to accept: https://tinyurl.com/linkedin-interview
This is a limited-time offer for selected candidates.
Reply with your full information within 24 hours.
```

**Expected Result:**
- Risk Score: 75+
- Verdict: PHISHING
- Indicators: Reward keywords, urgency, fake LinkedIn domain, shortener

---

### Example 7: Apple iCloud Account
**From:** support@appl3.net (lookalike domain: "appl3" instead of "apple")
**Subject:** Your iCloud Account Will Be Deleted - URGENT ACTION REQUIRED
**Body:**
```
!!!URGENT!!!
Your iCloud account will be deleted due to lack of activity.
Click here NOW to restore: https://short.link/icloud-restore
This is your FINAL WARNING!
Failure to act will result in permanent data loss.
```

**Expected Result:**
- Risk Score: 92+
- Verdict: PHISHING
- Indicators: Lookalike domain, fear language, urgency, URL shortener

---

### Example 8: Safe Email - GitHub
**From:** noreply@github.com
**Subject:** You have a new notification
**Body:**
```
Hi there! You have a new notification on GitHub.

Someone mentioned you in an issue:
https://github.com/yourrepo/issues/123

Log in to GitHub to see what's happening.
```

**Expected Result:**
- Risk Score: 15-25
- Verdict: SAFE
- Indicators: Legitimate sender, no urgency/fear, official domain

---

### Example 9: Safe Email - Slack
**From:** support@slack.com
**Subject:** Weekly digest of your Slack activity
**Body:**
```
Hi there! Here's a summary of what happened in your workspace this week.

You have 12 new messages in #general
You were mentioned 3 times
2 files were shared

Log in to see more: https://slack.com/signin
```

**Expected Result:**
- Risk Score: 10-20
- Verdict: SAFE
- Indicators: Legitimate source, no suspicious requests, official domain

---

## Testing Instructions

### Via Dashboard API
```bash
# Test high-risk phishing
curl -X POST http://localhost:5000/api/test/analyze-sample \
  -H "Content-Type: application/json" \
  -d '{"type":"phishing"}'

# Test suspicious email
curl -X POST http://localhost:5000/api/test/analyze-sample \
  -H "Content-Type: application/json" \
  -d '{"type":"suspicious"}'

# Test safe email
curl -X POST http://localhost:5000/api/test/analyze-sample \
  -H "Content-Type: application/json" \
  -d '{"type":"safe"}'
```

### Via Extension Popup
1. Click the PhishGuard Nexus icon
2. Paste one of the sample emails above
3. Click "Scan Email"
4. Review the risk score and indicators

### Via Dashboard
1. Open http://localhost:3000
2. Go to the "Threats" tab
3. Recent analyzed emails will appear in the feed
4. Stats will update automatically

## Performance Expectations

**Detection Accuracy:**
- Phishing emails: 95%+ detection rate
- False positives: < 5%
- Average analysis time: < 1ms

**Honeypot Performance:**
- Deployments: 100% on high-risk threats
- Average engagement: 10-20 minutes per honeypot
- Intelligence points: 50-200 per interaction

## Customizing Test Data

To add your own test emails, modify the `generateMockEmail()` function in:
```
backend/utils/helpers.js
```

Add a new email object to the appropriate array:
- `phishingEmails` for high-risk
- `suspiciousEmails` for medium-risk
- `safeEmails` for safe emails

---

**Test Data Version:** 1.0
**Last Updated:** 2026-01-21
