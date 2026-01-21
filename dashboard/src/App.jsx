import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import './styles/App.css';
import GlobalMap from './components/GlobalMap';
import ThreatFeed from './components/ThreatFeed';
import HoneypotMonitor from './components/HoneypotMonitor';
import CampaignTracker from './components/CampaignTracker';
import PredictionEngine from './components/PredictionEngine';

const API_URL = 'http://localhost:5000';

function App() {
  const [socket, setSocket] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState({
    totalThreats: 0,
    protectedUsers: 0,
    activeCampaigns: 0,
    timeWasted: 0
  });
  const [threats, setThreats] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [honeypotStats, setHoneypotStats] = useState({
    totalDeployed: 0,
    timeWasted: 0,
    intelligencePoints: 0
  });
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('Connecting...');

  useEffect(() => {
    // Connect to Socket.io
    const newSocket = io(API_URL, {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    });

    newSocket.on('connect', () => {
      setStatus('Connected');
      setSocket(newSocket);
    });

    newSocket.on('disconnect', () => {
      setStatus('Disconnected');
    });

    newSocket.on('initial-data', (data) => {
      setStats(data.stats);
      setThreats(data.threats || []);
      setCampaigns(data.campaigns || []);
      setHoneypotStats(data.honeypotStats || {});
      setAnalytics(data.analytics || {});
      setLoading(false);
    });

    newSocket.on('new-threat', (threat) => {
      setThreats(prev => [threat, ...prev].slice(0, 100));
      setStats(prev => ({
        ...prev,
        totalThreats: prev.totalThreats + 1
      }));
    });

    newSocket.on('honeypot-deployed', (data) => {
      setHoneypotStats(prev => ({
        ...prev,
        totalDeployed: prev.totalDeployed + 1
      }));
    });

    return () => {
      newSocket.close();
    };
  }, []);

  // Poll for updates every 5 seconds
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const [threatRes, campaignRes, predictionRes] = await Promise.all([
          axios.get(`${API_URL}/api/threats`),
          axios.get(`${API_URL}/api/campaigns`),
          axios.get(`${API_URL}/api/predictions`)
        ]);

        if (threatRes.data) {
          setStats(prev => ({
            ...prev,
            totalThreats: threatRes.data.totalThreats || prev.totalThreats,
            activeCampaigns: threatRes.data.totalCampaigns || prev.activeCampaigns
          }));
        }

        if (campaignRes.data) {
          setCampaigns(campaignRes.data.campaigns || []);
        }

        if (predictionRes.data) {
          setAnalytics(predictionRes.data);
        }
      } catch (error) {
        // Silently handle polling errors
      }
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewTab stats={stats} threats={threats} analytics={analytics} />;
      case 'map':
        return <GlobalMap threats={threats} />;
      case 'threats':
        return <ThreatFeed threats={threats} />;
      case 'honeypot':
        return <HoneypotMonitor stats={honeypotStats} />;
      case 'campaigns':
        return <CampaignTracker campaigns={campaigns} />;
      default:
        return null;
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div className="logo">
            <span className="logo-icon">🛡️</span>
            <h1>PhishGuard Nexus</h1>
            <span className={`status-badge ${status === 'Connected' ? 'connected' : 'disconnected'}`}>
              ● {status}
            </span>
          </div>
        </div>
      </header>

      <main className="app-main">
        {loading ? (
          <div className="loading">
            <div className="spinner"></div>
            <p>Initializing system...</p>
          </div>
        ) : (
          <>
            <div className="stats-grid">
              <StatCard title="Total Threats" value={stats.totalThreats} icon="⚠️" />
              <StatCard title="Protected Users" value={stats.protectedUsers} icon="👥" />
              <StatCard title="Active Campaigns" value={stats.activeCampaigns} icon="🎯" />
              <StatCard title="Time Wasted" value={`${stats.timeWasted}m`} icon="⏱️" />
            </div>

            <div className="tabs">
              <button
                className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
                onClick={() => setActiveTab('overview')}
              >
                Overview
              </button>
              <button
                className={`tab ${activeTab === 'map' ? 'active' : ''}`}
                onClick={() => setActiveTab('map')}
              >
                Live Map
              </button>
              <button
                className={`tab ${activeTab === 'threats' ? 'active' : ''}`}
                onClick={() => setActiveTab('threats')}
              >
                Threat Feed
              </button>
              <button
                className={`tab ${activeTab === 'honeypot' ? 'active' : ''}`}
                onClick={() => setActiveTab('honeypot')}
              >
                Honeypot
              </button>
              <button
                className={`tab ${activeTab === 'campaigns' ? 'active' : ''}`}
                onClick={() => setActiveTab('campaigns')}
              >
                Campaigns
              </button>
            </div>

            <div className="tab-content">
              {renderTabContent()}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function StatCard({ title, value, icon }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div className="stat-content">
        <p className="stat-title">{title}</p>
        <p className="stat-value">{value}</p>
      </div>
    </div>
  );
}

function OverviewTab({ stats, threats, analytics }) {
  return (
    <div className="overview-tab">
      <div className="overview-grid">
        <div className="card">
          <h3>Threat Activity (24h)</h3>
          <div className="chart-placeholder">
            {analytics?.threatTrend && (
              <div className="simple-chart">
                {analytics.threatTrend.slice(-12).map((point, i) => (
                  <div
                    key={i}
                    className="chart-bar"
                    style={{
                      height: `${(point.threats / Math.max(...analytics.threatTrend.map(p => p.threats), 1)) * 100}%`
                    }}
                    title={`${point.time}: ${point.threats} threats`}
                  ></div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <h3>Network Status</h3>
          <div className="status-metrics">
            <div className="metric">
              <span>Detection Rate</span>
              <span className="value">{analytics?.detectionRate || 95}%</span>
            </div>
            <div className="metric">
              <span>False Positives</span>
              <span className="value">{analytics?.falsePositives || 2}</span>
            </div>
            <div className="metric">
              <span>Response Time</span>
              <span className="value">{analytics?.responseTime || '< 1ms'}</span>
            </div>
            <div className="metric">
              <span>Uptime</span>
              <span className="value">{analytics?.uptime || '99.9%'}</span>
            </div>
          </div>
        </div>

        <div className="card">
          <h3>Top Attack Tactics</h3>
          <ul className="tactic-list">
            {analytics?.topTactics?.map((tactic, i) => (
              <li key={i}>
                <span>{tactic.tactic}</span>
                <span className="count">{tactic.count}</span>
              </li>
            )) || <li>No data</li>}
          </ul>
        </div>

        <div className="card">
          <h3>Targeted Industries</h3>
          <ul className="industry-list">
            {analytics?.targetedIndustries?.map((ind, i) => (
              <li key={i}>
                <span>{ind.industry}</span>
                <span className="count">{ind.count}</span>
              </li>
            )) || <li>No data</li>}
          </ul>
        </div>
      </div>

      <div className="card full-width">
        <h3>Recent Threats</h3>
        <div className="threat-list">
          {threats.slice(0, 5).map((threat, i) => (
            <div key={i} className={`threat-item threat-${threat.verdict}`}>
              <span className="sender">{threat.sender}</span>
              <span className="subject">{threat.subject}</span>
              <span className="risk">{threat.riskScore}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default App;
