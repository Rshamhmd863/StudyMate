import os
from datetime import timedelta
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from models import db, User
from routes.auth import auth_bp
from routes.subjects import subjects_bp
from routes.tasks import tasks_bp
from routes.schedule import schedule_bp
from routes.progress import progress_bp
from routes.reminders import reminders_bp
from routes.admin import admin_bp

app = Flask(__name__)

app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get("DATABASE_URL", "sqlite:///studymate.db")
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["JWT_SECRET_KEY"] = os.environ.get("JWT_SECRET_KEY", "studymate-dev-secret-key-change-me-123")
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(days=7)
app.json.sort_keys = False

db.init_app(app)
jwt = JWTManager(app)
CORS(app)

app.register_blueprint(auth_bp)
app.register_blueprint(subjects_bp)
app.register_blueprint(tasks_bp)
app.register_blueprint(schedule_bp)
app.register_blueprint(progress_bp)
app.register_blueprint(reminders_bp)
app.register_blueprint(admin_bp)

with app.app_context():
    db.create_all()   # بيعمل جداول الـ ERD لو مش موجودة

    # حساب أدمن افتراضي (Admin Login - Sequence 5.2)
    if User.query.filter_by(role="admin").first() is None:
        admin = User(name="Admin", email="admin@studymate.app", role="admin")
        admin.set_password("admin123")
        db.session.add(admin)
        db.session.commit()


@jwt.unauthorized_loader
def missing_token(reason):
    return jsonify({"error": "Login required"}), 401


@jwt.invalid_token_loader
def invalid_token(reason):
    return jsonify({"error": "Invalid token"}), 401


@jwt.expired_token_loader
def expired_token(header, payload):
    return jsonify({"error": "Token has expired, please login again"}), 401


@app.errorhandler(404)
def not_found(error):
    return jsonify({"error": "Endpoint not found"}), 404


@app.errorhandler(405)
def method_not_allowed(error):
    return jsonify({"error": "Method not allowed"}), 405


@app.errorhandler(500)
def server_error(error):
    db.session.rollback()
    return jsonify({"error": "Something went wrong on the server"}), 500


@app.route("/")
def home():
    return jsonify({"message": "Welcome to StudyMate Backend!"})


if __name__ == "__main__":
    app.run(debug=os.environ.get("FLASK_DEBUG", "1") == "1")
