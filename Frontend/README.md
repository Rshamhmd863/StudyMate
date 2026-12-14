# StudyMate - Frontend (Member 3)

The user interface for StudyMate: login, dashboard, subjects, tasks, study
schedule, progress and reminders, plus the admin screens.

Plain HTML, CSS and JavaScript - no build step, no framework, no npm install.
Every screen is one HTML file plus one small script, so it is easy to read and
to explain.

---

## 1. How to run it

### A. With the real backend (recommended)

```bash
# 1. the backend from the team zip
cd StudyMate_Backend
python -m venv venv
venv\Scripts\activate          # Windows      (macOS/Linux: source venv/bin/activate)
pip install -r requirements.txt

# 2. delete the old database file that came inside the zip (see note 5.1)
del instance\studymate.db      # macOS/Linux: rm instance/studymate.db

python app.py                  # runs on http://127.0.0.1:5000
```

```bash
# 3. create a student with demo data (optional, but the screens look empty without it)
python scripts/seed_demo_data.py
#    -> sara@studymate.app / studymate123
```

```bash
# 4. serve this folder and open it
cd studymate-frontend
python -m http.server 8000
# open http://localhost:8000
```

The backend address is set in **`js/config.js`** (`API_BASE_URL`). Change that
one line if Member 2 runs the server somewhere else.

### B. Without the backend (demo mode)

Open `index.html` and press **"Open the demo with sample data"**. Every screen
opens with a realistic sample student (Sara Ahmed), and adding / editing /
deleting works in the browser. Nothing is sent to a server; the data lives in
the browser's localStorage. This is the fallback for a laptop where Python or
the backend is not available.

The badge in the top right always says which mode you are in: **Live API** or
**Sample data**.

---

## 2. Screens and the endpoints they call

| # | Screen | File | Backend calls |
|---|---|---|---|
| 1 | Login / register | `index.html` | `POST /auth/login`, `POST /auth/register` |
| 2 | Dashboard | `dashboard.html` | `GET /progress`, `GET /schedule/today`, `GET /tasks?completed=false`, `GET /reminders?status=upcoming`, `PATCH /tasks/{id}/complete` |
| 3 | Subjects | `subjects.html` | `GET /subjects`, `POST /subjects`, `PUT /subjects/{id}`, `DELETE /subjects/{id}`, `GET /progress` |
| 4 | Tasks | `tasks.html` | `GET /tasks` (subject / completed / priority / overdue), `POST /tasks`, `PUT /tasks/{id}`, `PATCH /tasks/{id}/complete`, `DELETE /tasks/{id}`, `GET /subjects` |
| 5 | Study schedule | `schedule.html` | `GET /schedule/week`, `POST /schedule`, `PUT /schedule/{id}`, `DELETE /schedule/{id}`, `GET /subjects` |
| 6 | Progress | `progress.html` | `GET /progress` |
| 7 | Reminders | `reminders.html` | `GET /reminders?status=upcoming\|due\|done`, `GET /tasks`, `POST /reminders`, `PATCH /reminders/{id}/done`, `DELETE /reminders/{id}` |
| 8 | Admin login | `admin/login.html` | `POST /admin/login` |
| 9 | Admin - users | `admin/users.html` | `GET /admin/users`, `PUT /admin/users/{id}`, `DELETE /admin/users/{id}` |
| 10 | Admin - subjects | `admin/subjects.html` | `GET/POST /admin/subjects`, `PUT/DELETE /admin/subjects/{id}`, `GET /admin/users` |
| 11 | Admin - reports | `admin/reports.html` | `GET /admin/reports?period=` |

Every screen in the table is in the screenshots folder (`screenshots/`).

### Where each screen comes from in the diagrams

| Screen | Sequence diagram |
|---|---|
| Login | 02 Student login |
| Subjects | 03 view, 04 add, 05 update, 06 delete |
| Tasks | 07 view, 08 add, 09 update, 11 delete, 12 mark completed |
| Study schedule | 13 view, 14 create session |
| Reminders | 15 create reminder |
| Progress | 16 calculate and update progress |
| Admin login | 17 |
| Admin users | 18 |
| Admin subjects | 19 |
| Admin reports | 20 |

The flows in the diagrams are followed literally: a failed login shows
"Invalid email or password" and stays on the form, an empty task list shows an
empty-state message, an overlapping study session shows the 409 error together
with the session it clashes with, and a finished task refreshes the progress bar.

---

## 3. What is real and what is sample data

**Real calls to Member 2's backend:** everything on screens 1-7. The request
bodies, field names, query parameters, date format (`2026-12-20T18:00`), the
`Authorization: Bearer <token>` header and the error messages all match
`routes/*.py` in the zip.

**Admin screens (8-11) are real too.** They need the admin API in
`routes/admin.py` of the connected backend. Default admin account (created
automatically on the first run): `admin@studymate.app` / `admin123`.
Demo mode (sample data) covers the student screens only; the admin screens
always need the backend.

**Not implemented anywhere (front end or back end):** actually sending a
notification when a reminder is due. The backend stores reminders and can list
the due ones (`GET /reminders/due`); the Notification Service in diagram 15 is
not built. The reminders screen shows what is due so the demo still makes sense.

---

## 4. Files

```
studymate-frontend/
  index.html              login + register
  dashboard.html          student dashboard
  subjects.html           subjects list
  tasks.html              task list + filters
  schedule.html           weekly study schedule
  progress.html           progress charts
  reminders.html          reminders list
  admin/
    login.html            admin login
    users.html            manage users
    subjects.html         manage subjects
    reports.html          reports
  css/style.css           all styling
  js/
    config.js             backend URL  <-- the only setting
    auth.js               token storage, login guard, logout
    api.js                every backend call in one place
    demo-data.js          sample student data + a fake API for demo mode
      ui.js                 formatting, toasts, modals, charts
    shell.js              sidebar + top bar shared by all pages
    pages/*.js            one script per screen
  scripts/seed_demo_data.py   fills the backend with demo data
  screenshots/            one screenshot per screen
```

Two things worth knowing if the professor asks:

* **`js/api.js`** is the only file that talks to the backend. Each screen calls
  `API.getTasks()`, `API.addTask(...)` and so on, and that file turns them into
  `fetch()` requests. Switching to demo mode is one line: the same functions are
  answered by `DemoAPI` in `js/demo-data.js`.
* **Charts are plain SVG and CSS** (`donut()` and `barChart()` in `js/ui.js`),
  so no chart library and no internet connection are needed.

---

## 5. Notes and open points for the team

### 5.1 Subjects and tasks follow the ERD
A subject has `name`, `subject_code`, `instructor_name` (no description), and
a task must belong to a subject. The database file inside the old zip is out of date:
`StudyMate_Backend/instance/studymate.db` contains only an old `subject` table
without `user_id`. Because `db.create_all()` never changes an existing table,
the server starts fine but `GET /subjects` fails with
`no such column: subject.user_id` (HTTP 500). Delete the file before the first
run; it is recreated correctly.

### 5.2 Admin API
The connected backend now has the admin endpoints for diagrams 17-20 and a
`role` column on `User` (`student` / `admin`). A deactivated student is stored
as role `inactive` and cannot log in (HTTP 403).

### 5.3 Smaller things
* A reminder created from the task form uses the backend's
  `remind_before_minutes` field. `PUT /tasks/{id}` does not accept that field,
  so editing a task does not change its reminder - reminders are edited on the
  reminders screen.
* `weekly_study_hours` comes straight from the backend and means "hours
  planned in the weekly schedule", not hours actually studied.
* The interface is in English, like the diagrams and the backend messages.
