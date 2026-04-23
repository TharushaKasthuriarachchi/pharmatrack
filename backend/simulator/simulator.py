# ═══════════════════════════════════════════════════════════════════════
# simulator.py
# PharmaDash — Live Delivery Simulator
# Simulates ESP32 sensor data pushed to Firebase every 60 seconds
# Usage:
#   python simulator.py --mode auto    (real 60s intervals)
#   python simulator.py --mode demo    (1s intervals ~8 min)
#   python simulator.py --mode fast    (0.5s intervals ~4 min)
# ═══════════════════════════════════════════════════════════════════════

import sys
import os
import time
import random
import argparse
import numpy as np
from datetime import datetime

# ── Add parent directory to path for Firebase config ──────────────────
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import firebase_admin
from firebase_admin import credentials, firestore

from simulator_config import (
    ROUTE_WAYPOINTS, ROUTE_NAME, ROUTE_START, ROUTE_END,
    TOTAL_READINGS, CHECKPOINTS,
    TEMP_NORMAL_MIN, TEMP_NORMAL_MAX, TEMP_WARNING_MAX,
    TEMP_CRITICAL_MAX, TEMP_CRITICAL_MIN,
    TEMP_PROB_NORMAL, TEMP_PROB_WARNING, TEMP_PROB_CRITICAL,
    HUMIDITY_NORMAL_MIN, HUMIDITY_NORMAL_MAX,
    HUMIDITY_WARNING_MAX, HUMIDITY_WARNING_MIN,
    HUMIDITY_PROB_NORMAL, HUMIDITY_PROB_WARNING, HUMIDITY_PROB_CRITICAL,
    LIGHT_NORMAL_MAX, LIGHT_WARNING_MAX, LIGHT_CRITICAL_MAX,
    LIGHT_PROB_CLOSED, LIGHT_PROB_WARNING, LIGHT_PROB_CRITICAL,
    SMOKE_NORMAL_MAX, SMOKE_WARNING_MAX, SMOKE_CRITICAL_MAX,
    SMOKE_PROB_NORMAL, SMOKE_PROB_WARNING, SMOKE_PROB_CRITICAL,
    ACCEL_X_NORMAL_RANGE, ACCEL_X_HARSH_RANGE,
    ACCEL_Y_NORMAL_RANGE, ACCEL_Y_HARSH_RANGE,
    ACCEL_Z_NORMAL_RANGE, ACCEL_Z_HARSH_RANGE,
    HARSH_MOTION_PROB,
    SPEED_URBAN_MIN, SPEED_URBAN_MAX,
    SPEED_HIGHWAY_MIN, SPEED_HIGHWAY_MAX,
    SPEED_STOP_PROB, SPEED_LIMIT,
    URBAN_START_READINGS, URBAN_END_READINGS,
    MIDDAY_DRIFT_START, MIDDAY_DRIFT_PEAK,
    MIDDAY_DRIFT_END, MIDDAY_DRIFT_AMOUNT,
    GPS_NOISE_LAT, GPS_NOISE_LON,
    ROUTE_DEVIATION_PROB, ROUTE_DEVIATION_AMOUNT,
    ACCEL_WARNING_THRESHOLD, ACCEL_CRITICAL_THRESHOLD,
    SPEED_WARNING, SPEED_CRITICAL,
    MODES, COLOR
)

# ── Initialize Firebase ────────────────────────────────────────────────
def init_firebase():
    cred_path = os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        "serviceAccountKey.json"
    )
    if not firebase_admin._apps:
        cred = credentials.Certificate(cred_path)
        firebase_admin.initialize_app(cred)
    return firestore.client()

db = init_firebase()

# ── Helper: colored print ──────────────────────────────────────────────
def cprint(text, color="reset"):
    print(f"{COLOR.get(color, '')}{text}{COLOR['reset']}")

# ── Get next delivery ID ───────────────────────────────────────────────
def get_next_delivery_id():
    docs = db.collection("deliveries").stream()
    existing_ids = []
    for doc in docs:
        did = doc.id
        if did.startswith("D") and did[1:].isdigit():
            existing_ids.append(int(did[1:]))

    # Also check live_delivery for any active session
    live_doc = db.collection("live_delivery").document("current").get()
    if live_doc.exists:
        live_data = live_doc.to_dict()
        live_id = live_data.get("delivery_id", "")
        if live_id and live_id.startswith("D") and live_id[1:].isdigit():
            existing_ids.append(int(live_id[1:]))

    next_num = max(existing_ids) + 1 if existing_ids else 15
    return f"D{str(next_num).zfill(3)}"

