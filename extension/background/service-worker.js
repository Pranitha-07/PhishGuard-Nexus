/**
 * PhishGuard Nexus - Background Service Worker
 * Manifest V3 compliant service worker with Chrome APIs
 */

const API_BASE_URL = 'http://localhost:5000';

// ============================================
// INITIALIZATION & LIFECYCLE
// ============================================

chrome.runtime.onInstalled.addListener(async (details) => {
    console.log('🛡️ PhishGuard Nexus installed:', details.reason);

    // Initialize storage
    await chrome.storage.local.set({
        stats: {
            emailsScanned: 0,
            threatsBlocked: 0,
            phishingDetected: 0,
            suspiciousDetected: 0,
            safeEmails: 0
        },
        settings: {
            autoScan: true,
            showNotifications: false, // Disabled by default - no icons available
            aiEnhanced: true,
            scanLevel: 'balanced'
        },
        recentThreats: [],
        scanHistory: [],
        lastSync: Date.now()
    });

    // Create context menu with error handling
    try {
        chrome.contextMenus.create({
            id: 'phishguard-scan',
            title: '🛡️ Scan with PhishGuard Nexus',
            contexts: ['selection', 'link']
        });
    } catch (e) {
        console.log('Context menu already exists or error:', e);
    }

    // Set up periodic alarm for stats sync
    chrome.alarms.create('syncStats', { periodInMinutes: 5 });

    console.log('🛡️ PhishGuard Nexus setup complete');
});

// ============================================
// MESSAGE HANDLING
// ============================================

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    handleMessage(message, sender).then(sendResponse);
    return true; // Keep channel open for async response
});

async function handleMessage(message, sender) {
    switch (message.action) {
        case 'analyzeEmail':
            return await analyzeEmailWithBackend(message.emailData);

        case 'getStats':
            return await chrome.storage.local.get('stats');

        case 'updateStats':
            return await updateStats(message.statUpdate);

        case 'logThreat':
            return await logThreat(message.threatData);

        case 'getSettings':
            return await chrome.storage.local.get('settings');

        case 'updateSettings':
            await chrome.storage.local.set({ settings: message.settings });
            return { success: true };

        case 'checkBackendStatus':
            return await checkBackendHealth();

        case 'getRecentThreats':
            return await chrome.storage.local.get('recentThreats');

        case 'analyzeCurrentEmail':
            // Forward to content script
            return { success: true };

        default:
            return { error: 'Unknown action' };
    }
}

// ============================================
// BACKEND COMMUNICATION
// ============================================

