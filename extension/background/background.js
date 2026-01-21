/**
 * Background Service Worker
 * Handles extension lifecycle and messaging
 */

chrome.runtime.onInstalled.addListener(() => {
  // Initialize extension storage
  chrome.storage.local.set({
    threatsBlocked: 0,
    alerts: [],
    lastCheck: Date.now()
  });

  console.log('PhishGuard Nexus installed');
});

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'analyzedEmail') {
    // Update threat count
    chrome.storage.local.get({ threatsBlocked: 0 }, (data) => {
      const newCount = data.threatsBlocked + 1;
      chrome.storage.local.set({ threatsBlocked: newCount });
    });

    // Show notification for high-risk emails
    if (request.riskScore >= 70) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'assets/icons/icon-128.png',
        title: '🚨 Phishing Alert',
        message: `Detected phishing email from: ${request.sender}`,
        priority: 2
      });
    }

    sendResponse({ status: 'logged' });
  }
});

// Periodic tasks
setInterval(() => {
  // Clean up old data
  chrome.storage.local.get(['alerts'], (data) => {
    const alerts = data.alerts || [];
    if (alerts.length > 20) {
      alerts.splice(20);
      chrome.storage.local.set({ alerts });
    }
  });
}, 60 * 60 * 1000); // Every hour
