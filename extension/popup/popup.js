/**
 * PhishGuard Nexus - Popup Script
 * Handles popup UI interactions and Chrome API communication
 */

const API_BASE_URL = 'http://localhost:5000';

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
  await loadStats();
  await checkBackendStatus();
  await loadRecentThreats();
  await loadSettings();
  setupEventListeners();
});

// ============================================
// STATS LOADING
// ============================================

async function loadStats() {
  try {
    const data = await chrome.storage.local.get('stats');
    const stats = data.stats || {
      emailsScanned: 0,
      threatsBlocked: 0,
      phishingDetected: 0,
      suspiciousDetected: 0,
      safeEmails: 0
    };

    document.getElementById('emails-scanned').textContent = formatNumber(stats.emailsScanned);
    document.getElementById('threats-blocked').textContent = formatNumber(stats.threatsBlocked);
    document.getElementById('phishing-detected').textContent = formatNumber(stats.phishingDetected);
    document.getElementById('suspicious-detected').textContent = formatNumber(stats.suspiciousDetected);
  } catch (error) {
    console.error('Failed to load stats:', error);
  }
}

function formatNumber(num) {
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'k';
  }
  return num.toString();
}

// ============================================
// BACKEND STATUS
// ============================================

async function checkBackendStatus() {
  const dotEl = document.getElementById('backend-dot');
  const textEl = document.getElementById('backend-text');

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(`${API_BASE_URL}/health`, {
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      dotEl.className = 'backend-dot online';
      textEl.textContent = 'Online';
      textEl.style.color = '#10b981';

      // Check AI status
      // AI status check removed - endpoint does not exist
      /*
      try {
        const aiResponse = await fetch(`${API_BASE_URL}/api/v1/ai/status`);
        const aiData = await aiResponse.json();
        if (aiData.status === 'online') {
          textEl.textContent = `Online (${aiData.provider || 'AI'})`;
        }
      } catch {
        // AI status check failed, but backend is online
      }
      */
    } else {
      throw new Error('Backend not responding');
    }
  } catch (error) {
    dotEl.className = 'backend-dot offline';
    textEl.textContent = 'Offline';
    textEl.style.color = '#ef4444';
  }
}

// ============================================
// RECENT THREATS
// ============================================

async function loadRecentThreats() {
  try {
    const data = await chrome.storage.local.get('recentThreats');
    const threats = data.recentThreats || [];
    const listEl = document.getElementById('threats-list');

    if (threats.length === 0) {
      listEl.innerHTML = `
        <div class="no-threats">
          <span class="no-threats-icon">✅</span>
          <span>No threats detected yet</span>
        </div>
      `;
      return;
    }

    listEl.innerHTML = threats.slice(0, 5).map(threat => {
      const isPhishing = threat.riskScore >= 70;
      return `
        <div class="threat-item ${isPhishing ? '' : 'suspicious'}">
          <span class="threat-icon">${isPhishing ? '🚨' : '⚠️'}</span>
          <div class="threat-info">
            <span class="threat-sender">${escapeHtml(threat.sender)}</span>
            <span class="threat-subject">${escapeHtml(threat.subject || 'No subject')}</span>
          </div>
          <span class="threat-score">${threat.riskScore}%</span>
        </div>
      `;
    }).join('');
  } catch (error) {
    console.error('Failed to load threats:', error);
  }
}

// ============================================
// SETTINGS
// ============================================

async function loadSettings() {
  try {
    const data = await chrome.storage.local.get('settings');
    const settings = data.settings || {
      autoScan: true,
      showNotifications: true,
      aiEnhanced: true
    };

    document.getElementById('auto-scan').checked = settings.autoScan;
    document.getElementById('show-notifications').checked = settings.showNotifications;
    document.getElementById('ai-enhanced').checked = settings.aiEnhanced;
  } catch (error) {
    console.error('Failed to load settings:', error);
  }
}

async function saveSettings() {
  const settings = {
    autoScan: document.getElementById('auto-scan').checked,
    showNotifications: document.getElementById('show-notifications').checked,
    aiEnhanced: document.getElementById('ai-enhanced').checked,
    scanLevel: 'balanced'
  };

  try {
    await chrome.storage.local.set({ settings });
    showToast('Settings saved');
  } catch (error) {
    console.error('Failed to save settings:', error);
  }
}

// ============================================
// EVENT LISTENERS
// ============================================

