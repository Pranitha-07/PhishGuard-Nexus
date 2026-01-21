/**
 * Honeypot system - AI bots that engage with attackers
 * Wastes attacker time and gathers intelligence
 */
class HoneypotEngine {
  constructor() {
    this.interactions = []; // Log of all honeypot interactions
    this.timeWasted = 0; // Total minutes wasted by attackers
    this.intelligencePoints = 0; // Data points gathered
    this.confusedResponses = [
      {
        message: "Hi, I got your email but the link isn't working. Can you resend it?",
        delay: 5 * 60 * 1000, // 5 minutes
      },
      {
        message: "My antivirus is blocking the link. What's the direct URL?",
        delay: 10 * 60 * 1000, // 10 minutes
      },
      {
        message: "I tried to verify my account but nothing happened. What should I do?",
        delay: 8 * 60 * 1000, // 8 minutes
      },
      {
        message: "I entered my credentials but the page keeps loading. Is your server down?",
        delay: 15 * 60 * 1000, // 15 minutes
      },
      {
        message: "Can you confirm the email address I should send this to? I want to make sure it's secure.",
        delay: 7 * 60 * 1000, // 7 minutes
      },
      {
        message: "I'm not sure if this is legitimate. Can you verify your identity first?",
        delay: 12 * 60 * 1000, // 12 minutes
      },
      {
        message: "The link expired. Can you send a new one?",
        delay: 6 * 60 * 1000, // 6 minutes
      },
      {
        message: "Is this a required update? I'm hesitant to click external links.",
        delay: 9 * 60 * 1000, // 9 minutes
      },
      {
        message: "Got it. Do I need to respond to all these emails or just one?",
        delay: 11 * 60 * 1000, // 11 minutes
      },
      {
        message: "Thanks for the warning. I'll call your support line to verify. What's the number?",
        delay: 8 * 60 * 1000, // 8 minutes
      }
    ];
  }

  /**
   * Deploy a honeypot for suspicious email
   */
  deployHoneypot(threat, threatSignature) {
    const interaction = {
      id: this.generateInteractionId(),
      threat: threat.sender,
      subject: threat.subject,
      deployed: Date.now(),
      status: 'active',
      conversationLog: [],
      capturedData: {
        ips: new Set(),
        domains: new Set(),
        tactics: [],
        timelines: []
      },
      engagementDuration: 0,
      signature: threatSignature
    };

    // Start engagement
    this.engageWithAttacker(interaction);

    this.interactions.push(interaction);
    return interaction.id;
  }

  /**
   * Simulate engagement with attacker
   */
  engageWithAttacker(interaction) {
    const response = this.getRandomConfusedResponse();
    
    interaction.conversationLog.push({
      timestamp: Date.now(),
      from: 'honeypot',
      message: response.message,
      engagementValue: 'medium'
    });

    // Attacker might respond
    setTimeout(() => {
      this.recordAttackerResponse(interaction);
    }, response.delay);
  }

  /**
   * Simulate attacker response
   */
  recordAttackerResponse(interaction) {
    if (interaction.status !== 'active') return;

    // Randomly decide if attacker responds
    if (Math.random() > 0.7) {
      interaction.conversationLog.push({
        timestamp: Date.now(),
        from: 'attacker',
        message: this.getAttackerResponse(),
        engagementValue: 'high'
      });

      // Continue engagement
      setTimeout(() => {
        if (Math.random() > 0.6) {
          this.engageWithAttacker(interaction);
        } else {
          this.closeHoneypot(interaction);
        }
      }, Math.random() * 20 * 60 * 1000); // Random 0-20 minutes
    }
  }

