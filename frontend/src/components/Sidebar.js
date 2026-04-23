import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './Sidebar.css';

export default function Sidebar() {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [isLiveActive, setIsLiveActive] = useState(false);

  // Check live delivery status every 30 seconds
  useEffect(() => {
    checkLiveStatus();
    const interval = setInterval(checkLiveStatus, 120000);
    return () => clearInterval(interval);
  }, []);

  const checkLiveStatus = async () => {
    try {
      const res = await axios.get('http://127.0.0.1:5000/api/live/status');
      setIsLiveActive(res.data.active);
    } catch (err) {
      setIsLiveActive(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('pharmatrack_user');
    navigate('/login');
  };

  const navItems = [
    {
      path: '/live',
      icon: '🔴',
      label: 'Live Monitor',
      live: true,
    },
    { path: '/dashboard', icon: '⬡', label: 'Dashboard' },
    { path: '/fleet',     icon: '◈', label: 'Fleet Monitoring' },
    { path: '/analytics', icon: '◇', label: 'Analytics' },
    { path: '/settings',  icon: '◎', label: 'Settings' },
  ];

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M14 2L26 8V20L14 26L2 20V8L14 2Z" stroke="#3B82F6" strokeWidth="1.5" fill="none"/>
            <path d="M14 7L21 11V19L14 23L7 19V11L14 7Z" fill="rgba(59,130,246,0.15)" stroke="#3B82F6" strokeWidth="1"/>
            <circle cx="14" cy="15" r="3" fill="#3B82F6"/>
          </svg>
        </div>
        {!collapsed && (
          <div className="logo-text">
            <span className="logo-name">PharmaDash</span>
            <span className="logo-sub">Delivery Monitor</span>
          </div>
        )}
        <button className="collapse-btn" onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? '›' : '‹'}
        </button>
      </div>

      {/* Live indicator */}
      {!collapsed && (
        <div className="live-status">
          <div className="live-dot"></div>
          <span>System Active</span>
        </div>
      )}

      <div className="sidebar-divider" />

      {/* Nav items */}
      <nav className="sidebar-nav">
        {!collapsed && <span className="nav-section-label">Navigation</span>}
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `nav-item ${isActive ? 'active' : ''} ${item.live ? 'nav-item-live' : ''}`
            }
          >
            <span className="nav-icon">
              {item.live ? (
                <span className="live-nav-icon">
                  {isLiveActive
                    ? <span className="live-pulse">🔴</span>
                    : '📡'}
                </span>
              ) : item.icon}
            </span>
            {!collapsed && (
              <span className="nav-label">
                {item.label}
                {item.live && isLiveActive && (
                  <span className="live-badge">LIVE</span>
                )}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom section */}
      <div className="sidebar-bottom">
        <div className="sidebar-divider" />
        {!collapsed && (
          <div className="user-info">
            <div className="user-avatar">NP</div>
            <div className="user-details">
              <span className="user-name">Nimal Perera</span>
              <span className="user-role">Logistics Manager</span>
            </div>
          </div>
        )}
        <button className="logout-btn" onClick={handleLogout}>
          <span>⏻</span>
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}