# ── GPS interpolation ──────────────────────────────────────────────────
def interpolate_gps(reading_num, total_readings):
    progress = reading_num / total_readings
    lats = [w[0] for w in ROUTE_WAYPOINTS]
    lons = [w[1] for w in ROUTE_WAYPOINTS]
    t_waypoints = np.linspace(0, 1, len(ROUTE_WAYPOINTS))

    lat = float(np.interp(progress, t_waypoints, lats))
    lon = float(np.interp(progress, t_waypoints, lons))

    # Add GPS noise
    lat += random.uniform(-GPS_NOISE_LAT, GPS_NOISE_LAT)
    lon += random.uniform(-GPS_NOISE_LON, GPS_NOISE_LON)

    # Occasional route deviation
    if random.random() < ROUTE_DEVIATION_PROB:
        lat += random.uniform(-ROUTE_DEVIATION_AMOUNT, ROUTE_DEVIATION_AMOUNT)
        lon += random.uniform(-ROUTE_DEVIATION_AMOUNT, ROUTE_DEVIATION_AMOUNT)

    return round(lat, 6), round(lon, 6)

# ── Temperature generation ─────────────────────────────────────────────
def generate_temperature(reading_num):
    # Midday drift — temperature rises between readings 120-300
    drift = 0.0
    if MIDDAY_DRIFT_START <= reading_num <= MIDDAY_DRIFT_PEAK:
        drift = MIDDAY_DRIFT_AMOUNT * (
            (reading_num - MIDDAY_DRIFT_START) /
            (MIDDAY_DRIFT_PEAK - MIDDAY_DRIFT_START)
        )
    elif MIDDAY_DRIFT_PEAK < reading_num <= MIDDAY_DRIFT_END:
        drift = MIDDAY_DRIFT_AMOUNT * (
            1 - (reading_num - MIDDAY_DRIFT_PEAK) /
            (MIDDAY_DRIFT_END - MIDDAY_DRIFT_PEAK)
        )

    r = random.random()
    if r < TEMP_PROB_NORMAL:
        t = random.uniform(TEMP_NORMAL_MIN, TEMP_NORMAL_MAX) + drift
        t = min(t, TEMP_NORMAL_MAX + drift)
    elif r < TEMP_PROB_NORMAL + TEMP_PROB_WARNING:
        t = random.uniform(TEMP_NORMAL_MAX, TEMP_WARNING_MAX) + drift
    else:
        t = random.choice([
            random.uniform(TEMP_WARNING_MAX, TEMP_CRITICAL_MAX),
            random.uniform(TEMP_CRITICAL_MIN, TEMP_NORMAL_MIN)
        ])
    return round(t, 2)

# ── Humidity generation ────────────────────────────────────────────────
def generate_humidity():
    r = random.random()
    if r < HUMIDITY_PROB_NORMAL:
        h = random.uniform(HUMIDITY_NORMAL_MIN, HUMIDITY_NORMAL_MAX)
    elif r < HUMIDITY_PROB_NORMAL + HUMIDITY_PROB_WARNING:
        h = random.choice([
            random.uniform(HUMIDITY_NORMAL_MAX, HUMIDITY_WARNING_MAX),
            random.uniform(HUMIDITY_WARNING_MIN, HUMIDITY_NORMAL_MIN)
        ])
    else:
        h = random.choice([
            random.uniform(HUMIDITY_WARNING_MAX, 95.0),
            random.uniform(20.0, HUMIDITY_WARNING_MIN)
        ])
    return round(h, 1)

# ── Light generation ───────────────────────────────────────────────────
def generate_light():
    r = random.random()
    if r < LIGHT_PROB_CLOSED:
        l = random.uniform(0.0, LIGHT_NORMAL_MAX)
    elif r < LIGHT_PROB_CLOSED + LIGHT_PROB_WARNING:
        l = random.uniform(LIGHT_NORMAL_MAX, LIGHT_WARNING_MAX)
    else:
        l = random.uniform(LIGHT_WARNING_MAX, LIGHT_CRITICAL_MAX)
    return round(l, 2)

