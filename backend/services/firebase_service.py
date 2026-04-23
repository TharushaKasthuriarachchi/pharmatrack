from config.firebase_config import db

# ── Deliveries ────────────────────────────────────────────────────────

def get_all_deliveries():
    docs = db.collection("deliveries").stream()
    return [doc.to_dict() for doc in docs]

def get_delivery_by_id(delivery_id):
    doc = db.collection("deliveries").document(delivery_id).get()
    if doc.exists:
        return doc.to_dict()
    return None

def get_delivery_readings(delivery_id):
    docs = db.collection("deliveries").document(delivery_id)\
             .collection("readings").order_by("timestamp").stream()
    return [doc.to_dict() for doc in docs]

def get_latest_reading(delivery_id):
    docs = db.collection("deliveries").document(delivery_id)\
             .collection("readings").order_by("timestamp",
             direction="DESCENDING").limit(1).stream()
    for doc in docs:
        return doc.to_dict()
    return None

# ── Alerts ────────────────────────────────────────────────────────────

def get_all_alerts():
    docs = db.collection("alerts").order_by("timestamp",
           direction="DESCENDING").stream()
    return [doc.to_dict() for doc in docs]

def get_alerts_by_delivery(delivery_id):
    # Uses composite index (delivery_id ASC + timestamp DESC)
    docs = db.collection("alerts")\
             .where("delivery_id", "==", delivery_id)\
             .order_by("timestamp", direction="DESCENDING")\
             .stream()
    return [doc.to_dict() for doc in docs]

def get_recent_alerts(limit=20):
    docs = db.collection("alerts").order_by("timestamp",
           direction="DESCENDING").limit(limit).stream()
    return [doc.to_dict() for doc in docs]

def resolve_alert(alert_id):
    db.collection("alerts").document(alert_id).update({"resolved": True})
    return True

# ── Analytics ─────────────────────────────────────────────────────────

def get_analytics_summary():
    deliveries = get_all_deliveries()
    if not deliveries:
        return {}

    total_deliveries    = len(deliveries)
    total_temp_breaches = sum(d.get("temp_breaches", 0) for d in deliveries)
    total_light_events  = sum(d.get("light_events", 0) for d in deliveries)
    total_smoke_events  = sum(d.get("smoke_events", 0) for d in deliveries)
    total_harsh_motion  = sum(d.get("harsh_motion", 0) for d in deliveries)
    total_overspeed     = sum(d.get("overspeed_events", 0) for d in deliveries)
    avg_temperature     = round(sum(d.get("avg_temperature", 0) for d in deliveries) / total_deliveries, 2)
    avg_humidity        = round(sum(d.get("avg_humidity", 0) for d in deliveries) / total_deliveries, 2)
    avg_speed           = round(sum(d.get("avg_speed", 0) for d in deliveries) / total_deliveries, 2)

    return {
        "total_deliveries":    total_deliveries,
        "total_readings":      total_deliveries * 480,
        "avg_temperature":     avg_temperature,
        "avg_humidity":        avg_humidity,
        "avg_speed":           avg_speed,
        "total_temp_breaches": total_temp_breaches,
        "total_light_events":  total_light_events,
        "total_smoke_events":  total_smoke_events,
        "total_harsh_motion":  total_harsh_motion,
        "total_overspeed":     total_overspeed,
        "deliveries":          deliveries,
    }

def compare_deliveries(id1, id2):
    d1 = get_delivery_by_id(id1)
    d2 = get_delivery_by_id(id2)
    if not d1 or not d2:
        return None
    return {"delivery_1": d1, "delivery_2": d2}

# ── Live Delivery ─────────────────────────────────────────────────────

def get_live_status():
    """Returns current live delivery status document."""
    doc = db.collection("live_delivery").document("current").get()
    if doc.exists:
        return doc.to_dict()
    return {"status": "inactive", "delivery_id": None}

def get_live_current():
    """Returns full live delivery metadata if active."""
    doc = db.collection("live_delivery").document("current").get()
    if doc.exists:
        data = doc.to_dict()
        if data.get("status") == "active":
            return data
    return None

def get_live_readings():
    """Returns all readings collected so far for current delivery."""
    docs = db.collection("live_delivery").document("current")\
             .collection("readings").order_by("timestamp").stream()
    return [doc.to_dict() for doc in docs]

def get_live_latest_reading():
    """Returns the most recent live reading."""
    docs = db.collection("live_delivery").document("current")\
             .collection("readings")\
             .order_by("timestamp", direction="DESCENDING")\
             .limit(1).stream()
    for doc in docs:
        return doc.to_dict()
    return None

def get_live_alerts():
    """Returns all alerts for the current active delivery."""
    live_doc = db.collection("live_delivery").document("current").get()
    if not live_doc.exists:
        return []
    live_data = live_doc.to_dict()
    delivery_id = live_data.get("delivery_id")
    if not delivery_id:
        return []
    # Use composite index
    docs = db.collection("alerts")\
             .where("delivery_id", "==", delivery_id)\
             .order_by("timestamp", direction="DESCENDING")\
             .stream()
    return [doc.to_dict() for doc in docs]
