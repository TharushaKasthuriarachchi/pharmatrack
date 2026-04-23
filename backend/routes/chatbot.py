from flask import Blueprint, jsonify, request
from services.chatbot_service import query_chatbot

chatbot_bp = Blueprint("chatbot", __name__)

@chatbot_bp.route("/api/chatbot/query", methods=["POST"])
def chatbot_query():
    body = request.get_json()
    if not body or "question" not in body:
        return jsonify({"success": False, "message": "Provide a question"}), 400
    question = body["question"]
    result = query_chatbot(question)
    return jsonify(result)
