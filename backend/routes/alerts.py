from flask import Blueprint, jsonify
from services.firebase_service import (
    get_all_alerts,
    get_alerts_by_delivery,
    get_recent_alerts,
    resolve_alert
)

alerts_bp = Blueprint("alerts", __name__)

@alerts_bp.route("/api/alerts", methods=["GET"])
def all_alerts():
    data = get_all_alerts()
    return jsonify({"success": True, "count": len(data), "data": data})

@alerts_bp.route("/api/alerts/recent", methods=["GET"])
def recent_alerts():
    data = get_recent_alerts(20)
    return jsonify({"success": True, "data": data})

@alerts_bp.route("/api/alerts/delivery/<delivery_id>", methods=["GET"])
def alerts_by_delivery(delivery_id):
    data = get_alerts_by_delivery(delivery_id)
    return jsonify({"success": True, "count": len(data), "data": data})

@alerts_bp.route("/api/alerts/<alert_id>/resolve", methods=["PATCH"])
def resolve(alert_id):
    resolve_alert(alert_id)
    return jsonify({"success": True, "message": f"Alert {alert_id} resolved"})
