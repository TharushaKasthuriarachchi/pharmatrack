import firebase_admin
from firebase_admin import credentials, firestore
import pandas as pd
from datetime import datetime

# ── Initialize Firebase ──────────────────────────────────────────────
cred = credentials.Certificate("serviceAccountKey.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

# ── Load Dataset ─────────────────────────────────────────────────────
df = pd.read_csv("data/pharmatrack_dataset.csv")
print(f"✅ Loaded dataset: {len(df)} rows")

# ── Helper: detect alerts ─────────────────────────────────────────────
def get_alerts(row):
    alerts = []
    if row['temperature'] > 8.0 or row['temperature'] < 2.0:
        severity = "critical" if row['temperature'] > 10.0 or row['temperature'] < 1.0 else "warning"
        alerts.append({"type": "temperature", "severity": severity, "value": row['temperature'], "threshold": "2-8°C"})
    if row['humidity'] > 70.0 or row['humidity'] < 40.0:
        alerts.append({"type": "humidity", "severity": "warning", "value": row['humidity'], "threshold": "40-70%"})
    if row['light'] > 5.0:
        severity = "critical" if row['light'] > 500 else "warning"
        alerts.append({"type": "light", "severity": severity, "value": row['light'], "threshold": "5 lux"})
    if row['smoke'] > 0.030:
        alerts.append({"type": "smoke", "severity": "critical", "value": row['smoke'], "threshold": "0.030"})
    if abs(row['accel_x']) > 1.5 or abs(row['accel_y']) > 1.5:
        alerts.append({"type": "harsh_motion", "severity": "warning", "value": max(abs(row['accel_x']), abs(row['accel_y'])), "threshold": "1.5 m/s²"})
    if row['speed'] > 80.0:
        alerts.append({"type": "overspeed", "severity": "warning", "value": row['speed'], "threshold": "80 km/h"})
    return alerts

# ── Upload by delivery session ────────────────────────────────────────
deliveries = df['delivery_id'].unique()
print(f"📦 Found {len(deliveries)} delivery sessions\n")

alert_counter = 1

for delivery_id in deliveries:
    delivery_df = df[df['delivery_id'] == delivery_id].reset_index(drop=True)

    # ── Compute delivery metadata ─────────────────────────────────────
    temp_breaches = int(((delivery_df['temperature'] > 8) | (delivery_df['temperature'] < 2)).sum())
    light_events  = int((delivery_df['light'] > 5).sum())
    smoke_events  = int((delivery_df['smoke'] > 0.030).sum())
    harsh_motion  = int((delivery_df['accel_x'].abs() > 1.5).sum())
    overspeed     = int((delivery_df['speed'] > 80).sum())

    metadata = {
        "delivery_id":    delivery_id,
        "date":           delivery_df['timestamp'].iloc[0][:10],
        "start_time":     delivery_df['timestamp'].iloc[0],
        "end_time":       delivery_df['timestamp'].iloc[-1],
        "route":          "Colombo → Kandy",
        "status":         "Completed",
        "total_readings": len(delivery_df),
        "avg_temperature": round(float(delivery_df['temperature'].mean()), 2),
        "avg_humidity":    round(float(delivery_df['humidity'].mean()), 2),
        "avg_speed":       round(float(delivery_df['speed'].mean()), 2),
        "max_speed":       round(float(delivery_df['speed'].max()), 2),
        "temp_breaches":   temp_breaches,
        "light_events":    light_events,
        "smoke_events":    smoke_events,
        "harsh_motion":    harsh_motion,
        "overspeed_events": overspeed,
    }

    # ── Write delivery document ───────────────────────────────────────
    delivery_ref = db.collection("deliveries").document(delivery_id)
    delivery_ref.set(metadata)

    # ── Write readings as subcollection ───────────────────────────────
    readings_ref = delivery_ref.collection("readings")
    batch = db.batch()
    batch_count = 0

    for i, row in delivery_df.iterrows():
        reading_id = f"R{str(i+1).zfill(4)}"
        reading_data = {
            "timestamp":   row['timestamp'],
            "temperature": round(float(row['temperature']), 2),
            "humidity":    round(float(row['humidity']), 1),
            "light":       round(float(row['light']), 2),
            "smoke":       round(float(row['smoke']), 6),
            "accel_x":     round(float(row['accel_x']), 6),
            "accel_y":     round(float(row['accel_y']), 6),
            "accel_z":     round(float(row['accel_z']), 6),
            "latitude":    round(float(row['latitude']), 6),
            "longitude":   round(float(row['longitude']), 6),
            "speed":       round(float(row['speed']), 1),
        }
        batch.set(readings_ref.document(reading_id), reading_data)
        batch_count += 1

        # Firestore batch limit is 500
        if batch_count == 499:
            batch.commit()
            batch = db.batch()
            batch_count = 0

        # ── Write alerts to top-level alerts collection ───────────────
        row_alerts = get_alerts(row)
        for alert in row_alerts:
            alert_id = f"A{str(alert_counter).zfill(4)}"
            alert_data = {
                "alert_id":    alert_id,
                "delivery_id": delivery_id,
                "timestamp":   row['timestamp'],
                "alert_type":  alert['type'],
                "severity":    alert['severity'],
                "value":       alert['value'],
                "threshold":   alert['threshold'],
                "resolved":    False,
            }
            db.collection("alerts").document(alert_id).set(alert_data)
            alert_counter += 1

    # Commit remaining batch
    if batch_count > 0:
        batch.commit()

    print(f"  ✅ {delivery_id} uploaded — {len(delivery_df)} readings | {temp_breaches} temp breaches | {light_events} light events")

print(f"\n🎉 Upload complete!")
print(f"   Deliveries : {len(deliveries)}")
print(f"   Total rows : {len(df)}")
print(f"   Total alerts: {alert_counter - 1}")