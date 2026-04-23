import os
import requests
from dotenv import load_dotenv
from services.firebase_service import (
    get_all_deliveries,
    get_recent_alerts,
    get_analytics_summary
)

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

MODELS_TO_TRY = [
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
    "gemini-flash-latest",
    "gemini-2.5-flash",
]

# ── Local response filters (no API call needed) ───────────────────────

GREETINGS = [
    "hi", "hii", "hiii", "hello", "hey", "helo", "heya",
    "howdy", "sup", "what's up", "whats up", "yo", "greetings"
]

THANKS = [
    "thank you", "thanks", "thank u", "thankyou", "thx",
    "ty", "cheers", "appreciated", "great thanks", "ok thanks",
    "okay thanks", "cool thanks"
]

GOODBYES = [
    "bye", "goodbye", "see you", "see ya", "later",
    "good night", "goodnight", "cya", "take care"
]

HOW_ARE_YOU = [
    "how are you", "how r u", "how are u", "how do you do",
    "how's it going", "hows it going", "are you okay",
    "you good", "you okay"
]

WHAT_CAN_YOU_DO = [
    "what can you do", "help", "what do you know",
    "what can i ask", "how can you help", "what are you",
    "who are you", "tell me about yourself", "what is pharmdash ai",
    "what is pharmatrack", "what is this"
]

IRRELEVANT_TOPICS = [
    "weather", "football", "cricket", "sport", "sports",
    "movie", "movies", "song", "music", "joke", "jokes",
    "news", "politics", "stock", "stocks", "crypto",
    "bitcoin", "recipe", "food", "cooking", "game", "games",
    "instagram", "facebook", "tiktok", "youtube", "twitter",
    "relationship", "love", "dating", "study", "homework",
    "assignment", "exam", "coding help", "python tutorial",
    "who is", "what is the capital", "translate", "meaning of"
]

def is_match(text, keyword_list):
    text = text.strip().lower()
    for kw in keyword_list:
        if text == kw or text.startswith(kw + " ") or text.endswith(" " + kw):
            return True
    return False

def is_irrelevant(text):
    text = text.lower()
    for topic in IRRELEVANT_TOPICS:
        if topic in text:
            return True
    return False

def is_pharma_related(text):
    """Check if the question is related to delivery/pharma data."""
    keywords = [
        "delivery", "temperature", "humidity", "light", "smoke",
        "speed", "alert", "breach", "sensor", "route", "colombo",
        "kandy", "gps", "motion", "acceleration", "accel", "pharma",
        "medicine", "cold chain", "who", "d001", "d002", "d003",
        "d004", "d005", "d006", "d007", "d008", "d009", "d010",
        "d011", "d012", "d013", "d014", "average", "highest",
        "lowest", "most", "least", "compare", "trend", "analysis",
        "overspeed", "harsh", "braking", "safety", "event",
        "container", "monitoring", "fleet", "driver", "vehicle"
    ]
    text = text.lower()
    return any(kw in text for kw in keywords)

def get_local_response(user_question):
    """Return a local response if question doesn't need Gemini."""
    text = user_question.strip().lower()

    # Greetings
    if is_match(text, GREETINGS):
        return (
            "👋 Hello! Welcome to **PharmaDash AI**!\n\n"
            "I'm your intelligent assistant for pharmaceutical delivery monitoring. "
            "I can help you analyze delivery data across the Colombo → Kandy route.\n\n"
            "Here are some things you can ask me:\n"
            "• *Which delivery had the most temperature breaches?*\n"
            "• *What was the average speed across all deliveries?*\n"
            "• *Which delivery had the most light exposure events?*\n"
            "• *Compare delivery D001 and D011*\n"
            "• *What is the overall safety status?*\n\n"
            "How can I help you today? 🚚💊"
        )

    # Thanks
    if is_match(text, THANKS):
        return (
            "You're welcome! 😊 Feel free to ask me anything else about your "
            "pharmaceutical delivery data. I'm always here to help!"
        )

    # Goodbyes
    if is_match(text, GOODBYES):
        return (
            "Goodbye! 👋 Stay safe and keep monitoring those deliveries. "
            "Come back anytime you need delivery insights!"
        )

    # How are you
    if is_match(text, HOW_ARE_YOU):
        return (
            "I'm doing great, thank you for asking! 😊 "
            "I'm fully operational and ready to analyze your pharmaceutical delivery data. "
            "What would you like to know?"
        )

    # What can you do / who are you
    if is_match(text, WHAT_CAN_YOU_DO):
        return (
            "I'm **PharmaDash AI** — an intelligent assistant powered by Gemini, "
            "built for pharmaceutical delivery monitoring.\n\n"
            "**I can help you with:**\n"
            "📊 Delivery performance analysis\n"
            "🌡️ Temperature & humidity monitoring\n"
            "💡 Light exposure & smoke alerts\n"
            "🚗 Speed & driver behavior analysis\n"
            "⚡ Harsh motion & safety events\n"
            "📍 Route monitoring (Colombo → Kandy)\n\n"
            "**Example questions:**\n"
            "• Which delivery had the most temperature breaches?\n"
            "• What is the average humidity across all deliveries?\n"
            "• Which delivery had the highest speed?\n"
            "• Are there any critical safety concerns?\n\n"
            "What would you like to analyze? 🔍"
        )

    # Irrelevant topics
    if is_irrelevant(text):
        return (
            "⚠️ I'm specialized in **pharmaceutical delivery monitoring** only. "
            "I can't help with that topic.\n\n"
            "Please ask me about your delivery data — temperatures, alerts, "
            "speeds, routes, or sensor readings. "
            "For example: *'Which delivery had the most temperature breaches?'*"
        )

    # Empty or too short
    if len(text) < 5:
        return (
            "Please ask me a complete question about your pharmaceutical deliveries. "
            "For example: *'Which delivery had the most temperature breaches?'*"
        )

    return None  # No local response — send to Gemini


