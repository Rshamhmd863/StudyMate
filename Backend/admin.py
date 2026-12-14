"""
Admin API - Sequence diagrams 5.2, 5.14, 5.15, 5.16
كل الـ endpoints هنا للأدمن بس (role = admin).
"""
from datetime import datetime, timedelta
from functools import wraps
from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token, jwt_required
from models import db, User, Subject, Task, ScheduleItem, save_progress
from utils import get_data, current_user_id, clean_text

admin_bp = Blueprint("admin", __name__, url_prefix="/admin")


def admin_only(fn):
    """بتمنع أي حد مش أدمن (بعد ما يتأكد إن التوكن صح)"""
    @wraps(fn)
    @jwt_required()
    def wrapper(*args, **kwargs):
        user = db.session.get(User, current_user_id())
        if user is None or user.role != "admin":
            return jsonify({"error": "Administrators only"}), 403
        return fn(*args, **kwargs)
    return wrapper


def students_query():
    # الطالب النشط role = student، والطالب المعطّل role = inactive (زي ما auth.py بيتوقع)
    return User.query.filter(User.role.in_(["student", "inactive"]))


def user_row(user):
    tasks = Task.query.filter_by(user_id=user.id).count()
    done = Task.query.filter_by(user_id=user.id, status="Completed").count()
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "status": "inactive" if user.role == "inactive" else "active",
        "subjects": Subject.query.filter_by(user_id=user.id).count(),
        "tasks": tasks,
        "completed": done,
        "joined": user.created_at.isoformat() if user.created_at else None
    }


def subject_row(subject):
    return {
        "id": subject.id,
        "name": subject.name,
        "owner": subject.user.name,
        "owner_id": subject.user_id,
        "tasks": Task.query.filter_by(subject_id=subject.id).count(),
        "sessions": ScheduleItem.query.filter_by(subject_id=subject.id).count()
    }


# ---------- 5.2 Admin login ----------
@admin_bp.route("/login", methods=["POST"])
def admin_login():
    data = get_data()
    if data is None:
        return jsonify({"error": "No data provided"}), 400

    email = data.get("email")
    password = data.get("password")
    if not isinstance(email, str) or not isinstance(password, str):
        return jsonify({"error": "Email and password are required"}), 400

    # SELECT User by email and role = admin
    user = User.query.filter_by(email=email.strip().lower(), role="admin").first()
    if user is None or not user.check_password(password):
        return jsonify({"error": "Invalid email or password, or this account is not an administrator."}), 401

    return jsonify({
        "message": "Login success",
        "token": create_access_token(identity=str(user.id)),
        "user": user.to_dict()
    })


# ---------- 5.14 Manage users ----------
@admin_bp.route("/users", methods=["GET"])
@admin_only
def list_users():
    users = students_query().order_by(User.id).all()
    return jsonify([user_row(u) for u in users])


@admin_bp.route("/users/<int:user_id>", methods=["PUT"])
@admin_only
def update_user(user_id):
    user = students_query().filter(User.id == user_id).first()
    if user is None:
        return jsonify({"error": "User not found"}), 404

    data = get_data()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    if "name" in data:
        name = data["name"].strip() if isinstance(data["name"], str) else ""
        if not name:
            return jsonify({"error": "Name cannot be empty"}), 400
        user.name = name

    if "email" in data:
        email = data["email"].strip().lower() if isinstance(data["email"], str) else ""
        if "@" not in email:
            return jsonify({"error": "A valid email is required"}), 400
        other = User.query.filter(User.email == email, User.id != user.id).first()
        if other:
            return jsonify({"error": "Email is already registered"}), 409
        user.email = email

    if "status" in data:
        if data["status"] not in ("active", "inactive"):
            return jsonify({"error": "status must be active or inactive"}), 400
        user.role = "student" if data["status"] == "active" else "inactive"

    db.session.commit()
    return jsonify({"message": "User updated", "user": user_row(user)})


@admin_bp.route("/users/<int:user_id>", methods=["DELETE"])
@admin_only
def delete_user(user_id):
    user = students_query().filter(User.id == user_id).first()
    if user is None:
        return jsonify({"error": "User not found"}), 404

    db.session.delete(user)   # المواد والمهام بتتحذف معاه (cascade)
    db.session.commit()
    return jsonify({"message": "User deleted"})