# ── Smoke generation ───────────────────────────────────────────────────
def generate_smoke():
    r = random.random()
    if r < SMOKE_PROB_NORMAL:
        s = random.uniform(0.006, SMOKE_NORMAL_MAX)
    elif r < SMOKE_PROB_NORMAL + SMOKE_PROB_WARNING:
        s = random.uniform(SMOKE_NORMAL_MAX, SMOKE_WARNING_MAX)
    else:
        s = random.uniform(SMOKE_WARNING_MAX, SMOKE_CRITICAL_MAX)
    return round(s, 6)

# ── Acceleration generation ────────────────────────────────────────────
def generate_acceleration():
    if random.random() < HARSH_MOTION_PROB:
        # Harsh motion event
        ax = random.uniform(*ACCEL_X_HARSH_RANGE)
        ay = random.uniform(*ACCEL_Y_HARSH_RANGE)
        az = random.uniform(*ACCEL_Z_HARSH_RANGE)
    else:
        # Normal motion
        ax = random.uniform(*ACCEL_X_NORMAL_RANGE)
        ay = random.uniform(*ACCEL_Y_NORMAL_RANGE)
        az = random.uniform(*ACCEL_Z_NORMAL_RANGE)
    return round(ax, 6), round(ay, 6), round(az, 6)

# ── Speed generation ───────────────────────────────────────────────────
def generate_speed(reading_num, total_readings):
    # Stop event
    if random.random() < SPEED_STOP_PROB:
        return 0.0

    # Urban zone — start and end of journey
    if reading_num < URBAN_START_READINGS or reading_num > (total_readings - URBAN_END_READINGS):
        return round(random.uniform(SPEED_URBAN_MIN, SPEED_URBAN_MAX), 1)

    # Highway zone — middle of journey
    return round(random.uniform(SPEED_HIGHWAY_MIN, SPEED_HIGHWAY_MAX), 1)

# ── Generate one complete reading ──────────────────────────────────────
def generate_reading(reading_num, total_readings, started_at):
    lat, lon = interpolate_gps(reading_num, total_readings)
    ax, ay, az = generate_acceleration()

    # Calculate elapsed minutes from start
    elapsed_minutes = reading_num
    reading_time = datetime.strptime(started_at, '%Y-%m-%d %H:%M:%S')
    from datetime import timedelta
    reading_time = reading_time + timedelta(minutes=elapsed_minutes)

    return {
        "timestamp":   reading_time.strftime('%Y-%m-%d %H:%M:%S'),
        "temperature": generate_temperature(reading_num),
        "humidity":    generate_humidity(),
        "light":       generate_light(),
        "smoke":       generate_smoke(),
        "accel_x":     ax,
        "accel_y":     ay,
        "accel_z":     az,
        "latitude":    lat,
        "longitude":   lon,
        "speed":       generate_speed(reading_num, total_readings),
        "reading_num": reading_num,
    }

# ── Check thresholds and write alerts ─────────────────────────────────
def check_and_write_alerts(reading, delivery_id, reading_id, alert_counter):
    alerts_written = 0
    timestamp = reading["timestamp"]
    temp  = reading["temperature"]
    hum   = reading["humidity"]
    light = reading["light"]
    smoke = reading["smoke"]
    ax    = reading["accel_x"]
    ay    = reading["accel_y"]
    speed = reading["speed"]

    def write_alert(alert_type, severity, value, threshold):
        nonlocal alert_counter, alerts_written
        alert_id = f"LA{str(alert_counter).zfill(5)}"  # LA = Live Alert
        db.collection("alerts").document(alert_id).set({
            "alert_id":    alert_id,
            "delivery_id": delivery_id,
            "timestamp":   timestamp,
            "alert_type":  alert_type,
            "severity":    severity,
            "value":       round(float(value), 4),
            "threshold":   threshold,
            "resolved":    False,
            "source":      "live"
        })
        alert_counter += 1
        alerts_written += 1

    # Temperature
    if temp > TEMP_WARNING_MAX or temp < TEMP_CRITICAL_MIN:
        severity = "critical" if temp > TEMP_CRITICAL_MAX or temp < TEMP_CRITICAL_MIN else "warning"
        write_alert("temperature", severity, temp, "2-8°C")

    # Humidity
    if hum > HUMIDITY_NORMAL_MAX or hum < HUMIDITY_NORMAL_MIN:
        severity = "critical" if hum > HUMIDITY_WARNING_MAX or hum < HUMIDITY_WARNING_MIN else "warning"
        write_alert("humidity", severity, hum, "40-70%")

    # Light
    if light > LIGHT_NORMAL_MAX:
        severity = "critical" if light > LIGHT_WARNING_MAX else "warning"
        write_alert("light", severity, light, "5 lux")

    # Smoke
    if smoke > SMOKE_NORMAL_MAX:
        severity = "critical" if smoke > SMOKE_WARNING_MAX else "warning"
        write_alert("smoke", severity, smoke, "0.030")

    # Harsh motion
    if abs(ax) > ACCEL_WARNING_THRESHOLD or abs(ay) > ACCEL_WARNING_THRESHOLD:
        severity = "critical" if abs(ax) > ACCEL_CRITICAL_THRESHOLD else "warning"
        write_alert("harsh_motion", severity, max(abs(ax), abs(ay)), "1.5 m/s²")

    # Overspeed
    if speed > SPEED_LIMIT:
        severity = "critical" if speed > SPEED_CRITICAL else "warning"
        write_alert("overspeed", severity, speed, "80 km/h")

    return alert_counter, alerts_written

