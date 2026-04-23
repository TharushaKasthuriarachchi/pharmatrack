from flask import Flask
from flask_cors import CORS
from routes.deliveries import deliveries_bp
from routes.alerts import alerts_bp
from routes.analytics import analytics_bp
from routes.chatbot import chatbot_bp
from routes.live import live_bp
from routes.ml import ml_bp

app = Flask(__name__)
CORS(app)

app.register_blueprint(deliveries_bp)
app.register_blueprint(alerts_bp)
app.register_blueprint(analytics_bp)
app.register_blueprint(chatbot_bp)
app.register_blueprint(live_bp)
app.register_blueprint(ml_bp)

@app.route("/")
def health():
    return {"status": "PharmaDash API is running", "version": "2.0"}

if __name__ == "__main__":
    app.run(debug=True, port=5000)
