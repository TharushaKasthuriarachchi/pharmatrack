import axios from 'axios';

const BASE_URL = 'http://127.0.0.1:5000';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Deliveries ────────────────────────────────────────────────────────
export const getAllDeliveries = () => api.get('/api/deliveries');
export const getDeliveryById = (id) => api.get(`/api/deliveries/${id}`);
export const getDeliveryReadings = (id) => api.get(`/api/deliveries/${id}/readings`);
export const getLatestReading = (id) => api.get(`/api/deliveries/${id}/readings/latest`);

// ── Alerts ────────────────────────────────────────────────────────────
export const getAllAlerts = () => api.get('/api/alerts');
export const getRecentAlerts = () => api.get('/api/alerts/recent');
export const getAlertsByDelivery = (id) => api.get(`/api/alerts/delivery/${id}`);
export const resolveAlert = (id) => api.patch(`/api/alerts/${id}/resolve`);

// ── Analytics ─────────────────────────────────────────────────────────
export const getAnalyticsSummary = () => api.get('/api/analytics/summary');
export const getDeliveryTrends = (id) => api.get(`/api/analytics/trends/${id}`);
export const compareDeliveries = (d1, d2) => api.get(`/api/analytics/compare?d1=${d1}&d2=${d2}`);
export const getAnomalies = () => api.get('/api/analytics/anomalies');

// ── Chatbot ───────────────────────────────────────────────────────────
export const queryChatbot = (question) => api.post('/api/chatbot/query', { question });

// ── ML ────────────────────────────────────────────────────────────────
export const getMLBusinessImpact = () => api.get('/api/ml/business-impact');
export const getMLDeliveryRisk   = () => api.get('/api/ml/delivery-risk');
export const getMLSpoilage       = () => api.get('/api/ml/spoilage');
export const getMLPredictLive    = () => api.get('/api/ml/predict-live');

export default api;