# ---------- 5.15 Manage subjects ----------
@admin_bp.route("/subjects", methods=["GET"])
@admin_only
def list_all_subjects():
    subjects = Subject.query.order_by(Subject.name).all()
    return jsonify([subject_row(s) for s in subjects])


@admin_bp.route("/subjects", methods=["POST"])
@admin_only
def add_any_subject():
    data = get_data()
    if data is None:
        return jsonify({"error": "No data provided"}), 400

    try:
        name = clean_text(data.get("name"))
    except ValueError:
        return jsonify({"error": "Name must be text"}), 400
    if not name:
        return jsonify({"error": "Name is required"}), 400

    owner = db.session.get(User, data.get("owner_id")) if isinstance(data.get("owner_id"), int) else None
    if owner is None:
        return jsonify({"error": "Owner not found"}), 404

    subject = Subject(user_id=owner.id, name=name)
    db.session.add(subject)
    db.session.commit()
    return jsonify({"message": "Subject added", "subject": subject_row(subject)}), 201


@admin_bp.route("/subjects/<int:subject_id>", methods=["PUT"])
@admin_only
def update_any_subject(subject_id):
    subject = db.session.get(Subject, subject_id)
    if subject is None:
        return jsonify({"error": "Subject not found"}), 404

    data = get_data()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    if "name" in data:
        name = data["name"].strip() if isinstance(data["name"], str) else ""
        if not name:
            return jsonify({"error": "Name cannot be empty"}), 400
        subject.name = name

    if "owner_id" in data:
        owner = db.session.get(User, data["owner_id"]) if isinstance(data["owner_id"], int) else None
        if owner is None:
            return jsonify({"error": "Owner not found"}), 404
        subject.user_id = owner.id

    db.session.commit()
    return jsonify({"message": "Subject updated", "subject": subject_row(subject)})


@admin_bp.route("/subjects/<int:subject_id>", methods=["DELETE"])
@admin_only
def delete_any_subject(subject_id):
    subject = db.session.get(Subject, subject_id)
    if subject is None:
        return jsonify({"error": "Subject not found"}), 404

    owner_id = subject.user_id
    db.session.delete(subject)
    db.session.commit()
    save_progress(owner_id)
    return jsonify({"message": "Subject deleted"})


# ---------- 5.16 Reports ----------
@admin_bp.route("/reports", methods=["GET"])
@admin_only
def reports():
    period = request.args.get("period", default=30, type=int)
    if period is None or period < 1 or period > 365:
        return jsonify({"error": "period must be between 1 and 365 days"}), 400

    now = datetime.now()
    since = now - timedelta(days=period)

    students = students_query().all()
    new_users = [u for u in students if u.created_at and u.created_at >= since]
    period_tasks = Task.query.filter(Task.created_at >= since).all()
    total_tasks = len(period_tasks)
    completed = len([t for t in period_tasks if t.status == "Completed"])

    # عدد الحسابات الجديدة في كل أسبوع
    weeks = min(6, max(1, round(period / 7)))
    series = []
    for i in range(weeks - 1, -1, -1):
        start = now - timedelta(days=(i + 1) * 7)
        end = now - timedelta(days=i * 7)
        count = len([u for u in students if u.created_at and start <= u.created_at < end])
        series.append({"label": "this wk" if i == 0 else "-%dw" % i, "value": count})

    top = sorted(Subject.query.all(),
                 key=lambda s: Task.query.filter_by(subject_id=s.id).count(), reverse=True)[:5]

    rows = [user_row(u) for u in students]
    return jsonify({
        "period_days": period,
        "empty": len(new_users) == 0 and total_tasks == 0,
        "new_users": len(new_users),
        "total_users": len(students),
        "active_users": len([u for u in students if u.role == "student"]),
        "total_tasks": total_tasks,
        "completed_tasks": completed,
        "completion_rate": round(completed * 100 / total_tasks, 1) if total_tasks else 0,
        "total_subjects": Subject.query.count(),
        "avg_tasks_per_user": round(total_tasks / len(new_users), 1) if new_users else 0,
        "series": series,
        "top_subjects": [subject_row(s) for s in top],
        "per_user": [{"name": r["name"],
                      "value": round(r["completed"] * 100 / r["tasks"]) if r["tasks"] else 0}
                     for r in rows]
    })
