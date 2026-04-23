import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, CircleMarker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getAllDeliveries, getDeliveryReadings } from '../api/api';
import './FleetMonitoring.css';

// Fix leaflet default icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export default function FleetMonitoring() {
  const [deliveries, setDeliveries] = useState([]);
  const [selectedDelivery, setSelectedDelivery] = useState('D001');
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [readingsLoading, setReadingsLoading] = useState(false);

  useEffect(() => {
    getAllDeliveries().then(res => {
      setDeliveries(res.data.data);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (selectedDelivery) {
      setReadingsLoading(true);
      getDeliveryReadings(selectedDelivery).then(res => {
        setReadings(res.data.data);
        setReadingsLoading(false);
      });
    }
  }, [selectedDelivery]);

  const delivery = deliveries.find(d => d.delivery_id === selectedDelivery);
  const routeCoords = readings.map(r => [r.latitude, r.longitude]);
  const latestReading = readings[readings.length - 1];
  const avgSpeed = readings.length > 0 ? readings.reduce((s, r) => s + r.speed, 0) / readings.length : 0;
  const maxSpeed = readings.length > 0 ? Math.max(...readings.map(r => r.speed)) : 0;
  const harshEvents = readings.filter(r => Math.abs(r.accel_x) > 1.5 || Math.abs(r.accel_y) > 1.5);
  const speedStatus = avgSpeed > 80 ? 'critical' : avgSpeed > 60 ? 'warning' : 'normal';

  return (
    <div className="page-container animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Fleet Monitoring</h1>
          <p className="page-subtitle">Vehicle route tracking & driver behavior analysis</p>
        </div>
        <div className="header-right">
          <select
            className="delivery-select"
            value={selectedDelivery}
            onChange={e => setSelectedDelivery(e.target.value)}
          >
            {deliveries.map(d => (
              <option key={d.delivery_id} value={d.delivery_id}>
                {d.delivery_id} — {d.date}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Map */}
      <div className="card map-card" style={{ marginBottom: 20, padding: 0, overflow: 'hidden' }}>
        <div className="map-header">
          <span className="card-title">◈ GPS Route Monitoring</span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="badge badge-info">{selectedDelivery}</span>
            <span className="badge badge-success">Colombo → Kandy</span>
          </div>
        </div>
        <div className="map-wrapper">
          {routeCoords.length > 0 ? (
            <MapContainer
              center={[7.0900, 80.2500]}
              zoom={10}
              style={{ height: '400px', width: '100%' }}
              zoomControl={true}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a>'
              />
              {/* Route line */}
              <Polyline
                positions={routeCoords}
                color="#3B82F6"
                weight={3}
                opacity={0.8}
              />
              {/* Start marker */}
              {routeCoords[0] && (
                <CircleMarker
                  center={routeCoords[0]}
                  radius={10}
                  color="#10B981"
                  fillColor="#10B981"
                  fillOpacity={0.9}
                >
                  <Popup>Start: Colombo Warehouse</Popup>
                </CircleMarker>
              )}
              {/* End marker */}
              {routeCoords[routeCoords.length - 1] && (
                <CircleMarker
                  center={routeCoords[routeCoords.length - 1]}
                  radius={10}
                  color="#EF4444"
                  fillColor="#EF4444"
                  fillOpacity={0.9}
                >
                  <Popup>End: Kandy Hospital</Popup>
                </CircleMarker>
              )}
              {/* Harsh event markers */}
              {harshEvents.slice(0, 10).map((r, i) => (
                <CircleMarker
                  key={i}
                  center={[r.latitude, r.longitude]}
                  radius={6}
                  color="#F59E0B"
                  fillColor="#F59E0B"
                  fillOpacity={0.8}
                >
                  <Popup>Harsh Motion Event<br />AccX: {r.accel_x?.toFixed(2)} m/s²</Popup>
                </CircleMarker>
              ))}
            </MapContainer>
          ) : (
            <div className="map-loading">
              {readingsLoading ? 'Loading route data...' : 'No route data available'}
            </div>
          )}
        </div>
        <div className="map-legend">
          <div className="legend-item"><div className="legend-dot" style={{ background: '#10B981' }}></div>Start</div>
          <div className="legend-item"><div className="legend-dot" style={{ background: '#3B82F6' }}></div>Route</div>
          <div className="legend-item"><div className="legend-dot" style={{ background: '#F59E0B' }}></div>Harsh Motion</div>
          <div className="legend-item"><div className="legend-dot" style={{ background: '#EF4444' }}></div>End</div>
        </div>
      </div>

      {/* Speed + Driver + Progress */}
      <div className="grid-3" style={{ marginBottom: 20 }}>
        {/* Speed Monitor */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">⚡ Speed Monitor</span>
            <span className={`badge badge-${speedStatus === 'normal' ? 'success' : speedStatus === 'warning' ? 'warning' : 'danger'}`}>
              {selectedDelivery}
            </span>
          </div>
          <div className="speed-display">
            <div className={`speed-gauge ${speedStatus}`}>
              <span className="speed-value">{avgSpeed.toFixed(0)}</span>
              <span className="speed-unit">km/h avg</span>
            </div>
          </div>
          <div className="speed-stats">
            <div className="speed-stat">
              <span className="speed-stat-label">Max Speed</span>
              <span className="speed-stat-value">{maxSpeed.toFixed(0)} km/h</span>
            </div>
            <div className="speed-stat">
              <span className="speed-stat-label">Speed Limit</span>
              <span className="speed-stat-value">80 km/h</span>
            </div>
            <div className="speed-stat">
              <span className="speed-stat-label">Overspeed Events</span>
              <span className={`speed-stat-value ${delivery?.overspeed_events > 0 ? 'text-warning' : 'text-success'}`}>
                {delivery?.overspeed_events ?? 0}
              </span>
            </div>
          </div>
        </div>

        {/* Driver Behavior */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">◈ Driver Behavior</span>
          </div>
          <div className="behavior-list">
            {[
              { label: 'Driving Status', value: delivery?.overspeed_events > 50 ? 'Aggressive' : 'Stable', status: delivery?.overspeed_events > 50 ? 'warning' : 'normal' },
              { label: 'Harsh Braking', value: delivery?.harsh_motion ?? 0, unit: 'events', status: delivery?.harsh_motion > 50 ? 'warning' : 'normal' },
              { label: 'Sudden Acceleration', value: Math.floor((delivery?.harsh_motion ?? 0) * 0.4), unit: 'events', status: 'normal' },
              { label: 'Motion Activity', value: 'Normal', status: 'normal' },
              { label: 'Safety Score', value: Math.max(60, 100 - (delivery?.harsh_motion ?? 0)), unit: '/ 100', status: 'normal' },
            ].map((item, i) => (
              <div key={i} className="behavior-row">
                <span className="behavior-label">{item.label}</span>
                <span className={`behavior-value status-${item.status}`}>
                  {item.value}{item.unit ? ` ${item.unit}` : ''}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Delivery Progress */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">◇ Delivery Progress</span>
          </div>
          {delivery && (
            <>
              <div className="progress-info">
                <div className="progress-row">
                  <span>Current Route</span>
                  <span className="progress-value">{delivery.route}</span>
                </div>
                <div className="progress-row">
                  <span>Vehicle</span>
                  <span className="progress-value">{delivery.delivery_id}</span>
                </div>
                <div className="progress-row">
                  <span>Status</span>
                  <span className="badge badge-success">{delivery.status}</span>
                </div>
              </div>
              <div className="divider" />
              <div className="checkpoints">
                {[
                  { name: 'Central Pharma Warehouse', location: 'Colombo', done: true },
                  { name: 'Checkpoint 1 — Padukka', location: 'Padukka', done: true },
                  { name: 'Checkpoint 2 — Awissawella', location: 'Awissawella', done: true },
                  { name: 'Kandy General Hospital', location: 'Kandy', done: false },
                ].map((cp, i) => (
                  <div key={i} className={`checkpoint ${cp.done ? 'done' : 'pending'}`}>
                    <div className="checkpoint-dot"></div>
                    <div className="checkpoint-info">
                      <div className="checkpoint-name">{cp.name}</div>
                      <div className="checkpoint-loc">{cp.location}</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
