/**
 * PhishGuard Nexus - UI Injector
 * Injects warning banners and status indicators into Gmail
 * Uses DOM methods instead of innerHTML for Gmail's Trusted Types CSP
 */

(function () {
    'use strict';

    // ============================================
    // UI MANAGER CLASS
    // ============================================

    class PhishGuardUI {
        constructor() {
            this.currentBanner = null;
            this.statusIndicator = null;
            this.scanningOverlay = null;
            this.initialized = false;

            this.init();
        }

        init() {
            // Wait for Gmail to be ready
            this.waitForGmail().then(() => {
                this.injectStyles();
                this.initialized = true;
                console.log('[PhishGuard UI] Initialized');
            });
        }

        waitForGmail() {
            return new Promise((resolve) => {
                const check = setInterval(() => {
                    const header = document.querySelector('[role="banner"]') ||
                        document.querySelector('header');
                    if (header) {
                        clearInterval(check);
                        resolve();
                    }
                }, 500);

                setTimeout(() => {
                    clearInterval(check);
                    resolve();
                }, 15000);
            });
        }

        // ============================================
        // INJECT STYLES (CSP-safe)
        // ============================================

        injectStyles() {
            const style = document.createElement('style');
            style.textContent = `
        .phishguard-banner {
          margin: 12px 16px;
          border-radius: 16px;
          font-family: 'Google Sans', -apple-system, BlinkMacSystemFont, sans-serif;
          animation: phishguard-slideDown 0.4s ease;
          position: relative;
          z-index: 999;
        }
        @keyframes phishguard-slideDown {
          from { opacity: 0; transform: translateY(-20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .phishguard-banner-danger {
          background: linear-gradient(135deg, #1a1a2e 0%, #2d1f2f 50%, #1a1a2e 100%);
          border: 2px solid #ef4444;
          padding: 16px;
          box-shadow: 0 10px 40px rgba(239, 68, 68, 0.3);
        }
        .phishguard-banner-warning {
          background: linear-gradient(135deg, #1a1a2e 0%, #2d2a1f 50%, #1a1a2e 100%);
          border: 2px solid #f59e0b;
          padding: 16px;
          box-shadow: 0 10px 40px rgba(245, 158, 11, 0.3);
        }
        .phishguard-banner-safe {
          background: linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(16, 185, 129, 0.05));
          border: 1px solid #10b981;
          padding: 12px 16px;
        }
        .phishguard-scanning {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px 24px;
          margin: 12px 16px;
          background: linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(139, 92, 246, 0.1));
          border: 1px solid rgba(59, 130, 246, 0.3);
          border-radius: 12px;
        }
      `;
            document.head.appendChild(style);
        }

        // ============================================
        // CREATE ELEMENTS SAFELY (No innerHTML)
        // ============================================

        createElement(tag, styles = {}, textContent = '') {
            const el = document.createElement(tag);
            Object.assign(el.style, styles);
            if (textContent) el.textContent = textContent;
            return el;
        }

        // ============================================
        // SCANNING INDICATOR
        // ============================================

        showScanning() {
            this.removeBanner();

            this.scanningOverlay = this.createElement('div', {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px 24px',
                margin: '12px 16px',
                background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1), rgba(139, 92, 246, 0.1))',
                border: '1px solid rgba(59, 130, 246, 0.3)',
                borderRadius: '12px'
            });

            const spinner = this.createElement('div', {
                width: '20px',
                height: '20px',
                border: '2px solid rgba(139, 92, 246, 0.2)',
                borderTopColor: '#8b5cf6',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
                marginRight: '12px'
            });

            const text = this.createElement('span', {
                fontFamily: "'Google Sans', -apple-system, sans-serif",
                fontSize: '13px',
                color: '#a78bfa',
                fontWeight: '500'
            }, '🔍 Analyzing email...');

            this.scanningOverlay.appendChild(spinner);
            this.scanningOverlay.appendChild(text);
            this.insertIntoEmail(this.scanningOverlay);

            setTimeout(() => {
                if (this.scanningOverlay) {
                    this.scanningOverlay.remove();
                    this.scanningOverlay = null;
                }
            }, 10000);
        }

        hideScanning() {
            if (this.scanningOverlay) {
                this.scanningOverlay.remove();
                this.scanningOverlay = null;
            }
        }

        // ============================================
        // RESULT DISPLAY
        // ============================================

        showResult(result) {
            console.log('[PhishGuard UI] Showing result:', result);
            this.hideScanning();
            this.removeBanner();

            if (result.riskScore >= 70) {
                this.showPhishingWarning(result);
            } else if (result.riskScore >= 40) {
                this.showSuspiciousWarning(result);
            } else {
                this.showSafeBadge(result);
            }
        }

        showPhishingWarning(result) {
            this.currentBanner = this.createElement('div', {
                margin: '12px 16px',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #1a1a2e 0%, #2d1f2f 50%, #1a1a2e 100%)',
                border: '2px solid #ef4444',
                padding: '16px',
                boxShadow: '0 10px 40px rgba(239, 68, 68, 0.3)',
                fontFamily: "'Google Sans', -apple-system, sans-serif",
                zIndex: '999'
            });

            // Header
            const header = this.createElement('div', {
                display: 'flex',
                alignItems: 'center',
                marginBottom: '12px'
            });

            const icon = this.createElement('span', { fontSize: '24px', marginRight: '12px' }, '🚨');
            const title = this.createElement('span', {
                fontSize: '16px',
                fontWeight: '700',
                color: '#ef4444',
                flex: '1'
            }, 'PHISHING ALERT');

            const score = this.createElement('span', {
                background: 'rgba(239, 68, 68, 0.2)',
                color: '#ef4444',
                padding: '4px 12px',
                borderRadius: '8px',
                fontWeight: '700',
                fontSize: '14px'
            }, `${result.riskScore}% Risk`);

            const closeBtn = this.createElement('button', {
                background: 'none',
                border: 'none',
                color: '#ef4444',
                fontSize: '20px',
                cursor: 'pointer',
                marginLeft: '12px',
                padding: '4px 8px'
            }, '×');
            closeBtn.onclick = () => this.removeBanner();

            header.appendChild(icon);
            header.appendChild(title);
            header.appendChild(score);
            header.appendChild(closeBtn);

            // Body
            const body = this.createElement('div', {
                color: 'rgba(241, 245, 249, 0.9)',
                fontSize: '13px',
                lineHeight: '1.6'
            });

            const verdict = this.createElement('div', {
                display: 'inline-block',
                background: 'rgba(239, 68, 68, 0.2)',
                color: '#fca5a5',
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '11px',
                fontWeight: '600',
                marginBottom: '12px',
                textTransform: 'uppercase'
            }, result.verdict);
            body.appendChild(verdict);

            // Indicators
            if (result.indicators && result.indicators.length > 0) {
                const indicatorsTitle = this.createElement('div', {
                    color: 'rgba(241, 245, 249, 0.8)',
                    fontWeight: '600',
                    marginBottom: '8px',
                    fontSize: '12px'
                }, '⚠️ Threat Indicators:');
                body.appendChild(indicatorsTitle);

                const list = this.createElement('ul', {
                    margin: '0',
                    padding: '0 0 0 20px',
                    color: 'rgba(241, 245, 249, 0.85)'
                });

                result.indicators.slice(0, 5).forEach(ind => {
                    const li = this.createElement('li', { marginBottom: '4px' }, ind);
                    list.appendChild(li);
                });
                body.appendChild(list);
            }

            // Warning
            const warning = this.createElement('div', {
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                borderRadius: '8px',
                padding: '12px',
                marginTop: '12px',
                fontSize: '12px'
            }, '⛔ Do NOT click links, download attachments, or reply with personal information.');
            body.appendChild(warning);

            this.currentBanner.appendChild(header);
            this.currentBanner.appendChild(body);
            this.insertIntoEmail(this.currentBanner);
        }

        showSuspiciousWarning(result) {
            this.currentBanner = this.createElement('div', {
                margin: '12px 16px',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #1a1a2e 0%, #2d2a1f 50%, #1a1a2e 100%)',
                border: '2px solid #f59e0b',
                padding: '16px',
                boxShadow: '0 10px 40px rgba(245, 158, 11, 0.3)',
                fontFamily: "'Google Sans', -apple-system, sans-serif",
                zIndex: '999'
            });

            // Header
            const header = this.createElement('div', {
                display: 'flex',
                alignItems: 'center',
                marginBottom: '12px'
            });

            const icon = this.createElement('span', { fontSize: '24px', marginRight: '12px' }, '⚠️');
            const title = this.createElement('span', {
                fontSize: '16px',
                fontWeight: '700',
                color: '#f59e0b',
                flex: '1'
            }, 'Suspicious Email');

            const score = this.createElement('span', {
                background: 'rgba(245, 158, 11, 0.2)',
                color: '#fcd34d',
                padding: '4px 12px',
                borderRadius: '8px',
                fontWeight: '700',
                fontSize: '14px'
            }, `${result.riskScore}% Risk`);

            const closeBtn = this.createElement('button', {
                background: 'none',
                border: 'none',
                color: '#f59e0b',
                fontSize: '20px',
                cursor: 'pointer',
                marginLeft: '12px',
                padding: '4px 8px'
            }, '×');
            closeBtn.onclick = () => this.removeBanner();

            header.appendChild(icon);
            header.appendChild(title);
            header.appendChild(score);
            header.appendChild(closeBtn);

            // Body
            const body = this.createElement('div', {
                color: 'rgba(241, 245, 249, 0.9)',
                fontSize: '13px'
            });

            const tip = this.createElement('div', {
                background: 'rgba(245, 158, 11, 0.1)',
                border: '1px solid rgba(245, 158, 11, 0.2)',
                borderRadius: '8px',
                padding: '12px',
                fontSize: '12px'
            }, '💡 Verify the sender\'s identity before clicking any links.');
            body.appendChild(tip);

            this.currentBanner.appendChild(header);
            this.currentBanner.appendChild(body);
            this.insertIntoEmail(this.currentBanner);
        }

        showSafeBadge(result) {
            this.currentBanner = this.createElement('div', {
                margin: '12px 16px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(16, 185, 129, 0.05))',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                padding: '12px 16px',
                display: 'flex',
                alignItems: 'center',
                fontFamily: "'Google Sans', -apple-system, sans-serif",
                zIndex: '999'
            });

            const icon = this.createElement('span', { fontSize: '18px', marginRight: '10px' }, '✅');
            const text = this.createElement('span', {
                color: '#10b981',
                fontWeight: '600',
                fontSize: '14px',
                flex: '1'
            }, 'Email Verified Safe');

            const score = this.createElement('span', {
                color: 'rgba(16, 185, 129, 0.8)',
                fontSize: '12px'
            }, `${result.riskScore}% risk`);

            const closeBtn = this.createElement('button', {
                background: 'none',
                border: 'none',
                color: '#10b981',
                fontSize: '18px',
                cursor: 'pointer',
                marginLeft: '12px'
            }, '×');
            closeBtn.onclick = () => this.removeBanner();

            this.currentBanner.appendChild(icon);
            this.currentBanner.appendChild(text);
            this.currentBanner.appendChild(score);
            this.currentBanner.appendChild(closeBtn);

            this.insertIntoEmail(this.currentBanner);

            // Auto-remove safe badge after 8 seconds
            setTimeout(() => {
                if (this.currentBanner) {
                    this.currentBanner.style.opacity = '0';
                    this.currentBanner.style.transform = 'translateY(-10px)';
                    this.currentBanner.style.transition = 'all 0.3s ease';
                    setTimeout(() => this.removeBanner(), 300);
                }
            }, 8000);
        }

        // ============================================
        // HELPER METHODS
        // ============================================

        insertIntoEmail(element) {
            // Try to insert above the email content
            const emailContainer = document.querySelector('.nH.bkK') ||
                document.querySelector('[role="main"] .gs') ||
                document.querySelector('[role="main"]');

            if (emailContainer) {
                const insertionPoint = emailContainer.querySelector('.ha') || emailContainer.firstChild;
                if (insertionPoint && insertionPoint.parentNode) {
                    insertionPoint.parentNode.insertBefore(element, insertionPoint);
                } else {
                    emailContainer.insertBefore(element, emailContainer.firstChild);
                }
            } else {
                document.body.insertBefore(element, document.body.firstChild);
            }
            console.log('[PhishGuard UI] Banner inserted');
        }

        removeBanner() {
            if (this.currentBanner) {
                this.currentBanner.remove();
                this.currentBanner = null;
            }
            document.querySelectorAll('[id^="phishguard"]').forEach(el => el.remove());
        }

        reportEmail() {
            console.log('[PhishGuard UI] Email reported');
        }

        showDetails() {
            console.log('[PhishGuard UI] Showing details...');
        }
    }

    // Export globally
    window.PhishGuardUI = new PhishGuardUI();

    console.log('[PhishGuard] UI Injector initialized (CSP-safe version)');

})();
