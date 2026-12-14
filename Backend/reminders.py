from datetime import datetime
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from models import db, Reminder, Task
from utils import get_data, current_user_id, clean_text, parse_datetime, parse_bool

reminders_bp = Blueprint("reminders", __name__, url_prefix="/reminders")


def find_reminder(reminder_id):
    return Reminder.query.filter_by(id=reminder_id, user_id=current_user_id()).first()


def find_task(task_id):
    if not isinstance(task_id, int) or isinstance(task_id, bool):
        return None
    return Task.query.filter_by(id=task_id, user_id=current_user_id()).first()


@reminders_bp.route("", methods=["POST"])
@jwt_required()
def add_reminder():
    data = get_data()
    if data is None:
        return jsonify({"error": "No data provided"}), 400

    task = None
    if data.get("task_id") is not None:
        task = find_task(data["task_id"])
        if task is None:
            return jsonify({"error": "Task not found"}), 404

    try:
        message = clean_text(data.get("message"))
    except ValueError:
        return jsonify({"error": "message must be text"}), 400

    if not message and task:
        message = f"Reminder: {task.title}"

    if not message:
        return jsonify({"error": "message is required"}), 400

    if len(message) > 200:
        return jsonify({"error": "message is too long"}), 400

    try:
        remind_at = parse_datetime(data.get("remind_at"))
    except ValueError:
        return jsonify({"error": "remind_at must be like 2026-12-20T18:00"}), 400

    reminder = Reminder(
        user_id=current_user_id(),
        task_id=task.id if task else None,
        message=message,
        remind_at=remind_at
    )

    db.session.add(reminder)
    db.session.commit()

    return jsonify({
        "message": "Reminder added successfully",
        "reminder": reminder.to_dict()
    }), 201


@reminders_bp.route("", methods=["GET"])
@jwt_required()
def get_reminders():
    query = Reminder.query.filter_by(user_id=current_user_id())
    now = datetime.now()

    status = request.args.get("status")
    if status == "upcoming":
        query = query.filter(Reminder.is_done.is_(False), Reminder.remind_at > now)
    elif status == "due":
        query = query.filter(Reminder.is_done.is_(False), Reminder.remind_at <= now)
    elif status == "done":
        query = query.filter(Reminder.is_done.is_(True))
    elif status is not None:
        return jsonify({"error": "status must be upcoming, due or done"}), 400

    task_id = request.args.get("task_id", type=int)
    if task_id is not None:
        query = query.filter_by(task_id=task_id)

    reminders = query.order_by(Reminder.remind_at).all()
    return jsonify([reminder.to_dict() for reminder in reminders])


@reminders_bp.route("/due", methods=["GET"])
@jwt_required()
def get_due_reminders():
    reminders = Reminder.query.filter(
        Reminder.user_id == current_user_id(),
        Reminder.is_done.is_(False),
        Reminder.remind_at <= datetime.now()
    ).order_by(Reminder.remind_at).all()

    return jsonify([reminder.to_dict() for reminder in reminders])


@reminders_bp.route("/<int:reminder_id>", methods=["GET"])
@jwt_required()
def get_reminder(reminder_id):
    reminder = find_reminder(reminder_id)

    if reminder is None:
        return jsonify({"error": "Reminder not found"}), 404

    return jsonify(reminder.to_dict())


@reminders_bp.route("/<int:reminder_id>", methods=["PUT"])
@jwt_required()
def update_reminder(reminder_id):
    reminder = find_reminder(reminder_id)

    if reminder is None:
        return jsonify({"error": "Reminder not found"}), 404

    data = get_data()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    if "message" in data:
        try:
            message = clean_text(data["message"])
        except ValueError:
            return jsonify({"error": "message must be text"}), 400
        if not message:
            return jsonify({"error": "message cannot be empty"}), 400
        if len(message) > 200:
            return jsonify({"error": "message is too long"}), 400
        reminder.message = message

    if "remind_at" in data:
        try:
            reminder.remind_at = parse_datetime(data["remind_at"])
        except ValueError:
            return jsonify({"error": "remind_at must be like 2026-12-20T18:00"}), 400

    if "task_id" in data:
        if data["task_id"] is None:
            reminder.task_id = None
        else:
            task = find_task(data["task_id"])
            if task is None:
                return jsonify({"error": "Task not found"}), 404
            reminder.task_id = task.id

    if "is_done" in data:
        try:
            reminder.is_done = parse_bool(data["is_done"])
        except ValueError:
            return jsonify({"error": "is_done must be true or false"}), 400

    db.session.commit()

    return jsonify({
        "message": "Reminder updated successfully",
        "reminder": reminder.to_dict()
    })


@reminders_bp.route("/<int:reminder_id>/done", methods=["PATCH"])
@jwt_required()
def mark_done(reminder_id):
    reminder = find_reminder(reminder_id)

    if reminder is None:
        return jsonify({"error": "Reminder not found"}), 404

    reminder.is_done = True
    db.session.commit()

    return jsonify({
        "message": "Reminder marked as done",
        "reminder": reminder.to_dict()
    })


@reminders_bp.route("/<int:reminder_id>", methods=["DELETE"])
@jwt_required()
def delete_reminder(reminder_id):
    reminder = find_reminder(reminder_id)

    if reminder is None:
        return jsonify({"error": "Reminder not found"}), 404

    db.session.delete(reminder)
    db.session.commit()

    return jsonify({"message": "Reminder deleted successfully"})
