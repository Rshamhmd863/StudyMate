import re
from flask import Blueprint, jsonify
from flask_jwt_extended import create_access_token, jwt_required
from models import db, User, save_progress
from utils import get_data, current_user_id

auth_bp = Blueprint("auth", __name__, url_prefix="/auth")

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@auth_bp.route("/register", methods=["POST"])
def register():
    data = get_data()
    if data is None:
        return jsonify({"error": "No data provided"}), 400

    name = data.get("name")
    email = data.get("email")
    password = data.get("password")

    if not isinstance(name, str) or not name.strip():
        return jsonify({"error": "Name is required"}), 400

    if not isinstance(email, str) or not EMAIL_PATTERN.match(email.strip()):
        return jsonify({"error": "A valid email is required"}), 400

    if not isinstance(password, str) or len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters"}), 400

    email = email.strip().lower()

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Email is already registered"}), 409

    user = User(name=name.strip(), email=email)
    user.set_password(password)

    db.session.add(user)
    db.session.commit()
    save_progress(user.id)   # يعمل سجل Progress للطالب الجديد

    token = create_access_token(identity=str(user.id))

    return jsonify({
        "message": "Account created successfully",
        "token": token,
        "user": user.to_dict()
    }), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    data = get_data()
    if data is None:
        return jsonify({"error": "No data provided"}), 400

    email = data.get("email")
    password = data.get("password")

    if not isinstance(email, str) or not isinstance(password, str):
        return jsonify({"error": "Email and password are required"}), 400

    user = User.query.filter_by(email=email.strip().lower()).first()

    if user is None or not user.check_password(password):
        return jsonify({"error": "Invalid email or password"}), 401

    if user.role == "inactive":
        return jsonify({"error": "This account has been deactivated by the admin"}), 403

    token = create_access_token(identity=str(user.id))

    return jsonify({
        "message": "Logged in successfully",
        "token": token,
        "user": user.to_dict()
    })


@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def me():
    user = db.session.get(User, current_user_id())

    if user is None:
        return jsonify({"error": "User not found"}), 404

    return jsonify(user.to_dict())


@auth_bp.route("/me", methods=["PUT"])
@jwt_required()
def update_me():
    user = db.session.get(User, current_user_id())

    if user is None:
        return jsonify({"error": "User not found"}), 404

    data = get_data()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    if "name" in data:
        if not isinstance(data["name"], str) or not data["name"].strip():
            return jsonify({"error": "Name cannot be empty"}), 400
        user.name = data["name"].strip()

    if "new_password" in data:
        if not user.check_password(data.get("current_password") or ""):
            return jsonify({"error": "Current password is incorrect"}), 401
        if not isinstance(data["new_password"], str) or len(data["new_password"]) < 6:
            return jsonify({"error": "Password must be at least 6 characters"}), 400
        user.set_password(data["new_password"])

    db.session.commit()

    return jsonify({
        "message": "Profile updated successfully",
        "user": user.to_dict()
    })
