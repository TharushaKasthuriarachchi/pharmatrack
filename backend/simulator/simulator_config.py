# ═══════════════════════════════════════════════════════════════════════
# simulator_config.py
# PharmaDash — Simulator Configuration
# All route waypoints, sensor thresholds, and simulation parameters
# ═══════════════════════════════════════════════════════════════════════

# ── Delivery Route ─────────────────────────────────────────────────────
# Real Colombo → Kandy A1 Highway waypoints (latitude, longitude)
ROUTE_WAYPOINTS = [
    (6.9271, 79.8612),  # Colombo Fort (Warehouse — Start)
    (6.9350, 79.8750),  # Maradana
    (6.9500, 79.9000),  # Rajagiriya
    (6.9700, 79.9300),  # Kottawa Junction
    (7.0000, 79.9700),  # Padukka
    (7.0400, 80.0500),  # Awissawella
    (7.0900, 80.1500),  # Ruwanwella
    (7.1300, 80.2500),  # Rambukkana
    (7.1700, 80.3500),  # Mawanella
    (7.2000, 80.4500),  # Peradeniya
    (7.2906, 80.6350),  # Kandy General Hospital (Destination — End)
]

# Route metadata
ROUTE_NAME      = "Colombo → Kandy"
ROUTE_START     = "Central Pharma Warehouse, Colombo"
ROUTE_END       = "Kandy General Hospital, Kandy"
ROUTE_DISTANCE  = 116  # km (approximate A1 highway distance)

# ── Delivery Session Config ────────────────────────────────────────────
TOTAL_READINGS          = 480    # readings per delivery (1 per minute = 8 hours)
READING_INTERVAL_REAL   = 60     # seconds between readings (real mode)
READING_INTERVAL_DEMO   = 1      # seconds between readings (demo mode)
READING_INTERVAL_FAST   = 0.5    # seconds between readings (fast demo)

# Urban zone readings (slow traffic — first and last portions)
URBAN_START_READINGS    = 60     # first 60 readings = urban Colombo
URBAN_END_READINGS      = 60     # last 60 readings = urban Kandy

# ── WHO Pharmaceutical Thresholds ─────────────────────────────────────
# Temperature (WHO GDP cold chain standard)
TEMP_NORMAL_MIN     = 2.0    # °C — minimum safe temperature
TEMP_NORMAL_MAX     = 8.0    # °C — maximum safe temperature
TEMP_WARNING_MAX    = 10.0   # °C — warning threshold
TEMP_CRITICAL_MAX   = 12.0   # °C — critical threshold
TEMP_CRITICAL_MIN   = 1.0    # °C — critical low threshold

# Humidity (pharmaceutical storage standard)
HUMIDITY_NORMAL_MIN = 40.0   # % RH — minimum safe humidity
HUMIDITY_NORMAL_MAX = 70.0   # % RH — maximum safe humidity
HUMIDITY_WARNING_MAX= 80.0   # % RH — warning threshold
HUMIDITY_WARNING_MIN= 30.0   # % RH — warning threshold low

# Light (container integrity — BH1750 sensor)
LIGHT_NORMAL_MAX    = 5.0    # lux — container closed threshold
LIGHT_WARNING_MAX   = 500.0  # lux — partial exposure
LIGHT_CRITICAL_MAX  = 15000.0# lux — full light exposure (container open)

# Smoke (contamination/fire risk)
SMOKE_NORMAL_MAX    = 0.015  # ppm — normal background
SMOKE_WARNING_MAX   = 0.030  # ppm — warning threshold
SMOKE_CRITICAL_MAX  = 0.046  # ppm — critical threshold

# Motion (MPU6050 accelerometer — m/s²)
ACCEL_WARNING_THRESHOLD  = 1.5   # m/s² — harsh motion warning
ACCEL_CRITICAL_THRESHOLD = 2.5   # m/s² — critical motion

# Speed (km/h)
SPEED_LIMIT         = 80.0   # km/h — maximum allowed speed
SPEED_WARNING       = 85.0   # km/h — warning threshold
SPEED_CRITICAL      = 95.0   # km/h — critical threshold

# ── Sensor Value Ranges ────────────────────────────────────────────────

# Temperature generation probabilities
TEMP_PROB_NORMAL    = 0.78   # 78% readings within safe range
TEMP_PROB_WARNING   = 0.15   # 15% readings in warning range
TEMP_PROB_CRITICAL  = 0.07   # 7% readings critical

# Humidity generation probabilities
HUMIDITY_PROB_NORMAL  = 0.80
HUMIDITY_PROB_WARNING = 0.15
HUMIDITY_PROB_CRITICAL= 0.05

# Light generation probabilities
LIGHT_PROB_CLOSED   = 0.90   # 90% container closed (0-5 lux)
LIGHT_PROB_WARNING  = 0.07   # 7% partial exposure
LIGHT_PROB_CRITICAL = 0.03   # 3% full exposure

# Smoke generation probabilities
SMOKE_PROB_NORMAL   = 0.93
SMOKE_PROB_WARNING  = 0.05
SMOKE_PROB_CRITICAL = 0.02

