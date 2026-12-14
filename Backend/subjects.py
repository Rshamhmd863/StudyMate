from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required
from models import db, Subject, save_progress
from utils import get_data, current_user_id, clean_text

subjects_bp = Blueprint("subjects", __name__, url_prefix="/subjects")


def find_subject(subject_id):
    return Subject.query.filter_by(id=subject_id, user_id=current_user_id()).first()


@subjects_bp.route("", methods=["POST"])
@jwt_required()
def add_subject():
    data = get_data()
    if data is None:
        return jsonify({"error": "No data provided"}), 400

    try:
        name = clean_text(data.get("name"))
        subject_code = clean_text(data.get("subject_code"))
        instructor_name = clean_text(data.get("instructor_name"))
        color = clean_text(data.get("color"))
    except ValueError:
        return jsonify({"error": "Subject fields must be text"}), 400

    if not name:
        return jsonify({"error": "Name is required"}), 400

    if len(name) > 100:
        return jsonify({"error": "Name is too long"}), 400

    new_subject = Subject(
        user_id=current_user_id(),
        name=name,
        subject_code=subject_code,
        instructor_name=instructor_name,
        color=color
    )

    db.session.add(new_subject)
    db.session.commit()

    return jsonify({
        "message": "Subject added successfully",
        "subject": new_subject.to_dict()
    }), 201


@subjects_bp.route("", methods=["GET"])
@jwt_required()
def get_subjects():
    subjects = Subject.query.filter_by(user_id=current_user_id()).order_by(Subject.name).all()
    return jsonify([subject.to_dict() for subject in subjects])


@subjects_bp.route("/<int:subject_id>", methods=["GET"])
@jwt_required()
def get_subject(subject_id):
    subject = find_subject(subject_id)

    if subject is None:
        return jsonify({"error": "Subject not found"}), 404

    return jsonify(subject.to_dict())


@subjects_bp.route("/<int:subject_id>", methods=["PUT"])
@jwt_required()
def update_subject(subject_id):
    subject = find_subject(subject_id)

    if subject is None:
        return jsonify({"error": "Subject not found"}), 404

    data = get_data()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    try:
        if "name" in data:
            name = clean_text(data["name"])
            if not name:
                return jsonify({"error": "Name cannot be empty"}), 400
            if len(name) > 100:
                return jsonify({"error": "Name is too long"}), 400
            subject.name = name

        for field in ["subject_code", "instructor_name", "color"]:
            if field in data:
                setattr(subject, field, clean_text(data[field]))
    except ValueError:
        return jsonify({"error": "Subject fields must be text"}), 400

    db.session.commit()

    return jsonify({
        "message": "Subject updated successfully",
        "subject": subject.to_dict()
    })


@subjects_bp.route("/<int:subject_id>", methods=["DELETE"])
@jwt_required()
def delete_subject(subject_id):
    subject = find_subject(subject_id)

    if subject is None:
        return jsonify({"error": "Subject not found"}), 404

    db.session.delete(subject)
    db.session.commit()
    save_progress(current_user_id())   # مهام المادة اتحذفت معاها

    return jsonify({"message": "Subject deleted successfully"})
