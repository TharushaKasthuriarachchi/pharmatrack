from flask import Blueprint, jsonify, request
from services.firebase_service import (
    get_analytics_summary,
    get_delivery_readings,
    compare_deliveries
)

analytics_bp = Blueprint("analytics", __name__)

@analytics_bp.route("/api/analytics/summary", methods=["GET"])
def summary():
    data = get_analytics_summary()
    return jsonify({"success": True, "data": data})

@analytics_bp.route("/api/analytics/trends/<delivery_id>", methods=["GET"])
def trends(delivery_id):
    readings = get_delivery_readings(delivery_id)
    trend_data = [{
        "timestamp":   r.get("timestamp"),
        "temperature": r.get("temperature"),
        "humidity":    r.get("humidity"),
        "light":       r.get("light"),
        "smoke":       r.get("smoke"),
        "speed":       r.get("speed"),
        "accel_x":     r.get("accel_x"),
        "accel_y":     r.get("accel_y"),
        "accel_z":     r.get("accel_z"),
    } for r in readings]
    return jsonify({"success": True, "count": len(trend_data), "data": trend_data})

@analytics_bp.route("/api/analytics/compare", methods=["GET"])
def compare():
    d1 = request.args.get("d1")
    d2 = request.args.get("d2")
    if not d1 or not d2:
        return jsonify({"success": False, "message": "Provide d1 and d2 parameters"}), 400
    data = compare_deliveries(d1, d2)
    if not data:
        return jsonify({"success": False, "message": "One or both deliveries not found"}), 404
    return jsonify({"success": True, "data": data})

@analytics_bp.route("/api/analytics/anomalies", methods=["GET"])
def anomalies():
    from services.firebase_service import get_all_alerts
    data = get_all_alerts()
    return jsonify({"success": True, "count": len(data), "data": data})
