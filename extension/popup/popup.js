const API_URL = 'http://localhost:5000';

// Initialize popup - with retry logic
let initAttempts = 0;
function initializePopup() {
  try {
    const scanBtn = document.getElementById('scanBtn');
    if (!scanBtn) {
      if (initAttempts < 5) {
        initAttempts++;
        setTimeout(initializePopup, 100);
      }
      return;
    }
    
    loadStats();
    loadAlerts();
    setupEventListeners();
    checkConnection();
  } catch (error) {
    console.error('Initialization error:', error);
  }
}

document.addEventListener('DOMContentLoaded', initializePopup);
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializePopup);
} else {
  initializePopup();
}

function setupEventListeners() {
  document.getElementById('scanBtn').addEventListener('click', scanEmail);
  document.getElementById('scanInput').addEventListener('keypress', (e) => {
    if (e.ctrlKey && e.key === 'Enter') {
      scanEmail();
    }
  });
  document.getElementById('settingsBtn').addEventListener('click', openSettings);
}

async function checkConnection() {
  try {
    const response = await fetch(`${API_URL}/health`);
    if (response.ok) {
      updateStatus('Connected', false);
    } else {
      updateStatus('Error', true);
    }
  } catch (error) {
    updateStatus('Disconnected', true);
  }
}

function updateStatus(text, isError = false) {
  const statusEl = document.getElementById('status');
  statusEl.textContent = text;
  statusEl.className = `status ${isError ? 'disconnected' : ''}`;
}
async function scanEmail() {
  try {
    // Get elements with null checks
    const scanInputEl = document.getElementById('scanInput');
    const scanBtnEl = document.getElementById('scanBtn');
    
    if (!scanInputEl) {
      console.error('scanInput element not found');
      alert('Error: Email input not found. Reload extension.');
      return;
    }
    
    if (!scanBtnEl) {
      console.error('scanBtn element not found');
      alert('Error: Scan button not found. Reload extension.');
      return;
    }
    
    // Get input value safely
    const input = (scanInputEl.value || '').trim();
    if (!input) {
      alert('Please paste email content');
      return;
    }

    // Disable button
    scanBtnEl.disabled = true;
    scanBtnEl.textContent = 'Scanning...';

    // Extract email fields
    const sender = extractField(input, 'From:|from:', 'email') || 'unknown@example.com';
    const subject = extractField(input, 'Subject:|subject:', 'text') || 'No subject';
    const body = input;
    const urls = extractUrls(input);

    console.log('Sending request to:', `${API_URL}/api/analysis/analyze`);
    console.log('Payload:', { sender, subject, urls });

    // Send to backend
    const response = await fetch(`${API_URL}/api/analysis/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sender, subject, body, urls })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    console.log('Backend response:', result);

    if (result && result.success) {
      displayResult(result);
      addAlert(result.sender || sender, result.riskScore, result.verdict);
      updateStats();
    } else {
      alert('Analysis failed: ' + (result?.error || 'Unknown error'));
    }
  } catch (error) {
    console.error('Scan error:', error);
    alert('Failed to scan: ' + error.message);
  } finally {
    const btn = document.getElementById('scanBtn');
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Scan Email';
    }
  }
}

function extractField(text, pattern, type) {
  const regex = new RegExp(pattern + '\\s*([^\\n]+)', 'i');
  const match = text.match(regex);
  return match ? match[1].trim() : null;
}

function extractUrls(text) {
  const urlRegex = /https?:\/\/[^\s]+/gi;
  return text.match(urlRegex) || [];
}

function displayResult(result) {
  const section = document.getElementById('resultSection');
  const content = document.getElementById('resultContent');

  const verdictClass = `result-${result.verdict}`;
  const riskColor = result.riskScore >= 70 ? '#ef4444' : 
                    result.riskScore >= 40 ? '#eab308' : '#10b981';

  let html = `
    <div class="result-verdict ${verdictClass}">
      ${result.verdict === 'phishing' ? '🚨' : result.verdict === 'suspicious' ? '⚠️' : '✅'}
      ${result.verdict.toUpperCase()}
    </div>
    <div class="result-score">
      <div class="risk-meter">
        <div class="risk-bar" style="width: ${result.riskScore}%; background-color: ${riskColor}"></div>
      </div>
      <span>${result.riskScore}%</span>
    </div>
  `;

  if (result.indicators && result.indicators.length > 0) {
    html += '<div class="result-indicators"><strong>Indicators:</strong>';
    result.indicators.forEach(indicator => {
      html += `<div class="indicator-item">${indicator}</div>`;
    });
    html += '</div>';
  }

  content.innerHTML = html;
  section.style.display = 'block';
}

function addAlert(sender, riskScore, verdict) {
  chrome.storage.local.get({ alerts: [] }, (data) => {
    const alerts = data.alerts || [];
    alerts.unshift({
      sender,
      riskScore,
      verdict,
      timestamp: new Date().toLocaleTimeString()
    });
    alerts.splice(5); // Keep only 5 alerts
    
    chrome.storage.local.set({ alerts });
    loadAlerts();
  });
}

function loadAlerts() {
  chrome.storage.local.get({ alerts: [] }, (data) => {
    const alertsList = document.getElementById('alerts');
    const alerts = data.alerts || [];

    if (alerts.length === 0) {
      alertsList.innerHTML = '<div class="empty-alerts">No alerts yet</div>';
      return;
    }

    alertsList.innerHTML = alerts.map(alert => `
      <div class="alert-item ${alert.verdict === 'phishing' ? 'danger' : alert.verdict === 'suspicious' ? 'warning' : ''}">
        <span class="alert-sender">${alert.sender}</span>
        <span class="alert-risk">${alert.riskScore}%</span>
      </div>
    `).join('');
  });
}

function loadStats() {
  chrome.storage.local.get({ threatsBlocked: 0 }, (data) => {
    document.getElementById('threatsBlocked').textContent = data.threatsBlocked || 0;
  });
}

function updateStats() {
  chrome.storage.local.get({ threatsBlocked: 0 }, (data) => {
    const newCount = (data.threatsBlocked || 0) + 1;
    chrome.storage.local.set({ threatsBlocked: newCount });
    document.getElementById('threatsBlocked').textContent = newCount;
  });
}

function openSettings() {
  chrome.runtime.openOptionsPage?.() || alert('Settings not available');
}

// Periodically check connection
setInterval(checkConnection, 30000);
