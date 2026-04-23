# ═══════════════════════════════════════════════════════════════════════
# ml/ml_service.py
# PharmaDash — ML Model Service
# Loads trained models and serves predictions
# ═══════════════════════════════════════════════════════════════════════

import os
import joblib
import numpy as np

# ── Model paths ────────────────────────────────────────────────────────
ML_DIR = os.path.dirname(os.path.abspath(__file__))

BREACH_MODEL_PATH  = os.path.join(ML_DIR, "breach_predictor.pkl")
DRIVER_MODEL_PATH  = os.path.join(ML_DIR, "driver_safety.pkl")
RISK_MODEL_PATH    = os.path.join(ML_DIR, "delivery_risk.pkl")
SPOILAGE_MODEL_PATH= os.path.join(ML_DIR, "spoilage_model.pkl")

MEDICINE_VALUE_RS  = 500000  # Rs. per delivery

# ── Load models once at startup ────────────────────────────────────────
def load_models():
    models = {}
    try:
        models['breach']  = joblib.load(BREACH_MODEL_PATH)
        print("✅ breach_predictor.pkl loaded")
    except Exception as e:
        print(f"❌ breach_predictor.pkl failed: {e}")
        models['breach'] = None

    try:
        models['driver']  = joblib.load(DRIVER_MODEL_PATH)
        print("✅ driver_safety.pkl loaded")
    except Exception as e:
        print(f"❌ driver_safety.pkl failed: {e}")
        models['driver'] = None

    try:
        models['risk']    = joblib.load(RISK_MODEL_PATH)
        print("✅ delivery_risk.pkl loaded")
    except Exception as e:
        print(f"❌ delivery_risk.pkl failed: {e}")
        models['risk'] = None

    try:
        models['spoilage']= joblib.load(SPOILAGE_MODEL_PATH)
        print("✅ spoilage_model.pkl loaded")
    except Exception as e:
        print(f"❌ spoilage_model.pkl failed: {e}")
        models['spoilage'] = None

    return models

# Load models at module import
MODELS = load_models()

# ── Model 1: Predict breach risk from a single live reading ───────────
def predict_breach_risk(reading):
    """
    Input: one sensor reading dict with temp, humidity, light,
           smoke, accel_x, accel_y, accel_z, speed, hour
    Output: breach probability % and risk label
    """
    m = MODELS.get('breach')
    if not m or not m.get('model'):
        return {"error": "Breach model not loaded"}

    model    = m['model']
    features = m['features']

    # Extract hour from timestamp if not present
    hour = reading.get('hour', 8)
    if 'timestamp' in reading and not hour:
        try:
            from datetime import datetime
            ts = datetime.strptime(reading['timestamp'], '%Y-%m-%d %H:%M:%S')
            hour = ts.hour
        except:
            hour = 8

    row = [[
        float(reading.get('temperature', 5.0)),
        float(reading.get('humidity', 55.0)),
        float(reading.get('light', 2.0)),
        float(reading.get('smoke', 0.01)),
        float(reading.get('accel_x', 0.0)),
        float(reading.get('accel_y', 0.0)),
        float(reading.get('accel_z', 0.0)),
        float(reading.get('speed', 40.0)),
        float(hour),
    ]]

    prob        = model.predict_proba(row)[0][1]  # probability of breach
    prediction  = model.predict(row)[0]
    breach_pct  = round(prob * 100, 1)

    if breach_pct >= 70:   risk = "HIGH"
    elif breach_pct >= 40: risk = "MEDIUM"
    else:                  risk = "LOW"

    return {
        "breach_probability": breach_pct,
        "risk_level":         risk,
        "prediction":         int(prediction),
        "message":            get_breach_message(breach_pct, reading.get('temperature', 5.0))
    }

def get_breach_message(prob, temp):
    if prob >= 70:
        return f"High breach risk detected. Current temp {temp}°C. Immediate action recommended."
    elif prob >= 40:
        return f"Moderate breach risk. Monitor temperature closely. Current: {temp}°C."
    else:
        return f"Temperature conditions stable. Current: {temp}°C within safe range."

