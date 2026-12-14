"""Fill the StudyMate backend with demo data for the screenshots / the demo.

Run the backend first (python app.py), then:

    python scripts/seed_demo_data.py

It creates one student account and a set of subjects, tasks, study sessions
and reminders, all through the normal API. If the account already has tasks
nothing is duplicated.

Account:  sara@studymate.app  /  studymate123
"""
import json
import urllib.request
import urllib.error
from datetime import datetime, timedelta

BASE = "http://127.0.0.1:5000"
EMAIL = "sara@studymate.app"
PASSWORD = "studymate123"
NAME = "Sara Ahmed"


def call(method, path, body=None, token=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(req) as res:
            return res.status, json.loads(res.read().decode() or "null")
    except urllib.error.HTTPError as err:
        return err.code, json.loads(err.read().decode() or "null")


def at(days, hour, minute=0):
    d = datetime.now() + timedelta(days=days)
    return d.replace(hour=hour, minute=minute, second=0, microsecond=0).strftime("%Y-%m-%dT%H:%M")


def main():
    status, body = call("POST", "/auth/register", {"name": NAME, "email": EMAIL, "password": PASSWORD})
    if status == 409:
        status, body = call("POST", "/auth/login", {"email": EMAIL, "password": PASSWORD})
    if status not in (200, 201):
        raise SystemExit("Could not sign in: %s %s" % (status, body))

    token = body["token"]
    print("Signed in as", body["user"]["name"])

    _, existing = call("GET", "/tasks", token=token)
    if existing:
        print("This account already has %d tasks - nothing to do." % len(existing))
        return

    subjects = {}
    for name, code, instructor in [
        ("Database Systems", "CS301", "Dr. Hany"),
        ("Software Engineering", "SE201", "Dr. Safaa"),
        ("Operating Systems", "CS305", "Dr. Mona"),
        ("Linear Algebra", "MA202", "Dr. Tarek"),
    ]:
        status, res = call("POST", "/subjects",
                           {"name": name, "subject_code": code, "instructor_name": instructor}, token=token)
        subjects[name] = res["subject"]["id"]
        print("  subject:", name)

    tasks = [
        ("ERD for the library system", "Draw entities, keys and relations, then export to PNG.", "Database Systems", at(-1, 18), "high", False, 60),
        ("Study chapter 4 - normalization", "1NF to 3NF with the worked examples.", "Database Systems", at(0, 20), "medium", False, 30),
        ("SRS document draft", "Sections 1-3: scope, stakeholders, functional requirements.", "Software Engineering", at(2, 17), "high", False, 1440),
        ("Review the UML class diagram", "Check multiplicities with the team.", "Software Engineering", at(3, 13), "medium", False, None),
        ("Problem set 5 - page replacement", "FIFO, LRU and Optimal with the given reference string.", "Operating Systems", at(5, 23), "low", False, None),
        ("Quiz 2 preparation", "Chapters 3-5, focus on scheduling algorithms.", "Operating Systems", at(1, 19), "high", False, 120),
        ("Matrix exercises 3.1 - 3.4", "Determinants and inverses.", "Linear Algebra", at(6, 21), "low", False, None),
        ("Install PostgreSQL", "Local server plus pgAdmin.", "Database Systems", at(-4, 12), "medium", True, None),
        ("Team meeting notes", "Summarise sprint 1 decisions.", "Software Engineering", at(-2, 16), "low", True, None),
        ("Read chapter 3 - processes", "PCB, context switching, threads.", "Operating Systems", at(-3, 22), "medium", True, None),
        ("Matrix basics worksheet", "Multiplication and transpose practice.", "Linear Algebra", at(-5, 20), "low", True, None),
    ]

    for title, desc, subject, due, priority, completed, remind in tasks:
        payload = {
            "title": title,
            "description": desc,
            "subject_id": subjects[subject],
            "due_date": due,
            "priority": priority,
        }
        if remind is not None and not completed:
            payload["remind_before_minutes"] = remind
        status, res = call("POST", "/tasks", payload, token=token)
        if status != 201:
            print("  ! task failed:", title, status, res)
            continue
        if completed:
            call("PATCH", "/tasks/%d/complete" % res["task"]["id"], token=token)
        print("  task:", title)

    sessions = [
        ("Database Systems", "saturday", "10:00", "11:30", "Lecture + SQL lab"),
        ("Operating Systems", "saturday", "14:00", "15:00", "Tutorial"),
        ("Software Engineering", "sunday", "09:00", "10:30", "Requirements workshop"),
        ("Database Systems", "monday", "11:00", "12:00", "Revision before quiz"),
        ("Operating Systems", "tuesday", "13:00", "14:30", "Problem solving"),
        ("Linear Algebra", "wednesday", "10:00", "11:30", ""),
        ("Software Engineering", "thursday", "15:00", "16:00", "Project meeting"),
        ("Database Systems", "friday", "12:00", "13:00", "Practice SQL joins"),
    ]
    for subject, day, start, end, note in sessions:
        status, res = call("POST", "/schedule", {
            "subject_id": subjects[subject], "day": day,
            "start_time": start, "end_time": end, "note": note
        }, token=token)
        print("  session:", day, subject, "" if status == 201 else res)

    print("Done. Log in with %s / %s" % (EMAIL, PASSWORD))


if __name__ == "__main__":
    main()
