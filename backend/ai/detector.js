const crypto = require('crypto');

/**
 * Main phishing detection engine with multi-layer analysis
 * Risk scoring: Content 35%, Behavioral 40%, URL 25%
 */
class PhishingDetector {
  constructor() {
    this.urgencyKeywords = [
      'urgent', 'immediately', 'suspended', 'verify now', 'verify account',
      'confirm identity', 'act now', 'hurry', 'limited time', 'expire',
      'expires', 'confirm', 'validate', 'activate', 'deactivate'
    ];

    this.fearKeywords = [
      'blocked', 'fraud', 'unauthorized', 'compromised', 'unusual activity',
      'suspicious', 'illegal', 'violation', 'alert', 'warning', 'action required',
      'critical', 'danger', 'attack', 'breach', 'malware', 'virus', 'hacked'
    ];

    this.rewardKeywords = [
      'prize', 'winner', 'congratulations', 'claim', 'free', 'bonus',
      'reward', 'money', 'cash', 'won', 'selected', 'lucky', 'benefit'
    ];

    this.freeEmailProviders = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'aol.com'];
    this.urlShorteners = ['bit.ly', 'tinyurl.com', 'short.link', 'ow.ly', 'goo.gl', 'shortened.link'];
    this.knownBusinessDomains = [
      'apple.com', 'microsoft.com', 'google.com', 'amazon.com', 'paypal.com',
      'netflix.com', 'linkedin.com', 'facebook.com', 'twitter.com', 'uber.com',
      'airbnb.com', 'dropbox.com', 'github.com', 'slack.com', 'stripe.com'
    ];
  }

  /**
   * Main analysis function
   */
  analyze(sender, subject, body, urls = [], userContext = {}) {
    try {
      const contentScore = this.analyzeContent(subject, body);
      const senderScore = this.analyzeSender(sender);
      const urlScore = this.analyzeUrls(urls, sender);
      const behaviorScore = this.analyzeBehavior(body, userContext);

      // Weighted scoring
      const riskScore = Math.round(
        (contentScore * 0.35) +
        (behaviorScore * 0.40) +
        (urlScore * 0.25) +
        (senderScore * 0.10)
      );

      const verdict = this.getVerdict(riskScore);
      const indicators = this.getTopIndicators(contentScore, senderScore, urlScore, behaviorScore);

      return {
        riskScore: Math.min(100, riskScore),
        verdict,
        indicators,
        scores: {
          content: contentScore,
          sender: senderScore,
          url: urlScore,
          behavior: behaviorScore
        }
      };
    } catch (error) {
      console.error('Detection error:', error);
      return {
        riskScore: 0,
        verdict: 'unknown',
        indicators: ['Analysis error'],
        scores: { content: 0, sender: 0, url: 0, behavior: 0 }
      };
    }
  }

  /**
   * Content Analysis: urgency, fear, reward keywords
   */
  analyzeContent(subject, body) {
    let score = 0;
    const text = `${subject} ${body}`.toLowerCase();

    // Count urgency keywords
    const urgencyMatches = this.urgencyKeywords.filter(kw => text.includes(kw));
    score += urgencyMatches.length * 15;

    // Count fear keywords
    const fearMatches = this.fearKeywords.filter(kw => text.includes(kw));
    score += fearMatches.length * 20;

    // Count reward keywords
    const rewardMatches = this.rewardKeywords.filter(kw => text.includes(kw));
    score += rewardMatches.length * 12;

    // Check for ALL CAPS sections (urgency tactic)
    const capsRatio = (text.match(/[A-Z]{5,}/g) || []).length;
    score += capsRatio * 8;

    // Check for excessive punctuation
    const punctuation = (text.match(/[!]{2,}|[\?]{2,}/g) || []).length;
    score += punctuation * 5;

    // Check for suspicious placeholders
    if (text.includes('[') && text.includes(']')) score += 15;

    return Math.min(100, score);
  }

  /**
   * Sender Analysis: free email, business keywords, numbers in email
   */
  analyzeSender(sender) {
    let score = 0;

    if (!sender) return 50; // Unknown sender is suspicious

    const senderLower = sender.toLowerCase();
    const domain = sender.split('@')[1] || '';
    const domainLower = domain.toLowerCase();

    // Free email provider posing as business
    const isFreeEmail = this.freeEmailProviders.some(free => domainLower.includes(free));
    if (isFreeEmail) {
      // Check if sender has business keywords
      if (senderLower.includes('bank') || senderLower.includes('paypal') || 
          senderLower.includes('amazon') || senderLower.includes('apple') ||
          senderLower.includes('microsoft') || senderLower.includes('support') ||
          senderLower.includes('security') || senderLower.includes('admin')) {
        score += 40; // Very suspicious
      }
    }

    // Excessive numbers in sender address
    const numberCount = (sender.match(/\d/g) || []).length;
    if (numberCount > 3) score += 20;

    // Lookalike domains (substituting letters with numbers)
    if (domainLower.includes('paypa1') || domainLower.includes('amaz0n') ||
        domainLower.includes('appl3') || domainLower.includes('goog1e')) {
      score += 60;
    }

    // Unusual TLD
    if (!domainLower.match(/\.(com|org|net|edu|gov|co\.uk|de|fr|jp)$/)) {
      score += 10;
    }

    return Math.min(100, score);
  }

  /**
   * URL Analysis: shorteners, IP addresses, suspicious keywords
   */
  analyzeUrls(urls, sender) {
    let score = 0;

    if (!urls || urls.length === 0) return 0;

    urls.forEach(url => {
      const urlLower = url.toLowerCase();

      // Check for shorteners
      if (this.urlShorteners.some(shortener => urlLower.includes(shortener))) {
        score += 30; // Shorteners hide destination
      }

      // Check for IP addresses instead of domain
      if (/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/.test(url)) {
        score += 40; // IPs are highly suspicious
      }

      // Suspicious keywords in URL
      if (urlLower.includes('verify') || urlLower.includes('secure') ||
          urlLower.includes('login') || urlLower.includes('account') ||
          urlLower.includes('confirm') || urlLower.includes('update')) {
        score += 20;
      }

      // Domain mismatch (if sender domain provided)
      if (sender) {
        const senderDomain = sender.split('@')[1];
        if (senderDomain && !urlLower.includes(senderDomain)) {
          score += 15; // URL doesn't match sender domain
        }
      }

      // Protocol mismatch (http for secure action)
      if (urlLower.startsWith('http://') && 
          (urlLower.includes('login') || urlLower.includes('verify') || urlLower.includes('account'))) {
        score += 15;
      }

      // Very long URL (trying to hide destination)
      if (url.length > 100) score += 10;
    });

    return Math.min(100, score);
  }

  /**
   * Behavioral Analysis: email matches user activity context
   */
  analyzeBehavior(body, userContext) {
    let score = 0;

    if (!userContext || Object.keys(userContext).length === 0) {
      return 30; // Unknown context = medium suspicion
    }

    const bodyLower = body.toLowerCase();

    // Delivery email without recent orders
    if (bodyLower.includes('shipment') || bodyLower.includes('delivery') || bodyLower.includes('tracking')) {
      if (!userContext.recentOrder) {
        score += 40;
      }
    }

    // Bank alert without recent activity
    if (bodyLower.includes('bank') || bodyLower.includes('account') || bodyLower.includes('transaction')) {
      if (!userContext.recentBankActivity) {
        score += 35;
      }
    }

    // Password reset without request
    if (bodyLower.includes('password') || bodyLower.includes('reset') || bodyLower.includes('change password')) {
      if (!userContext.requestedPasswordReset) {
        score += 40;
      }
    }

    // Payment/subscription without activity
    if (bodyLower.includes('billing') || bodyLower.includes('payment') || bodyLower.includes('subscription')) {
      if (!userContext.hasSubscription) {
        score += 35;
      }
    }

    return Math.min(100, score);
  }

  /**
   * Determine verdict based on risk score
   */
  getVerdict(score) {
    if (score >= 70) return 'phishing';
    if (score >= 40) return 'suspicious';
    return 'safe';
  }

  /**
   * Get top indicators of phishing
   */
  getTopIndicators(contentScore, senderScore, urlScore, behaviorScore) {
    const indicators = [];

    if (contentScore >= 40) indicators.push('Urgency/fear language detected');
    if (senderScore >= 40) indicators.push('Suspicious sender address');
    if (urlScore >= 30) indicators.push('Malicious URLs detected');
    if (behaviorScore >= 35) indicators.push('Unexpected account activity');

    if (indicators.length === 0) {
      indicators.push('No indicators found');
    }

    return indicators.slice(0, 3);
  }

  /**
   * Check if email matches known threat signature
   */
  matchesKnownThreat(signature, threatDatabase) {
    if (!threatDatabase || !signature) return false;
    return threatDatabase.has(signature);
  }

  /**
   * Generate email signature for threat matching
   */
  generateSignature(sender, subject, body) {
    const normalized = `${sender}|${subject}|${body}`.toLowerCase();
    return crypto.createHash('sha256').update(normalized).digest('hex');
  }
}

module.exports = PhishingDetector;
