import React, { useState, useEffect } from 'react';
import KPICard from '../components/KPICard';
import AlertPanel from '../components/AlertPanel';
import {
  getAnalyticsSummary, getRecentAlerts, getAllDeliveries,
  getDeliveryById, getAlertsByDelivery, getMLBusinessImpact,
} from '../api/api';
import './Dashboard.css';

export default function Dashboard() {
  const [summary, setSummary]               = useState(null);
  const [alerts, setAlerts]                 = useState([]);
  const [deliveries, setDeliveries]         = useState([]);
  const [selectedDelivery, setSelectedDelivery]     = useState('all');
  const [deliveryDetail, setDeliveryDetail] = useState(null);
  const [deliveryAlerts, setDeliveryAlerts] = useState([]);
  const [loading, setLoading]               = useState(true);
  const [lastUpdated, setLastUpdated]       = useState(new Date());
  const [mlImpact, setMlImpact]             = useState(null);

  useEffect(() => {
    fetchAllData();
    const interval = setInterval(fetchAllData, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (selectedDelivery === 'all') {
      setDeliveryDetail(null);
      setDeliveryAlerts([]);
    } else {
      fetchDeliveryData(selectedDelivery);
    }
  }, [selectedDelivery]);

  const fetchAllData = async () => {
    try {
      const [sumRes, alertRes, delRes, mlRes] = await Promise.all([
        getAnalyticsSummary(),
        getRecentAlerts(),
        getAllDeliveries(),
        getMLBusinessImpact(),
      ]);
      setSummary(sumRes.data.data);
      setAlerts(alertRes.data.data);
      const sorted = delRes.data.data.sort((a, b) => b.date?.localeCompare(a.date));
      setDeliveries(sorted);
      setMlImpact(mlRes.data.data);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDeliveryData = async (id) => {
    setLoading(true);
    try {
      const [detailRes, alertRes] = await Promise.all([
        getDeliveryById(id),
        getAlertsByDelivery(id),
      ]);
      setDeliveryDetail(detailRes.data.data);
      setDeliveryAlerts(alertRes.data.data);
    } catch (err) {
      console.error('Error fetching delivery data:', err);
    } finally {
      setLoading(false);
    }
  };

  const isAll = selectedDelivery === 'all';
  const displayTemp         = isAll ? summary?.avg_temperature        : deliveryDetail?.avg_temperature;
  const displayHumidity     = isAll ? summary?.avg_humidity           : deliveryDetail?.avg_humidity;
  const displayTempBreaches = isAll ? summary?.total_temp_breaches    : deliveryDetail?.temp_breaches;
  const displayLightEvents  = isAll ? summary?.total_light_events     : deliveryDetail?.light_events;
  const displaySmokeEvents  = isAll ? summary?.total_smoke_events     : deliveryDetail?.smoke_events;
  const displayAlerts       = isAll ? alerts : deliveryAlerts;
  const currentDelivery     = deliveries.find(d => d.delivery_id === selectedDelivery);

  const getTempStatus = (temp) => {
    if (!temp) return 'normal';
    if (temp >= 2 && temp <= 8) return 'normal';
    if (temp > 8 && temp <= 10) return 'warning';
    return 'critical';
  };

  const getHumidityStatus = (hum) => {
    if (!hum) return 'normal';
    if (hum >= 40 && hum <= 70) return 'normal';
    if ((hum > 70 && hum <= 80) || (hum >= 30 && hum < 40)) return 'warning';
    return 'critical';
  };

  if (loading && !summary) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner-lg"></div>
        <p>Loading PharmaDash data...</p>
      </div>
    );
  }

  const envRows = [
    { label: 'Average Temperature', value: displayTemp     ? displayTemp.toFixed(2)    + '°C' : '--', safe: '2°C – 8°C',  status: getTempStatus(displayTemp) },
    { label: 'Average Humidity',    value: displayHumidity ? displayHumidity.toFixed(1) + '%'  : '--', safe: '40% – 70%',  status: getHumidityStatus(displayHumidity) },
    { label: 'Total Light Events',  value: displayLightEvents ?? '--',  safe: '< 5 lux',  status: displayLightEvents > 50 ? 'warning' : 'normal' },
    { label: 'Smoke Events',        value: displaySmokeEvents ?? '--',  safe: '< 0.030',  status: displaySmokeEvents > 10 ? 'warning' : 'normal' },
    { label: 'Temp Breaches',       value: displayTempBreaches ?? '--', safe: '0 events', status: displayTempBreaches > 100 ? 'warning' : 'normal' },
  ];

  if (!isAll && deliveryDetail) {
    envRows.push(
      { label: 'Average Speed',       value: deliveryDetail.avg_speed   ? deliveryDetail.avg_speed.toFixed(1)   + ' km/h' : '--', safe: '< 80 km/h', status: deliveryDetail.avg_speed > 80 ? 'warning' : 'normal' },
      { label: 'Max Speed',           value: deliveryDetail.max_speed   ? deliveryDetail.max_speed.toFixed(1)   + ' km/h' : '--', safe: '< 80 km/h', status: deliveryDetail.max_speed > 80 ? 'warning' : 'normal' },
      { label: 'Harsh Motion Events', value: deliveryDetail.harsh_motion    ?? '--', safe: '0 events', status: deliveryDetail.harsh_motion > 50 ? 'warning' : 'normal' },
      { label: 'Overspeed Events',    value: deliveryDetail.overspeed_events ?? '--', safe: '0 events', status: deliveryDetail.overspeed_events > 0 ? 'warning' : 'normal' },
    );
  }

  const summaryStats = isAll
    ? [
        { label: 'Total Deliveries', value: summary?.total_deliveries,               icon: '◈' },
        { label: 'Total Readings',   value: summary?.total_readings?.toLocaleString(), icon: '◇' },
        { label: 'Avg Speed',        value: summary?.avg_speed ? summary.avg_speed.toFixed(1) + ' km/h' : '--', icon: '⚡' },
        { label: 'Temp Breaches',    value: summary?.total_temp_breaches,             icon: '🌡️' },
        { label: 'Harsh Motion',     value: summary?.total_harsh_motion,              icon: '◈' },
        { label: 'Overspeed',        value: summary?.total_overspeed,                 icon: '🚗' },
      ]
    : [
        { label: 'Delivery',       value: deliveryDetail?.delivery_id,  icon: '◈' },
        { label: 'Total Readings', value: deliveryDetail?.total_readings, icon: '◇' },
        { label: 'Avg Speed',      value: deliveryDetail?.avg_speed ? deliveryDetail.avg_speed.toFixed(1) + ' km/h' : '--', icon: '⚡' },
        { label: 'Temp Breaches',  value: deliveryDetail?.temp_breaches,  icon: '🌡️' },
        { label: 'Harsh Motion',   value: deliveryDetail?.harsh_motion,   icon: '◈' },
        { label: 'Overspeed',      value: deliveryDetail?.overspeed_events, icon: '🚗' },
      ];

  return (
    <div className="page-container animate-fade-in">

      {/* Header */}
      <div className="page-header">
        <div className="header-left">
          <h1 className="page-title">Container Environment</h1>
          <p className="page-subtitle">Real-time pharmaceutical delivery monitoring dashboard</p>
        </div>
        <div className="header-right">
          <div className="delivery-filter">
            <label className="filter-label">Viewing:</label>
            <select
              className="delivery-select-dashboard"
              value={selectedDelivery}
              onChange={(e) => setSelectedDelivery(e.target.value)}
            >
              <option value="all">All Deliveries</option>
              {deliveries.map((d) => (
                <option key={d.delivery_id} value={d.delivery_id}>
                  {d.delivery_id} — {d.date}
                </option>
              ))}
            </select>
          </div>
          <div className="last-updated">
            <div className="live-dot"></div>
            <span>Updated {lastUpdated.toLocaleTimeString()}</span>
          </div>
          <button className="btn btn-ghost" onClick={fetchAllData}>↻ Refresh</button>
        </div>
      </div>

      {/* Selected Delivery Banner */}
      {!isAll && currentDelivery && (
        <div className="delivery-banner">
          <div className="banner-left">
            <span className="banner-id">{currentDelivery.delivery_id}</span>
            <span className="banner-route">{currentDelivery.route}</span>
            <span className="banner-date">{currentDelivery.date}</span>
          </div>
          <div className="banner-right">
            <span className="badge badge-success">{currentDelivery.status}</span>
            <span className="banner-readings">{currentDelivery.total_readings} readings</span>
            <button className="btn btn-ghost" style={{ fontSize: 12 }} onClick={() => setSelectedDelivery('all')}>
              Clear Filter
            </button>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid-4" style={{ marginBottom: 20 }}>
        <KPICard title="Temperature"   value={displayTemp     ? displayTemp.toFixed(1)     : '--'} unit="°C"    status={getTempStatus(displayTemp)}     icon="🌡️" subtitle="Safe: 2°C – 8°C"    sensor="DHT11 Sensor" />
        <KPICard title="Humidity"      value={displayHumidity ? displayHumidity.toFixed(1)  : '--'} unit="%"     status={getHumidityStatus(displayHumidity)} icon="💧" subtitle="Safe: 40% – 70% RH" sensor="DHT11 Sensor" />
        <KPICard title="Light Exposure" value={displayLightEvents ?? '--'} unit="events" status={displayLightEvents > 50 ? 'warning' : 'normal'} icon="💡" subtitle="Threshold: 5 lux"   sensor="BH1750 Sensor" />
        <KPICard title="Overall Status" value={displayTempBreaches > 100 ? 'At Risk' : 'Good'} unit="" status={displayTempBreaches > 100 ? 'warning' : 'normal'} icon="✓" subtitle="Container Integrity" sensor="All Sensors" />
      </div>

      {/* Main content */}
      <div className="grid-2-1" style={{ marginBottom: 20 }}>
        <div className="card">
          <div className="card-header">
            <span className="card-title">Environment Details</span>
            <span className="badge badge-info">{isAll ? 'All Deliveries' : selectedDelivery}</span>
          </div>
          <div className="env-details">
            {envRows.map((item, i) => (
              <div key={i} className="env-row">
                <span className="env-label">{item.label}</span>
                <div className="env-right">
                  <span className={'env-value ' + item.status}>{item.value}</span>
                  <span className="env-safe">Safe: {item.safe}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <AlertPanel alerts={displayAlerts} loading={loading} />
      </div>

      {/* ML Business Impact Card */}
      {mlImpact && isAll && (
        <div className="card ml-impact-card" style={{ marginBottom: 20 }}>
          <div className="card-header">
            <span className="card-title">🤖 ML Business Intelligence</span>
            <span className="badge badge-info">4 Models Active</span>
          </div>
          <div className="ml-impact-grid">
            <div className="ml-impact-stat">
              <span className="ml-impact-value" style={{ color: '#EF4444' }}>{mlImpact.high_risk_count}</span>
              <span className="ml-impact-label">High Risk Deliveries</span>
              <span className="ml-impact-sub">{mlImpact.high_risk_deliveries?.join(', ')}</span>
            </div>
            <div className="ml-impact-stat">
              <span className="ml-impact-value" style={{ color: '#F59E0B' }}>
                Rs. {mlImpact.total_financial_loss_rs?.toLocaleString()}
              </span>
              <span className="ml-impact-label">Estimated Medicine Loss</span>
              <span className="ml-impact-sub">Avg spoilage: {mlImpact.avg_spoilage_pct}%</span>
            </div>
            <div className="ml-impact-stat">
              <span className="ml-impact-value" style={{ color: '#F97316' }}>{mlImpact.drivers_need_training}</span>
              <span className="ml-impact-label">Drivers Need Training</span>
              <span className="ml-impact-sub">High overspeed or harsh motion</span>
            </div>
            <div className="ml-impact-stat">
              <span className="ml-impact-value" style={{ color: '#22C55E' }}>
                Rs. {mlImpact.projected_saving_rs?.toLocaleString()}
              </span>
              <span className="ml-impact-label">Projected Savings</span>
              <span className="ml-impact-sub">If recommendations followed</span>
            </div>
          </div>
          <div className="ml-recommendation">
            <span className="ml-rec-icon">💡</span>
            <span className="ml-rec-text">{mlImpact.recommendation}</span>
          </div>
        </div>
      )}

      {/* Device Status + Deliveries */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <span className="card-title">Device Status</span>
          </div>
          <div className="device-list">
            {[
              { name: 'GPS Module (NEO-6M)',    status: 'Connected', icon: '◈' },
              { name: 'DHT11 Temp & Humidity',  status: 'Connected', icon: '🌡️' },
              { name: 'BH1750 Light Sensor',    status: 'Connected', icon: '💡' },
              { name: 'MPU6050 Motion Sensor',  status: 'Connected', icon: '⚡' },
            ].map((device, i) => (
              <div key={i} className="device-item">
                <div className="device-icon">{device.icon}</div>
                <span className="device-name">{device.name}</span>
                <div className="device-status">
                  <div className="live-dot"></div>
                  <span>{device.status}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="divider" />
          <div className="device-controls">
            <button className="btn btn-ghost" style={{ fontSize: 12 }}>↻ Refresh</button>
            <button className="btn btn-ghost" style={{ fontSize: 12 }}>⚠ Disable Alerts</button>
            <button className="btn btn-ghost" style={{ fontSize: 12 }}>◈ Reconnect</button>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <span className="card-title">Recent Deliveries</span>
            <span className="badge badge-info">{deliveries.length} total</span>
          </div>
          <div className="deliveries-list">
            {deliveries.slice(0, 5).map((d, i) => (
              <div
                key={i}
                className={'delivery-row' + (selectedDelivery === d.delivery_id ? ' active-delivery' : '')}
                onClick={() => setSelectedDelivery(d.delivery_id)}
                style={{ cursor: 'pointer' }}
              >
                <div className="delivery-id">{d.delivery_id}</div>
                <div className="delivery-info">
                  <div className="delivery-date">{d.date}</div>
                  <div className="delivery-route">{d.route}</div>
                </div>
                <div className="delivery-stats">
                  <span className="delivery-temp">{d.avg_temperature ? d.avg_temperature.toFixed(1) : '--'}°C</span>
                  <span className={'badge ' + (d.temp_breaches > 100 ? 'badge-warning' : 'badge-success')}>
                    {d.temp_breaches} breaches
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Summary Stats Bar */}
      <div className="stats-bar card" style={{ marginTop: 20 }}>
        {summaryStats.map((s, i) => (
          <div key={i} className="stat-summary-item">
            <span className="stat-summary-icon">{s.icon}</span>
            <span className="stat-summary-value">{s.value}</span>
            <span className="stat-summary-label">{s.label}</span>
          </div>
        ))}
      </div>

    </div>
  );
}
