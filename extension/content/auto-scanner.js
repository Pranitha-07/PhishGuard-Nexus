/**
 * PhishGuard Nexus - Simple Auto Email Scanner
 * Automatically scans emails when opened in Gmail
 */

(function () {
    'use strict';

    console.log('[PhishGuard] 🛡️ Starting PhishGuard Nexus...');

    // Updated to point to correct V1 endpoint
    const API_URL = 'http://localhost:5000';
    let lastScannedEmail = '';
    let isScanning = false;

    // ============================================
    // PHISHING DETECTION PATTERNS
    // ============================================

    const PHISHING_PATTERNS = {
        urgentWords: ['urgent', 'immediate', 'suspended', 'verify', 'confirm', 'account', 'password', 'security', 'alert', 'locked', 'expire', 'act now', 'limited time'],
        phishingPhrases: ['click here immediately', 'verify your account', 'confirm your identity', 'unusual activity', 'suspended unless', 'update your payment', 'enter your credentials'],
        suspiciousDomains: ['.xyz', '.top', '.click', '.link', '.tk', '.ml', '.ga', '.cf'],
        shorteners: ['bit.ly', 'tinyurl.com', 'goo.gl', 't.co', 'ow.ly']
    };

    // ============================================
    // EXTRACT EMAIL DATA
    // ============================================

    // UPDATED SELECTORS FOR RELIABILITY
    function extractEmailData() {
        let sender = '';
        let subject = '';
        let body = '';
        let urls = [];

        // Get sender - PRIORITIZE .gD (currently open email header)
        // This fixes the issue of grabbing the wrong sender from the inbox list
        const senderEl = document.querySelector('.gD') || document.querySelector('span[email]');
        if (senderEl) {
            sender = senderEl.getAttribute('email') || senderEl.textContent || '';
        }

        // Get subject
        const subjectEl = document.querySelector('h2.hP') || document.querySelector('[data-thread-perm-id]');
        if (subjectEl) {
            subject = subjectEl.textContent || '';
        }

        // Get body
        const bodyEl = document.querySelector('.a3s.aiL') || document.querySelector('.ii.gt');
        if (bodyEl) {
            body = bodyEl.innerText || '';

            // Get URLs
            const links = bodyEl.querySelectorAll('a[href]');
            links.forEach(link => {
                // Filter out Google internal links to reduce noise
                if (link.href && link.href.startsWith('http') &&
                    !link.href.includes('google.com') &&
                    !link.href.includes('googleusercontent.com')) {
                    urls.push(link.href);
                }
            });
        }

        return { sender, subject, body, urls };
    }

    // ============================================
    // ANALYZE EMAIL LOCALLY
    // ============================================

    function analyzeLocally(emailData) {
        let score = 0;
        const indicators = [];

        const { sender, subject, body, urls } = emailData;
        const subjectLower = (subject || '').toLowerCase();
        const bodyLower = (body || '').toLowerCase();
        const senderLower = (sender || '').toLowerCase();

        // Check urgent words in subject
        PHISHING_PATTERNS.urgentWords.forEach(word => {
            if (subjectLower.includes(word)) {
                score += 10;
                indicators.push(`Urgency word in subject: "${word}"`);
            }
        });

        // Check phishing phrases in body
        PHISHING_PATTERNS.phishingPhrases.forEach(phrase => {
            if (bodyLower.includes(phrase)) {
                score += 15;
                indicators.push(`Phishing phrase: "${phrase}"`);
            }
        });

        // Check suspicious sender domains
        PHISHING_PATTERNS.suspiciousDomains.forEach(domain => {
            if (senderLower.includes(domain)) {
                score += 20;
                indicators.push(`Suspicious sender domain: ${domain}`);
            }
        });

        // Check URL shorteners
        urls.forEach(url => {
            PHISHING_PATTERNS.shorteners.forEach(shortener => {
                if (url.includes(shortener)) {
                    score += 20;
                    indicators.push(`URL shortener: ${shortener}`);
                }
            });
        });

        // Check for IP addresses in URLs
        urls.forEach(url => {
            if (/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/.test(url)) {
                score += 25;
                indicators.push('IP address in URL');
            }
        });

        score = Math.min(100, score);

        let verdict = 'safe';
        if (score >= 70) verdict = 'phishing';
        else if (score >= 40) verdict = 'suspicious';

        return { riskScore: score, verdict, indicators };
    }

    // ============================================
    // SHOW RESULT BANNER
    // ============================================

    function showBanner(result) {
        // Remove existing banners
        document.querySelectorAll('.phishguard-auto-banner').forEach(el => el.remove());

        const banner = document.createElement('div');
        banner.className = 'phishguard-auto-banner';

        let bgColor, borderColor, icon, title;

        if (result.riskScore >= 70) {
            bgColor = 'linear-gradient(135deg, #450a0a, #7f1d1d)';
            borderColor = '#ef4444';
            icon = '🚨';
            title = 'PHISHING ALERT';
        } else if (result.riskScore >= 40) {
            bgColor = 'linear-gradient(135deg, #451a03, #78350f)';
            borderColor = '#f59e0b';
            icon = '⚠️';
            title = 'Suspicious Email';
        } else {
            bgColor = 'linear-gradient(135deg, #052e16, #166534)';
            borderColor = '#10b981';
            icon = '✅';
            title = 'Email Verified Safe';
        }

        banner.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            width: 320px;
            background: ${bgColor};
            border: 2px solid ${borderColor};
            border-radius: 12px;
            padding: 16px;
            z-index: 999999;
            font-family: 'Google Sans', Arial, sans-serif;
            box-shadow: 0 10px 40px rgba(0,0,0,0.5);
            animation: phishguard-slide-in 0.3s ease;
        `;

        // Add animation style
        if (!document.getElementById('phishguard-auto-styles')) {
            const style = document.createElement('style');
            style.id = 'phishguard-auto-styles';
            style.textContent = `
                @keyframes phishguard-slide-in {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `;
            document.head.appendChild(style);
        }

        // Header
        const header = document.createElement('div');
        header.style.cssText = 'display:flex;align-items:center;margin-bottom:12px;';

        const iconSpan = document.createElement('span');
        iconSpan.style.cssText = 'font-size:24px;margin-right:10px;';
        iconSpan.textContent = icon;

        const titleSpan = document.createElement('span');
        titleSpan.style.cssText = `font-size:16px;font-weight:700;color:${borderColor};flex:1;`;
        titleSpan.textContent = title;

        const scoreSpan = document.createElement('span');
        scoreSpan.style.cssText = `background:${borderColor}20;color:${borderColor};padding:4px 10px;border-radius:6px;font-weight:700;font-size:14px;`;
        scoreSpan.textContent = `${result.riskScore}%`;

        const closeBtn = document.createElement('button');
        closeBtn.style.cssText = 'background:none;border:none;color:white;font-size:20px;cursor:pointer;margin-left:10px;';
        closeBtn.textContent = '×';
        closeBtn.onclick = () => banner.remove();

        header.appendChild(iconSpan);
        header.appendChild(titleSpan);
        header.appendChild(scoreSpan);
        header.appendChild(closeBtn);
        banner.appendChild(header);

        // Indicators
        if (result.indicators && result.indicators.length > 0 && result.riskScore >= 40) {
            const indicatorsList = document.createElement('div');
            indicatorsList.style.cssText = 'font-size:12px;color:rgba(255,255,255,0.85);';

            // Limit to 3 indicators for cleaner UI
            const uniqueIndicators = [...new Set(result.indicators)].slice(0, 3);
            uniqueIndicators.forEach(ind => {
                const item = document.createElement('div');
                item.style.cssText = 'padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.1);';
                item.textContent = '• ' + ind;
                indicatorsList.appendChild(item);
            });

            banner.appendChild(indicatorsList);
        }

        // Footer
        const footer = document.createElement('div');
        footer.style.cssText = 'margin-top:12px;font-size:10px;color:rgba(255,255,255,0.5);text-align:right;';
        footer.textContent = '🛡️ Protected by PhishGuard Nexus';
        banner.appendChild(footer);

        document.body.appendChild(banner);
        console.log('[PhishGuard] Banner displayed:', result.verdict);

        // Auto-hide safe banners
        if (result.riskScore < 40) {
            setTimeout(() => {
                if (banner.parentNode) {
                    banner.style.opacity = '0';
                    banner.style.transform = 'translateX(100%)';
                    banner.style.transition = 'all 0.3s ease';
                    setTimeout(() => banner.remove(), 300);
                }
            }, 5000);
        }
    }

    // ============================================
    // SCAN EMAIL
    // ============================================

    async function scanEmail() {
        if (isScanning) return;

        const emailData = extractEmailData();

        // Check if this is a new email
        const emailId = emailData.sender + emailData.subject;
        if (emailId === lastScannedEmail || !emailId) return;

        lastScannedEmail = emailId;
        isScanning = true;

        console.log('[PhishGuard] 📧 Scanning email from:', emailData.sender);

        try {
            // Delegate to background script to avoid Mixed Content (HTTPS -> HTTP) errors
            try {
                const response = await chrome.runtime.sendMessage({
                    action: 'analyzeEmail',
                    emailData: emailData
                });

                if (response && response.success) {
                    console.log('[PhishGuard] Backend result:', response);
                    showBanner(response);
                    isScanning = false;
                    return;
                }
            } catch (e) {
                console.log('[PhishGuard] Background analysis unavailable, using local analysis', e);
            }

            // Fallback to local analysis
            const result = analyzeLocally(emailData);
            console.log('[PhishGuard] Local result:', result);
            showBanner(result);

        } catch (error) {
            console.error('[PhishGuard] Scan error:', error);
        }

        isScanning = false;
    }

    // ============================================
    // AUTO-DETECT EMAIL OPENS
    // ============================================

    function isEmailOpen() {
        return document.querySelector('.a3s.aiL') || document.querySelector('.ii.gt');
    }

    function checkForEmail() {
        if (isEmailOpen()) {
            scanEmail();
        }
    }

    // Set up observer for DOM changes
    const observer = new MutationObserver(() => {
        checkForEmail();
    });

    // ============================================
    // MESSAGE LISTENER FOR POPUP
    // ============================================

    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        console.log('[PhishGuard] Message received:', request.action);

        if (request.action === 'analyzeCurrentEmail') {
            // Force scan
            lastScannedEmail = '';

            const emailData = extractEmailData();
            console.log('[PhishGuard] Manual scan - email data:', emailData);

            if (emailData.sender || emailData.body) {
                scanEmail();
                sendResponse({ success: true, message: 'Scan initiated' });
            } else {
                sendResponse({ success: false, message: 'No email open' });
            }
            return true;
        }
    });

    // Wait for Gmail to load, then start observing
    function init() {
        console.log('[PhishGuard] 🔍 Waiting for Gmail...');

        const checkGmail = setInterval(() => {
            if (document.querySelector('[role="main"]')) {
                clearInterval(checkGmail);
                console.log('[PhishGuard] ✅ Gmail detected, starting observer');

                observer.observe(document.body, {
                    childList: true,
                    subtree: true
                });

                // Also check on clicks
                document.addEventListener('click', () => {
                    setTimeout(checkForEmail, 500);
                });

                // Initial check
                setTimeout(checkForEmail, 1000);

                // Export for debugging
                window.PhishGuardAuto = {
                    scan: scanEmail,
                    extract: extractEmailData,
                    analyze: analyzeLocally
                };

                console.log('[PhishGuard] 🛡️ Auto-scanner ready!');
            }
        }, 500);
    }

    // Start
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
