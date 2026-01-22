/**
 * PhishGuard Nexus - API Service
 * Centralized API client for connecting to the Python Backend
 */

const API_BASE_URL = 'http://localhost:5000';

// Helper to handle response errors
const handleResponse = async (response) => {
    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.detail || `HTTP Error ${response.status}`);
    }
    return response.json();
};

export const api = {
    // Check API Health
    checkHealth: () =>
        fetch(`${API_BASE_URL}/health`).then(handleResponse),

    // Get System Statistics
    getStats: () =>
        fetch(`${API_BASE_URL}/api/v1/stats`).then(handleResponse),

    // Get Threats (recent)
    getThreats: (limit = 20) =>
        fetch(`${API_BASE_URL}/api/v1/threats?limit=${limit}`).then(handleResponse),

    // Get Active Campaigns
    getCampaigns: () =>
        fetch(`${API_BASE_URL}/api/v1/campaigns`).then(handleResponse),

    // Get Predictive Analytics
    getPredictions: () =>
        fetch(`${API_BASE_URL}/api/v1/predictions`).then(handleResponse),

    // Analyze Email (Manual)
    analyzeEmail: (sender, subject, body, urls = [], useNexus = true) =>
        fetch(`${API_BASE_URL}/api/v1/analyze/email`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sender, subject, body, urls, useNexus })
        }).then(handleResponse),

    // Chat with Nexus AI
    chat: (message, context = {}) =>
        fetch(`${API_BASE_URL}/api/v1/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message, context })
        }).then(handleResponse),

    // Report a Threat
    reportThreat: (data) =>
        fetch(`${API_BASE_URL}/api/v1/report`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(handleResponse)
};

export default api;
