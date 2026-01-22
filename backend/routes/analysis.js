const express = require('express');
const router = express.Router();

/**
 * POST /api/analyze
 * Analyze email/URL for phishing risk
 */
router.post('/analyze', async (req, res) => {
  try {
    const { sender, subject, body, urls = [], userContext = {} } = req.body;

    if (!sender || !subject || !body) {
      return res.status(400).json({
        error: 'Missing required fields: sender, subject, body'
      });
    }

    // Get detector from request (added by server)
    const { detector, fingerprint, analytics, NexusAI } = req.app.locals;

    // Analyze email
    let analysis;
    if (req.body.useNexus) {
      analysis = await NexusAI.analyzeEmail(sender, subject, body);
    } else {
      analysis = detector.analyze(sender, subject, body, urls, userContext);
    }

    // Generate signature
    const signature = detector.generateSignature(sender, subject, body);
    const isKnownThreat = fingerprint.checkAgainstDatabase(signature);

    // If high risk, register threat and deploy honeypot
    if (analysis.verdict === 'phishing' || analysis.verdict === 'suspicious') {
      const threat = { sender, subject, body, urls, indicators: analysis.indicators };
      fingerprint.registerThreat(threat, analysis.riskScore, analysis.verdict);

      // Deploy honeypot for high-risk threats
      if (analysis.riskScore >= 60) {
        const { honeypot } = req.app.locals;
        const honeypotId = honeypot.deployHoneypot(threat, signature);

        // Emit honeypot activity to connected clients
        req.app.io.emit('honeypot-deployed', {
          id: honeypotId,
          threat: sender,
          subject
        });
      }
    }

    // Record for analytics
    analytics.recordThreat({ sender, subject, body }, analysis.riskScore, analysis.verdict, analysis.indicators);

    // Broadcast to all connected clients
    req.app.io.emit('new-threat', {
      timestamp: Date.now(),
      sender,
      subject,
      riskScore: analysis.riskScore,
      verdict: analysis.verdict,
      indicators: analysis.indicators || analysis.threatIndicators,
      isKnownThreat,
      nexusAnalysis: analysis.analysis
    });

    return res.json({
      success: true,
      riskScore: analysis.riskScore,
      verdict: analysis.verdict,
      indicators: analysis.indicators || analysis.threatIndicators,
      scores: analysis.scores,
      isKnownThreat,
      signature,
      nexusAnalysis: analysis.analysis
    });
  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ error: 'Analysis failed' });
  }
});

/**
 * POST /api/report-threat
 * Submit a threat report
 */
router.post('/report-threat', (req, res) => {
  try {
    const { sender, subject, body, urls = [] } = req.body;

    if (!sender) {
      return res.status(400).json({ error: 'Sender required' });
    }

    const { fingerprint } = req.app.locals;
    const threat = { sender, subject, body, urls };

    // Register as confirmed threat
    fingerprint.registerThreat(threat, 90, 'phishing');

    // Broadcast to all clients
    req.app.io.emit('threat-reported', {
      timestamp: Date.now(),
      sender,
      subject,
      verdict: 'phishing'
    });

    return res.json({ success: true, message: 'Threat reported and shared' });
  } catch (error) {
    console.error('Report error:', error);
    res.status(500).json({ error: 'Report failed' });
  }
});

/**
 * GET /api/threats/feed
 * Get recent threats
 */
router.get('/feed', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const { threatList } = req.app.locals;

    const threats = Array.from(threatList.values())
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);

    return res.json(threats);
  } catch (error) {
    console.error('Feed error:', error);
    res.status(500).json({ error: 'Failed to fetch feed' });
  }
});

module.exports = router;
