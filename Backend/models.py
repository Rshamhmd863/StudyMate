"""
StudyMate - Database Models
كل Class هنا = جدول من جداول الـ ERD بنفس الاسم ونفس الأعمدة.
db.Column("اسم_العمود_في_الداتا_بيز", ...) معناها إن الاسم في الكود ممكن يفرق
عن الاسم في الجدول، عشان الـ routes القديمة تفضل شغالة من غير تعديل.
"""
from datetime import datetime
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import event
from sqlalchemy.engine import Engine
from sqlalchemy.ext.hybrid import hybrid_property
from werkzeug.security import generate_password_hash, check_password_hash

db = SQLAlchemy()


# تفعيل الـ Foreign Keys في SQLite (عشان الحذف المتسلسل يشتغل)
@event.listens_for(Engine, "connect")
def enable_foreign_keys(dbapi_connection, connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys = ON")
    cursor.close()


# ===================== 1) User =====================
class User(db.Model):
    __tablename__ = "User"

    id = db.Column("user_id", db.Integer, primary_key=True)
    name = db.Column("full_name", db.String(100), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="student")
    created_at = db.Column(db.DateTime, default=datetime.now)

    subjects = db.relationship("Subject", backref="user", cascade="all, delete-orphan")
    tasks = db.relationship("Task", backref="user", cascade="all, delete-orphan")
    schedule_items = db.relationship("ScheduleItem", backref="user", cascade="all, delete-orphan")
    study_sessions = db.relationship("StudySession", backref="user", cascade="all, delete-orphan")
    reminders = db.relationship("Reminder", backref="user", cascade="all, delete-orphan")
    progress = db.relationship("Progress", backref="user", uselist=False, cascade="all, delete-orphan")

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }


# ===================== 2) Subject =====================
class Subject(db.Model):
    __tablename__ = "Subject"

    id = db.Column("subject_id", db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("User.user_id"), nullable=False)
    name = db.Column("subject_name", db.String(100), nullable=False)
    subject_code = db.Column(db.String(20))
    instructor_name = db.Column(db.String(100))
    color = db.Column(db.String(20))
    created_at = db.Column(db.DateTime, default=datetime.now)

    tasks = db.relationship("Task", backref="subject", cascade="all, delete-orphan")
    schedule_items = db.relationship("ScheduleItem", backref="subject", cascade="all, delete-orphan")
    study_sessions = db.relationship("StudySession", backref="subject", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "subject_code": self.subject_code,
            "instructor_name": self.instructor_name,
            "color": self.color,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }


# ===================== 3) Task =====================
class Task(db.Model):
    __tablename__ = "Task"

    id = db.Column("task_id", db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("User.user_id"), nullable=False)
    subject_id = db.Column(db.Integer, db.ForeignKey("Subject.subject_id"), nullable=False)
    title = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text)
    task_type = db.Column(db.String(30))
    priority = db.Column(db.String(10), default="medium")
    due_date = db.Column(db.DateTime)
    status = db.Column(db.String(20), nullable=False, default="Pending")
    created_at = db.Column(db.DateTime, default=datetime.now)
    completed_at = db.Column(db.DateTime)

    reminders = db.relationship("Reminder", backref="task", cascade="all, delete-orphan")
    study_sessions = db.relationship("StudySession", backref="task")

    # completed مش عمود في الـ ERD، هي بتتحسب من status
    @hybrid_property
    def completed(self):
        return self.status == "Completed"

    @completed.setter
    def completed(self, value):
        self.status = "Completed" if value else "Pending"

    @completed.expression
    def completed(cls):
        return cls.status == "Completed"

    def to_dict(self):
        return {
            "id": self.id,
            "subject_id": self.subject_id,
            "title": self.title,
            "description": self.description,
            "task_type": self.task_type,
            "due_date": self.due_date.isoformat() if self.due_date else None,
            "priority": self.priority,
            "status": self.status,
            "completed": self.completed,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }


# ===================== 4) Schedule =====================
class ScheduleItem(db.Model):
    __tablename__ = "Schedule"

    id = db.Column("schedule_id", db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("User.user_id"), nullable=False)
    subject_id = db.Column(db.Integer, db.ForeignKey("Subject.subject_id"), nullable=False)
    note = db.Column("title", db.String(200), nullable=False, default="")
    day = db.Column("day_of_week", db.String(10), nullable=False)
    start_time = db.Column(db.Time, nullable=False)
    end_time = db.Column(db.Time, nullable=False)
    location = db.Column(db.String(100))
    start_date = db.Column(db.Date)
    end_date = db.Column(db.Date)
    created_at = db.Column(db.DateTime, default=datetime.now)

    reminders = db.relationship("Reminder", backref="schedule", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "subject_id": self.subject_id,
            "subject_name": self.subject.name if self.subject else None,
            "day": self.day,
            "start_time": self.start_time.strftime("%H:%M"),
            "end_time": self.end_time.strftime("%H:%M"),
            "note": self.note,
            "location": self.location
        }


# ===================== 5) StudySession =====================
class StudySession(db.Model):
    __tablename__ = "StudySession"

    id = db.Column("session_id", db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("User.user_id"), nullable=False)
    subject_id = db.Column(db.Integer, db.ForeignKey("Subject.subject_id"), nullable=False)
    task_id = db.Column(db.Integer, db.ForeignKey("Task.task_id", ondelete="SET NULL"))  # nullable
    start_time = db.Column(db.DateTime, nullable=False)
    end_time = db.Column(db.DateTime, nullable=False)
    duration_minutes = db.Column(db.Integer)
    notes = db.Column(db.Text)

    def to_dict(self):
        return {
            "id": self.id,
            "subject_id": self.subject_id,
            "task_id": self.task_id,
            "start_time": self.start_time.isoformat(),
            "end_time": self.end_time.isoformat(),
            "duration_minutes": self.duration_minutes,
            "notes": self.notes
        }


# ===================== 6) Reminder =====================
class Reminder(db.Model):
    __tablename__ = "Reminder"

    id = db.Column("reminder_id", db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("User.user_id"), nullable=False)
    task_id = db.Column(db.Integer, db.ForeignKey("Task.task_id"))              # nullable
    schedule_id = db.Column(db.Integer, db.ForeignKey("Schedule.schedule_id"))  # nullable
    title = db.Column(db.String(150))
    message = db.Column(db.Text, nullable=False)
    remind_at = db.Column("reminder_time", db.DateTime, nullable=False)
    is_done = db.Column("is_sent", db.Boolean, nullable=False, default=False)
    created_at = db.Column(db.DateTime, default=datetime.now)

    def to_dict(self):
        return {
            "id": self.id,
            "task_id": self.task_id,
            "schedule_id": self.schedule_id,
            "title": self.title,
            "message": self.message,
            "remind_at": self.remind_at.isoformat(),
            "is_done": self.is_done,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }


# ===================== 7) Progress =====================
class Progress(db.Model):
    __tablename__ = "Progress"

    id = db.Column("progress_id", db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("User.user_id"), unique=True, nullable=False)
    completed_tasks = db.Column(db.Integer, nullable=False, default=0)
    total_tasks = db.Column(db.Integer, nullable=False, default=0)
    completion_percentage = db.Column(db.Numeric(5, 2), nullable=False, default=0)
    updated_at = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now)


def save_progress(user_id):
    """تحسب completed / total x 100 وتحفظها في جدول Progress (Sequence 5.13)"""
    total = Task.query.filter_by(user_id=user_id).count()
    done = Task.query.filter_by(user_id=user_id, status="Completed").count()

    progress = Progress.query.filter_by(user_id=user_id).first()
    if progress is None:
        progress = Progress(user_id=user_id)
        db.session.add(progress)

    progress.total_tasks = total
    progress.completed_tasks = done
    progress.completion_percentage = round(done * 100 / total, 2) if total else 0
    progress.updated_at = datetime.now()
    db.session.commit()