  /**
   * Get random attacker-like response
   */
  getAttackerResponse() {
    const responses = [
      "Click the button to verify your account immediately.",
      "The system is closing your account due to suspicious activity.",
      "Confirm your password to restore access.",
      "You've won a prize! Click here to claim it.",
      "There's unusual activity. Update your information now.",
      "Your payment method expired. Add a new one.",
      "Security alert: Unauthorized login detected. Verify now.",
      "Re-confirm your identity to continue."
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  }

  /**
   * Get random confused response from honeypot
   */
  getRandomConfusedResponse() {
    return this.confusedResponses[Math.floor(Math.random() * this.confusedResponses.length)];
  }

  /**
   * Close honeypot and record intelligence
   */
  closeHoneypot(interaction) {
    interaction.status = 'closed';
    interaction.engagementDuration = Date.now() - interaction.deployed;

    // Calculate time wasted (in minutes)
    const minutesWasted = interaction.engagementDuration / (60 * 1000);
    this.timeWasted += minutesWasted;

    // Intelligence points based on conversation length
    const intelligencePoints = interaction.conversationLog.length * 10;
    this.intelligencePoints += intelligencePoints;

    // Simulate capturing attacker data
    if (Math.random() > 0.5) {
      interaction.capturedData.ips.add(this.simulateIPCapture());
    }

    interaction.capturedData.tactics = this.extractTactics(interaction.conversationLog);

    console.log(`🍯 Honeypot closed: ${minutesWasted.toFixed(1)} min wasted, ${intelligencePoints} intel points`);
  }

  /**
   * Simulate capturing attacker IP
   */
  simulateIPCapture() {
    return `${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`;
  }

  /**
   * Extract tactics from conversation
   */
  extractTactics(log) {
    const tactics = new Set();
    log.forEach(msg => {
      if (msg.from === 'attacker') {
        if (msg.message.toLowerCase().includes('urgency') || msg.message.toLowerCase().includes('immediately')) {
          tactics.add('Urgency pressure');
        }
        if (msg.message.toLowerCase().includes('verify') || msg.message.toLowerCase().includes('confirm')) {
          tactics.add('Identity verification scam');
        }
        if (msg.message.toLowerCase().includes('payment') || msg.message.toLowerCase().includes('card')) {
          tactics.add('Financial theft');
        }
        if (msg.message.toLowerCase().includes('prize') || msg.message.toLowerCase().includes('won')) {
          tactics.add('Prize scam');
        }
        if (msg.message.toLowerCase().includes('unauthorized') || msg.message.toLowerCase().includes('suspicious')) {
          tactics.add('False alarm');
        }
      }
    });
    return Array.from(tactics);
  }

  /**
   * Get honeypot statistics
   */
  getStats() {
    const active = this.interactions.filter(i => i.status === 'active').length;
    const closed = this.interactions.filter(i => i.status === 'closed').length;
    
    return {
      totalDeployed: this.interactions.length,
      active,
      closed,
      timeWasted: Math.round(this.timeWasted),
      intelligencePoints: this.intelligencePoints,
      avgEngagementTime: this.interactions.length > 0 
        ? Math.round(
            this.interactions
              .filter(i => i.status === 'closed')
              .reduce((sum, i) => sum + i.engagementDuration, 0) / 
            Math.max(1, closed)
          ) / 60000
        : 0
    };
  }

  /**
   * Get recent honeypot activity
   */
  getRecentActivity(limit = 10) {
    return this.interactions
      .slice(-limit)
      .reverse()
      .map(i => ({
        id: i.id,
        threat: i.threat,
        subject: i.subject,
        deployed: i.deployed,
        status: i.status,
        engagementDuration: i.engagementDuration,
        messageCount: i.conversationLog.length,
        tactics: i.capturedData.tactics,
        ips: Array.from(i.capturedData.ips)
      }));
  }

  /**
   * Get detailed interaction logs
   */
  getInteractionLogs() {
    return this.interactions.map(i => ({
      id: i.id,
      threat: i.threat,
      subject: i.subject,
      deployed: i.deployed,
      status: i.status,
      conversation: i.conversationLog,
      capturedData: {
        ips: Array.from(i.capturedData.ips),
        tactics: i.capturedData.tactics
      }
    }));
  }

  /**
   * Generate interaction ID
   */
  generateInteractionId() {
    return `HP-${Date.now()}-${Math.random().toString(36).substring(7)}`;
  }
}

module.exports = HoneypotEngine;
