# PharmaDash 🚚💊

**Pharmaceutical Delivery Monitoring System**  
SLIIT | IT4031 Visual Analytics & UX Design | Group 2026_G66 | Assignment 02

---

## Overview

PharmaDash is a web-based visual analytics and AI-powered decision support system for pharmaceutical delivery monitoring. The system integrates IoT sensor data, real-time live delivery tracking, machine learning predictions, and a Gemini-powered AI chatbot to help logistics managers monitor medicine deliveries along the Colombo → Kandy route in Sri Lanka.

---

## Features

- 📊 **Interactive Dashboard** — KPI cards, environment details, active alerts, delivery selector
- 🗺️ **Fleet Monitoring** — Live GPS map, speed gauge, driver behaviour analysis
- 📈 **Historical Analytics** — Temperature, humidity, light, smoke, motion trends + ML Insights tab
- 🔴 **Live Monitor** — Real-time delivery tracking with GPS, charts, and ML predictions
- 🤖 **AI Chatbot** — Gemini-powered natural language queries about delivery data
- 🧠 **ML Models** — 4 trained models for breach prediction, driver safety, risk scoring, spoilage estimation

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React.js 18, Recharts, Leaflet.js, Axios |
| Backend | Flask (Python), Firebase Admin SDK |
| Database | Firebase Firestore (asia-south1) |
| AI Chatbot | Google Gemini API (gemini-2.0-flash) |
| ML Models | scikit-learn, XGBoost, joblib |
| Simulator | Python (ESP32 simulator) |

---

## Project Structure

```
pharmatrack/
├── backend/
│   ├── app.py                  # Flask entry point
│   ├── requirements.txt        # Python dependencies
│   ├── config/
│   │   └── firebase_config.py  # Firebase initialization
│   ├── routes/
│   │   ├── deliveries.py       # Delivery API endpoints
│   │   ├── alerts.py           # Alert API endpoints
│   │   ├── analytics.py        # Analytics API endpoints
│   │   ├── chatbot.py          # Chatbot API endpoint
│   │   ├── live.py             # Live delivery endpoints
│   │   └── ml.py               # ML prediction endpoints
│   ├── services/
│   │   ├── firebase_service.py # Firebase data functions
│   │   └── chatbot_service.py  # Gemini chatbot service
│   ├── ml/
│   │   └── ml_service.py       # ML model loader and predictor
│   │   # (*.pkl files not included — see ML Setup below)
│   ├── simulator/
│   │   ├── simulator.py        # ESP32 live data simulator
│   │   └── simulator_config.py # Sensor thresholds and route config
│   └── data/
│       └── pharmatrack_dataset.csv  # Training dataset
│
└── frontend/
    ├── public/
    └── src/
        ├── api/api.js          # Axios API calls
        ├── components/         # Sidebar, KPICard, AlertPanel, ChatBot
        └── pages/              # Dashboard, FleetMonitoring, Analytics,
                                # LiveMonitor, Settings, Login
```

---

## Setup Instructions

### Prerequisites
- Python 3.12+
- Node.js 18+
- Firebase project (Firestore enabled)
- Google Gemini API key

---

### Backend Setup

```bash
cd backend
pip install -r requirements.txt
```

Create a `.env` file in the `backend/` folder:
```
GEMINI_API_KEY=your_gemini_api_key_here
FIREBASE_CREDENTIALS=serviceAccountKey.json
```

Place your Firebase service account key as `backend/serviceAccountKey.json`  
*(Download from Firebase Console → Project Settings → Service Accounts)*

Start Flask:
```bash
python app.py
```

---

### Frontend Setup

```bash
cd frontend
npm install
npm start
```

Frontend runs on `http://localhost:3000`  
Backend runs on `http://localhost:5000`

---

### ML Models Setup

The `.pkl` model files are not included in this repository due to file size.  
To generate them:

1. Open `backend/data/pharmatrack_dataset.csv`
2. Upload to Google Colab
3. Run the training notebook: `PharmaDash_ML_Training.ipynb`
4. Download the 4 generated `.pkl` files
5. Place them in `backend/ml/`:
   - `breach_predictor.pkl`
   - `driver_safety.pkl`
   - `delivery_risk.pkl`
   - `spoilage_model.pkl`

---

### Live Simulator

To simulate a live delivery (demo mode — completes in ~8 minutes):

```bash
cd backend/simulator
python simulator.py --mode demo
```

Available modes:
| Mode | Interval | Duration |
|---|---|---|
| `--mode auto` | 60 seconds | 8 hours (real-time) |
| `--mode demo` | 1 second | ~8 minutes |
| `--mode fast` | 0.5 seconds | ~4 minutes |

---

## Login Credentials

```
Email:    admin@pharmatrack.lk
Password: pharma123
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/deliveries | All deliveries |
| GET | /api/deliveries/:id | Single delivery |
| GET | /api/deliveries/:id/readings | All readings |
| GET | /api/alerts/recent | Recent alerts |
| GET | /api/alerts/delivery/:id | Alerts by delivery |
| GET | /api/analytics/summary | Aggregated statistics |
| GET | /api/analytics/trends/:id | Time-series data |
| GET | /api/live/status | Live delivery status |
| GET | /api/live/current | Live delivery metadata |
| GET | /api/live/readings | Live readings |
| GET | /api/ml/business-impact | ML business summary |
| GET | /api/ml/delivery-risk | Risk scores all deliveries |
| GET | /api/ml/spoilage | Spoilage estimates |
| GET | /api/ml/predict-live | Real-time ML predictions |
| POST | /api/chatbot/query | AI chatbot query |

---

## ML Models

| Model | Algorithm | Accuracy | Purpose |
|---|---|---|---|
| Breach Predictor | Random Forest | 96.8% | Predict temperature breach risk per reading |
| Driver Safety | SVM | 95.7% | Classify driving behaviour (SLOW/NORMAL/AGGRESSIVE) |
| Delivery Risk Scorer | XGBoost | — | Score delivery risk (LOW/MEDIUM/HIGH) |
| Spoilage Estimator | Gradient Boosting | — | Estimate medicine spoilage % and Rs. financial loss |

---

## Dataset

| Source | Link |
|---|---|
| Driving Behavior Dataset | https://www.kaggle.com/datasets/outofskills/driving-behavior |
| Environmental Sensor Telemetry | https://www.kaggle.com/datasets/garystafford/environmental-sensor-data-132k |

---

## Group Members

| Student ID | Name | Sensor Responsibility |
|---|---|---|
| IT22554772 | Kasthuriarachchi N.K.A.T.L. | GPS Module (NEO-6M) |
| IT22369338 | Rashmika D.G.C.D. | Motion Sensor (MPU6050) |
| IT22330246 | Methyani K.A.G.C. | Light Sensor (BH1750) |
| IT22088178 | Mallawaarachchi P.K. | Temperature & Humidity (DHT11) |

---

## Module
IT4031 — Visual Analytics and User Experience Design  
SLIIT | 4th Year, 2nd Semester | Academic Year 2025/2026
