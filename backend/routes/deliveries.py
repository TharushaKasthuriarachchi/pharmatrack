from flask import Blueprint, jsonify
from services.firebase_service import (
    get_all_deliveries,
    get_delivery_by_id,
    get_delivery_readings,
    get_latest_reading
)

deliveries_bp = Blueprint("deliveries", __name__)

@deliveries_bp.route("/api/deliveries", methods=["GET"])
def all_deliveries():
    data = get_all_deliveries()
    return jsonify({"success": True, "count": len(data), "data": data})

@deliveries_bp.route("/api/deliveries/<delivery_id>", methods=["GET"])
def single_delivery(delivery_id):
    data = get_delivery_by_id(delivery_id)
    if not data:
        return jsonify({"success": False, "message": "Delivery not found"}), 404
    return jsonify({"success": True, "data": data})

@deliveries_bp.route("/api/deliveries/<delivery_id>/readings", methods=["GET"])
def delivery_readings(delivery_id):
    data = get_delivery_readings(delivery_id)
    return jsonify({"success": True, "count": len(data), "data": data})

@deliveries_bp.route("/api/deliveries/<delivery_id>/readings/latest", methods=["GET"])
def latest_reading(delivery_id):
    data = get_latest_reading(delivery_id)
    if not data:
        return jsonify({"success": False, "message": "No readings found"}), 404
    return jsonify({"success": True, "data": data})
