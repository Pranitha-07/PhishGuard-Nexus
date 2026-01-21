import React from 'react';

export default function GlobalMap({ threats }) {
  const getRiskColor = (riskScore) => {
    if (riskScore >= 70) return '#ef4444';
    if (riskScore >= 40) return '#eab308';
    return '#10b981';
  };

  const highRisk = threats.filter(t => t.riskScore >= 70).length;
  const mediumRisk = threats.filter(t => t.riskScore >= 40 && t.riskScore < 70).length;

  return (
    <div className="global-map">
      <div className="map-header">
        <h2>Global Attack Map</h2>
        <div className="map-legend">
          <div className="legend-item">
            <span className="legend-color" style={{ backgroundColor: '#ef4444' }}></span>
            <span>High Risk: {highRisk}</span>
          </div>
          <div className="legend-item">
            <span className="legend-color" style={{ backgroundColor: '#eab308' }}></span>
            <span>Medium Risk: {mediumRisk}</span>
          </div>
        </div>
      </div>

      <div className="map-container">
        <svg viewBox="0 0 1000 600" className="world-map">
          {/* Simplified world map background */}
          <rect width="1000" height="600" fill="rgba(30, 41, 59, 0.3)" />
        </svg>

        <div className="threat-points">
          {threats.slice(0, 20).map((threat, i) => (
            <div
              key={i}
              className="threat-point pulse"
              style={{
                left: `${Math.random() * 90 + 5}%`,
                top: `${Math.random() * 80 + 10}%`,
                backgroundColor: getRiskColor(threat.riskScore),
                animation: threat.riskScore >= 70 ? 'pulse 2s infinite' : 'pulse 3s infinite'
              }}
              title={`${threat.sender} - ${threat.riskScore}%`}
            ></div>
          ))}
        </div>
      </div>

      <div className="map-stats">
        <p>Total threats displayed: {threats.length}</p>
        <p>High-risk threats: {highRisk}</p>
      </div>
    </div>
  );
}
