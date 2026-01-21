const crypto = require('crypto');

/**
 * Threat fingerprinting and signature generation
 * Groups similar threats into campaigns
 */
class ThreatFingerprint {
  constructor() {
    this.campaigns = new Map(); // campaignId -> campaign data
    this.threatSignatures = new Map(); // signature -> threat data
  }

  /**
   * Generate a threat signature from email components
   * Used for deduplication and campaign clustering
   */
  generateSignature(threat) {
    const { sender, subject, body, urls } = threat;
    
    // Normalize content for signature
    const normalized = `${sender}|${subject}|${body}`.toLowerCase();
    const urlString = (urls || []).join('|').toLowerCase();
    
    const hash = crypto.createHash('sha256')
      .update(normalized + urlString)
      .digest('hex');
    
    return hash;
  }

  /**
   * Generate campaign ID based on sender domain and threat pattern
   */
  generateCampaignId(sender, riskScore, threatType) {
    const domain = sender.split('@')[1] || 'unknown';
    const domainHash = crypto.createHash('sha256').update(domain).digest('hex').substring(0, 8);
    const typeCode = threatType === 'phishing' ? 'PH' : threatType === 'suspicious' ? 'SU' : 'SA';
    
    return `${typeCode}-${domainHash}`;
  }

  /**
   * Register a new threat and assign to campaign
   */
  registerThreat(threat, riskScore, verdict) {
    const signature = this.generateSignature(threat);
    
    // Check if already in database
    if (this.threatSignatures.has(signature)) {
      const existing = this.threatSignatures.get(signature);
      existing.count++;
      existing.lastSeen = Date.now();
      return existing;
    }

    // Generate campaign ID
    const campaignId = this.generateCampaignId(threat.sender, riskScore, verdict);
    
    // Create threat record
    const threatRecord = {
      signature,
      campaignId,
      sender: threat.sender,
      subject: threat.subject,
      riskScore,
      verdict,
      firstSeen: Date.now(),
      lastSeen: Date.now(),
      count: 1,
      indicators: threat.indicators || [],
      urls: threat.urls || []
    };

    // Store threat
    this.threatSignatures.set(signature, threatRecord);

    // Update campaign
    this.updateCampaign(campaignId, threatRecord);

    return threatRecord;
  }

  /**
   * Update or create campaign
   */
  updateCampaign(campaignId, threatRecord) {
    if (!this.campaigns.has(campaignId)) {
      this.campaigns.set(campaignId, {
        id: campaignId,
        created: Date.now(),
        lastActivity: Date.now(),
        threatCount: 0,
        threats: [],
        senders: new Set(),
        domains: new Set(),
        status: 'active'
      });
    }

    const campaign = this.campaigns.get(campaignId);
    campaign.threatCount++;
    campaign.lastActivity = Date.now();
    campaign.threats.push(threatRecord.signature);
    
    const domain = threatRecord.sender.split('@')[1];
    if (domain) campaign.domains.add(domain);
    campaign.senders.add(threatRecord.sender);

    // Mark as inactive if no activity in 24 hours
    if (Date.now() - campaign.lastActivity > 24 * 60 * 60 * 1000) {
      campaign.status = 'inactive';
    }
  }

  /**
   * Get campaign details
   */
  getCampaign(campaignId) {
    const campaign = this.campaigns.get(campaignId);
    if (!campaign) return null;

    return {
      id: campaign.id,
      created: campaign.created,
      lastActivity: campaign.lastActivity,
      threatCount: campaign.threatCount,
      senders: Array.from(campaign.senders),
      domains: Array.from(campaign.domains),
      status: campaign.status,
      riskLevel: campaign.threatCount > 10 ? 'critical' : campaign.threatCount > 5 ? 'high' : 'medium'
    };
  }

  /**
   * Get all active campaigns
   */
  getActiveCampaigns() {
    const campaigns = Array.from(this.campaigns.values())
      .filter(c => c.status === 'active')
      .map(c => ({
        id: c.id,
        created: c.created,
        lastActivity: c.lastActivity,
        threatCount: c.threatCount,
        senders: Array.from(c.senders).slice(0, 3), // Top 3 senders
        domains: Array.from(c.domains).slice(0, 3),
        status: c.status,
        riskLevel: c.threatCount > 10 ? 'critical' : c.threatCount > 5 ? 'high' : 'medium'
      }));

    return campaigns.sort((a, b) => b.threatCount - a.threatCount);
  }

  /**
   * Check if threat matches known signatures
   */
  checkAgainstDatabase(signature) {
    return this.threatSignatures.has(signature);
  }

  /**
   * Get threat by signature
   */
  getThreat(signature) {
    return this.threatSignatures.get(signature);
  }

  /**
   * Get total unique threats
   */
  getTotalThreats() {
    return this.threatSignatures.size;
  }

  /**
   * Get total campaigns
   */
  getTotalCampaigns() {
    return Array.from(this.campaigns.values()).filter(c => c.status === 'active').length;
  }

  /**
   * Get threat statistics
   */
  getStatistics() {
    const allThreats = Array.from(this.threatSignatures.values());
    const activeCampaigns = Array.from(this.campaigns.values()).filter(c => c.status === 'active');

    const byVerdicts = {
      phishing: allThreats.filter(t => t.verdict === 'phishing').length,
      suspicious: allThreats.filter(t => t.verdict === 'suspicious').length,
      safe: allThreats.filter(t => t.verdict === 'safe').length
    };

    return {
      totalThreats: allThreats.length,
      totalCampaigns: activeCampaigns.length,
      byVerdicts,
      highRiskCampaigns: activeCampaigns.filter(c => c.threatCount > 10).length,
      totalUniqueSenders: new Set(allThreats.map(t => t.sender)).size
    };
  }
}

module.exports = ThreatFingerprint;
