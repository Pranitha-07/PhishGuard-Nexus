/**
 * PhishGuard Nexus - Email Analyzer
 * Handles email analysis and communication with backend
 */

(function () {
    'use strict';

    const API_BASE_URL = 'http://localhost:5000';

    // ============================================
    // ANALYZER CLASS
    // ============================================

    class EmailAnalyzer {
        constructor() {
            this.analysisCache = new Map();
            this.pendingAnalysis = new Set();
            this.retryCount = new Map();
            this.maxRetries = 3;
        }

        // ============================================
        // MAIN ANALYSIS METHOD
        // ============================================

        async analyzeEmail(emailData) {
            // Check cache first
            if (this.analysisCache.has(emailData.id)) {
                const cached = this.analysisCache.get(emailData.id);
                if (Date.now() - cached.timestamp < 300000) { // 5 min cache
                    this.displayResult(cached.result);
                    return cached.result;
                }
            }

            // Check if already being analyzed
            if (this.pendingAnalysis.has(emailData.id)) {
                console.log('[PhishGuard] Analysis already in progress');
                return null;
            }

            this.pendingAnalysis.add(emailData.id);

            // Show scanning indicator
            if (window.PhishGuardUI) {
                window.PhishGuardUI.showScanning();
            }

            try {
                let result;

                // Try backend first
                try {
                    result = await this.analyzeWithBackend(emailData);
                } catch (error) {
                    console.warn('[PhishGuard] Backend unavailable, using local analysis');
                    result = this.analyzeLocally(emailData);
                }

                // Cache result
                this.analysisCache.set(emailData.id, {
                    result,
                    timestamp: Date.now()
                });

                // Display result
                this.displayResult(result);

                // Report to background script
                this.reportToBackground(emailData, result);

                return result;

            } finally {
                this.pendingAnalysis.delete(emailData.id);
            }
        }

        // ============================================
        // BACKEND ANALYSIS
        // ============================================

        async analyzeWithBackend(emailData) {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000);

            try {
                const response = await fetch(`${API_BASE_URL}/api/analysis/analyze`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        sender: emailData.sender,
                        subject: emailData.subject,
                        body: emailData.body,
                        urls: emailData.urls,
                        headers: emailData.headers,
                        useNexus: true
                    }),
                    signal: controller.signal
                });

                clearTimeout(timeoutId);

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }

                const result = await response.json();
                result.analysisSource = 'backend';
                return result;

            } catch (error) {
                clearTimeout(timeoutId);
                throw error;
            }
        }

        // ============================================
        // LOCAL ANALYSIS (Fallback)
        // ============================================

        analyzeLocally(emailData) {
            let riskScore = 0;
            const indicators = [];
            const details = {};

            // 1. Sender Analysis
            const senderAnalysis = this.analyzeSender(emailData.sender);
            riskScore += senderAnalysis.score;
            indicators.push(...senderAnalysis.indicators);
            details.sender = senderAnalysis;

            // 2. Subject Analysis  
            const subjectAnalysis = this.analyzeSubject(emailData.subject);
            riskScore += subjectAnalysis.score;
            indicators.push(...subjectAnalysis.indicators);
            details.subject = subjectAnalysis;

            // 3. Body Analysis
            const bodyAnalysis = this.analyzeBody(emailData.body);
            riskScore += bodyAnalysis.score;
            indicators.push(...bodyAnalysis.indicators);
            details.body = bodyAnalysis;

            // 4. URL Analysis
            const urlAnalysis = this.analyzeUrls(emailData.urls);
            riskScore += urlAnalysis.score;
            indicators.push(...urlAnalysis.indicators);
            details.urls = urlAnalysis;

            // 5. Attachment Analysis
            const attachmentAnalysis = this.analyzeAttachments(emailData.attachments);
            riskScore += attachmentAnalysis.score;
            indicators.push(...attachmentAnalysis.indicators);
            details.attachments = attachmentAnalysis;

            // Cap score at 100
            riskScore = Math.min(100, Math.max(0, riskScore));

            // Determine verdict
            let verdict, confidence;
            if (riskScore >= 70) {
                verdict = 'phishing';
                confidence = 'high';
            } else if (riskScore >= 40) {
                verdict = 'suspicious';
                confidence = 'medium';
            } else {
                verdict = 'safe';
                confidence = 'high';
            }

            return {
                success: true,
                riskScore,
                verdict,
                confidence,
                indicators: indicators.filter((v, i, a) => a.indexOf(v) === i), // Dedupe
                details,
                analysisSource: 'local',
                timestamp: Date.now()
            };
        }

        analyzeSender(sender) {
            const result = { score: 0, indicators: [], flags: [] };
            if (!sender) return result;

            const senderLower = sender.toLowerCase();

            // Suspicious TLDs
            const suspiciousTlds = ['.xyz', '.top', '.click', '.link', '.tk', '.ml', '.ga', '.cf'];
            for (const tld of suspiciousTlds) {
                if (senderLower.endsWith(tld)) {
                    result.score += 20;
                    result.indicators.push(`Suspicious TLD: ${tld}`);
                    result.flags.push('suspicious_tld');
                }
            }

            // Numbers in domain (common in phishing)
            if (/\d{3,}/.test(sender.split('@')[1] || '')) {
                result.score += 10;
                result.indicators.push('Excessive numbers in sender domain');
                result.flags.push('numeric_domain');
            }

            // Known impersonation patterns
            const impersonationPatterns = [
                { pattern: /support.*@(?!google|microsoft|apple|amazon)/i, label: 'Fake support' },
                { pattern: /security.*@(?!google|microsoft|apple)/i, label: 'Fake security' },
                { pattern: /noreply.*verify/i, label: 'Suspicious noreply' },
                { pattern: /account.*update/i, label: 'Account scam pattern' }
            ];

            for (const { pattern, label } of impersonationPatterns) {
                if (pattern.test(senderLower)) {
                    result.score += 15;
                    result.indicators.push(label);
                    result.flags.push('impersonation');
                }
            }

            return result;
        }

        analyzeSubject(subject) {
            const result = { score: 0, indicators: [], flags: [] };
            if (!subject) return result;

            const subjectLower = subject.toLowerCase();

            // Urgency keywords
            const urgencyKeywords = [
                { words: ['urgent', 'immediate', 'asap'], weight: 10 },
                { words: ['suspended', 'locked', 'disabled'], weight: 15 },
                { words: ['verify', 'confirm', 'validate'], weight: 10 },
                { words: ['expire', 'expires', 'expiration'], weight: 10 },
                { words: ['final notice', 'last warning', 'action required'], weight: 15 },
                { words: ['act now', 'limited time', 'don\'t miss'], weight: 10 }
            ];

            for (const { words, weight } of urgencyKeywords) {
                for (const word of words) {
                    if (subjectLower.includes(word)) {
                        result.score += weight;
                        result.indicators.push(`Urgency: "${word}"`);
                        result.flags.push('urgency');
                        break;
                    }
                }
            }

            // ALL CAPS
            const capsRatio = (subject.match(/[A-Z]/g) || []).length / subject.length;
            if (capsRatio > 0.5 && subject.length > 10) {
                result.score += 10;
                result.indicators.push('Excessive capitalization');
                result.flags.push('caps');
            }

            // Suspicious patterns
            if (/\$\d+/.test(subject) || /won|winner|prize|lottery/i.test(subject)) {
                result.score += 20;
                result.indicators.push('Prize/money scam indicators');
                result.flags.push('prize_scam');
            }

            return result;
        }

        analyzeBody(body) {
            const result = { score: 0, indicators: [], flags: [] };
            if (!body) return result;

            const bodyLower = body.toLowerCase();

            // Phishing phrases
            const phishingPhrases = [
                { phrase: 'click here immediately', weight: 15 },
                { phrase: 'verify your account', weight: 12 },
                { phrase: 'confirm your identity', weight: 12 },
                { phrase: 'unusual activity', weight: 10 },
                { phrase: 'suspicious activity', weight: 10 },
                { phrase: 'your account will be', weight: 12 },
                { phrase: 'update your payment', weight: 15 },
                { phrase: 'enter your password', weight: 20 },
                { phrase: 'provide your credentials', weight: 20 },
                { phrase: 'social security', weight: 15 },
                { phrase: 'bank account', weight: 10 },
                { phrase: 'credit card', weight: 10 }
            ];

            for (const { phrase, weight } of phishingPhrases) {
                if (bodyLower.includes(phrase)) {
                    result.score += weight;
                    result.indicators.push(`Phishing phrase: "${phrase}"`);
                    result.flags.push('phishing_phrase');
                }
            }

            // Request for sensitive info
            const sensitivePatterns = [
                /enter.*password/i,
                /provide.*ssn/i,
                /bank.*details/i,
                /credit.*card.*number/i,
                /wire.*transfer/i
            ];

            for (const pattern of sensitivePatterns) {
                if (pattern.test(body)) {
                    result.score += 15;
                    result.indicators.push('Requests sensitive information');
                    result.flags.push('sensitive_request');
                    break;
                }
            }

            // Poor grammar (simplified check)
            const grammarIssues = [
                /\s{2,}/g, // Multiple spaces
                /[.!?]{2,}/g, // Multiple punctuation
                /dear (user|customer|member)\b/i // Generic greeting
            ];

            for (const pattern of grammarIssues) {
                if (pattern.test(body)) {
                    result.score += 5;
                    result.indicators.push('Potential grammar/formatting issues');
                    result.flags.push('grammar');
                    break;
                }
            }

            return result;
        }

        analyzeUrls(urls) {
            const result = { score: 0, indicators: [], flags: [], suspiciousUrls: [] };
            if (!urls || urls.length === 0) return result;

            for (const url of urls.slice(0, 10)) { // Limit to first 10 URLs
                try {
                    const urlObj = new URL(url);

                    // URL shorteners
                    const shorteners = ['bit.ly', 'tinyurl.com', 'goo.gl', 't.co', 'ow.ly', 'is.gd'];
                    if (shorteners.some(s => urlObj.hostname.includes(s))) {
                        result.score += 15;
                        result.indicators.push(`URL shortener: ${urlObj.hostname}`);
                        result.flags.push('shortener');
                        result.suspiciousUrls.push(url);
                    }

                    // IP address in URL
                    if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/.test(urlObj.hostname)) {
                        result.score += 25;
                        result.indicators.push('IP address in URL');
                        result.flags.push('ip_url');
                        result.suspiciousUrls.push(url);
                    }

                    // Suspicious TLDs
                    const suspiciousTlds = ['.xyz', '.top', '.click', '.tk', '.ml', '.ga'];
                    if (suspiciousTlds.some(tld => urlObj.hostname.endsWith(tld))) {
                        result.score += 15;
                        result.indicators.push(`Suspicious domain TLD`);
                        result.flags.push('suspicious_tld');
                        result.suspiciousUrls.push(url);
                    }

                    // Lookalike domains
                    const legitDomains = ['google', 'microsoft', 'apple', 'amazon', 'paypal', 'facebook'];
                    for (const legit of legitDomains) {
                        if (urlObj.hostname.includes(legit) &&
                            !urlObj.hostname.endsWith(`.${legit}.com`) &&
                            !urlObj.hostname.match(new RegExp(`^(www\\.)?${legit}\\.com$`))) {
                            result.score += 25;
                            result.indicators.push(`Possible typosquatting: ${urlObj.hostname}`);
                            result.flags.push('typosquatting');
                            result.suspiciousUrls.push(url);
                        }
                    }

                    // Login/signin in path
                    if (/\/(login|signin|verify|confirm|secure|account)/i.test(urlObj.pathname)) {
                        result.score += 10;
                        result.indicators.push('Login-related URL path');
                        result.flags.push('login_url');
                    }

                } catch {
                    // Invalid URL
                }
            }

            return result;
        }

        analyzeAttachments(attachments) {
            const result = { score: 0, indicators: [], flags: [] };
            if (!attachments || attachments.length === 0) return result;

            const dangerousExtensions = ['.exe', '.scr', '.bat', '.cmd', '.js', '.vbs', '.ps1', '.jar'];
            const suspiciousExtensions = ['.zip', '.rar', '.7z', '.iso', '.doc', '.docm', '.xls', '.xlsm'];

            for (const attachment of attachments) {
                const attachmentLower = attachment.toLowerCase();

                for (const ext of dangerousExtensions) {
                    if (attachmentLower.endsWith(ext)) {
                        result.score += 30;
                        result.indicators.push(`Dangerous attachment: ${attachment}`);
                        result.flags.push('dangerous_attachment');
                    }
                }

                for (const ext of suspiciousExtensions) {
                    if (attachmentLower.endsWith(ext)) {
                        result.score += 10;
                        result.indicators.push(`Potentially risky attachment: ${attachment}`);
                        result.flags.push('suspicious_attachment');
                    }
                }

                // Double extension trick
                if (/\.[a-z]{2,4}\.[a-z]{2,4}$/i.test(attachmentLower)) {
                    result.score += 25;
                    result.indicators.push('Double file extension detected');
                    result.flags.push('double_extension');
                }
            }

            return result;
        }

        // ============================================
        // DISPLAY & REPORTING
        // ============================================

        displayResult(result) {
            if (window.PhishGuardUI) {
                window.PhishGuardUI.showResult(result);
            }
        }

        reportToBackground(emailData, result) {
            chrome.runtime.sendMessage({
                action: 'logThreat',
                threatData: {
                    sender: emailData.sender,
                    subject: emailData.subject,
                    riskScore: result.riskScore,
                    verdict: result.verdict,
                    indicators: result.indicators,
                    analysisSource: result.analysisSource,
                    timestamp: Date.now()
                }
            });
        }

        // ============================================
        // UTILITIES
        // ============================================

        clearCache() {
            this.analysisCache.clear();
        }

        getCacheStats() {
            return {
                size: this.analysisCache.size,
                pending: this.pendingAnalysis.size
            };
        }
    }

    // Export globally
    window.PhishGuardAnalyzer = new EmailAnalyzer();

    console.log('[PhishGuard] Email Analyzer initialized');

})();
