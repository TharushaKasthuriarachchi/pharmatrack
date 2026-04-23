import React from 'react';
import './KPICard.css';

export default function KPICard({ title, value, unit, status, icon, subtitle, sensor }) {
  const getStatusClass = () => {
    if (status === 'normal') return 'status-normal';
    if (status === 'warning') return 'status-warning';
    if (status === 'critical') return 'status-critical';
    return 'status-normal';
  };

  const getStatusLabel = () => {
    if (status === 'normal') return 'Normal';
    if (status === 'warning') return 'Warning';
    if (status === 'critical') return 'Critical';
    return 'Normal';
  };

  return (
    <div className={`kpi-card ${getStatusClass()}`}>
      <div className="kpi-top">
        <div className="kpi-icon">{icon}</div>
        <div className={`kpi-status-badge ${getStatusClass()}`}>
          <span className="kpi-dot"></span>
          {getStatusLabel()}
        </div>
      </div>
      <div className="kpi-value-row">
        <span className="kpi-value">{value}</span>
        <span className="kpi-unit">{unit}</span>
      </div>
      <div className="kpi-title">{title}</div>
      {subtitle && <div className="kpi-subtitle">{subtitle}</div>}
      {sensor && <div className="kpi-sensor">{sensor}</div>}
    </div>
  );
}