# ── Model 2: Classify driver behavior from a single live reading ──────
def predict_driver_safety(reading):
    """
    Input: one sensor reading dict with accel_x, accel_y, accel_z, speed
    Output: driver class (SLOW/NORMAL/AGGRESSIVE) and confidence %
    """
    m = MODELS.get('driver')
    if not m or not m.get('model'):
        return {"error": "Driver model not loaded"}

    model   = m['model']
    classes = m['classes']

    row = [[
        float(reading.get('accel_x', 0.0)),
        float(reading.get('accel_y', 0.0)),
        float(reading.get('accel_z', 0.0)),
        float(reading.get('speed', 40.0)),
    ]]

    prediction   = model.predict(row)[0]
    probs        = model.predict_proba(row)[0]
    confidence   = round(float(max(probs)) * 100, 1)
    driver_class = classes.get(int(prediction), 'NORMAL')

    return {
        "driver_class":  driver_class,
        "confidence":    confidence,
        "speed":         reading.get('speed', 0),
        "accel_magnitude": round(
            (float(reading.get('accel_x',0))**2 +
             float(reading.get('accel_y',0))**2 +
             float(reading.get('accel_z',0))**2) ** 0.5, 3
        ),
        "message": get_driver_message(driver_class, reading.get('speed', 0))
    }

def get_driver_message(driver_class, speed):
    if driver_class == 'AGGRESSIVE':
        return f"Aggressive driving detected at {speed} km/h. Alert driver immediately."
    elif driver_class == 'NORMAL':
        return f"Normal driving behavior. Speed: {speed} km/h."
    else:
        return f"Slow driving detected. Speed: {speed} km/h. Possible traffic or stop."

# ── Model 3: Score delivery risk for all deliveries ───────────────────
def predict_delivery_risk(deliveries):
    """
    Input: list of delivery summary dicts from Firebase
    Output: risk score + label for each delivery
    """
    m = MODELS.get('risk')
    if not m or not m.get('model'):
        return {"error": "Risk model not loaded"}

    model    = m['model']
    features = m['features']
    classes  = m['classes']

    results = []
    for d in deliveries:
        try:
            total    = d.get('total_readings', 480) or 480
            breaches = d.get('temp_breaches', 0) or 0
            row = [[
                float(d.get('avg_temperature',  5.0)),
                float(d.get('avg_humidity',     55.0)),
                float(d.get('avg_speed',        40.0)),
                float(d.get('max_speed',        60.0)),
                float(breaches),
                float(d.get('light_events',     0)),
                float(d.get('smoke_events',     0)),
                float(d.get('harsh_motion',     0)),
                float(d.get('overspeed_events', 0)),
                float(breaches / total),
            ]]

            prediction = model.predict(row)[0]
            probs      = model.predict_proba(row)[0]
            confidence = round(float(max(probs)) * 100, 1)
            risk_label = classes.get(int(prediction), 'MEDIUM')

            results.append({
                "delivery_id":  d.get('delivery_id'),
                "risk_level":   risk_label,
                "risk_score":   int(prediction),
                "confidence":   confidence,
                "date":         d.get('date', ''),
                "temp_breaches":int(breaches),
                "overspeed":    int(d.get('overspeed_events', 0)),
                "harsh_motion": int(d.get('harsh_motion', 0)),
            })
        except Exception as e:
            results.append({
                "delivery_id": d.get('delivery_id'),
                "risk_level":  "UNKNOWN",
                "error":       str(e)
            })

    # Sort by risk score descending
    results.sort(key=lambda x: x.get('risk_score', 0), reverse=True)
    return results

