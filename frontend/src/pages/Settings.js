import React, { useState } from 'react';
import './Settings.css';

export default function Settings() {
  const [profile, setProfile] = useState({
    name: 'Nimal Perera',
    email: 'admin@pharmatrack.lk',
    phone: '+94 77 123 4567',
    organization: 'PharmaLog Pvt Ltd',
    role: 'Logistics Manager',
  });

  const [thresholds, setThresholds] = useState({
    temp_min: 2,
    temp_max: 8,
    humidity_min: 40,
    humidity_max: 70,
    light_threshold: 5,
    smoke_threshold: 0.030,
    speed_limit: 80,
    motion_threshold: 1.5,
  });

  const [notifications, setNotifications] = useState({
    email: true,
    sms: false,
    inApp: true,
    critical: true,
    warning: true,
  });

  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage your account and system preferences</p>
        </div>
        <button className="btn btn-primary" onClick={handleSave}>
          {saved ? '✓ Saved!' : '↑ Save Changes'}
        </button>
      </div>

      <div className="settings-grid">
        {/* Profile */}
        <div className="card settings-card">
          <div className="card-header">
            <span className="card-title">◎ User Profile</span>
          </div>
          <div className="profile-top">
            <div className="profile-avatar">NP</div>
            <div className="profile-info">
              <div className="profile-name">{profile.name}</div>
              <div className="profile-role">{profile.role}</div>
            </div>
            <button className="btn btn-ghost" style={{ fontSize: 12 }}>Change Photo</button>
          </div>
          <div className="divider" />
          <div className="form-grid">
            {[
              { label: 'Full Name', key: 'name', type: 'text' },
              { label: 'Email Address', key: 'email', type: 'email' },
              { label: 'Phone Number', key: 'phone', type: 'text' },
              { label: 'Organization', key: 'organization', type: 'text' },
            ].map((field) => (
              <div key={field.key} className="form-group-settings">
                <label className="settings-label">{field.label}</label>
                <input
                  type={field.type}
                  className="input"
                  value={profile[field.key]}
                  onChange={(e) => setProfile({ ...profile, [field.key]: e.target.value })}
                />
              </div>
            ))}
          </div>
          <div className="divider" />
          <div className="password-section">
            <div className="settings-label" style={{ marginBottom: 12 }}>Change Password</div>
            <div className="form-grid">
              <input type="password" className="input" placeholder="Current password" />
              <input type="password" className="input" placeholder="New password" />
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="card settings-card">
          <div className="card-header">
            <span className="card-title">◇ Notification Settings</span>
          </div>
          <div className="toggle-list">
            {[
              { key: 'email', label: 'Email Notifications', desc: 'Receive alerts via email' },
              { key: 'sms', label: 'SMS Alerts', desc: 'Receive critical alerts via SMS' },
              { key: 'inApp', label: 'In-Dashboard Alerts', desc: 'Show alerts in the dashboard' },
              { key: 'critical', label: 'Critical Alerts', desc: 'Temperature, smoke, light breaches' },
              { key: 'warning', label: 'Warning Alerts', desc: 'Humidity, speed, motion warnings' },
            ].map((item) => (
              <div key={item.key} className="toggle-row">
                <div className="toggle-info">
                  <div className="toggle-label">{item.label}</div>
                  <div className="toggle-desc">{item.desc}</div>
                </div>
                <button
                  className={`toggle-btn ${notifications[item.key] ? 'on' : 'off'}`}
                  onClick={() => setNotifications({ ...notifications, [item.key]: !notifications[item.key] })}
                >
                  <div className="toggle-knob"></div>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Sensor Thresholds */}
        <div className="card settings-card">
          <div className="card-header">
            <span className="card-title">⬡ Sensor Configuration</span>
            <span className="badge badge-info">WHO GDP Standards</span>
          </div>
          <div className="threshold-list">
            {[
              { label: 'Min Temperature', key: 'temp_min', unit: '°C', min: -20, max: 10, step: 0.5 },
              { label: 'Max Temperature', key: 'temp_max', unit: '°C', min: 0, max: 30, step: 0.5 },
              { label: 'Min Humidity', key: 'humidity_min', unit: '%', min: 0, max: 60, step: 1 },
              { label: 'Max Humidity', key: 'humidity_max', unit: '%', min: 40, max: 100, step: 1 },
              { label: 'Light Threshold', key: 'light_threshold', unit: 'lux', min: 0, max: 50, step: 1 },
              { label: 'Speed Limit', key: 'speed_limit', unit: 'km/h', min: 40, max: 120, step: 5 },
              { label: 'Motion Threshold', key: 'motion_threshold', unit: 'm/s²', min: 0.5, max: 5, step: 0.5 },
            ].map((t) => (
              <div key={t.key} className="threshold-row">
                <div className="threshold-info">
                  <span className="threshold-label">{t.label}</span>
                  <span className="threshold-value">{thresholds[t.key]} {t.unit}</span>
                </div>
                <input
                  type="range"
                  className="threshold-slider"
                  min={t.min}
                  max={t.max}
                  step={t.step}
                  value={thresholds[t.key]}
                  onChange={(e) => setThresholds({ ...thresholds, [t.key]: parseFloat(e.target.value) })}
                />
              </div>
            ))}
          </div>
          <div className="divider" />
          <div className="threshold-actions">
            <button className="btn btn-ghost" onClick={() => setThresholds({
              temp_min: 2, temp_max: 8, humidity_min: 40, humidity_max: 70,
              light_threshold: 5, smoke_threshold: 0.030, speed_limit: 80, motion_threshold: 1.5,
            })}>
              ↺ Reset to Defaults
            </button>
          </div>
        </div>

        {/* Device Management */}
        <div className="card settings-card">
          <div className="card-header">
            <span className="card-title">◈ Device Management</span>
          </div>
          <div className="device-mgmt-list">
            {[
              { name: 'GPS Module (NEO-6M)', id: 'ESP32-GPS-001', status: 'Connected', last: '2 min ago', icon: '◈' },
              { name: 'DHT11 Temp & Humidity', id: 'ESP32-DHT11-001', status: 'Connected', last: '2 min ago', icon: '🌡️' },
              { name: 'BH1750 Light Sensor', id: 'ESP32-BH1750-001', status: 'Connected', last: '2 min ago', icon: '💡' },
              { name: 'MPU6050 Motion Sensor', id: 'ESP32-MPU6050-001', status: 'Connected', last: '2 min ago', icon: '⚡' },
            ].map((device, i) => (
              <div key={i} className="device-mgmt-row">
                <div className="device-mgmt-icon">{device.icon}</div>
                <div className="device-mgmt-info">
                  <div className="device-mgmt-name">{device.name}</div>
                  <div className="device-mgmt-id">{device.id}</div>
                </div>
                <div className="device-mgmt-right">
                  <span className="badge badge-success">{device.status}</span>
                  <span className="device-last">{device.last}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="divider" />
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-ghost" style={{ fontSize: 12 }}>↻ Reconnect Devices</button>
            <button className="btn btn-ghost" style={{ fontSize: 12 }}>◈ Run Diagnostics</button>
          </div>
        </div>
      </div>
    </div>
  );
}
