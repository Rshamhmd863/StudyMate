from datetime import datetime, date, timedelta
from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required
from models import Task, Subject, ScheduleItem
from utils import current_user_id

progress_bp = Blueprint("progress", __name__, url_prefix="/progress")


def task_stats(tasks):
    now = datetime.now()
    total = len(tasks)
    completed = len([task for task in tasks if task.completed])
    overdue = len([task for task in tasks if not task.completed and task.due_date and task.due_date < now])
    percentage = round(completed * 100 / total, 1) if total else 0

    return {
        "total_tasks": total,
        "completed_tasks": completed,
        "pending_tasks": total - completed,
        "overdue_tasks": overdue,
        "percentage": percentage
    }


def session_hours(items):
    minutes = 0
    for item in items:
        start = datetime.combine(date.today(), item.start_time)
        end = datetime.combine(date.today(), item.end_time)
        minutes += (end - start).seconds // 60
    return round(minutes / 60, 2)


def subject_progress(subject, tasks, items):
    result = task_stats([task for task in tasks if task.subject_id == subject.id])
    result["subject_id"] = subject.id
    result["subject_name"] = subject.name
    result["weekly_study_hours"] = session_hours([item for item in items if item.subject_id == subject.id])
    return result


@progress_bp.route("", methods=["GET"])
@jwt_required()
def get_progress():
    user_id = current_user_id()
    tasks = Task.query.filter_by(user_id=user_id).all()
    subjects = Subject.query.filter_by(user_id=user_id).order_by(Subject.name).all()
    items = ScheduleItem.query.filter_by(user_id=user_id).all()

    week_ago = datetime.now() - timedelta(days=7)
    completed_this_week = len([
        task for task in tasks
        if task.completed and task.completed_at and task.completed_at >= week_ago
    ])

    overall = task_stats(tasks)
    overall["completed_this_week"] = completed_this_week
    overall["weekly_study_hours"] = session_hours(items)
    overall["subjects_count"] = len(subjects)

    return jsonify({
        "overall": overall,
        "subjects": [subject_progress(subject, tasks, items) for subject in subjects]
    })


@progress_bp.route("/subjects/<int:subject_id>", methods=["GET"])
@jwt_required()
def get_subject_progress(subject_id):
    user_id = current_user_id()
    subject = Subject.query.filter_by(id=subject_id, user_id=user_id).first()

    if subject is None:
        return jsonify({"error": "Subject not found"}), 404

    tasks = Task.query.filter_by(user_id=user_id, subject_id=subject_id).all()
    items = ScheduleItem.query.filter_by(user_id=user_id, subject_id=subject_id).all()

    return jsonify(subject_progress(subject, tasks, items))
