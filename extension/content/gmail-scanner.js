/**
 * Gmail Content Script
 * Integrates with Gmail to detect and warn about phishing emails
 */

const API_URL = 'http://localhost:5000';
let warningBannerShown = false;

// Use MutationObserver to detect email opens
const observer = new MutationObserver(() => {
  checkForOpenedEmail();
});

// Start observing Gmail interface
observer.observe(document.body, {
  childList: true,
  subtree: true
});

function checkForOpenedEmail() {
  // Gmail email body indicator
  const emailContent = document.querySelector('[data-draggable-id]');
  if (!emailContent && !warningBannerShown) {
    warningBannerShown = false;
    return;
  }

  // Try to extract email data from visible Gmail UI
  const emailHeader = document.querySelector('.gs span[role="heading"]');
  const emailBody = document.querySelector('[role="main"]');

  if (!emailBody) return;

  // Extract sender from email
  const senderSpan = document.querySelector('span[email]');
  const sender = senderSpan?.getAttribute('email') || senderSpan?.textContent || 'Unknown';

  // Extract subject
  const subjectEl = document.querySelector('[role="heading"][aria-level="3"]') || 
                   document.querySelector('h2');
  const subject = subjectEl?.textContent || 'No subject';

  // Extract body text
  const bodyText = emailBody.innerText || '';

  // Extract URLs
  const urls = Array.from(emailBody.querySelectorAll('a[href]'))
    .map(a => a.href)
    .filter(url => !url.startsWith('mailto:') && url.startsWith('http'));

  // Only analyze if we have content
  if (sender && subject && sender !== 'Unknown') {
    analyzeEmail(sender, subject, bodyText, urls);
  }
}

async function analyzeEmail(sender, subject, body, urls) {
  try {
    const response = await fetch(`${API_URL}/api/analysis/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sender,
        subject,
        body,
        urls
      })
    });

    const result = await response.json();

    if (result.success) {
      if (result.riskScore >= 70) {
        showWarningBanner(result, 'PHISHING ALERT');
      } else if (result.riskScore >= 40) {
        showWarningBanner(result, 'SUSPICIOUS EMAIL');
      } else if (result.riskScore <= 20) {
        showSafeBadge(result);
      }
    }
  } catch (error) {
    console.log('Could not connect to backend:', error);
  }
}

function showWarningBanner(result, title) {
  if (warningBannerShown) return;
  warningBannerShown = true;

  const banner = document.createElement('div');
  banner.className = 'phishguard-warning-banner';
  banner.innerHTML = `
    <div class="banner-content">
      <div class="banner-header">
        <span class="banner-icon">🚨</span>
        <span class="banner-title">${title}</span>
        <button class="banner-close" onclick="this.parentElement.parentElement.remove()">×</button>
      </div>
      <div class="banner-body">
        <p><strong>Risk Level:</strong> <span style="color: ${result.riskScore >= 70 ? '#ef4444' : '#eab308'}">${result.riskScore}%</span></p>
        <p><strong>Verdict:</strong> ${result.verdict}</p>
        ${result.indicators?.length > 0 ? `
          <p><strong>Indicators:</strong></p>
          <ul>
            ${result.indicators.slice(0, 3).map(ind => `<li>${ind}</li>`).join('')}
          </ul>
        ` : ''}
        <p style="margin-top: 0.75rem; font-size: 0.85rem; color: rgba(255, 255, 255, 0.7);">
          ⚠️ Be careful with links and do not share personal information
        </p>
      </div>
    </div>
  `;

  insertBannerAtTop(banner);
}

function showSafeBadge(result) {
  const badge = document.createElement('div');
  badge.className = 'phishguard-safe-badge';
  badge.innerHTML = `
    <span class="badge-icon">✅</span>
    <span class="badge-text">Email appears legitimate</span>
  `;

  insertBannerAtTop(badge);
}

function insertBannerAtTop(element) {
  const header = document.querySelector('[role="banner"]') || document.querySelector('header');
  if (header) {
    header.parentElement.insertBefore(element, header.nextSibling);
  } else {
    document.body.insertBefore(element, document.body.firstChild);
  }

  // Auto-remove after 10 seconds for safe badge
  if (element.className === 'phishguard-safe-badge') {
    setTimeout(() => element.remove(), 10000);
  }
}

// Listen for messages from background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'analyzeCurrentEmail') {
    checkForOpenedEmail();
    sendResponse({ status: 'analyzed' });
  }
});

// Inject CSS for warning banner
const style = document.createElement('style');
style.textContent = `
  .phishguard-warning-banner {
    background: linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%);
    border: 2px solid #ef4444;
    border-radius: 0.5rem;
    padding: 1rem;
    margin: 1rem;
    box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
    animation: slideDown 0.3s ease;
  }

  @keyframes slideDown {
    from {
      opacity: 0;
      transform: translateY(-20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .banner-content {
    color: #f1f5f9;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  }

  .banner-header {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 1rem;
  }

  .banner-icon {
    font-size: 1.5rem;
  }

  .banner-title {
    font-weight: 700;
    font-size: 1.1rem;
    color: #ef4444;
    flex: 1;
  }

  .banner-close {
    background: none;
    border: none;
    color: #ef4444;
    font-size: 1.5rem;
    cursor: pointer;
    padding: 0;
    width: 30px;
    height: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;
  }

  .banner-close:hover {
    color: #fca5a5;
  }

  .banner-body {
    font-size: 0.9rem;
    line-height: 1.6;
    color: rgba(241, 245, 249, 0.9);
  }

  .banner-body p {
    margin: 0.5rem 0;
  }

  .banner-body ul {
    margin: 0.5rem 0 0 1.5rem;
    padding: 0;
  }

  .banner-body li {
    margin: 0.25rem 0;
    color: rgba(241, 245, 249, 0.8);
  }

  .phishguard-safe-badge {
    background: linear-gradient(135deg, #064e3b 0%, #047857 100%);
    border: 1px solid #10b981;
    border-radius: 0.5rem;
    padding: 0.75rem 1rem;
    margin: 1rem;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    color: #a7f3d0;
    font-weight: 600;
    animation: slideDown 0.3s ease;
  }

  .badge-icon {
    font-size: 1.2rem;
  }

  .badge-text {
    flex: 1;
  }
`;

document.head.appendChild(style);

// Re-analyze when user switches emails
document.addEventListener('click', () => {
  warningBannerShown = false;
  setTimeout(checkForOpenedEmail, 500);
}, true);
