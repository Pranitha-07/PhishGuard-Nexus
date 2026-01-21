import React from 'react';

export default function CampaignTracker({ campaigns }) {
  const getRiskColor = (count) => {
    if (count > 10) return '#ef4444';
    if (count > 5) return '#f59e0b';
    return '#eab308';
  };

  const getRiskLevel = (count) => {
    if (count > 10) return 'CRITICAL';
    if (count > 5) return 'HIGH';
    return 'MEDIUM';
  };

  return (
    <div className="campaign-tracker">
      <h2>Active Phishing Campaigns</h2>
      
      <div className="campaign-stats">
        <div className="summary">
          <p><strong>Total Campaigns:</strong> {campaigns.length}</p>
          <p><strong>Critical:</strong> {campaigns.filter(c => c.threatCount > 10).length}</p>
          <p><strong>High Priority:</strong> {campaigns.filter(c => c.threatCount > 5).length}</p>
        </div>
      </div>

      <div className="campaign-grid">
        {campaigns.length === 0 ? (
          <div className="empty-state">No active campaigns</div>
        ) : (
          campaigns.map((campaign, i) => (
            <div key={i} className="campaign-card">
              <div className="card-header">
                <h3>{campaign.id}</h3>
                <span
                  className="risk-badge"
                  style={{ backgroundColor: getRiskColor(campaign.threatCount) }}
                >
                  {getRiskLevel(campaign.threatCount)}
                </span>
              </div>

              <div className="card-body">
                <div className="campaign-stat">
                  <span className="label">Threats</span>
                  <span className="value">{campaign.threatCount}</span>
                </div>

                <div className="campaign-stat">
                  <span className="label">First Seen</span>
                  <span className="value">
                    {new Date(campaign.created).toLocaleDateString()}
                  </span>
                </div>

                <div className="campaign-stat">
                  <span className="label">Last Activity</span>
                  <span className="value">
                    {new Date(campaign.lastActivity).toLocaleTimeString()}
                  </span>
                </div>

                {campaign.senders && campaign.senders.length > 0 && (
                  <div className="senders-list">
                    <p className="label">Senders:</p>
                    {campaign.senders.slice(0, 3).map((sender, j) => (
                      <div key={j} className="sender-item">{sender}</div>
                    ))}
                    {campaign.senders.length > 3 && (
                      <p className="more">+{campaign.senders.length - 3} more</p>
                    )}
                  </div>
                )}

                {campaign.domains && campaign.domains.length > 0 && (
                  <div className="domains-list">
                    <p className="label">Domains:</p>
                    {campaign.domains.slice(0, 3).map((domain, j) => (
                      <div key={j} className="domain-item">{domain}</div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card-footer">
                <span className={`status ${campaign.status}`}>{campaign.status}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
