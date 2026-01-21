const express = require('express');
const router = express.Router();

/**
 * GET /api/honeypot/logs
 * Get honeypot activity logs
 */
router.get('/logs', (req, res) => {
  try {
    const { honeypot } = req.app.locals;
    const logs = honeypot.getInteractionLogs();

    return res.json({
      total: logs.length,
      logs: logs.slice(-20) // Last 20 interactions
    });
  } catch (error) {
    console.error('Honeypot logs error:', error);
    res.status(500).json({ error: 'Failed to fetch logs' });
  }
});

/**
 * GET /api/honeypot/activity
 * Get recent honeypot activity
 */
router.get('/activity', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const { honeypot } = req.app.locals;
    
    const activity = honeypot.getRecentActivity(limit);

    return res.json(activity);
  } catch (error) {
    console.error('Activity error:', error);
    res.status(500).json({ error: 'Failed to fetch activity' });
  }
});

/**
 * GET /api/honeypot/stats
 * Get honeypot statistics
 */
router.get('/stats', (req, res) => {
  try {
    const { honeypot } = req.app.locals;
    const stats = honeypot.getStats();

    return res.json(stats);
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

/**
 * POST /api/honeypot/interact
 * Simulate honeypot interaction (for testing)
 */
router.post('/interact', (req, res) => {
  try {
    const { threatSender, subject } = req.body;

    if (!threatSender) {
      return res.status(400).json({ error: 'threatSender required' });
    }

    const { honeypot } = req.app.locals;
    const threat = { sender: threatSender, subject: subject || 'Phishing attempt' };
    
    const honeypotId = honeypot.deployHoneypot(threat, 'test-signature');

    // Emit event
    req.app.io.emit('honeypot-deployed', {
      id: honeypotId,
      threat: threatSender,
      subject: threat.subject
    });

    return res.json({
      success: true,
      honeypotId,
      message: 'Honeypot deployed'
    });
  } catch (error) {
    console.error('Interaction error:', error);
    res.status(500).json({ error: 'Failed to deploy honeypot' });
  }
});

module.exports = router;