# ── Update live metadata ───────────────────────────────────────────────
def update_live_metadata(delivery_id, readings_so_far, breach_count, light_events,
                         smoke_events, harsh_count, overspeed_count, alert_count):
    if not readings_so_far:
        return
    avg_temp = round(sum(r["temperature"] for r in readings_so_far) / len(readings_so_far), 2)
    avg_hum  = round(sum(r["humidity"]    for r in readings_so_far) / len(readings_so_far), 2)
    avg_spd  = round(sum(r["speed"]       for r in readings_so_far) / len(readings_so_far), 2)
    max_spd  = round(max(r["speed"]       for r in readings_so_far), 2)

    db.collection("live_delivery").document("current").update({
        "total_readings":   len(readings_so_far),
        "avg_temperature":  avg_temp,
        "avg_humidity":     avg_hum,
        "avg_speed":        avg_spd,
        "max_speed":        max_spd,
        "temp_breaches":    breach_count,
        "light_events":     light_events,
        "smoke_events":     smoke_events,
        "harsh_motion":     harsh_count,
        "overspeed_events": overspeed_count,
        "total_alerts":     alert_count,
        "last_updated":     datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
        "current_lat":      readings_so_far[-1]["latitude"],
        "current_lon":      readings_so_far[-1]["longitude"],
        "current_speed":    readings_so_far[-1]["speed"],
        "current_temp":     readings_so_far[-1]["temperature"],
    })

# ── Archive completed delivery to deliveries/ collection ──────────────
def complete_delivery(delivery_id, readings_so_far, started_at,
                      breach_count, light_events, smoke_events,
                      harsh_count, overspeed_count, alert_count):

    cprint(f"\n📦 Archiving delivery {delivery_id} to deliveries/ collection...", "cyan")

    avg_temp = round(sum(r["temperature"] for r in readings_so_far) / len(readings_so_far), 2)
    avg_hum  = round(sum(r["humidity"]    for r in readings_so_far) / len(readings_so_far), 2)
    avg_spd  = round(sum(r["speed"]       for r in readings_so_far) / len(readings_so_far), 2)
    max_spd  = round(max(r["speed"]       for r in readings_so_far), 2)
    end_time = readings_so_far[-1]["timestamp"] if readings_so_far else datetime.now().strftime('%Y-%m-%d %H:%M:%S')

    # Write delivery metadata document
    delivery_ref = db.collection("deliveries").document(delivery_id)
    delivery_ref.set({
        "delivery_id":      delivery_id,
        "date":             started_at[:10],
        "start_time":       started_at,
        "end_time":         end_time,
        "route":            ROUTE_NAME,
        "status":           "Completed",
        "total_readings":   len(readings_so_far),
        "avg_temperature":  avg_temp,
        "avg_humidity":     avg_hum,
        "avg_speed":        avg_spd,
        "max_speed":        max_spd,
        "temp_breaches":    breach_count,
        "light_events":     light_events,
        "smoke_events":     smoke_events,
        "harsh_motion":     harsh_count,
        "overspeed_events": overspeed_count,
        "total_alerts":     alert_count,
    })
    cprint(f"  ✅ Delivery metadata written to deliveries/{delivery_id}", "green")

    # Write readings as subcollection in batches of 499
    cprint(f"  📝 Writing {len(readings_so_far)} readings...", "cyan")
    readings_ref = delivery_ref.collection("readings")
    batch = db.batch()
    batch_count = 0

    for i, r in enumerate(readings_so_far):
        reading_id = f"R{str(i+1).zfill(4)}"
        reading_data = {k: v for k, v in r.items() if k != "reading_num"}
        batch.set(readings_ref.document(reading_id), reading_data)
        batch_count += 1
        if batch_count == 499:
            batch.commit()
            batch = db.batch()
            batch_count = 0

    if batch_count > 0:
        batch.commit()
    cprint(f"  ✅ All readings archived to deliveries/{delivery_id}/readings/", "green")

    # Reset live_delivery/current
    db.collection("live_delivery").document("current").set({
        "delivery_id":    None,
        "status":         "inactive",
        "started_at":     None,
        "route":          None,
        "total_readings": 0,
        "last_updated":   datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
    })
    cprint(f"  ✅ live_delivery/current reset to inactive", "green")
    cprint(f"\n🎉 Delivery {delivery_id} successfully completed and archived!", "green")

