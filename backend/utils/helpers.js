/**
 * Utility helpers for PhishGuard backend
 */

/**
 * Pretty console logging with formatting
 */
const logger = {
  header: (title) => {
    console.log('\n┌─────────────────────────────────────────┐');
    console.log(`│ ${title.padEnd(39)} │`);
    console.log('└─────────────────────────────────────────┘');
  },

  success: (message) => {
    console.log(`✅ ${message}`);
  },

  error: (message) => {
    console.log(`❌ ${message}`);
  },

  info: (message) => {
    console.log(`ℹ️  ${message}`);
  },

  threat: (message) => {
    console.log(`⚠️  ${message}`);
  },

  event: (message) => {
    console.log(`📍 ${message}`);
  }
};

/**
 * Generate mock email for testing
 */
const generateMockEmail = (type = 'phishing') => {
  const phishingEmails = [
    {
      sender: 'security@gmail.com',
      subject: 'URGENT: Verify Your PayPal Account Immediately',
      body: `Your PayPal account has been suspended due to unusual activity. 
      Click here IMMEDIATELY to verify your identity: https://bit.ly/paypal-verify
      Your account will be permanently closed in 24 hours if not verified.`,
      urls: ['https://bit.ly/paypal-verify']
    },
    {
      sender: 'no-reply@amazon-security.co.uk',
      subject: 'ACTION REQUIRED: Confirm Your Amazon Payment Method',
      body: `Dear Valued Customer,
      We detected unauthorized access to your Amazon account from 192.168.1.1.
      VERIFY NOW: https://192.168.1.100/amazon/verify
      DO NOT SHARE THIS LINK`,
      urls: ['https://192.168.1.100/amazon/verify']
    },
    {
      sender: 'alerts@yourbank.ru',
      subject: 'FRAUD ALERT: Suspicious Transaction Detected',
      body: `YOUR ACCOUNT HAS BEEN COMPROMISED!
      A transaction for $5,000 was attempted. If this wasn't you, click below IMMEDIATELY.
      https://tinyurl.com/bankverify2024
      URGENT: Respond within 1 hour or your account will be locked.`,
      urls: ['https://tinyurl.com/bankverify2024']
    },
    {
      sender: 'billing@netflix123.net',
      subject: 'Renew Your Subscription Now - Payment Failed',
      body: `Hi! Your Netflix subscription expired. Update your payment method to continue watching:
      Click here: https://verify-netflix.click/account-renewal
      Your access will be terminated in 48 hours.`,
      urls: ['https://verify-netflix.click/account-renewal']
    },
    {
      sender: 'support@appl3.net',
      subject: 'Your iCloud Account Will Be Deleted - URGENT ACTION REQUIRED',
      body: `We are writing to inform you that your iCloud account will be deleted due to lack of activity.
      Please click the link below to restore your account:
      https://short.link/icloud-restore
      This is your final warning!`,
      urls: ['https://short.link/icloud-restore']
    }
  ];

  const suspiciousEmails = [
    {
      sender: 'hr@google.com',
      subject: 'You have won $1,000,000 - Claim Your Prize',
      body: `Congratulations! You've been selected as a winner in our monthly lottery.
      Click here to claim your free bonus money: https://yourbank.example.com/claim`,
      urls: ['https://yourbank.example.com/claim']
    },
    {
      sender: 'admin@microsoft-update.net',
      subject: 'Update Your Windows Credentials',
      body: `Please verify your Microsoft account credentials to continue using Windows.
      https://verify-microsoft.net/auth`,
      urls: ['https://verify-microsoft.net/auth']
    }
  ];

  const safeEmails = [
    {
      sender: 'noreply@github.com',
      subject: 'You have a new notification',
      body: `Hi, you have a new notification on GitHub.`,
      urls: ['https://github.com']
    },
    {
      sender: 'support@slack.com',
      subject: 'Weekly digest of your Slack activity',
      body: `Here's your weekly digest of messages from your workspace.`,
      urls: ['https://slack.com']
    }
  ];

  if (type === 'phishing') {
    return phishingEmails[Math.floor(Math.random() * phishingEmails.length)];
  } else if (type === 'suspicious') {
    return suspiciousEmails[Math.floor(Math.random() * suspiciousEmails.length)];
  } else {
    return safeEmails[Math.floor(Math.random() * safeEmails.length)];
  }
};

/**
 * Get mock location from sender
 */
const getMockLocationFromEmail = (email) => {
  const domain = email.split('@')[1] || '';
  const locations = {
    'ru': { country: 'Russia', lat: 55.75, lng: 37.62 },
    'cn': { country: 'China', lat: 39.90, lng: 116.41 },
    'ng': { country: 'Nigeria', lat: 6.52, lng: 3.36 },
    'in': { country: 'India', lat: 28.61, lng: 77.23 },
    'br': { country: 'Brazil', lat: -15.79, lng: -47.88 },
    'us': { country: 'USA', lat: 37.77, lng: -122.42 },
    'uk': { country: 'UK', lat: 51.51, lng: -0.13 },
    'co.uk': { country: 'UK', lat: 51.51, lng: -0.13 }
  };

  for (const [key, location] of Object.entries(locations)) {
    if (domain.endsWith(key)) {
      return location;
    }
  }

  return { country: 'Unknown', lat: Math.random() * 180 - 90, lng: Math.random() * 360 - 180 };
};

/**
 * Validate email format
 */
const isValidEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

/**
 * Extract domain from email
 */
const extractDomain = (email) => {
  const parts = email.split('@');
  return parts.length === 2 ? parts[1] : null;
};

/**
 * Simulate network delay
 */
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

module.exports = {
  logger,
  generateMockEmail,
  getMockLocationFromEmail,
  isValidEmail,
  extractDomain,
  delay
};
