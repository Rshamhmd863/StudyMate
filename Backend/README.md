# StudyMate Backend

Flask API for StudyMate: auth, subjects, tasks, schedule, progress and reminders.

## Database

The database is created automatically from `models.py` the first time you run `python app.py`.
It is saved in `instance/studymate.db` and its tables match the ERD:
User, Subject, Task, Schedule, StudySession, Reminder, Progress.

## Run

```
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Server runs on `http://127.0.0.1:5000`

## Auth

All endpoints except `/auth/register` and `/auth/login` need the token:

```
Authorization: Bearer <token>
```

| Method | Endpoint | Body |
|---|---|---|
| POST | /auth/register | name, email, password |
| POST | /auth/login | email, password |
| GET | /auth/me | |
| PUT | /auth/me | name, current_password, new_password |

## Subjects

| Method | Endpoint | Body |
|---|---|---|
| GET | /subjects | |
| POST | /subjects | name, subject_code, instructor_name, color |
| GET | /subjects/{id} | |
| PUT | /subjects/{id} | name, subject_code, instructor_name, color |
| DELETE | /subjects/{id} | |

## Tasks

| Method | Endpoint | Body / Query |
|---|---|---|
| GET | /tasks | ?subject_id= &completed=true/false &priority= &overdue=true |
| POST | /tasks | title, subject_id (required), description, task_type, due_date, priority (low/medium/high), remind_before_minutes |
| GET | /tasks/{id} | |
| PUT | /tasks/{id} | any of the fields above + completed |
| PATCH | /tasks/{id}/complete | toggles completed |
| DELETE | /tasks/{id} | |

Dates are like `2026-12-20T18:00`

## Schedule

| Method | Endpoint | Body / Query |
|---|---|---|
| GET | /schedule | ?day= &subject_id= |
| GET | /schedule/week | |
| GET | /schedule/today | |
| POST | /schedule | subject_id, day, start_time, end_time, note |
| GET | /schedule/{id} | |
| PUT | /schedule/{id} | any of the fields above |
| DELETE | /schedule/{id} | |

Days: saturday, sunday, monday, tuesday, wednesday, thursday, friday. Times are like `14:30`. Overlapping sessions return 409.

## Progress

| Method | Endpoint |
|---|---|
| GET | /progress |
| GET | /progress/subjects/{id} |

## Reminders

| Method | Endpoint | Body / Query |
|---|---|---|
| GET | /reminders | ?status=upcoming/due/done &task_id= |
| GET | /reminders/due | |
| POST | /reminders | message, remind_at, task_id |
| GET | /reminders/{id} | |
| PUT | /reminders/{id} | message, remind_at, task_id, is_done |
| PATCH | /reminders/{id}/done | |
| DELETE | /reminders/{id} | |

## Admin (role = admin)

Default admin, created automatically on the first run: `admin@studymate.app` / `admin123`

| Method | Endpoint | Body / Query |
|---|---|---|
| POST | /admin/login | email, password |
| GET | /admin/users | |
| PUT | /admin/users/{id} | name, email, status (active/inactive) |
| DELETE | /admin/users/{id} | |
| GET | /admin/subjects | |
| POST | /admin/subjects | name, owner_id |
| PUT | /admin/subjects/{id} | name, owner_id |
| DELETE | /admin/subjects/{id} | |
| GET | /admin/reports | ?period=30 |

A deactivated student has role `inactive` and gets 403 on login.