# ── Gemini API call ───────────────────────────────────────────────────

def call_gemini(prompt):
    """Try each model until one works."""
    for model in MODELS_TO_TRY:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={GEMINI_API_KEY}"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.3,
                "maxOutputTokens": 1024,
            }
        }
        try:
            r = requests.post(
                url,
                json=payload,
                headers={"Content-Type": "application/json"},
                timeout=30
            )
            if r.status_code == 200:
                data = r.json()
                answer = data["candidates"][0]["content"]["parts"][0]["text"]
                return answer, model
            elif r.status_code in [429, 404, 503]:
                continue
            else:
                error = r.json().get("error", {}).get("message", "Unknown error")
                return None, f"Error {r.status_code}: {error}"
        except Exception:
            continue
    return None, "Gemini is currently busy. Please try again in a moment."


# ── Context builder ───────────────────────────────────────────────────

def build_context():
    deliveries = get_all_deliveries()
    recent_alerts = get_recent_alerts(20)
    summary = get_analytics_summary()

    delivery_text = ""
    for d in deliveries:
        delivery_text += (
            f"\nDelivery {d.get('delivery_id')}:"
            f"\n  - Date: {d.get('date')}"
            f"\n  - Route: {d.get('route')}"
            f"\n  - Status: {d.get('status')}"
            f"\n  - Avg Temperature: {d.get('avg_temperature')}C"
            f"\n  - Avg Humidity: {d.get('avg_humidity')}%"
            f"\n  - Avg Speed: {d.get('avg_speed')} km/h"
            f"\n  - Max Speed: {d.get('max_speed')} km/h"
            f"\n  - Temperature Breaches: {d.get('temp_breaches')}"
            f"\n  - Light Events: {d.get('light_events')}"
            f"\n  - Smoke Events: {d.get('smoke_events')}"
            f"\n  - Harsh Motion Events: {d.get('harsh_motion')}"
            f"\n  - Overspeed Events: {d.get('overspeed_events')}\n"
        )

    alerts_text = ""
    for a in recent_alerts:
        alerts_text += (
            f"- [{a.get('severity','').upper()}] {a.get('alert_type')} "
            f"in {a.get('delivery_id')} at {a.get('timestamp')} "
            f"(value: {a.get('value')}, threshold: {a.get('threshold')})\n"
        )

    return f"""You are PharmaDash AI - an intelligent assistant for a pharmaceutical delivery monitoring system.
You help logistics managers, fleet supervisors, and distribution managers monitor pharmaceutical deliveries.

SYSTEM OVERVIEW:
- Monitoring Route: Colombo to Kandy, Sri Lanka
- Safe Temperature Range: 2C to 8C (WHO pharmaceutical cold-chain standard)
- Safe Humidity Range: 40% to 70% RH
- Light Threshold: 5 lux (container must stay closed and dark)
- Smoke Threshold: 0.030 ppm (fire/contamination risk)
- Speed Limit: 80 km/h
- Harsh Motion Threshold: 1.5 m/s2

OVERALL SUMMARY:
- Total Deliveries: {summary.get('total_deliveries')}
- Total Readings: {summary.get('total_readings')}
- Average Temperature: {summary.get('avg_temperature')}C
- Average Humidity: {summary.get('avg_humidity')}%
- Average Speed: {summary.get('avg_speed')} km/h
- Total Temperature Breaches: {summary.get('total_temp_breaches')}
- Total Light Events: {summary.get('total_light_events')}
- Total Smoke Events: {summary.get('total_smoke_events')}
- Total Harsh Motion Events: {summary.get('total_harsh_motion')}
- Total Overspeed Events: {summary.get('total_overspeed')}

DELIVERY DATA:
{delivery_text}

RECENT ALERTS:
{alerts_text}

INSTRUCTIONS:
- Answer questions based ONLY on the data provided above
- Be concise and professional
- Always mention specific delivery IDs and values when answering
- If asked about trends, compare across deliveries
- If asked about safety, refer to WHO pharmaceutical standards
- If you do not have enough data to answer, say so clearly
- Do NOT answer questions unrelated to pharmaceutical delivery monitoring
"""


# ── Main entry point ──────────────────────────────────────────────────

def query_chatbot(user_question):
    try:
        # Step 1: Check for local response first (no API needed)
        local = get_local_response(user_question)
        if local:
            return {
                "success": True,
                "question": user_question,
                "answer": local
            }

        # Step 2: Check if question is pharma-related before hitting API
        if not is_pharma_related(user_question):
            return {
                "success": True,
                "question": user_question,
                "answer": (
                    "⚠️ I'm specialized in pharmaceutical delivery monitoring only. "
                    "Please ask me about your delivery data — temperatures, alerts, "
                    "speeds, routes, or sensor readings."
                )
            }

        # Step 3: Send to Gemini for data-driven questions
        context = build_context()
        full_prompt = f"{context}\n\nUser Question: {user_question}\n\nAnswer:"
        answer, model_used = call_gemini(full_prompt)

        if answer:
            return {
                "success": True,
                "question": user_question,
                "answer": answer
            }
        else:
            return {
                "success": False,
                "question": user_question,
                "answer": f"⚠️ {model_used}"
            }

    except Exception as e:
        return {
            "success": False,
            "question": user_question,
            "answer": f"Error: {str(e)}"
        }
