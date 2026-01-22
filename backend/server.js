const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIO = require('socket.io');
const PhishingDetector = require('./ai/detector');
const ThreatFingerprint = require('./ai/fingerprint');
const PredictiveAnalytics = require('./ai/predictor');
const HoneypotEngine = require('./ai/honeypot');
const { logger, generateMockEmail, getMockLocationFromEmail } = require('./utils/helpers');

const analysisRoutes = require('./routes/analysis');
const campaignRoutes = require('./routes/campaigns');
const honeypotRoutes = require('./routes/honeypot');
const db = require('./utils/db');
const NexusAI = require('./ai/nexus');

// Initialize Express app and Socket.io
const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.io = io;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize AI engines
const detector = new PhishingDetector();
const fingerprint = new ThreatFingerprint();
const analytics = new PredictiveAnalytics();
const honeypot = new HoneypotEngine();

// Store in app for route access
app.locals = {
  detector,
  fingerprint,
  analytics,
  honeypot,
  NexusAI,
  db,
  threatList: new Map(), // Keep in-memory for fast lookups, but sync to DB
  userStats: new Map()
};

/**
 * Socket.io connection handling
 */
io.on('connection', (socket) => {
  logger.event(`New client connected: ${socket.id}`);

  // Send initial data
  socket.emit('initial-data', {
    stats: getGlobalStats(),
    threats: Array.from(app.locals.threatList.values()).slice(-20),
    campaigns: fingerprint.getActiveCampaigns(),
    honeypotStats: honeypot.getStats(),
    analytics: analytics.getAnalytics()
  });

  socket.on('disconnect', () => {
    logger.event(`Client disconnected: ${socket.id}`);
  });
});

/**
 * API Routes
 */
app.use('/api/analysis', analysisRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/honeypot', honeypotRoutes);

/**
 * GET /api/threats
 * Get threats statistics
 */
app.get('/api/threats', (req, res) => {
  try {
    const stats = fingerprint.getStatistics();
    return res.json(stats);
  } catch (error) {
    console.error('Threats stat error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

/**
 * GET /api/predictions
 * Get predictive analytics
 */
app.get('/api/predictions', (req, res) => {
  try {
    const data = analytics.getAnalytics();
    return res.json(data);
  } catch (error) {
    console.error('Predictions error:', error);
    res.status(500).json({ error: 'Failed to fetch predictions' });
  }
});

/**
 * GET /api/stats
 * Get global statistics
 */
app.get('/api/stats', (req, res) => {
  try {
    return res.json(getGlobalStats());
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

/**
 * POST /api/test/analyze-sample
 * Analyze sample phishing email (for testing)
 */
app.post('/api/test/analyze-sample', async (req, res) => {
  try {
    const { type = 'phishing', useNexus = false } = req.body;
    const email = generateMockEmail(type);

    let analysis;
    if (useNexus) {
      analysis = await NexusAI.analyzeEmail(email.sender, email.subject, email.body);
    } else {
      analysis = detector.analyze(
        email.sender,
        email.subject,
        email.body,
        email.urls
      );
    }

    const signature = detector.generateSignature(email.sender, email.subject, email.body);
    const isKnownThreat = fingerprint.checkAgainstDatabase(signature);

    // Register threat
    if (analysis.verdict === 'phishing' || analysis.verdict === 'suspicious') {
      fingerprint.registerThreat(email, analysis.riskScore, analysis.verdict);
      analytics.recordThreat(email, analysis.riskScore, analysis.verdict, analysis.indicators || analysis.threatIndicators);

      // Save to database
      db.get('threats').push({
        ...email,
        signature,
        riskScore: analysis.riskScore,
        verdict: analysis.verdict,
        timestamp: Date.now()
      }).write();

      // Deploy honeypot
      if (analysis.riskScore >= 60) {
        const honeypotId = honeypot.deployHoneypot(email, signature);
        io.emit('honeypot-deployed', {
          id: honeypotId,
          threat: email.sender,
          subject: email.subject
        });
      }

      // Broadcast threat
      const threat = {
        timestamp: Date.now(),
        sender: email.sender,
        subject: email.subject,
        riskScore: analysis.riskScore,
        verdict: analysis.verdict,
        indicators: analysis.indicators || analysis.threatIndicators,
        location: getMockLocationFromEmail(email.sender),
        isKnownThreat,
        nexusAnalysis: analysis.analysis // Include gemini analysis if available
      };

      app.locals.threatList.set(signature, threat);
      io.emit('new-threat', threat);
    }

    return res.json({
      success: true,
      email,
      analysis: {
        riskScore: analysis.riskScore,
        verdict: analysis.verdict,
        indicators: analysis.indicators || analysis.threatIndicators,
        scores: analysis.scores,
        nexusAnalysis: analysis.analysis
      },
      isKnownThreat,
      signature
    });
  } catch (error) {
    console.error('Sample analysis error:', error);
    res.status(500).json({ error: 'Analysis failed' });
  }
});

/**
 * POST /api/chat
 * Chat with Nexus AI
 */
app.post('/api/chat', async (req, res) => {
  try {
    const { message, context } = req.body;
    const response = await NexusAI.chatbotResponse(message, context);
    res.json({ response });
  } catch (error) {
    res.status(500).json({ error: 'Chat failed' });
  }
});

/**
 * Generate global statistics
 */
function getGlobalStats() {
  const threatStats = fingerprint.getStatistics();
  const honeypotStats = honeypot.getStats();
  const analyticsData = analytics.getAnalytics();

  return {
    totalThreats: threatStats.totalThreats,
    activeCampaigns: threatStats.totalCampaigns,
    protectedUsers: Math.floor(Math.random() * 1000) + 500,
    timeWasted: honeypotStats.timeWasted,
    intelligencePoints: honeypotStats.intelligencePoints,
    verdicts: threatStats.byVerdicts,
    honeypot: honeypotStats,
    analytics: {
      avgRiskScore: analyticsData.avgRiskScore,
      phishingRate: analyticsData.phishingRate,
      detectionRate: analyticsData.detectionRate,
      falsePositives: analyticsData.falsePositives,
      responseTime: analyticsData.responseTime,
      uptime: analyticsData.uptime
    }
  };
}

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: Date.now() });
});

/**
 * Start server
 */
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  logger.header('PhishGuard Nexus - Backend Server');
  logger.success(`Server running on http://localhost:${PORT}`);
  logger.success('Socket.io listening for real-time connections');
  logger.info('Press Ctrl+C to stop the server\n');
});

// Handle shutdown
process.on('SIGINT', () => {
  logger.info('Shutting down gracefully...');
  server.close(() => {
    logger.success('Server closed');
    process.exit(0);
  });
});