async function analyzeEmailWithBackend(emailData) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/v1/analyze/email`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                sender: emailData.sender,
                subject: emailData.subject,
                body: emailData.body,
                urls: emailData.urls,
                headers: emailData.headers,
                use_nexus: true
            })
        });

        if (!response.ok) {
            throw new Error(`Backend error: ${response.status}`);
        }

        const result = await response.json();

        // Update stats based on result
        await updateStats({
            emailsScanned: 1,
            ...(result.riskScore >= 70 && { phishingDetected: 1, threatsBlocked: 1 }),
            ...(result.riskScore >= 40 && result.riskScore < 70 && { suspiciousDetected: 1 }),
            ...(result.riskScore < 40 && { safeEmails: 1 })
        });

        // Log threat if detected
        if (result.riskScore >= 40) {
            await logThreat({
                sender: emailData.sender,
                subject: emailData.subject,
                riskScore: result.riskScore,
                verdict: result.verdict,
                indicators: result.indicators,
                timestamp: Date.now()
            });
        }

        return { success: true, ...result };

    } catch (error) {
        console.error('Backend analysis failed:', error);
        // Fallback to local analysis
        return performLocalAnalysis(emailData);
    }
}

async function checkBackendHealth() {
    try {
        const response = await fetch(`${API_BASE_URL}/health`, { method: 'GET' });
        const data = await response.json();
        return { online: data.status === 'OK', data };
    } catch {
        return { online: false };
    }
}

// ============================================
// LOCAL FALLBACK ANALYSIS
// ============================================

function performLocalAnalysis(emailData) {
    let riskScore = 0;
    const indicators = [];

    // Check sender patterns
    const suspiciousSenderPatterns = [
        /noreply.*security/i,
        /support.*urgent/i,
        /verify.*account/i,
        /[0-9]{5,}@/,
        /\.(xyz|top|click|link)$/i
    ];

    for (const pattern of suspiciousSenderPatterns) {
        if (pattern.test(emailData.sender)) {
            riskScore += 15;
            indicators.push(`Suspicious sender pattern: ${emailData.sender}`);
        }
    }

    // Check subject patterns
    const urgentKeywords = [
        'urgent', 'immediate', 'suspended', 'verify', 'confirm',
        'password', 'account', 'security', 'alert', 'locked',
        'expire', 'limited time', 'act now', 'final notice'
    ];

    const subject = (emailData.subject || '').toLowerCase();
    for (const keyword of urgentKeywords) {
        if (subject.includes(keyword)) {
            riskScore += 10;
            indicators.push(`Urgency keyword in subject: "${keyword}"`);
        }
    }

    // Check body patterns
    const body = (emailData.body || '').toLowerCase();
    const phishingPhrases = [
        'click here immediately',
        'verify your account',
        'confirm your identity',
        'your account will be',
        'suspended unless',
        'unusual activity',
        'update your payment',
        'enter your credentials'
    ];

    for (const phrase of phishingPhrases) {
        if (body.includes(phrase)) {
            riskScore += 12;
            indicators.push(`Phishing phrase detected: "${phrase}"`);
        }
    }

    // Check URLs
    const suspiciousUrlPatterns = [
        /bit\.ly|tinyurl|goo\.gl/i,
        /[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}/,
        /\.(xyz|top|click|link|tk|ml)$/i,
        /login.*(?!google|microsoft|apple)/i
    ];

    for (const url of (emailData.urls || [])) {
        for (const pattern of suspiciousUrlPatterns) {
            if (pattern.test(url)) {
                riskScore += 20;
                indicators.push(`Suspicious URL: ${url.substring(0, 50)}...`);
            }
        }
    }

    // Cap risk score at 100
    riskScore = Math.min(100, riskScore);

    // Determine verdict
    let verdict = 'safe';
    if (riskScore >= 70) verdict = 'phishing';
    else if (riskScore >= 40) verdict = 'suspicious';

    return {
        success: true,
        riskScore,
        verdict,
        indicators,
        analysisType: 'local',
        timestamp: Date.now()
    };
}

// ============================================
// STATS & STORAGE MANAGEMENT
// ============================================

async function updateStats(statUpdate) {
    try {
        const { stats } = await chrome.storage.local.get('stats');
        const updatedStats = { ...stats };

        for (const [key, value] of Object.entries(statUpdate)) {
            if (updatedStats[key] !== undefined) {
                updatedStats[key] += value;
            }
        }

        await chrome.storage.local.set({ stats: updatedStats });
        return { success: true, stats: updatedStats };
    } catch (error) {
        console.error('Failed to update stats:', error);
        return { success: false, error: error.message };
    }
}

async function logThreat(threatData) {
    try {
        const { recentThreats } = await chrome.storage.local.get('recentThreats');
        const threats = recentThreats || [];

        // Add new threat
        threats.unshift(threatData);

        // Keep only last 50 threats
        if (threats.length > 50) {
            threats.splice(50);
        }

        await chrome.storage.local.set({ recentThreats: threats });
        return { success: true };
    } catch (error) {
        console.error('Failed to log threat:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// CONTEXT MENU HANDLER
// ============================================

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId === 'phishguard-scan') {
        const textToAnalyze = info.selectionText || info.linkUrl;

        if (textToAnalyze) {
            const result = performLocalAnalysis({
                sender: 'Selection',
                subject: '',
                body: textToAnalyze,
                urls: info.linkUrl ? [info.linkUrl] : []
            });

            // Log result to console instead of notification
            console.log('PhishGuard Scan Result:', result);

            // Store result for popup to display
            await chrome.storage.local.set({
                lastScanResult: {
                    ...result,
                    scannedText: textToAnalyze.substring(0, 100),
                    timestamp: Date.now()
                }
            });
        }
    }
});

// ============================================
// ALARM HANDLERS
// ============================================

chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === 'syncStats') {
        try {
            await chrome.storage.local.set({ lastSync: Date.now() });
        } catch (error) {
            console.error('Stats sync failed:', error);
        }
    }
});

// ============================================
// TAB EVENTS
// ============================================

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' && tab.url?.includes('mail.google.com')) {
        // Content scripts are auto-injected via manifest
        console.log('Gmail tab detected:', tabId);
    }
});

console.log('🛡️ PhishGuard Nexus Service Worker initialized');