# ── Model 4: Estimate medicine spoilage for all deliveries ────────────
def predict_spoilage(deliveries):
    """
    Input: list of delivery summary dicts from Firebase
    Output: spoilage % and Rs. financial loss per delivery
    """
    m = MODELS.get('spoilage')
    if not m or not m.get('model'):
        return {"error": "Spoilage model not loaded"}

    model    = m['model']
    features = m['features']

    results = []
    for d in deliveries:
        try:
            total    = d.get('total_readings', 480) or 480
            breaches = d.get('temp_breaches', 0) or 0
            row = [[
                float(breaches),
                float(breaches),                      # breach_minutes
                float(breaches / total),              # breach_rate
                float(d.get('light_events',   0)),
                float(d.get('smoke_events',   0)),
                float(d.get('harsh_motion',   0)),
                float(d.get('avg_temperature',5.0)),
                float(d.get('max_speed',      60.0)),
            ]]

            spoilage_pct  = round(float(model.predict(row)[0]), 2)
            spoilage_pct  = max(0, min(spoilage_pct, 95))  # clamp 0-95%
            financial_loss= round(spoilage_pct / 100 * MEDICINE_VALUE_RS, 0)

            if spoilage_pct >= 50:   risk = "HIGH"
            elif spoilage_pct >= 25: risk = "MEDIUM"
            else:                    risk = "LOW"

            results.append({
                "delivery_id":    d.get('delivery_id'),
                "spoilage_pct":   spoilage_pct,
                "financial_loss_rs": int(financial_loss),
                "risk_category":  risk,
                "date":           d.get('date', ''),
                "temp_breaches":  int(breaches),
            })
        except Exception as e:
            results.append({
                "delivery_id": d.get('delivery_id'),
                "spoilage_pct": 0,
                "error": str(e)
            })

    # Sort by spoilage descending
    results.sort(key=lambda x: x.get('spoilage_pct', 0), reverse=True)
    return results

# ── Business Impact Summary (Models 3 + 4 combined) ───────────────────
def get_business_impact(deliveries):
    """
    Combines risk scores and spoilage estimates into
    a management-level business impact summary.
    """
    risk_results    = predict_delivery_risk(deliveries)
    spoilage_results= predict_spoilage(deliveries)

    # Count risk levels
    high_risk   = [r for r in risk_results if r.get('risk_level') == 'HIGH']
    medium_risk = [r for r in risk_results if r.get('risk_level') == 'MEDIUM']
    low_risk    = [r for r in risk_results if r.get('risk_level') == 'LOW']

    # Total financial loss
    total_loss = sum(s.get('financial_loss_rs', 0) for s in spoilage_results)
    avg_spoilage = round(
        sum(s.get('spoilage_pct', 0) for s in spoilage_results) / len(spoilage_results)
        if spoilage_results else 0, 1
    )

    # Drivers needing training (aggressive + overspeed deliveries)
    drivers_need_training = len([
        r for r in risk_results
        if r.get('overspeed', 0) > 50 or r.get('harsh_motion', 0) > 70
    ])

    # Best dispatch window (avoid midday — most breaches occur 10AM-12PM)
    best_dispatch = "Before 09:00 AM"

    # Projected saving if issues fixed (40% reduction estimate)
    projected_saving = round(total_loss * 0.40, 0)

    # Top recommendation
    if len(high_risk) >= 3:
        recommendation = (
            f"{len(high_risk)} deliveries classified HIGH RISK. "
            f"Recommend pre-cooling containers 2hrs before dispatch "
            f"and mandatory driver safety review."
        )
    elif drivers_need_training >= 2:
        recommendation = (
            f"{drivers_need_training} drivers show unsafe behavior patterns. "
            f"Schedule mandatory retraining to reduce harsh motion and overspeed events."
        )
    elif avg_spoilage > 30:
        recommendation = (
            f"Average spoilage risk at {avg_spoilage}%. "
            f"Upgrading container insulation could reduce medicine loss by up to 40%."
        )
    else:
        recommendation = (
            "Delivery performance within acceptable range. "
            "Continue monitoring and maintain morning dispatch schedule."
        )

    return {
        "total_deliveries":      len(deliveries),
        "high_risk_count":       len(high_risk),
        "medium_risk_count":     len(medium_risk),
        "low_risk_count":        len(low_risk),
        "high_risk_deliveries":  [r['delivery_id'] for r in high_risk],
        "total_financial_loss_rs": int(total_loss),
        "avg_spoilage_pct":      avg_spoilage,
        "drivers_need_training": drivers_need_training,
        "best_dispatch_window":  best_dispatch,
        "projected_saving_rs":   int(projected_saving),
        "recommendation":        recommendation,
        "risk_details":          risk_results,
        "spoilage_details":      spoilage_results,
    }
