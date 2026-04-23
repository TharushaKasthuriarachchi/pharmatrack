# ═══════════════════════════════════════════════════════════════════════
# routes/live.py
# PharmaDash — Live Delivery API Routes
# Handles all live delivery monitoring endpoints
# ═══════════════════════════════════════════════════════════════════════

from flask import Blueprint, jsonify
from services.firebase_service import (
    get_live_status,
    get_live_current,
    get_live_readings,
    get_live_latest_reading,
    get_live_alerts,
)

live_bp = Blueprint("live", __name__)

# ── GET /api/live/status ───────────────────────────────────────────────
# Returns whether there is an active delivery or not
@live_bp.route("/api/live/status", methods=["GET"])
def live_status():
    data = get_live_status()
    return jsonify({
        "success": True,
        "active":  data.get("status") == "active",
        "data":    data
    })

# ── GET /api/live/current ──────────────────────────────────────────────
# Returns the full current delivery metadata
@live_bp.route("/api/live/current", methods=["GET"])
def live_current():
    data = get_live_current()
    if not data:
        return jsonify({
            "success": False,
            "message": "No active delivery",
            "data":    None
        })
    return jsonify({"success": True, "data": data})

# ── GET /api/live/readings ─────────────────────────────────────────────
# Returns all readings collected so far for current delivery
@live_bp.route("/api/live/readings", methods=["GET"])
def live_readings():
    data = get_live_readings()
    return jsonify({
        "success": True,
        "count":   len(data),
        "data":    data
    })

# ── GET /api/live/readings/latest ─────────────────────────────────────
# Returns only the most recent reading
@live_bp.route("/api/live/readings/latest", methods=["GET"])
def live_latest():
    data = get_live_latest_reading()
    if not data:
        return jsonify({
            "success": False,
            "message": "No readings yet",
            "data":    None
        })
    return jsonify({"success": True, "data": data})

# ── GET /api/live/alerts ───────────────────────────────────────────────
# Returns all alerts for the current active delivery
@live_bp.route("/api/live/alerts", methods=["GET"])
def live_alerts():
    data = get_live_alerts()
    return jsonify({
        "success": True,
        "count":   len(data),
        "data":    data
    })
