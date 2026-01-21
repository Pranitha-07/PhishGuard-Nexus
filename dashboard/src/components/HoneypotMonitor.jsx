import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = 'http://localhost:5000';

export default function HoneypotMonitor({ stats }) {
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchActivity = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/honeypot/activity`);
        setActivity(res.data || []);
        setLoading(false);
      } catch (error) {
        console.error('Failed to fetch honeypot activity:', error);
        setLoading(false);
      }
    };

    fetchActivity();
    const interval = setInterval(fetchActivity, 5000);
    return () => clearInterval(interval);
  }, []);

  const formatDuration = (ms) => {
    const minutes = Math.floor(ms / 60000);
    return `${minutes}m`;
  };

  return (
    <div className="honeypot-monitor">
      <h2>Honeypot Intelligence System</h2>
      
      <div className="honeypot-stats">
        <div className="stat-box">
          <p className="label">Total Deployed</p>
          <p className="value">{stats.totalDeployed}</p>
        </div>
        <div className="stat-box">
          <p className="label">Time Wasted</p>
          <p className="value">{stats.timeWasted}m</p>
        </div>
        <div className="stat-box">
          <p className="label">Intelligence Points</p>
          <p className="value">{stats.intelligencePoints}</p>
        </div>
        <div className="stat-box">
          <p className="label">Avg Engagement</p>
          <p className="value">{stats.avgEngagementTime?.toFixed(1) || 0}m</p>
        </div>
      </div>

      <div className="activity-section">
        <h3>Recent Honeypot Activity</h3>
        {loading ? (
          <div className="loading-state">Loading...</div>
        ) : activity.length === 0 ? (
          <div className="empty-state">No honeypot interactions yet</div>
        ) : (
          <div className="activity-log">
            {activity.map((item, i) => (
              <div key={i} className="activity-item">
                <div className="activity-header">
                  <span className="threat-sender">{item.threat}</span>
                  <span className="status">{item.status}</span>
                </div>
                <div className="activity-subject">{item.subject}</div>
                <div className="activity-meta">
                  <span>Messages: {item.messageCount}</span>
                  <span>Duration: {formatDuration(item.engagementDuration)}</span>
                </div>
                {item.tactics?.length > 0 && (
                  <div className="tactics">
                    {item.tactics.map((tactic, j) => (
                      <span key={j} className="tactic-badge">{tactic}</span>
                    ))}
                  </div>
                )}
                {item.ips?.length > 0 && (
                  <div className="captured-ips">
                    <strong>IPs:</strong> {item.ips.join(', ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
