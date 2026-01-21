import React from 'react';

export default function PredictionEngine({ analytics }) {
  if (!analytics) {
    return <div className="prediction-engine"><p>Loading analytics...</p></div>;
  }

  return (
    <div className="prediction-engine">
      <h2>Predictive Analytics & Insights</h2>

      <div className="analytics-grid">
        <div className="analytics-card">
          <h3>Threat Trend</h3>
          <div className="trend-chart">
            {analytics.threatTrend?.slice(-12).map((point, i) => (
              <div
                key={i}
                className="trend-bar"
                style={{
                  height: `${(point.threats / Math.max(...analytics.threatTrend.map(p => p.threats), 1)) * 100}%`
                }}
                title={`${point.time}: ${point.threats} threats, avg risk ${point.avgRisk}%`}
              ></div>
            ))}
          </div>
        </div>

        <div className="analytics-card">
          <h3>System Performance</h3>
          <div className="performance-metrics">
            <div className="metric">
              <span>Avg Risk Score</span>
              <span className="value">{analytics.avgRiskScore}%</span>
            </div>
            <div className="metric">
              <span>Phishing Rate</span>
              <span className="value">{analytics.phishingRate}%</span>
            </div>
            <div className="metric">
              <span>Detection Rate</span>
              <span className="value">{analytics.detectionRate}%</span>
            </div>
            <div className="metric">
              <span>False Positives</span>
              <span className="value">{analytics.falsePositives}</span>
            </div>
          </div>
        </div>

        <div className="analytics-card">
          <h3>Peak Attack Time</h3>
          <div className="prediction-box">
            <p className="prediction-label">Expected Peak (24h)</p>
            <p className="prediction-value">{analytics.peakAttackTime}</p>
          </div>
        </div>

        <div className="analytics-card">
          <h3>Predicted Risk Level</h3>
          <div className="prediction-box">
            <p className="prediction-label">Next Period</p>
            <p className="prediction-value" style={{
              color: analytics.predictedRiskLevel === 'Critical' ? '#ef4444' :
                     analytics.predictedRiskLevel === 'High' ? '#f59e0b' :
                     analytics.predictedRiskLevel === 'Medium' ? '#eab308' : '#10b981'
            }}>
              {analytics.predictedRiskLevel}
            </p>
          </div>
        </div>
      </div>

      <div className="insights-section">
        <h3>Attack Insights</h3>
        <div className="insights-grid">
          {analytics.topTactics && analytics.topTactics.length > 0 && (
            <div className="insight-card">
              <h4>Top Attack Tactics</h4>
              <ul>
                {analytics.topTactics.map((tactic, i) => (
                  <li key={i}>
                    <span>{tactic.tactic}</span>
                    <span className="count">{tactic.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {analytics.targetedIndustries && analytics.targetedIndustries.length > 0 && (
            <div className="insight-card">
              <h4>Targeted Industries</h4>
              <ul>
                {analytics.targetedIndustries.map((ind, i) => (
                  <li key={i}>
                    <span>{ind.industry}</span>
                    <span className="count">{ind.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
