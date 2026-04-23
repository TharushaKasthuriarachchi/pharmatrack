import React, { useState, useEffect } from 'react';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine
} from 'recharts';
import {
  getDeliveryTrends, getAllDeliveries, getAnalyticsSummary,
  getMLDeliveryRisk, getMLSpoilage
} from '../api/api';
import './Analytics.css';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="chart-tooltip">
        <p className="tooltip-label">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color, fontSize: 12 }}>
            {p.name}: <strong>{typeof p.value === 'number' ? p.value.toFixed(2) : p.value}</strong>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const RISK_COLORS = { HIGH: '#EF4444', MEDIUM: '#F59E0B', LOW: '#22C55E' };

export default function Analytics() {
  const [deliveries, setDeliveries]       = useState([]);
  const [selectedDelivery, setSelected]   = useState('D001');
  const [trends, setTrends]               = useState([]);
  const [summary, setSummary]             = useState(null);
  const [loading, setLoading]             = useState(true);
  const [activeTab, setActiveTab]         = useState('environmental');
  const [riskData, setRiskData]           = useState([]);
  const [spoilageData, setSpoilageData]   = useState([]);
  const [mlLoading, setMlLoading]         = useState(false);

  useEffect(() => {
    Promise.all([getAllDeliveries(), getAnalyticsSummary()]).then(([delRes, sumRes]) => {
      setDeliveries(delRes.data.data);
      setSummary(sumRes.data.data);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (selectedDelivery) {
      setLoading(true);
      getDeliveryTrends(selectedDelivery).then(res => {
        const data = res.data.data.filter((_, i) => i % 10 === 0).map(r => ({
          ...r,
          time: r.timestamp?.slice(11, 16),
        }));
        setTrends(data);
        setLoading(false);
      });
    }
  }, [selectedDelivery]);

  // Load ML data when ML Insights tab is opened
  useEffect(() => {
    if (activeTab === 'ml') {
      setMlLoading(true);
      Promise.all([getMLDeliveryRisk(), getMLSpoilage()])
        .then(([riskRes, spoilageRes]) => {
          setRiskData(riskRes.data.data || []);
          setSpoilageData(spoilageRes.data.data || []);
          setMlLoading(false);
        })
        .catch(() => setMlLoading(false));
    }
  }, [activeTab]);

  const delivery     = deliveries.find(d => d.delivery_id === selectedDelivery);
  const comparisonData = deliveries.map(d => ({
    id:       d.delivery_id,
    temp:     d.avg_temperature,
    humidity: d.avg_humidity,
    speed:    d.avg_speed,
    breaches: d.temp_breaches,
    light:    d.light_events,
  }));

  // Merge risk and spoilage for combined ML table
  const mlTableData = riskData.map(r => {
    const s = spoilageData.find(x => x.delivery_id === r.delivery_id) || {};
    return { ...r, spoilage_pct: s.spoilage_pct, financial_loss_rs: s.financial_loss_rs };
  });

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Historical Analytics</h1>
          <p className="page-subtitle">Sensor trends, comparisons, and delivery performance analysis</p>
        </div>
        <div className="analytics-controls">
          <select
            className="delivery-select"
            value={selectedDelivery}
            onChange={e => setSelected(e.target.value)}
          >
            {deliveries.map(d => (
              <option key={d.delivery_id} value={d.delivery_id}>
                {d.delivery_id} — {d.date}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary stats */}
      {delivery && (
        <div className="analytics-summary card" style={{ marginBottom: 20 }}>
          {[
            { label: 'Avg Temperature', value: `${delivery.avg_temperature?.toFixed(2)}°C`, color: 'var(--primary)' },
            { label: 'Avg Humidity',    value: `${delivery.avg_humidity?.toFixed(1)}%`,     color: '#8B5CF6' },
            { label: 'Temp Breaches',   value: delivery.temp_breaches,                       color: 'var(--danger)' },
            { label: 'Light Events',    value: delivery.light_events,                        color: 'var(--warning)' },
            { label: 'Harsh Motion',    value: delivery.harsh_motion,                        color: '#F97316' },
            { label: 'Overspeed',       value: delivery.overspeed_events,                    color: 'var(--danger)' },
          ].map((s, i) => (
            <div key={i} className="analytics-stat">
              <span className="analytics-stat-value" style={{ color: s.color }}>{s.value}</span>
              <span className="analytics-stat-label">{s.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Tabs — added ML Insights */}
      <div className="analytics-tabs" style={{ marginBottom: 20 }}>
        {['environmental', 'motion', 'comparison', 'ml'].map(tab => (
          <button
            key={tab}
            className={`tab-btn ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab === 'ml' ? '🤖 ML Insights' : tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {loading && activeTab !== 'ml' ? (
        <div className="analytics-loading">
          <div className="loading-spinner-lg"></div>
          <p>Loading analytics data...</p>
        </div>
      ) : (
        <>
          {/* ── Environmental Tab ── */}
          {activeTab === 'environmental' && (
            <div className="charts-grid">
              <div className="card chart-card">
                <div className="card-header">
                  <span className="card-title">🌡️ Temperature Trend</span>
                  <span className="chart-badge">2°C – 8°C Safe Zone</span>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={trends}>
                    <defs>
                      <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#3B82F6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="time" tick={{ fill: '#475569', fontSize: 10 }} interval={5} />
                    <YAxis tick={{ fill: '#475569', fontSize: 10 }} domain={[0, 14]} />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine y={8} stroke="#F59E0B" strokeDasharray="4 4" label={{ value: 'Max 8°C', fill: '#F59E0B', fontSize: 10 }} />
                    <ReferenceLine y={2} stroke="#10B981" strokeDasharray="4 4" label={{ value: 'Min 2°C', fill: '#10B981', fontSize: 10 }} />
                    <Area type="monotone" dataKey="temperature" stroke="#3B82F6" fill="url(#tempGrad)" strokeWidth={2} name="Temperature (°C)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="card chart-card">
                <div className="card-header">
                  <span className="card-title">💧 Humidity Trend</span>
                  <span className="chart-badge">40% – 70% Safe Zone</span>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={trends}>
                    <defs>
                      <linearGradient id="humGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#8B5CF6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="time" tick={{ fill: '#475569', fontSize: 10 }} interval={5} />
                    <YAxis tick={{ fill: '#475569', fontSize: 10 }} domain={[0, 100]} />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine y={70} stroke="#F59E0B" strokeDasharray="4 4" />
                    <ReferenceLine y={40} stroke="#10B981" strokeDasharray="4 4" />
                    <Area type="monotone" dataKey="humidity" stroke="#8B5CF6" fill="url(#humGrad)" strokeWidth={2} name="Humidity (%)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="card chart-card">
                <div className="card-header">
                  <span className="card-title">💡 Light Intensity</span>
                  <span className="chart-badge">Threshold: 5 lux</span>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={trends}>
                    <defs>
                      <linearGradient id="lightGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#F59E0B" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#F59E0B" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="time" tick={{ fill: '#475569', fontSize: 10 }} interval={5} />
                    <YAxis tick={{ fill: '#475569', fontSize: 10 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine y={5} stroke="#EF4444" strokeDasharray="4 4" label={{ value: 'Threshold', fill: '#EF4444', fontSize: 10 }} />
                    <Area type="monotone" dataKey="light" stroke="#F59E0B" fill="url(#lightGrad)" strokeWidth={2} name="Light (lux)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="card chart-card">
                <div className="card-header">
                  <span className="card-title">🚨 Smoke Level</span>
                  <span className="chart-badge">Threshold: 0.030</span>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={trends}>
                    <defs>
                      <linearGradient id="smokeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#EF4444" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="time" tick={{ fill: '#475569', fontSize: 10 }} interval={5} />
                    <YAxis tick={{ fill: '#475569', fontSize: 10 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine y={0.030} stroke="#EF4444" strokeDasharray="4 4" />
                    <Area type="monotone" dataKey="smoke" stroke="#EF4444" fill="url(#smokeGrad)" strokeWidth={2} name="Smoke (ppm)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* ── Motion Tab ── */}
          {activeTab === 'motion' && (
            <div className="charts-grid">
              <div className="card chart-card" style={{ gridColumn: 'span 2' }}>
                <div className="card-header">
                  <span className="card-title">⚡ Speed vs Time</span>
                  <span className="chart-badge">Limit: 80 km/h</span>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={trends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="time" tick={{ fill: '#475569', fontSize: 10 }} interval={5} />
                    <YAxis tick={{ fill: '#475569', fontSize: 10 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine y={80} stroke="#EF4444" strokeDasharray="4 4" label={{ value: 'Speed Limit', fill: '#EF4444', fontSize: 10 }} />
                    <Line type="monotone" dataKey="speed" stroke="#10B981" strokeWidth={2} dot={false} name="Speed (km/h)" />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="card chart-card" style={{ gridColumn: 'span 2' }}>
                <div className="card-header">
                  <span className="card-title">◈ Acceleration / Motion Events</span>
                  <span className="chart-badge">Threshold: ±1.5 m/s²</span>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={trends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="time" tick={{ fill: '#475569', fontSize: 10 }} interval={5} />
                    <YAxis tick={{ fill: '#475569', fontSize: 10 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine y={1.5}  stroke="#EF4444" strokeDasharray="4 4" />
                    <ReferenceLine y={-1.5} stroke="#EF4444" strokeDasharray="4 4" />
                    <Bar dataKey="accel_x" fill="#3B82F6" name="AccX" opacity={0.8} />
                    <Bar dataKey="accel_y" fill="#8B5CF6" name="AccY" opacity={0.8} />
                    <Bar dataKey="accel_z" fill="#10B981" name="AccZ" opacity={0.8} />
                    <Legend />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* ── Comparison Tab ── */}
          {activeTab === 'comparison' && (
            <div className="charts-grid">
              <div className="card chart-card" style={{ gridColumn: 'span 2' }}>
                <div className="card-header">
                  <span className="card-title">🌡️ Temperature Comparison — All Deliveries</span>
                </div>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={comparisonData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="id" tick={{ fill: '#475569', fontSize: 10 }} />
                    <YAxis tick={{ fill: '#475569', fontSize: 10 }} domain={[0, 10]} />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine y={8} stroke="#F59E0B" strokeDasharray="4 4" />
                    <ReferenceLine y={2} stroke="#10B981" strokeDasharray="4 4" />
                    <Bar dataKey="temp" fill="#3B82F6" name="Avg Temp (°C)" radius={[4,4,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="card chart-card" style={{ gridColumn: 'span 2' }}>
                <div className="card-header">
                  <span className="card-title">⚠ Temperature Breaches — All Deliveries</span>
                </div>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={comparisonData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="id" tick={{ fill: '#475569', fontSize: 10 }} />
                    <YAxis tick={{ fill: '#475569', fontSize: 10 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="breaches" fill="#EF4444" name="Temp Breaches"  radius={[4,4,0,0]} />
                    <Bar dataKey="light"    fill="#F59E0B" name="Light Events"   radius={[4,4,0,0]} />
                    <Legend />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* ── ML Insights Tab ── */}
          {activeTab === 'ml' && (
            <div>
              {mlLoading ? (
                <div className="analytics-loading">
                  <div className="loading-spinner-lg"></div>
                  <p>Running ML models...</p>
                </div>
              ) : (
                <>
                  {/* Risk score bar chart */}
                  <div className="card" style={{ marginBottom: 20 }}>
                    <div className="card-header">
                      <span className="card-title">🤖 Delivery Risk Scores — XGBoost Model</span>
                      <span className="chart-badge">All Deliveries</span>
                    </div>
                    <div className="ml-risk-bars">
                      {riskData.map((d, i) => (
                        <div key={i} className="ml-risk-row">
                          <span className="ml-delivery-id">{d.delivery_id}</span>
                          <div className="ml-bar-bg">
                            <div
                              className="ml-bar-fill"
                              style={{
                                width: `${d.confidence}%`,
                                background: RISK_COLORS[d.risk_level] || '#3B82F6'
                              }}
                            ></div>
                          </div>
                          <span
                            className="ml-risk-label"
                            style={{ color: RISK_COLORS[d.risk_level] }}
                          >
                            {d.risk_level}
                          </span>
                          <span className="ml-confidence">{d.confidence}%</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Spoilage + Financial Loss table */}
                  <div className="card">
                    <div className="card-header">
                      <span className="card-title">💊 Medicine Spoilage & Financial Loss — Gradient Boosting Model</span>
                      <span className="chart-badge">Medicine Value: Rs. 500,000/delivery</span>
                    </div>
                    <div className="ml-table-wrap">
                      <table className="ml-table">
                        <thead>
                          <tr>
                            <th>Delivery</th>
                            <th>Date</th>
                            <th>Risk Level</th>
                            <th>Temp Breaches</th>
                            <th>Spoilage Risk</th>
                            <th>Spoilage Bar</th>
                            <th>Financial Loss (Rs.)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {mlTableData.map((d, i) => (
                            <tr key={i}>
                              <td className="ml-td-id">{d.delivery_id}</td>
                              <td>{d.date}</td>
                              <td>
                                <span
                                  className="ml-risk-badge"
                                  style={{
                                    background: `${RISK_COLORS[d.risk_level]}22`,
                                    color: RISK_COLORS[d.risk_level],
                                    border: `1px solid ${RISK_COLORS[d.risk_level]}44`
                                  }}
                                >
                                  {d.risk_level}
                                </span>
                              </td>
                              <td>{d.temp_breaches}</td>
                              <td style={{ color: d.spoilage_pct > 50 ? '#EF4444' : d.spoilage_pct > 25 ? '#F59E0B' : '#22C55E' }}>
                                {d.spoilage_pct?.toFixed(1)}%
                              </td>
                              <td>
                                <div className="ml-spoilage-bar-bg">
                                  <div
                                    className="ml-spoilage-bar-fill"
                                    style={{
                                      width: `${d.spoilage_pct}%`,
                                      background: d.spoilage_pct > 50 ? '#EF4444' : d.spoilage_pct > 25 ? '#F59E0B' : '#22C55E'
                                    }}
                                  ></div>
                                </div>
                              </td>
                              <td className="ml-td-loss">
                                Rs. {d.financial_loss_rs?.toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="ml-table-total">
                            <td colSpan={6}>Total Estimated Medicine Loss</td>
                            <td className="ml-td-loss">
                              Rs. {spoilageData.reduce((sum, d) => sum + (d.financial_loss_rs || 0), 0).toLocaleString()}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
