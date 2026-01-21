const express = require('express');
const router = express.Router();

/**
 * GET /api/campaigns
 * Get all active campaigns
 */
router.get('/', (req, res) => {
  try {
    const { fingerprint } = req.app.locals;
    const campaigns = fingerprint.getActiveCampaigns();

    return res.json({
      total: campaigns.length,
      campaigns
    });
  } catch (error) {
    console.error('Campaign fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch campaigns' });
  }
});

/**
 * GET /api/campaigns/:id
 * Get specific campaign details
 */
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { fingerprint } = req.app.locals;
    
    const campaign = fingerprint.getCampaign(id);
    if (!campaign) {
      return res.status(404).json({ error: 'Campaign not found' });
    }

    return res.json(campaign);
  } catch (error) {
    console.error('Campaign detail error:', error);
    res.status(500).json({ error: 'Failed to fetch campaign' });
  }
});

module.exports = router;