function setupEventListeners() {
  // Settings toggles
  document.getElementById('auto-scan').addEventListener('change', saveSettings);
  document.getElementById('show-notifications').addEventListener('change', saveSettings);
  document.getElementById('ai-enhanced').addEventListener('change', saveSettings);

  // Refresh button
  document.getElementById('refresh-status').addEventListener('click', async () => {
    const btn = document.getElementById('refresh-status');
    btn.style.transform = 'rotate(360deg)';
    await checkBackendStatus();
    await loadStats();
    await loadRecentThreats();
    setTimeout(() => { btn.style.transform = ''; }, 300);
  });

  // Open Dashboard
  document.getElementById('open-dashboard').addEventListener('click', () => {
    chrome.tabs.create({ url: 'http://localhost:3000' });
    window.close();
  });

  // Scan Current Email
  document.getElementById('scan-current').addEventListener('click', async () => {
    const btn = document.getElementById('scan-current');
    btn.disabled = true;
    btn.innerHTML = '<span class="btn-icon">⏳</span> Scanning...';

    try {
      // Get current tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (tab.url?.includes('mail.google.com')) {
        // Send message to content script
        await chrome.tabs.sendMessage(tab.id, { action: 'analyzeCurrentEmail' });
        showToast('Scan initiated');
      } else {
        showToast('Please open Gmail first', 'warning');
      }
    } catch (error) {
      showToast('Scan failed', 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<span class="btn-icon">🔍</span> Scan Current Email';
    }
  });

  // Help link
  document.getElementById('help-link').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: 'https://github.com/phishguard-nexus/help' });
  });

  // About link
  document.getElementById('about-link').addEventListener('click', (e) => {
    e.preventDefault();
    showAbout();
  });
}

// ============================================
// UTILITIES
// ============================================

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function showToast(message, type = 'success') {
  // Create toast element
  const toast = document.createElement('div');
  toast.style.cssText = `
    position: fixed;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    padding: 10px 20px;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 600;
    z-index: 1000;
    animation: slideUp 0.3s ease;
    ${type === 'success'
      ? 'background: rgba(16, 185, 129, 0.9); color: white;'
      : type === 'warning'
        ? 'background: rgba(245, 158, 11, 0.9); color: white;'
        : 'background: rgba(239, 68, 68, 0.9); color: white;'}
  `;
  toast.textContent = message;

  // Add animation keyframes
  if (!document.querySelector('#toast-styles')) {
    const style = document.createElement('style');
    style.id = 'toast-styles';
    style.textContent = `
      @keyframes slideUp {
        from { opacity: 0; transform: translateX(-50%) translateY(10px); }
        to { opacity: 1; transform: translateX(-50%) translateY(0); }
      }
    `;
    document.head.appendChild(style);
  }

  document.body.appendChild(toast);

  // Remove after 2 seconds
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(-50%) translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 2000);
}

function showAbout() {
  const overlay = document.createElement('div');
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.8);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
  `;

  overlay.innerHTML = `
    <div style="
      background: linear-gradient(135deg, #1e1e32, #16162a);
      border: 1px solid rgba(139, 92, 246, 0.3);
      border-radius: 16px;
      padding: 24px;
      max-width: 300px;
      text-align: center;
    ">
      <div style="font-size: 40px; margin-bottom: 12px;">🛡️</div>
      <h2 style="
        font-size: 18px;
        background: linear-gradient(135deg, #8b5cf6, #3b82f6);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        margin-bottom: 8px;
      ">PhishGuard Nexus</h2>
      <p style="font-size: 12px; color: rgba(241, 245, 249, 0.7); margin-bottom: 16px;">
        AI-Powered Phishing Detection<br>
        Version 2.0.0
      </p>
      <p style="font-size: 11px; color: rgba(241, 245, 249, 0.5); margin-bottom: 16px;">
        Powered by Local LLMs (Ollama)<br>
        Real-time Gmail Protection
      </p>
      <button style="
        background: linear-gradient(135deg, #8b5cf6, #3b82f6);
        color: white;
        border: none;
        padding: 10px 24px;
        border-radius: 8px;
        font-weight: 600;
        cursor: pointer;
      " onclick="this.closest('div').parentElement.remove()">
        Close
      </button>
    </div>
  `;

  document.body.appendChild(overlay);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.remove();
  });
}

// ============================================
// AUTO-REFRESH
// ============================================

// Refresh stats every 10 seconds while popup is open
setInterval(async () => {
  await loadStats();
}, 10000);
