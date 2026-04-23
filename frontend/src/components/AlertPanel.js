import React from 'react';
import './AlertPanel.css';

const alertIcons = {
  temperature: '🌡️',
  humidity: '💧',
  light: '💡',
  smoke: '🚨',
  harsh_motion: '⚡',
  overspeed: '🚗',
};

const alertLabels = {
  temperature: 'Temperature Breach',
  humidity: 'Humidity Breach',
  light: 'Light Exposure',
  smoke: 'Smoke Detected',
  harsh_motion: 'Harsh Motion',
  overspeed: 'Overspeed',
};

export default function AlertPanel({ alerts = [], loading }) {
  if (loading) {
    return (
      <div className="alert-panel card">
        <div className="card-header">
          <span className="card-title">⚠ Active Alerts</span>
        </div>
        <div className="alert-loading">Loading alerts...</div>
      </div>
    );
  }

  return (
    <div className="alert-panel card">
      <div className="card-header">
        <span className="card-title">
          ⚠ Active Alerts
        </span>
        <span className="badge badge-danger">{alerts.length}</span>
      </div>
      <div className="alert-list">
        {alerts.length === 0 ? (
          <div className="no-alerts">
            <span>✓</span>
            <p>All systems normal</p>
          </div>
        ) : (
          alerts.slice(0, 8).map((alert, idx) => (
            <div key={idx} className={`alert-item severity-${alert.severity}`}>
              <div className="alert-icon">
                {alertIcons[alert.alert_type] || '⚠️'}
              </div>
              <div className="alert-content">
                <div className="alert-title">
                  {alertLabels[alert.alert_type] || alert.alert_type}
                </div>
                <div className="alert-meta">
                  <span className="alert-delivery">{alert.delivery_id}</span>
                  <span className="alert-value">
                    {typeof alert.value === 'number' ? alert.value.toFixed(2) : alert.value}
                    {' '}<span className="alert-threshold">/ {alert.threshold}</span>
                  </span>
                </div>
                <div className="alert-time">
                  {alert.timestamp ? alert.timestamp.slice(11, 19) : ''}
                </div>
              </div>
              <div className={`alert-severity-badge severity-${alert.severity}`}>
                {alert.severity}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
