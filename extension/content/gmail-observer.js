/**
 * PhishGuard Nexus - Gmail DOM Mutation Observer
 * Advanced email detection using MutationObserver API
 */

(function () {
    'use strict';

    // ============================================
    // CONFIGURATION
    // ============================================

    const CONFIG = {
        DEBOUNCE_DELAY: 300,
        MAX_RETRIES: 3,
        SCAN_COOLDOWN: 5000, // 5 seconds between scans of same email
        DEBUG: true  // Enabled for troubleshooting
    };

    // Track scanned emails to avoid duplicates
    const scannedEmails = new Map();
    let currentEmailId = null;
    let isProcessing = false;

    // ============================================
    // GMAIL DOM SELECTORS (Updated for 2024/2025)
    // ============================================

    const GMAIL_SELECTORS = {
        // Email container selectors
        EMAIL_CONTAINER: '[role="main"]',
        EMAIL_LIST: '[role="list"]',
        EMAIL_ITEM: '[role="listitem"]',

        // Individual email view selectors
        EMAIL_VIEW: '.nH.bkK',
        EMAIL_THREAD: '.gs',
        MESSAGE_BODY: '.a3s.aiL',
        MESSAGE_BODY_ALT: '.ii.gt',

        // Sender information
        SENDER_EMAIL: 'span[email]',
        SENDER_NAME: '.gD',
        SENDER_CONTAINER: '.gE.iv.gt',

        // Subject
        SUBJECT: 'h2.hP',
        SUBJECT_ALT: '[data-legacy-thread-id]',

        // Headers
        HEADER_CONTAINER: '.ha',
        DATE_ELEMENT: '.g3',

        // Links and attachments
        LINKS: 'a[href]',
        ATTACHMENTS: '.aZo',

        // Compose detection
        COMPOSE_WINDOW: '.nH.Hd',

        // Navigation detection
        INBOX_VIEW: '.ae4.aDM',
        CONVERSATION_VIEW: '.Bs.nH .nH'
    };

    // ============================================
    // UTILITY FUNCTIONS
    // ============================================

    function log(...args) {
        if (CONFIG.DEBUG) {
            console.log('[PhishGuard Observer]', ...args);
        }
    }

    function debounce(func, delay) {
        let timeoutId;
        return function (...args) {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => func.apply(this, args), delay);
        };
    }

    function generateEmailId(sender, subject, timestamp) {
        const str = `${sender}:${subject}:${timestamp}`;
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString(36);
    }

    // ============================================
    // EMAIL DATA EXTRACTION
    // ============================================

    function extractEmailData() {
        const emailData = {
            sender: null,
            senderName: null,
            subject: null,
            body: null,
            urls: [],
            attachments: [],
            headers: {},
            timestamp: null,
            isReply: false,
            hasExternalLinks: false
        };

        try {
            // Extract sender email
            const senderElement = document.querySelector(GMAIL_SELECTORS.SENDER_EMAIL);
            if (senderElement) {
                emailData.sender = senderElement.getAttribute('email') || senderElement.textContent;
                emailData.senderName = senderElement.getAttribute('name') ||
                    document.querySelector(GMAIL_SELECTORS.SENDER_NAME)?.textContent;
            }

            // Extract subject
            const subjectElement = document.querySelector(GMAIL_SELECTORS.SUBJECT) ||
                document.querySelector(GMAIL_SELECTORS.SUBJECT_ALT);
            if (subjectElement) {
                emailData.subject = subjectElement.textContent?.trim();
                emailData.isReply = emailData.subject?.toLowerCase().startsWith('re:') ||
                    emailData.subject?.toLowerCase().startsWith('fwd:');
            }

            // Extract body
            const bodyElement = document.querySelector(GMAIL_SELECTORS.MESSAGE_BODY) ||
                document.querySelector(GMAIL_SELECTORS.MESSAGE_BODY_ALT);
            if (bodyElement) {
                emailData.body = bodyElement.innerText?.trim();

                // Extract all URLs from body
                const links = bodyElement.querySelectorAll(GMAIL_SELECTORS.LINKS);
                links.forEach(link => {
                    const href = link.href;
                    if (href && !href.startsWith('mailto:') && href.startsWith('http')) {
                        emailData.urls.push(href);

                        // Check if link is external (not Google)
                        if (!href.includes('google.com') && !href.includes('googleapis.com')) {
                            emailData.hasExternalLinks = true;
                        }
                    }
                });

                // Deduplicate URLs
                emailData.urls = [...new Set(emailData.urls)];
            }

            // Extract attachments
            const attachments = document.querySelectorAll(GMAIL_SELECTORS.ATTACHMENTS);
            attachments.forEach(att => {
                const name = att.querySelector('.aV3')?.textContent;
                if (name) {
                    emailData.attachments.push(name);
                }
            });

            // Extract date
            const dateElement = document.querySelector(GMAIL_SELECTORS.DATE_ELEMENT);
            if (dateElement) {
                emailData.timestamp = dateElement.getAttribute('title') || dateElement.textContent;
            }

            // Generate unique ID
            emailData.id = generateEmailId(
                emailData.sender || 'unknown',
                emailData.subject || 'no-subject',
                emailData.timestamp || Date.now()
            );

        } catch (error) {
            console.error('[PhishGuard] Email extraction error:', error);
        }

        return emailData;
    }

    // ============================================
    // EMAIL CHANGE DETECTION
    // ============================================

    function isEmailView() {
        // Check if we're viewing an individual email
        const conversationView = document.querySelector(GMAIL_SELECTORS.CONVERSATION_VIEW);
        const messageBody = document.querySelector(GMAIL_SELECTORS.MESSAGE_BODY) ||
            document.querySelector(GMAIL_SELECTORS.MESSAGE_BODY_ALT);
        return conversationView && messageBody;
    }

    function hasEmailChanged() {
        const emailData = extractEmailData();

        if (!emailData.sender && !emailData.subject) {
            return false;
        }

        if (currentEmailId !== emailData.id) {
            currentEmailId = emailData.id;
            return true;
        }

        return false;
    }

    function shouldScanEmail(emailId) {
        const lastScan = scannedEmails.get(emailId);
        if (!lastScan) return true;

        // Check if cooldown has passed
        return (Date.now() - lastScan) > CONFIG.SCAN_COOLDOWN;
    }

    // ============================================
    // MAIN OBSERVER LOGIC
    // ============================================

    const processEmailChange = debounce(async () => {
        if (isProcessing) return;

        try {
            // Check if we're in email view
            if (!isEmailView()) {
                log('Not in email view');
                return;
            }

            // Check if email has changed
            if (!hasEmailChanged()) {
                log('Email has not changed');
                return;
            }

            const emailData = extractEmailData();

            // Validate email data
            if (!emailData.sender || emailData.sender === 'Unknown') {
                log('Invalid email data');
                return;
            }

            // Check scan cooldown
            if (!shouldScanEmail(emailData.id)) {
                log('Email recently scanned, skipping');
                return;
            }

            isProcessing = true;
            log('Processing email:', emailData.sender, emailData.subject);

            // Mark as scanned
            scannedEmails.set(emailData.id, Date.now());

            // Send to analyzer
            if (window.PhishGuardAnalyzer) {
                await window.PhishGuardAnalyzer.analyzeEmail(emailData);
            } else {
                // Fallback: send message to background script
                chrome.runtime.sendMessage({
                    action: 'analyzeEmail',
                    emailData
                }, (response) => {
                    if (response?.success && window.PhishGuardUI) {
                        window.PhishGuardUI.showResult(response);
                    }
                });
            }

        } catch (error) {
            console.error('[PhishGuard Observer] Error:', error);
        } finally {
            isProcessing = false;
        }
    }, CONFIG.DEBOUNCE_DELAY);

    // ============================================
    // MUTATION OBSERVER SETUP
    // ============================================

    function createObserver() {
        const observer = new MutationObserver((mutations) => {
            let shouldProcess = false;

            for (const mutation of mutations) {
                // Check for significant DOM changes
                if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                    for (const node of mutation.addedNodes) {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            // Check if this looks like email content being added
                            const element = node;
                            if (
                                element.matches?.(GMAIL_SELECTORS.MESSAGE_BODY) ||
                                element.matches?.(GMAIL_SELECTORS.MESSAGE_BODY_ALT) ||
                                element.querySelector?.(GMAIL_SELECTORS.MESSAGE_BODY) ||
                                element.querySelector?.(GMAIL_SELECTORS.MESSAGE_BODY_ALT) ||
                                element.classList?.contains('nH') ||
                                element.classList?.contains('gs')
                            ) {
                                shouldProcess = true;
                                break;
                            }
                        }
                    }
                }

                // Check for attribute changes that might indicate email view change
                if (mutation.type === 'attributes' &&
                    (mutation.attributeName === 'class' || mutation.attributeName === 'aria-hidden')) {
                    shouldProcess = true;
                }

                if (shouldProcess) break;
            }

            if (shouldProcess) {
                processEmailChange();
            }
        });

        return observer;
    }

    // ============================================
    // CLICK LISTENER FOR EMAIL NAVIGATION
    // ============================================

    function setupClickListener() {
        document.addEventListener('click', (event) => {
            // Check if user clicked on an email row
            const emailRow = event.target.closest('[role="row"]') ||
                event.target.closest('.zA');

            if (emailRow) {
                // User clicked on email, schedule a check
                setTimeout(processEmailChange, 500);
            }
        }, true);
    }

    // ============================================
    // KEYBOARD LISTENER FOR NAVIGATION
    // ============================================

    function setupKeyboardListener() {
        document.addEventListener('keydown', (event) => {
            // Gmail keyboard shortcuts for navigation
            const navKeys = ['j', 'k', 'n', 'p', 'o', 'Enter'];
            if (navKeys.includes(event.key)) {
                setTimeout(processEmailChange, 500);
            }
        }, true);
    }

    // ============================================
    // INITIALIZATION
    // ============================================

    function waitForGmail() {
        return new Promise((resolve) => {
            const checkInterval = setInterval(() => {
                const mainContent = document.querySelector(GMAIL_SELECTORS.EMAIL_CONTAINER);
                if (mainContent) {
                    clearInterval(checkInterval);
                    resolve(mainContent);
                }
            }, 500);

            // Timeout after 30 seconds
            setTimeout(() => {
                clearInterval(checkInterval);
                resolve(null);
            }, 30000);
        });
    }

    async function initialize() {
        log('Initializing Gmail Observer...');

        const mainContent = await waitForGmail();

        if (!mainContent) {
            console.error('[PhishGuard] Gmail interface not found');
            return;
        }

        log('Gmail interface detected');

        // Create and start observer
        const observer = createObserver();
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class', 'aria-hidden', 'style']
        });

        // Setup additional listeners
        setupClickListener();
        setupKeyboardListener();

        // Make observer available globally
        window.PhishGuardObserver = {
            observer,
            processEmailChange,
            extractEmailData,
            isEmailView,
            scannedEmails
        };

        log('Gmail Observer ready');

        // Process any currently open email
        setTimeout(processEmailChange, 1000);
    }

    // ============================================
    // MESSAGE LISTENER FOR POPUP
    // ============================================

    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        console.log('[PhishGuard] Received message:', request.action);

        if (request.action === 'analyzeCurrentEmail') {
            // Force scan current email
            currentEmailId = null; // Reset to force rescan
            isProcessing = false;

            const emailData = extractEmailData();
            console.log('[PhishGuard] Manual scan triggered, email data:', emailData);

            if (emailData.sender || emailData.body) {
                if (window.PhishGuardAnalyzer) {
                    window.PhishGuardAnalyzer.analyzeEmail(emailData);
                    sendResponse({ success: true, message: 'Scan started' });
                } else {
                    // Fallback to background
                    chrome.runtime.sendMessage({
                        action: 'analyzeEmail',
                        emailData
                    }, (response) => {
                        if (response?.success && window.PhishGuardUI) {
                            window.PhishGuardUI.showResult(response);
                        }
                    });
                    sendResponse({ success: true, message: 'Scan sent to background' });
                }
            } else {
                sendResponse({ success: false, message: 'No email data found. Please open an email first.' });
            }
            return true; // Keep channel open
        }

        return false;
    });

    // Start when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }

    console.log('[PhishGuard] Gmail Observer script loaded');

})();
