from datetime import datetime, timedelta
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from models import db, Task, Subject, Reminder, save_progress
from utils import get_data, current_user_id, clean_text, parse_datetime, parse_bool, PRIORITIES

tasks_bp = Blueprint("tasks", __name__, url_prefix="/tasks")


def find_task(task_id):
    return Task.query.filter_by(id=task_id, user_id=current_user_id()).first()


def check_subject(subject_id):
    if subject_id is None:
        return True
    if not isinstance(subject_id, int) or isinstance(subject_id, bool):
        return False
    return Subject.query.filter_by(id=subject_id, user_id=current_user_id()).first() is not None


@tasks_bp.route("", methods=["POST"])
@jwt_required()
def add_task():
    data = get_data()
    if data is None:
        return jsonify({"error": "No data provided"}), 400

    try:
        title = clean_text(data.get("title"))
        description = clean_text(data.get("description")) or ""
    except ValueError:
        return jsonify({"error": "Title and description must be text"}), 400

    if not title:
        return jsonify({"error": "Title is required"}), 400

    if len(title) > 150 or len(description) > 500:
        return jsonify({"error": "Title or description is too long"}), 400

    subject_id = data.get("subject_id")
    if subject_id is None:
        return jsonify({"error": "subject_id is required"}), 400
    if not check_subject(subject_id):
        return jsonify({"error": "Subject not found"}), 404

    task_type = data.get("task_type")
    if task_type is not None and not isinstance(task_type, str):
        return jsonify({"error": "task_type must be text"}), 400

    due_date = None
    if data.get("due_date"):
        try:
            due_date = parse_datetime(data["due_date"])
        except ValueError:
            return jsonify({"error": "due_date must be like 2026-12-20T18:00"}), 400

    priority = data.get("priority", "medium")
    if priority not in PRIORITIES:
        return jsonify({"error": "Priority must be low, medium or high"}), 400

    reminder_minutes = data.get("remind_before_minutes")
    if reminder_minutes is not None:
        if not isinstance(reminder_minutes, int) or isinstance(reminder_minutes, bool) or reminder_minutes < 0:
            return jsonify({"error": "remind_before_minutes must be a positive number"}), 400
        if due_date is None:
            return jsonify({"error": "due_date is required to add a reminder"}), 400

    task = Task(
        user_id=current_user_id(),
        subject_id=subject_id,
        title=title,
        description=description,
        task_type=task_type,
        due_date=due_date,
        priority=priority
    )
    db.session.add(task)
    db.session.flush()

    if reminder_minutes is not None:
        reminder = Reminder(
            user_id=current_user_id(),
            task_id=task.id,
            message=f"Reminder: {task.title}",
            remind_at=due_date - timedelta(minutes=reminder_minutes)
        )
        db.session.add(reminder)

    db.session.commit()
    save_progress(current_user_id())

    return jsonify({
        "message": "Task added successfully",
        "task": task.to_dict()
    }), 201


@tasks_bp.route("", methods=["GET"])
@jwt_required()
def get_tasks():
    query = Task.query.filter_by(user_id=current_user_id())

    subject_id = request.args.get("subject_id", type=int)
    if subject_id is not None:
        query = query.filter_by(subject_id=subject_id)

    completed = request.args.get("completed")
    if completed is not None:
        try:
            query = query.filter_by(completed=parse_bool(completed))
        except ValueError:
            return jsonify({"error": "completed must be true or false"}), 400

    priority = request.args.get("priority")
    if priority is not None:
        if priority not in PRIORITIES:
            return jsonify({"error": "Priority must be low, medium or high"}), 400
        query = query.filter_by(priority=priority)

    if request.args.get("overdue") == "true":
        query = query.filter(Task.completed.is_(False), Task.due_date < datetime.now())

    tasks = query.order_by(Task.completed, Task.due_date.is_(None), Task.due_date, Task.id).all()
    return jsonify([task.to_dict() for task in tasks])


@tasks_bp.route("/<int:task_id>", methods=["GET"])
@jwt_required()
def get_task(task_id):
    task = find_task(task_id)

    if task is None:
        return jsonify({"error": "Task not found"}), 404

    return jsonify(task.to_dict())


@tasks_bp.route("/<int:task_id>", methods=["PUT"])
@jwt_required()
def update_task(task_id):
    task = find_task(task_id)

    if task is None:
        return jsonify({"error": "Task not found"}), 404

    data = get_data()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    try:
        if "title" in data:
            title = clean_text(data["title"])
            if not title:
                return jsonify({"error": "Title cannot be empty"}), 400
            if len(title) > 150:
                return jsonify({"error": "Title is too long"}), 400
            task.title = title

        if "description" in data:
            description = clean_text(data["description"]) or ""
            if len(description) > 500:
                return jsonify({"error": "Description is too long"}), 400
            task.description = description
    except ValueError:
        return jsonify({"error": "Title and description must be text"}), 400

    if "subject_id" in data:
        if data["subject_id"] is None or not check_subject(data["subject_id"]):
            return jsonify({"error": "Subject not found"}), 404
        task.subject_id = data["subject_id"]

    if "due_date" in data:
        if data["due_date"] is None:
            task.due_date = None
        else:
            try:
                task.due_date = parse_datetime(data["due_date"])
            except ValueError:
                return jsonify({"error": "due_date must be like 2026-12-20T18:00"}), 400

    if "task_type" in data:
        if data["task_type"] is not None and not isinstance(data["task_type"], str):
            return jsonify({"error": "task_type must be text"}), 400
        task.task_type = data["task_type"]

    if "priority" in data:
        if data["priority"] not in PRIORITIES:
            return jsonify({"error": "Priority must be low, medium or high"}), 400
        task.priority = data["priority"]

    if "completed" in data:
        try:
            set_completed(task, parse_bool(data["completed"]))
        except ValueError:
            return jsonify({"error": "completed must be true or false"}), 400

    db.session.commit()
    save_progress(current_user_id())

    return jsonify({
        "message": "Task updated successfully",
        "task": task.to_dict()
    })


def set_completed(task, completed):
    if completed and not task.completed:
        task.completed_at = datetime.now()
        for reminder in task.reminders:
            reminder.is_done = True
    if not completed:
        task.completed_at = None
    task.completed = completed


@tasks_bp.route("/<int:task_id>/complete", methods=["PATCH"])
@jwt_required()
def toggle_task(task_id):
    task = find_task(task_id)

    if task is None:
        return jsonify({"error": "Task not found"}), 404

    set_completed(task, not task.completed)
    db.session.commit()
    save_progress(current_user_id())

    return jsonify({
        "message": "Task marked as completed" if task.completed else "Task marked as not completed",
        "task": task.to_dict()
    })


@tasks_bp.route("/<int:task_id>", methods=["DELETE"])
@jwt_required()
def delete_task(task_id):
    task = find_task(task_id)

    if task is None:
        return jsonify({"error": "Task not found"}), 404

    db.session.delete(task)
    db.session.commit()
    save_progress(current_user_id())

    return jsonify({"message": "Task deleted successfully"})
