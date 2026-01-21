import React from 'react';

export default function ThreatFeed({ threats }) {
  const getRiskColor = (riskScore) => {
    if (riskScore >= 70) return '#ef4444';
    if (riskScore >= 40) return '#eab308';
    return '#10b981';
  };

  const getVerdict = (riskScore) => {
    if (riskScore >= 70) return 'PHISHING';
    if (riskScore >= 40) return 'SUSPICIOUS';
    return 'SAFE';
  };

  return (
    <div className="threat-feed">
      <h2>Real-Time Threat Feed</h2>
      <div className="feed-list">
        {threats.length === 0 ? (
          <div className="empty-state">
            <p>No threats detected yet</p>
          </div>
        ) : (
          threats.map((threat, i) => (
            <div key={i} className="feed-item">
              <div className="feed-header">
                <span className="sender">{threat.sender}</span>
                <span className={`verdict verdict-${threat.verdict}`}>
                  {getVerdict(threat.riskScore)}
                </span>
              </div>
              <div className="feed-subject">{threat.subject}</div>
              <div className="feed-details">
                <div className="risk-meter">
                  <div
                    className="risk-bar"
                    style={{
                      width: `${threat.riskScore}%`,
                      backgroundColor: getRiskColor(threat.riskScore)
                    }}
                  ></div>
                </div>
                <span className="risk-score">{threat.riskScore}%</span>
              </div>
              <div className="indicators">
                {threat.indicators?.slice(0, 3).map((ind, j) => (
                  <span key={j} className="indicator-badge">{ind}</span>
                ))}
              </div>
              <div className="timestamp">
                {new Date(threat.timestamp).toLocaleTimeString()}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
