import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Polyline, CircleMarker, Popup } from 'react-leaflet';
import {
  LineChart, Line, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine
} from 'recharts';
import axios from 'axios';
import { getMLPredictLive } from '../api/api';
import 'leaflet/dist/leaflet.css';
import './LiveMonitor.css';

const BASE = 'http://127.0.0.1:5000';

// Colombo → Kandy route polyline
const ROUTE_COORDS = [
  [6.9271, 79.8612], [6.9350, 79.8750], [6.9500, 79.9000],
  [6.9700, 79.9300], [7.0000, 79.9700], [7.0400, 80.0500],
  [7.0900, 80.1500], [7.1300, 80.2500], [7.1700, 80.3500],
  [7.2000, 80.4500], [7.2906, 80.6350],
];

const CHECKPOINTS = [
  { name: 'Colombo Warehouse', lat: 6.9271, lon: 79.8612, reading: 0 },
  { name: 'Padukka',           lat: 7.0000, lon: 79.9700, reading: 96 },
  { name: 'Awissawella',       lat: 7.0400, lon: 80.0500, reading: 192 },
  { name: 'Rambukkana',        lat: 7.1300, lon: 80.2500, reading: 300 },
  { name: 'Kandy Hospital',    lat: 7.2906, lon: 80.6350, reading: 480 },
];