# ── Print reading to console ───────────────────────────────────────────
def print_reading(reading_num, total, reading, alerts_this_reading):
    progress = int((reading_num / total) * 20)
    bar = "█" * progress + "░" * (20 - progress)
    pct = int((reading_num / total) * 100)

    temp_color = "green" if 2 <= reading["temperature"] <= 8 else "yellow" if reading["temperature"] <= 10 else "red"
    spd_color  = "green" if reading["speed"] <= 80 else "red"

    print(f"\n{COLOR['bold']}Reading {reading_num:>3}/{total} [{bar}] {pct}%{COLOR['reset']}")
    print(f"  🕐 {reading['timestamp']}")
    cprint(f"  🌡️  Temp:    {reading['temperature']}°C", temp_color)
    print(f"  💧 Humidity: {reading['humidity']}%")
    print(f"  💡 Light:    {reading['light']} lux")
    print(f"  🚨 Smoke:    {reading['smoke']}")
    cprint(f"  🚗 Speed:    {reading['speed']} km/h", spd_color)
    print(f"  📍 GPS:      {reading['latitude']}, {reading['longitude']}")
    print(f"  ⚡ AccX/Y/Z: {reading['accel_x']:.2f} / {reading['accel_y']:.2f} / {reading['accel_z']:.2f}")
    if alerts_this_reading > 0:
        cprint(f"  ⚠️  {alerts_this_reading} alert(s) written", "yellow")

# ── Check for checkpoint ───────────────────────────────────────────────
def check_checkpoint(reading_num):
    for cp in CHECKPOINTS:
        if cp["reading"] == reading_num:
            cprint(f"\n  📍 CHECKPOINT: {cp['name']} ({cp['location']})", "cyan")

