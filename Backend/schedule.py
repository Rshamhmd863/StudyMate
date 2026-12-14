from datetime import datetime
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from models import db, ScheduleItem, Subject
from utils import get_data, current_user_id, clean_text, parse_time, DAYS

schedule_bp = Blueprint("schedule", __name__, url_prefix="/schedule")


def find_item(item_id):
    return ScheduleItem.query.filter_by(id=item_id, user_id=current_user_id()).first()


def sort_items(items):
    return sorted(items, key=lambda item: (DAYS.index(item.day), item.start_time))


def today_name():
    return datetime.now().strftime("%A").lower()


def has_conflict(day, start_time, end_time, ignore_id=None):
    items = ScheduleItem.query.filter_by(user_id=current_user_id(), day=day).all()
    for item in items:
        if item.id == ignore_id:
            continue
        if start_time < item.end_time and end_time > item.start_time:
            return item
    return None


def validate_item(day, start_time, end_time, subject_id, note):
    if not isinstance(day, str) or day.strip().lower() not in DAYS:
        return None, "day must be one of: " + ", ".join(DAYS)

    try:
        start = parse_time(start_time)
        end = parse_time(end_time)
    except (ValueError, TypeError):
        return None, "start_time and end_time must be like 14:30"

    if end <= start:
        return None, "end_time must be after start_time"

    if not isinstance(subject_id, int) or isinstance(subject_id, bool):
        return None, "subject_id is required"

    if Subject.query.filter_by(id=subject_id, user_id=current_user_id()).first() is None:
        return None, "Subject not found"

    try:
        note = clean_text(note) or ""
    except ValueError:
        return None, "note must be text"

    if len(note) > 200:
        return None, "note is too long"

    return {
        "day": day.strip().lower(),
        "start_time": start,
        "end_time": end,
        "subject_id": subject_id,
        "note": note
    }, None


@schedule_bp.route("", methods=["POST"])
@jwt_required()
def add_item():
    data = get_data()
    if data is None:
        return jsonify({"error": "No data provided"}), 400

    values, error = validate_item(
        data.get("day"),
        data.get("start_time"),
        data.get("end_time"),
        data.get("subject_id"),
        data.get("note")
    )
    if error:
        return jsonify({"error": error}), 404 if error == "Subject not found" else 400

    conflict = has_conflict(values["day"], values["start_time"], values["end_time"])
    if conflict:
        return jsonify({
            "error": "This time overlaps with another study session",
            "conflict_with": conflict.to_dict()
        }), 409

    item = ScheduleItem(user_id=current_user_id(), **values)
    db.session.add(item)
    db.session.commit()

    return jsonify({
        "message": "Study session added successfully",
        "item": item.to_dict()
    }), 201


@schedule_bp.route("", methods=["GET"])
@jwt_required()
def get_schedule():
    query = ScheduleItem.query.filter_by(user_id=current_user_id())

    day = request.args.get("day")
    if day is not None:
        if day.lower() not in DAYS:
            return jsonify({"error": "day must be one of: " + ", ".join(DAYS)}), 400
        query = query.filter_by(day=day.lower())

    subject_id = request.args.get("subject_id", type=int)
    if subject_id is not None:
        query = query.filter_by(subject_id=subject_id)

    return jsonify([item.to_dict() for item in sort_items(query.all())])


@schedule_bp.route("/week", methods=["GET"])
@jwt_required()
def get_week():
    items = sort_items(ScheduleItem.query.filter_by(user_id=current_user_id()).all())
    week = {day: [] for day in DAYS}
    for item in items:
        week[item.day].append(item.to_dict())
    return jsonify(week)


@schedule_bp.route("/today", methods=["GET"])
@jwt_required()
def get_today():
    day = today_name()
    items = ScheduleItem.query.filter_by(user_id=current_user_id(), day=day).all()
    return jsonify({
        "day": day,
        "items": [item.to_dict() for item in sort_items(items)]
    })


@schedule_bp.route("/<int:item_id>", methods=["GET"])
@jwt_required()
def get_item(item_id):
    item = find_item(item_id)

    if item is None:
        return jsonify({"error": "Study session not found"}), 404

    return jsonify(item.to_dict())


@schedule_bp.route("/<int:item_id>", methods=["PUT"])
@jwt_required()
def update_item(item_id):
    item = find_item(item_id)

    if item is None:
        return jsonify({"error": "Study session not found"}), 404

    data = get_data()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    values, error = validate_item(
        data.get("day", item.day),
        data.get("start_time", item.start_time.strftime("%H:%M")),
        data.get("end_time", item.end_time.strftime("%H:%M")),
        data.get("subject_id", item.subject_id),
        data.get("note", item.note)
    )
    if error:
        return jsonify({"error": error}), 404 if error == "Subject not found" else 400

    conflict = has_conflict(values["day"], values["start_time"], values["end_time"], ignore_id=item.id)
    if conflict:
        return jsonify({
            "error": "This time overlaps with another study session",
            "conflict_with": conflict.to_dict()
        }), 409

    for key, value in values.items():
        setattr(item, key, value)

    db.session.commit()

    return jsonify({
        "message": "Study session updated successfully",
        "item": item.to_dict()
    })


@schedule_bp.route("/<int:item_id>", methods=["DELETE"])
@jwt_required()
def delete_item(item_id):
    item = find_item(item_id)

    if item is None:
        return jsonify({"error": "Study session not found"}), 404

    db.session.delete(item)
    db.session.commit()

    return jsonify({"message": "Study session deleted successfully"})
