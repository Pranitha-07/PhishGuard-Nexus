import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import './styles/App.css';
import './styles/LandingPage.css';
import './styles/Dashboard.css';
import LandingPage from './components/LandingPage';
import Dashboard from './components/Dashboard';

const API_URL = 'http://localhost:5000';

function App() {
  const [view, setView] = useState('landing');
  const [socket, setSocket] = useState(null);
  const [stats, setStats] = useState({
    totalThreats: 0,
    protectedUsers: 0,
    activeCampaigns: 0,
    timeWasted: 0,
    verdicts: {}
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

  useEffect(() => {
    // Connect to Socket.io
    const newSocket = io(API_URL, {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    });

    newSocket.on('connect', () => {
      setSocket(newSocket);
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
        totalThreats: prev.totalThreats + 1,
        verdicts: {
          ...prev.verdicts,
          [threat.verdict]: (prev.verdicts[threat.verdict] || 0) + 1
        }
      }));
    });

    newSocket.on('honeypot-deployed', (data) => {
      setHoneypotStats(prev => ({
        ...prev,
        totalDeployed: (prev.totalDeployed || 0) + 1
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
            activeCampaigns: threatRes.data.totalCampaigns || prev.activeCampaigns,
            verdicts: threatRes.data.byVerdicts || prev.verdicts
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

  if (view === 'landing') {
    return <LandingPage onEnterDashboard={() => setView('dashboard')} />;
  }

  return (
    <Dashboard
      stats={stats}
      threats={threats}
      campaigns={campaigns}
      honeypotStats={honeypotStats}
      analytics={analytics}
      socket={socket}
    />
  );
}

export default App;
