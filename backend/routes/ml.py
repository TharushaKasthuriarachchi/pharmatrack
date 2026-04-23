# ═══════════════════════════════════════════════════════════════════════
# routes/ml.py
# PharmaDash — ML API Routes
# ═══════════════════════════════════════════════════════════════════════

from flask import Blueprint, jsonify, request
from services.firebase_service import get_all_deliveries, get_live_latest_reading
from ml.ml_service import (
    predict_breach_risk,
    predict_driver_safety,
    predict_delivery_risk,
    predict_spoilage,
    get_business_impact,
)

ml_bp = Blueprint("ml", __name__)

# ── GET /api/ml/predict-live ───────────────────────────────────────────
# Models 1 & 2 — predict from latest live reading
@ml_bp.route("/api/ml/predict-live", methods=["GET"])
def predict_live():
    reading = get_live_latest_reading()
    if not reading:
        return jsonify({
            "success": False,
            "message": "No active live delivery reading available",
            "data": None
        })

    breach = predict_breach_risk(reading)
    driver = predict_driver_safety(reading)

    return jsonify({
        "success":      True,
        "timestamp":    reading.get("timestamp"),
        "breach_risk":  breach,
        "driver_safety":driver,
    })

# ── GET /api/ml/delivery-risk ──────────────────────────────────────────
# Model 3 — risk score for all completed deliveries
@ml_bp.route("/api/ml/delivery-risk", methods=["GET"])
def delivery_risk():
    deliveries = get_all_deliveries()
    if not deliveries:
        return jsonify({"success": False, "message": "No deliveries found"})

    results = predict_delivery_risk(deliveries)
    return jsonify({
        "success": True,
        "count":   len(results),
        "data":    results,
    })

# ── GET /api/ml/spoilage ───────────────────────────────────────────────
# Model 4 — spoilage % and Rs. loss for all deliveries
@ml_bp.route("/api/ml/spoilage", methods=["GET"])
def spoilage():
    deliveries = get_all_deliveries()
    if not deliveries:
        return jsonify({"success": False, "message": "No deliveries found"})

    results = predict_spoilage(deliveries)
    return jsonify({
        "success": True,
        "count":   len(results),
        "data":    results,
    })

# ── GET /api/ml/business-impact ───────────────────────────────────────
# Models 3 & 4 combined — management summary for dashboard
@ml_bp.route("/api/ml/business-impact", methods=["GET"])
def business_impact():
    deliveries = get_all_deliveries()
    if not deliveries:
        return jsonify({"success": False, "message": "No deliveries found"})

    result = get_business_impact(deliveries)
    return jsonify({
        "success": True,
        "data":    result,
    })

# ── POST /api/ml/predict-reading ──────────────────────────────────────
# Models 1 & 2 — predict from a custom reading (for testing)
@ml_bp.route("/api/ml/predict-reading", methods=["POST"])
def predict_reading():
    reading = request.get_json()
    if not reading:
        return jsonify({"success": False, "message": "No reading provided"}), 400

    breach = predict_breach_risk(reading)
    driver = predict_driver_safety(reading)

    return jsonify({
        "success":       True,
        "breach_risk":   breach,
        "driver_safety": driver,
    })