# ── Main simulator ─────────────────────────────────────────────────────
def run_simulator(mode="demo"):
    interval = MODES[mode]["interval"]

    cprint(f"\n{'═'*60}", "blue")
    cprint(f"  PharmaDash Live Delivery Simulator", "bold")
    cprint(f"  Mode: {mode.upper()} — {MODES[mode]['description']}", "cyan")
    cprint(f"{'═'*60}\n", "blue")

    # Check if there is already an active delivery
    live_doc = db.collection("live_delivery").document("current").get()
    if live_doc.exists:
        live_data = live_doc.to_dict()
        if live_data.get("status") == "active":
            cprint(f"⚠️  Active delivery {live_data.get('delivery_id')} already in progress!", "yellow")
            cprint("   Complete it first or reset live_delivery/current manually.", "yellow")
            return

    # Get next delivery ID
    delivery_id = get_next_delivery_id()
    started_at  = datetime.now().strftime('%Y-%m-%d %H:%M:%S')

    cprint(f"🚀 Starting new delivery: {delivery_id}", "green")
    cprint(f"   Route: {ROUTE_NAME}", "cyan")
    cprint(f"   Start: {started_at}", "cyan")
    cprint(f"   Total readings: {TOTAL_READINGS}", "cyan")
    cprint(f"   Estimated duration: {TOTAL_READINGS * interval / 60:.1f} minutes\n", "cyan")

    # Create live_delivery/current document
    db.collection("live_delivery").document("current").set({
        "delivery_id":      delivery_id,
        "status":           "active",
        "started_at":       started_at,
        "route":            ROUTE_NAME,
        "route_start":      ROUTE_START,
        "route_end":        ROUTE_END,
        "total_readings":   0,
        "avg_temperature":  0,
        "avg_humidity":     0,
        "avg_speed":        0,
        "max_speed":        0,
        "temp_breaches":    0,
        "light_events":     0,
        "smoke_events":     0,
        "harsh_motion":     0,
        "overspeed_events": 0,
        "total_alerts":     0,
        "last_updated":     started_at,
        "current_lat":      ROUTE_WAYPOINTS[0][0],
        "current_lon":      ROUTE_WAYPOINTS[0][1],
        "current_speed":    0,
        "current_temp":     0,
    })
    cprint(f"✅ live_delivery/current created\n", "green")

    # Tracking variables
    readings_so_far  = []
    alert_counter    = 1
    breach_count     = 0
    light_events     = 0
    smoke_events     = 0
    harsh_count      = 0
    overspeed_count  = 0
    total_alerts     = 0

    try:
        for reading_num in range(1, TOTAL_READINGS + 1):
            # Generate reading
            reading = generate_reading(reading_num, TOTAL_READINGS, started_at)
            readings_so_far.append(reading)

            # Push to Firebase
            reading_id = f"R{str(reading_num).zfill(4)}"
            reading_data = {k: v for k, v in reading.items() if k != "reading_num"}
            db.collection("live_delivery").document("current")\
              .collection("readings").document(reading_id).set(reading_data)

            # Check alerts
            alert_counter, alerts_this = check_and_write_alerts(
                reading, delivery_id, reading_id, alert_counter
            )
            total_alerts += alerts_this

            # Update counters
            if reading["temperature"] > 8.0 or reading["temperature"] < 2.0:
                breach_count += 1
            if reading["light"] > 5.0:
                light_events += 1
            if reading["smoke"] > 0.030:
                smoke_events += 1
            if abs(reading["accel_x"]) > 1.5 or abs(reading["accel_y"]) > 1.5:
                harsh_count += 1
            if reading["speed"] > 80.0:
                overspeed_count += 1

            # Update live metadata every 5 readings
            if reading_num % 5 == 0:
                update_live_metadata(
                    delivery_id, readings_so_far,
                    breach_count, light_events, smoke_events,
                    harsh_count, overspeed_count, total_alerts
                )

            # Print to console
            print_reading(reading_num, TOTAL_READINGS, reading, alerts_this)
            check_checkpoint(reading_num)

            # Wait for next reading
            if reading_num < TOTAL_READINGS:
                time.sleep(interval)

    except KeyboardInterrupt:
        cprint(f"\n\n⚠️  Simulator interrupted at reading {reading_num}", "yellow")
        cprint("   Completing delivery with collected readings...", "yellow")

    # Complete and archive delivery
    complete_delivery(
        delivery_id, readings_so_far, started_at,
        breach_count, light_events, smoke_events,
        harsh_count, overspeed_count, total_alerts
    )

    # Final summary
    cprint(f"\n{'═'*60}", "blue")
    cprint(f"  DELIVERY SUMMARY — {delivery_id}", "bold")
    cprint(f"{'═'*60}", "blue")
    cprint(f"  Total Readings:     {len(readings_so_far)}", "cyan")
    cprint(f"  Temp Breaches:      {breach_count}", "yellow" if breach_count > 0 else "green")
    cprint(f"  Light Events:       {light_events}", "yellow" if light_events > 0 else "green")
    cprint(f"  Smoke Events:       {smoke_events}", "yellow" if smoke_events > 0 else "green")
    cprint(f"  Harsh Motion:       {harsh_count}", "yellow" if harsh_count > 0 else "green")
    cprint(f"  Overspeed Events:   {overspeed_count}", "yellow" if overspeed_count > 0 else "green")
    cprint(f"  Total Alerts:       {total_alerts}", "yellow" if total_alerts > 0 else "green")
    cprint(f"{'═'*60}\n", "blue")

# ── Entry point ────────────────────────────────────────────────────────
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="PharmaDash Live Delivery Simulator")
    parser.add_argument(
        "--mode",
        choices=["auto", "demo", "fast"],
        default="demo",
        help="Simulation mode: auto (60s), demo (1s), fast (0.5s)"
    )
    args = parser.parse_args()
    run_simulator(mode=args.mode)
