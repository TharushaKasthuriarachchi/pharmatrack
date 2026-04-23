import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Login.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) { setError('Please enter email and password.'); return; }
    setLoading(true);
    setTimeout(() => {
      if (email === 'admin@pharmatrack.lk' && password === 'pharma123') {
        localStorage.setItem('pharmatrack_user', JSON.stringify({ email, name: 'Nimal Perera', role: 'Logistics Manager' }));
        navigate('/dashboard');
      } else {
        setError('Invalid credentials. Use admin@pharmatrack.lk / pharma123');
        setLoading(false);
      }
    }, 1000);
  };

  return (
    <div className="login-page">
      {/* Animated background */}
      <div className="login-bg">
        <div className="bg-orb orb-1"></div>
        <div className="bg-orb orb-2"></div>
        <div className="bg-orb orb-3"></div>
        <div className="bg-grid"></div>
      </div>

      <div className="login-container">
        {/* Left panel */}
        <div className="login-left">
          <div className="login-brand">
            <div className="brand-logo">
              <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
                <path d="M20 3L37 12V28L20 37L3 28V12L20 3Z" stroke="#3B82F6" strokeWidth="1.5" fill="none"/>
                <path d="M20 10L30 16V26L20 32L10 26V16L20 10Z" fill="rgba(59,130,246,0.15)" stroke="#3B82F6"/>
                <circle cx="20" cy="21" r="4" fill="#3B82F6"/>
              </svg>
            </div>
            <div>
              <h1 className="brand-name">PharmaDash</h1>
              <p className="brand-tagline">Pharmaceutical Delivery Intelligence</p>
            </div>
          </div>

          <div className="login-features">
            {[
              { icon: '🌡️', title: 'Real-time Monitoring', desc: 'Track temperature, humidity, and light conditions' },
              { icon: '◈', title: 'AI-Powered Insights', desc: 'Intelligent analysis of delivery performance' },
              { icon: '◇', title: 'Route Analytics', desc: 'GPS tracking across Colombo-Kandy corridor' },
            ].map((f, i) => (
              <div key={i} className="feature-item">
                <div className="feature-icon">{f.icon}</div>
                <div>
                  <div className="feature-title">{f.title}</div>
                  <div className="feature-desc">{f.desc}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="login-stats">
            <div className="stat-item">
              <span className="stat-value">14</span>
              <span className="stat-label">Deliveries</span>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-item">
              <span className="stat-value">6,720</span>
              <span className="stat-label">Data Points</span>
            </div>
            <div className="stat-divider"></div>
            <div className="stat-item">
              <span className="stat-value">5,518</span>
              <span className="stat-label">Alerts</span>
            </div>
          </div>
        </div>

        {/* Right panel - Login form */}
        <div className="login-right">
          <div className="login-card">
            <div className="login-card-header">
              <h2>Welcome back</h2>
              <p>Sign in to PharmaDash monitoring system</p>
            </div>

            <form className="login-form" onSubmit={handleLogin}>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="input"
                  placeholder="admin@pharmatrack.lk"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <input
                  type="password"
                  className="input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <div className="forgot-link">
                  <a href="#forgot">Forgot password?</a>
                </div>
              </div>

              {error && (
                <div className="login-error">
                  <span>⚠</span> {error}
                </div>
              )}

              <button type="submit" className="btn-login" disabled={loading}>
                {loading ? (
                  <span className="loading-spinner"></span>
                ) : (
                  <>Sign In <span>→</span></>
                )}
              </button>

              <div className="login-hint">
                <span>Demo: admin@pharmatrack.lk / pharma123</span>
              </div>
            </form>

            <div className="login-footer">
              <div className="security-badge">
                <span>🔒</span>
                <span>Secured · WHO GDP Compliant · Cold Chain Monitor</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