# ── Speed Zones ────────────────────────────────────────────────────────
# Speed varies by journey phase
SPEED_URBAN_MIN     = 10.0   # km/h
SPEED_URBAN_MAX     = 45.0   # km/h
SPEED_HIGHWAY_MIN   = 45.0   # km/h
SPEED_HIGHWAY_MAX   = 82.0   # km/h
SPEED_STOP_PROB     = 0.04   # 4% chance of a stop (traffic/checkpoint)

# ── Acceleration Ranges ────────────────────────────────────────────────
# AccX — lateral (cornering)
ACCEL_X_NORMAL_RANGE  = (-0.8, 0.8)
ACCEL_X_HARSH_RANGE   = (-3.5, 3.5)

# AccY — longitudinal (braking/acceleration)
ACCEL_Y_NORMAL_RANGE  = (-1.0, 1.0)
ACCEL_Y_HARSH_RANGE   = (-5.0, 4.0)

# AccZ — vertical (road bumps)
ACCEL_Z_NORMAL_RANGE  = (-0.8, 0.8)
ACCEL_Z_HARSH_RANGE   = (-4.0, 4.0)

# Probability of harsh motion event per reading
HARSH_MOTION_PROB   = 0.08   # 8% chance per reading

# ── Midday Temperature Drift ───────────────────────────────────────────
# Temperature tends to rise in midday readings (10AM-12PM)
# simulating external heat affecting container
MIDDAY_DRIFT_START  = 120    # reading number where drift starts (~10AM)
MIDDAY_DRIFT_PEAK   = 240    # reading number of peak drift (~12PM)
MIDDAY_DRIFT_END    = 300    # reading number where drift ends (~1PM)
MIDDAY_DRIFT_AMOUNT = 1.5    # °C additional heat during midday

# ── GPS Noise ─────────────────────────────────────────────────────────
# Small random deviation to simulate GPS noise
GPS_NOISE_LAT       = 0.0008  # degrees latitude noise
GPS_NOISE_LON       = 0.0008  # degrees longitude noise

# Route deviation simulation (occasional small detour)
ROUTE_DEVIATION_PROB    = 0.02   # 2% chance of deviation per reading
ROUTE_DEVIATION_AMOUNT  = 0.005  # degrees — deviation magnitude

# ── Alert Severity Rules ───────────────────────────────────────────────
ALERT_RULES = {
    "temperature": {
        "warning":  {"min": None, "max": TEMP_WARNING_MAX,   "min_low": TEMP_CRITICAL_MIN, "max_low": TEMP_NORMAL_MIN},
        "critical": {"min": None, "max": TEMP_CRITICAL_MAX,  "min_low": None,              "max_low": TEMP_CRITICAL_MIN},
    },
    "humidity": {
        "warning":  {"min": HUMIDITY_WARNING_MIN, "max": HUMIDITY_WARNING_MAX},
        "critical": {"min": None,                 "max": None},
    },
    "light": {
        "warning":  {"max": LIGHT_WARNING_MAX},
        "critical": {"max": LIGHT_CRITICAL_MAX},
    },
    "smoke": {
        "warning":  {"max": SMOKE_WARNING_MAX},
        "critical": {"max": SMOKE_CRITICAL_MAX},
    },
    "harsh_motion": {
        "warning":  {"threshold": ACCEL_WARNING_THRESHOLD},
        "critical": {"threshold": ACCEL_CRITICAL_THRESHOLD},
    },
    "overspeed": {
        "warning":  {"threshold": SPEED_WARNING},
        "critical": {"threshold": SPEED_CRITICAL},
    },
}

# ── Checkpoint Locations ───────────────────────────────────────────────
# Reading numbers at which checkpoints are reached
CHECKPOINTS = [
    {"name": "Central Pharma Warehouse",    "location": "Colombo",      "reading": 0},
    {"name": "Checkpoint 1 — Padukka",      "location": "Padukka",      "reading": 96},
    {"name": "Checkpoint 2 — Awissawella",  "location": "Awissawella",  "reading": 192},
    {"name": "Checkpoint 3 — Rambukkana",   "location": "Rambukkana",   "reading": 300},
    {"name": "Kandy General Hospital",      "location": "Kandy",        "reading": 480},
]

# ── Financial Impact Constants (Sri Lankan Rupees) ────────────────────
# Used for ML business impact calculations
MEDICINE_VALUE_PER_DELIVERY     = 500000   # Rs. average medicine value per delivery
SPOILAGE_COST_PER_BREACH_MIN    = 50       # Rs. per minute above threshold
DRIVER_RETRAINING_COST          = 15000    # Rs. per driver
DELIVERY_DELAY_COST_PER_MIN     = 200      # Rs. per minute delay

# ── Simulation Modes ───────────────────────────────────────────────────
MODES = {
    "auto":   {"interval": READING_INTERVAL_REAL,  "description": "Real-time (60s per reading — 8 hours total)"},
    "demo":   {"interval": READING_INTERVAL_DEMO,  "description": "Demo mode (1s per reading — ~8 minutes total)"},
    "fast":   {"interval": READING_INTERVAL_FAST,  "description": "Fast demo (0.5s per reading — ~4 minutes total)"},
}

# ── Display Colors for Console Output ─────────────────────────────────
COLOR = {
    "green":  "\033[92m",
    "yellow": "\033[93m",
    "red":    "\033[91m",
    "blue":   "\033[94m",
    "cyan":   "\033[96m",
    "reset":  "\033[0m",
    "bold":   "\033[1m",
}