export default function LiveMonitor() {
  const [liveStatus, setLiveStatus]   = useState(null);
  const [current, setCurrent]         = useState(null);
  const [readings, setReadings]       = useState([]);
  const [latestReading, setLatest]    = useState(null);
  const [liveAlerts, setLiveAlerts]   = useState([]);
  const [loading, setLoading]         = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [mlPrediction, setMlPrediction] = useState(null);
  const mapRef = useRef(null);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 60000); // poll every 10s
    return () => clearInterval(interval);
  }, []);

  const fetchAll = async () => {
    try {
      const [statusRes, currentRes, latestRes, alertsRes] = await Promise.all([
        axios.get(`${BASE}/api/live/status`),
        axios.get(`${BASE}/api/live/current`),
        axios.get(`${BASE}/api/live/readings/latest`),
        axios.get(`${BASE}/api/live/alerts`),
      ]);
      setLiveStatus(statusRes.data);
      setCurrent(currentRes.data.data);
      setLatest(latestRes.data.data);
      setLiveAlerts(alertsRes.data.data || []);

      // Fetch last 30 readings for charts
      const readingsRes = await axios.get(`${BASE}/api/live/readings`);
      const allReadings = readingsRes.data.data || [];
      setReadings(allReadings.slice(-30)); // last 30 only

      setLastUpdated(new Date());

      // Fetch ML predictions
      try {
        const mlRes = await getMLPredictLive();
        if (mlRes.data.success) setMlPrediction(mlRes.data);
      } catch {}
    } catch (err) {
      console.error('Error fetching live data:', err);
    } finally {
      setLoading(false);
    }
  };

  const isActive = liveStatus?.active === true;

  const getTempStatus = (t) => {
    if (!t) return 'normal';
    if (t >= 2 && t <= 8) return 'normal';
    if (t > 8 && t <= 10) return 'warning';
    return 'critical';
  };

  const getSpeedStatus = (s) => {
    if (!s) return 'normal';
    if (s <= 80) return 'normal';
    if (s <= 90) return 'warning';
    return 'critical';
  };

  const getHumStatus = (h) => {
    if (!h) return 'normal';
    if (h >= 40 && h <= 70) return 'normal';
    if ((h > 70 && h <= 80) || (h >= 30 && h < 40)) return 'warning';
    return 'critical';
  };

  const formatTime = (ts) => {
    if (!ts) return '';
    return ts.split(' ')[1]?.slice(0, 5) || ts;
  };

  const progress = current ? Math.round((current.total_readings / 480) * 100) : 0;

  // ── No active delivery ──────────────────────────────────────────────
  if (!loading && !isActive) {
    return (
      <div className="page-container animate-fade-in">
        <div className="page-header">
          <div className="header-left">
            <h1 className="page-title">Live Monitor</h1>
            <p className="page-subtitle">Real-time active delivery tracking</p>
          </div>
        </div>
        <div className="live-inactive-card card">
          <div className="inactive-icon">📡</div>
          <h2 className="inactive-title">No Active Delivery</h2>
          <p className="inactive-sub">
            There is currently no delivery in progress. Start the simulator to begin monitoring a live delivery.
          </p>
          <div className="inactive-command">
            <code>python simulator.py --mode demo</code>
          </div>
          <p className="inactive-hint">
            Run this command in <strong>backend\simulator\</strong> to start a new live delivery session.
          </p>
        </div>
      </div>
    );
  }

  // ── Active delivery ─────────────────────────────────────────────────
  return (
    <div className="page-container animate-fade-in">

      {/* Header */}
      <div className="page-header">
        <div className="header-left">
          <h1 className="page-title">
            <span className="live-pulse-dot"></span>
            Live Monitor
          </h1>
          <p className="page-subtitle">
            {current ? `Tracking delivery ${current.delivery_id} — ${current.route}` : 'Loading...'}
          </p>
        </div>
        <div className="header-right">
          <div className="last-updated">
            <div className="live-dot"></div>
            <span>Updated {lastUpdated.toLocaleTimeString()}</span>
          </div>
          <button className="btn btn-ghost" onClick={fetchAll}>↻ Refresh</button>
        </div>
      </div>

      {/* Delivery progress banner */}
      {current && (
        <div className="live-banner card">
          <div className="live-banner-left">
            <span className="live-delivery-id">{current.delivery_id}</span>
            <span className="live-route">{current.route}</span>
            <span className="live-started">Started: {current.started_at}</span>
          </div>
          <div className="live-banner-center">
            <div className="progress-bar-wrap">
              <div className="progress-label">Journey Progress</div>
              <div className="progress-bar-bg">
                <div className="progress-bar-fill" style={{ width: `${progress}%` }}></div>
              </div>
              <div className="progress-pct">{progress}% — {current.total_readings}/480 readings</div>
            </div>
          </div>
          <div className="live-banner-right">
            <span className="badge badge-danger live-badge-pulse">● LIVE</span>
            <span className="live-alerts-count">{liveAlerts.length} alerts</span>
          </div>
        </div>
      )}

      {/* KPI Cards — latest reading */}
      <div className="grid-4" style={{ marginBottom: 20 }}>
        {[
          {
            title: 'Temperature',
            value: latestReading?.temperature?.toFixed(1) ?? '--',
            unit: '°C',
            icon: '🌡️',
            subtitle: 'Safe: 2°C – 8°C',
            sensor: 'DHT11',
            status: getTempStatus(latestReading?.temperature),
          },
          {
            title: 'Humidity',
            value: latestReading?.humidity?.toFixed(1) ?? '--',
            unit: '%',
            icon: '💧',
            subtitle: 'Safe: 40% – 70%',
            sensor: 'DHT11',
            status: getHumStatus(latestReading?.humidity),
          },
          {
            title: 'Speed',
            value: latestReading?.speed?.toFixed(1) ?? '--',
            unit: 'km/h',
            icon: '🚗',
            subtitle: 'Limit: 80 km/h',
            sensor: 'NEO-6M GPS',
            status: getSpeedStatus(latestReading?.speed),
          },
          {
            title: 'Light',
            value: latestReading?.light?.toFixed(1) ?? '--',
            unit: 'lux',
            icon: '💡',
            subtitle: 'Threshold: 5 lux',
            sensor: 'BH1750',
            status: latestReading?.light > 5 ? 'warning' : 'normal',
          },
        ].map((card, i) => (
          <div key={i} className={`card kpi-card kpi-${card.status}`}>
            <div className="kpi-top">
              <span className="kpi-icon">{card.icon}</span>
              <span className={`kpi-status-badge ${card.status}`}>
                ● {card.status.toUpperCase()}
              </span>
            </div>
            <div className="kpi-value">{card.value}<span className="kpi-unit">{card.unit}</span></div>
            <div className="kpi-title">{card.title}</div>
            <div className="kpi-subtitle">{card.subtitle}</div>
            <div className="kpi-sensor">{card.sensor}</div>
          </div>
        ))}
      </div>

      {/* Map + Live Stats */}
      <div className="grid-2-1" style={{ marginBottom: 20 }}>

        {/* GPS Map */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">📍 Live GPS Tracking</span>
            <span className="badge badge-info">
              {latestReading ? `${latestReading.latitude?.toFixed(4)}, ${latestReading.longitude?.toFixed(4)}` : 'Waiting...'}
            </span>
          </div>
          <div className="live-map-wrap">
            <MapContainer
              center={[7.1, 80.2]}
              zoom={9}
              style={{ height: '320px', width: '100%', borderRadius: 8 }}
              ref={mapRef}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution="© OpenStreetMap"
              />
              {/* Route polyline */}
              <Polyline positions={ROUTE_COORDS} color="#3B82F6" weight={3} opacity={0.6} />

              {/* Checkpoints */}
              {CHECKPOINTS.map((cp, i) => (
                <CircleMarker
                  key={i}
                  center={[cp.lat, cp.lon]}
                  radius={6}
                  fillColor={i === 0 ? '#22C55E' : i === CHECKPOINTS.length - 1 ? '#EF4444' : '#F59E0B'}
                  color="#fff"
                  weight={2}
                  fillOpacity={0.9}
                >
                  <Popup>{cp.name}</Popup>
                </CircleMarker>
              ))}

              {/* Current position */}
              {latestReading && (
                <CircleMarker
                  center={[latestReading.latitude, latestReading.longitude]}
                  radius={10}
                  fillColor="#3B82F6"
                  color="#fff"
                  weight={3}
                  fillOpacity={1}
                >
                  <Popup>
                    Current Position<br />
                    Speed: {latestReading.speed} km/h<br />
                    Temp: {latestReading.temperature}°C
                  </Popup>
                </CircleMarker>
              )}
            </MapContainer>
          </div>
        </div>

        {/* Live delivery stats */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">📊 Running Stats</span>
            <span className="badge badge-info">{current?.delivery_id}</span>
          </div>
          <div className="env-details">
            {[
              { label: 'Avg Temperature',  value: `${current?.avg_temperature?.toFixed(2)}°C`, safe: '2–8°C',    status: getTempStatus(current?.avg_temperature) },
              { label: 'Avg Humidity',     value: `${current?.avg_humidity?.toFixed(1)}%`,     safe: '40–70%',   status: getHumStatus(current?.avg_humidity) },
              { label: 'Avg Speed',        value: `${current?.avg_speed?.toFixed(1)} km/h`,    safe: '< 80',     status: current?.avg_speed > 80 ? 'warning' : 'normal' },
              { label: 'Max Speed',        value: `${current?.max_speed?.toFixed(1)} km/h`,    safe: '< 80',     status: current?.max_speed > 80 ? 'warning' : 'normal' },
              { label: 'Temp Breaches',    value: `${current?.temp_breaches}`,                 safe: '0 events', status: current?.temp_breaches > 20 ? 'warning' : 'normal' },
              { label: 'Light Events',     value: `${current?.light_events}`,                  safe: '0 events', status: current?.light_events > 10 ? 'warning' : 'normal' },
              { label: 'Harsh Motion',     value: `${current?.harsh_motion}`,                  safe: '0 events', status: current?.harsh_motion > 10 ? 'warning' : 'normal' },
              { label: 'Total Alerts',     value: `${current?.total_alerts}`,                  safe: '0 alerts', status: current?.total_alerts > 20 ? 'warning' : 'normal' },
            ].map((row, i) => (
              <div key={i} className="env-row">
                <span className="env-label">{row.label}</span>
                <div className="env-right">
                  <span className={`env-value ${row.status}`}>{row.value}</span>
                  <span className="env-safe">Safe: {row.safe}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Charts */}
      <div className="grid-2" style={{ marginBottom: 20 }}>

        {/* Temperature chart */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">🌡️ Temperature — Last 30 Readings</span>
            <span className="badge badge-info">Safe: 2–8°C</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={readings}>
              <defs>
                <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#3B82F6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="timestamp" tickFormatter={formatTime} tick={{ fill: '#94A3B8', fontSize: 10 }} />
              <YAxis domain={[0, 14]} tick={{ fill: '#94A3B8', fontSize: 10 }} />
              <Tooltip
                contentStyle={{ background: '#1E293B', border: '1px solid #334155', borderRadius: 8 }}
                labelStyle={{ color: '#94A3B8' }}
                itemStyle={{ color: '#3B82F6' }}
                formatter={(v) => [`${v}°C`, 'Temperature']}
              />
              <ReferenceLine y={8}  stroke="#F59E0B" strokeDasharray="4 4" label={{ value: 'Max 8°C', fill: '#F59E0B', fontSize: 10 }} />
              <ReferenceLine y={2}  stroke="#22C55E" strokeDasharray="4 4" label={{ value: 'Min 2°C', fill: '#22C55E', fontSize: 10 }} />
              <Area type="monotone" dataKey="temperature" stroke="#3B82F6" fill="url(#tempGrad)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Speed chart */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">🚗 Speed — Last 30 Readings</span>
            <span className="badge badge-info">Limit: 80 km/h</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={readings}>
              <defs>
                <linearGradient id="speedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#22C55E" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22C55E" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="timestamp" tickFormatter={formatTime} tick={{ fill: '#94A3B8', fontSize: 10 }} />
              <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 10 }} />
              <Tooltip
                contentStyle={{ background: '#1E293B', border: '1px solid #334155', borderRadius: 8 }}
                labelStyle={{ color: '#94A3B8' }}
                itemStyle={{ color: '#22C55E' }}
                formatter={(v) => [`${v} km/h`, 'Speed']}
              />
              <ReferenceLine y={80} stroke="#EF4444" strokeDasharray="4 4" label={{ value: '80 km/h', fill: '#EF4444', fontSize: 10 }} />
              <Area type="monotone" dataKey="speed" stroke="#22C55E" fill="url(#speedGrad)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ML Predictions Panel */}
      {mlPrediction && (
        <div className="grid-2" style={{ marginBottom: 20 }}>
          {/* Breach Risk */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">🤖 Breach Risk Predictor</span>
              <span className="badge badge-info">Random Forest</span>
            </div>
            <div className="ml-live-panel">
              <div className={`ml-live-risk ml-risk-${mlPrediction.breach_risk?.risk_level?.toLowerCase()}`}>
                <span className="ml-live-pct">{mlPrediction.breach_risk?.breach_probability}%</span>
                <span className="ml-live-label">{mlPrediction.breach_risk?.risk_level} RISK</span>
              </div>
              <p className="ml-live-msg">{mlPrediction.breach_risk?.message}</p>
            </div>
          </div>
          {/* Driver Safety */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">🚗 Driver Safety Classifier</span>
              <span className="badge badge-info">SVM</span>
            </div>
            <div className="ml-live-panel">
              <div className={`ml-live-risk ml-driver-${mlPrediction.driver_safety?.driver_class?.toLowerCase()}`}>
                <span className="ml-live-pct">{mlPrediction.driver_safety?.driver_class}</span>
                <span className="ml-live-label">{mlPrediction.driver_safety?.confidence}% confidence</span>
              </div>
              <p className="ml-live-msg">{mlPrediction.driver_safety?.message}</p>
            </div>
          </div>
        </div>
      )}

      {/* Humidity + Alerts */}
      <div className="grid-2-1">

        {/* Humidity chart */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">💧 Humidity — Last 30 Readings</span>
            <span className="badge badge-info">Safe: 40–70%</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={readings}>
              <defs>
                <linearGradient id="humGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#A855F7" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#A855F7" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="timestamp" tickFormatter={formatTime} tick={{ fill: '#94A3B8', fontSize: 10 }} />
              <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 10 }} />
              <Tooltip
                contentStyle={{ background: '#1E293B', border: '1px solid #334155', borderRadius: 8 }}
                labelStyle={{ color: '#94A3B8' }}
                itemStyle={{ color: '#A855F7' }}
                formatter={(v) => [`${v}%`, 'Humidity']}
              />
              <ReferenceLine y={70} stroke="#F59E0B" strokeDasharray="4 4" label={{ value: 'Max 70%', fill: '#F59E0B', fontSize: 10 }} />
              <ReferenceLine y={40} stroke="#22C55E" strokeDasharray="4 4" label={{ value: 'Min 40%', fill: '#22C55E', fontSize: 10 }} />
              <Area type="monotone" dataKey="humidity" stroke="#A855F7" fill="url(#humGrad)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Live alerts */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">⚠️ Live Alerts</span>
            <span className="badge badge-danger">{liveAlerts.length}</span>
          </div>
          <div className="live-alerts-list">
            {liveAlerts.length === 0 ? (
              <div className="no-alerts">
                <span>✓</span>
                <p>No alerts yet</p>
              </div>
            ) : (
              liveAlerts.slice(0, 8).map((alert, i) => (
                <div key={i} className={`live-alert-item ${alert.severity}`}>
                  <div className="alert-type-icon">
                    {alert.alert_type === 'temperature' ? '🌡️'
                      : alert.alert_type === 'humidity' ? '💧'
                      : alert.alert_type === 'light' ? '💡'
                      : alert.alert_type === 'smoke' ? '🚨'
                      : alert.alert_type === 'harsh_motion' ? '⚡'
                      : '🚗'}
                  </div>
                  <div className="alert-info">
                    <span className="alert-type-text">{alert.alert_type?.replace('_', ' ').toUpperCase()}</span>
                    <span className="alert-value">Value: {alert.value} / Threshold: {alert.threshold}</span>
                    <span className="alert-time">{formatTime(alert.timestamp)}</span>
                  </div>
                  <span className={`badge badge-${alert.severity === 'critical' ? 'danger' : 'warning'}`}>
                    {alert.severity?.toUpperCase()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
