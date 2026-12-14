/* Demo mode: sample data for StudyMate.
   It answers the same calls as the Flask API (see js/api.js) so every screen
   works without the backend running. Changes are kept in localStorage, so a
   demo can add / edit / delete and the data stays put between page loads.
   This file is ONLY used in demo mode - it never touches the real backend. */

const DEMO_KEY = 'studymate.demo.db.v1';
const DEMO_LOGIN = { email: 'demo@studymate.app', password: 'studymate123' };

function isoAt(dayOffset, hour, minute) {
  var d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function demoSeed() {
  return {
    user: { id: 1, name: 'Sara Ahmed', email: DEMO_LOGIN.email, created_at: isoAt(-40, 9, 0) },
    subjects: [
      { id: 1, name: 'Database Systems', subject_code: 'CS301', instructor_name: 'Dr. Hany', created_at: isoAt(-38, 10, 0) },
      { id: 2, name: 'Software Engineering', subject_code: 'SE201', instructor_name: 'Dr. Safaa', created_at: isoAt(-38, 10, 5) },
      { id: 3, name: 'Operating Systems', subject_code: 'CS305', instructor_name: 'Dr. Mona', created_at: isoAt(-37, 11, 0) },
      { id: 4, name: 'Linear Algebra', subject_code: 'MA202', instructor_name: 'Dr. Tarek', created_at: isoAt(-30, 12, 0) }
    ],
    tasks: [
      { id: 1, subject_id: 1, title: 'ERD for the library system', description: 'Draw entities, keys and relations, then export to PNG.', due_date: isoAt(-1, 18, 0), priority: 'high', completed: false, completed_at: null, created_at: isoAt(-6, 9, 0) },
      { id: 2, subject_id: 1, title: 'Study chapter 4 - normalization', description: '1NF to 3NF with the worked examples.', due_date: isoAt(0, 20, 0), priority: 'medium', completed: false, completed_at: null, created_at: isoAt(-4, 9, 0) },
      { id: 3, subject_id: 2, title: 'SRS document draft', description: 'Sections 1-3: scope, stakeholders, functional requirements.', due_date: isoAt(2, 17, 0), priority: 'high', completed: false, completed_at: null, created_at: isoAt(-5, 10, 0) },
      { id: 4, subject_id: 2, title: 'Review the UML class diagram', description: 'Check multiplicities with the team.', due_date: isoAt(3, 13, 0), priority: 'medium', completed: false, completed_at: null, created_at: isoAt(-3, 10, 0) },
      { id: 5, subject_id: 3, title: 'Problem set 5 - page replacement', description: 'FIFO, LRU and Optimal with the given reference string.', due_date: isoAt(5, 23, 0), priority: 'low', completed: false, completed_at: null, created_at: isoAt(-2, 8, 0) },
      { id: 6, subject_id: 3, title: 'Quiz 2 preparation', description: 'Chapters 3-5, focus on scheduling algorithms.', due_date: isoAt(1, 19, 0), priority: 'high', completed: false, completed_at: null, created_at: isoAt(-2, 8, 5) },
      { id: 7, subject_id: 4, title: 'Matrix exercises 3.1 - 3.4', description: 'Determinants and inverses.', due_date: isoAt(6, 21, 0), priority: 'low', completed: false, completed_at: null, created_at: isoAt(-1, 8, 0) },
      { id: 8, subject_id: 1, title: 'Install PostgreSQL', description: 'Local server plus pgAdmin.', due_date: isoAt(-4, 12, 0), priority: 'medium', completed: true, completed_at: isoAt(-4, 11, 30), created_at: isoAt(-9, 9, 0) },
      { id: 9, subject_id: 2, title: 'Team meeting notes', description: 'Summarise sprint 1 decisions.', due_date: isoAt(-2, 16, 0), priority: 'low', completed: true, completed_at: isoAt(-2, 15, 0), created_at: isoAt(-8, 9, 0) },
      { id: 10, subject_id: 3, title: 'Read chapter 3 - processes', description: 'PCB, context switching, threads.', due_date: isoAt(-3, 22, 0), priority: 'medium', completed: true, completed_at: isoAt(-3, 21, 0), created_at: isoAt(-7, 9, 0) },
      { id: 11, subject_id: 4, title: 'Matrix basics worksheet', description: 'Multiplication and transpose practice.', due_date: isoAt(-5, 20, 0), priority: 'low', completed: true, completed_at: isoAt(-5, 19, 0), created_at: isoAt(-10, 9, 0) }
    ],
    schedule: [
      { id: 1, subject_id: 1, day: 'saturday', start_time: '10:00', end_time: '11:30', note: 'Lecture + SQL lab' },
      { id: 2, subject_id: 3, day: 'saturday', start_time: '14:00', end_time: '15:00', note: 'Tutorial' },
      { id: 3, subject_id: 2, day: 'sunday', start_time: '09:00', end_time: '10:30', note: 'Requirements workshop' },
      { id: 4, subject_id: 1, day: 'monday', start_time: '11:00', end_time: '12:00', note: 'Revision before quiz' },
      { id: 5, subject_id: 3, day: 'tuesday', start_time: '13:00', end_time: '14:30', note: 'Problem solving' },
      { id: 6, subject_id: 4, day: 'wednesday', start_time: '10:00', end_time: '11:30', note: '' },
      { id: 7, subject_id: 2, day: 'thursday', start_time: '15:00', end_time: '16:00', note: 'Project meeting' },
      { id: 8, subject_id: 1, day: 'friday', start_time: '12:00', end_time: '13:00', note: 'Practice SQL joins' }
    ],
    reminders: [
      { id: 1, task_id: 1, message: 'Reminder: ERD for the library system', remind_at: isoAt(-1, 17, 0), is_done: false, created_at: isoAt(-6, 9, 1) },
      { id: 2, task_id: 6, message: 'Quiz 2 starts in one hour', remind_at: isoAt(1, 18, 0), is_done: false, created_at: isoAt(-2, 8, 6) },
      { id: 3, task_id: 3, message: 'Reminder: SRS document draft', remind_at: isoAt(2, 16, 0), is_done: false, created_at: isoAt(-5, 10, 1) },
      { id: 4, task_id: 8, message: 'Reminder: Install PostgreSQL', remind_at: isoAt(-4, 11, 0), is_done: true, created_at: isoAt(-9, 9, 1) }
    ]
  };
}

const DemoDB = {
  data: null,
  load: function () {
    if (!this.data) {
      var raw = localStorage.getItem(DEMO_KEY);
      if (raw) {
        try { this.data = JSON.parse(raw); } catch (e) { this.data = null; }
      }
      if (!this.data) { this.data = demoSeed(); this.save(); }
    }
    return this.data;
  },
  save: function () { localStorage.setItem(DEMO_KEY, JSON.stringify(this.data)); },
  reset: function () { localStorage.removeItem(DEMO_KEY); this.data = null; this.load(); }
};

function demoFail(status, message, extra) {
  var err = new Error(message);
  err.status = status;
  err.data = Object.assign({ error: message }, extra || {});
  return err;
}

function nextId(list) {
  return list.reduce(function (max, item) { return Math.max(max, item.id); }, 0) + 1;
}

function demoTaskStats(tasks) {
  var total = tasks.length;
  var completed = tasks.filter(function (t) { return t.completed; }).length;
  var now = Date.now();
  var overdue = tasks.filter(function (t) {
    return !t.completed && t.due_date && new Date(t.due_date).getTime() < now;
  }).length;
  return {
    total_tasks: total,
    completed_tasks: completed,
    pending_tasks: total - completed,
    overdue_tasks: overdue,
    percentage: total ? Math.round((completed * 100 / total) * 10) / 10 : 0
  };
}

function demoSessionHours(items) {
  var minutes = 0;
  items.forEach(function (item) {
    var s = item.start_time.split(':'), e = item.end_time.split(':');
    minutes += (parseInt(e[0], 10) * 60 + parseInt(e[1], 10)) - (parseInt(s[0], 10) * 60 + parseInt(s[1], 10));
  });
  return Math.round((minutes / 60) * 100) / 100;
}

const DAYS = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

const DemoAPI = {
  handle: async function (method, path, body) {
    var db = DemoDB.load();
    var split = path.split('?');
    var p = split[0];
    var q = new URLSearchParams(split[1] || '');
    var m, id, list, item;

    /* ---------- auth ---------- */
    if (method === 'POST' && p === '/auth/login') {
      body = body || {};
      if (String(body.email || '').toLowerCase() !== DEMO_LOGIN.email || body.password !== DEMO_LOGIN.password) {
        throw demoFail(401, 'Invalid email or password');
      }
      return { message: 'Logged in successfully', token: 'demo-token', user: db.user };
    }
    if (method === 'POST' && p === '/auth/register') {
      body = body || {};
      if (!body.name || !body.email || !body.password) throw demoFail(400, 'Name, email and password are required');
      if (String(body.password).length < 6) throw demoFail(400, 'Password must be at least 6 characters');
      db.user.name = body.name;
      db.user.email = String(body.email).toLowerCase();
      DemoDB.save();
      return { message: 'Account created successfully', token: 'demo-token', user: db.user };
    }
    if (method === 'GET' && p === '/auth/me') return db.user;

    /* ---------- subjects ---------- */
    if (method === 'GET' && p === '/subjects') {
      return db.subjects.slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
    }
    if (method === 'POST' && p === '/subjects') {
      body = body || {};
      if (!body.name || !String(body.name).trim()) throw demoFail(400, 'Name is required');
      var subject = {
        id: nextId(db.subjects),
        name: String(body.name).trim(),
        subject_code: String(body.subject_code || '').trim(),
        instructor_name: String(body.instructor_name || '').trim(),
        created_at: new Date().toISOString()
      };
      db.subjects.push(subject);
      DemoDB.save();
      return { message: 'Subject added successfully', subject: subject };
    }
    m = p.match(/^\/subjects\/(\d+)$/);
    if (m) {
      id = Number(m[1]);
      item = db.subjects.find(function (s) { return s.id === id; });
      if (!item) throw demoFail(404, 'Subject not found');
      if (method === 'GET') return item;
      if (method === 'PUT') {
        body = body || {};
        if ('name' in body) {
          if (!String(body.name).trim()) throw demoFail(400, 'Name cannot be empty');
          item.name = String(body.name).trim();
        }
        if ('subject_code' in body) item.subject_code = String(body.subject_code || '').trim();
        if ('instructor_name' in body) item.instructor_name = String(body.instructor_name || '').trim();
        DemoDB.save();
        return { message: 'Subject updated successfully', subject: item };
      }
      if (method === 'DELETE') {
        db.subjects = db.subjects.filter(function (s) { return s.id !== id; });
        db.tasks = db.tasks.filter(function (t) { return t.subject_id !== id; });
        db.schedule = db.schedule.filter(function (s) { return s.subject_id !== id; });
        DemoDB.save();
        return { message: 'Subject deleted successfully' };
      }
    }

    /* ---------- tasks ---------- */
    if (method === 'GET' && p === '/tasks') {
      list = db.tasks.slice();
      if (q.get('subject_id')) list = list.filter(function (t) { return t.subject_id === Number(q.get('subject_id')); });
      if (q.get('completed') !== null) {
        var wantDone = q.get('completed') === 'true';
        list = list.filter(function (t) { return !!t.completed === wantDone; });
      }
      if (q.get('priority')) list = list.filter(function (t) { return t.priority === q.get('priority'); });
      if (q.get('overdue') === 'true') {
        list = list.filter(function (t) { return !t.completed && t.due_date && new Date(t.due_date).getTime() < Date.now(); });
      }
      return list.sort(function (a, b) {
        if (!!a.completed !== !!b.completed) return a.completed ? 1 : -1;
        if (!a.due_date && b.due_date) return 1;
        if (a.due_date && !b.due_date) return -1;
        if (a.due_date && b.due_date && a.due_date !== b.due_date) return a.due_date < b.due_date ? -1 : 1;
        return a.id - b.id;
      });
    }
    if (method === 'POST' && p === '/tasks') {
      body = body || {};
      if (!body.title || !String(body.title).trim()) throw demoFail(400, 'Title is required');
      if (!body.subject_id) throw demoFail(400, 'subject_id is required');
      if (!db.subjects.some(function (s) { return s.id === Number(body.subject_id); })) {
        throw demoFail(404, 'Subject not found');
      }
      var task = {
        id: nextId(db.tasks),
        subject_id: body.subject_id ? Number(body.subject_id) : null,
        title: String(body.title).trim(),
        description: String(body.description || '').trim(),
        due_date: body.due_date || null,
        priority: body.priority || 'medium',
        completed: false,
        completed_at: null,
        created_at: new Date().toISOString()
      };
      db.tasks.push(task);
      if (body.remind_before_minutes !== undefined && body.remind_before_minutes !== null && task.due_date) {
        var at = new Date(new Date(task.due_date).getTime() - Number(body.remind_before_minutes) * 60000);
        db.reminders.push({
          id: nextId(db.reminders), task_id: task.id, message: 'Reminder: ' + task.title,
          remind_at: at.toISOString(), is_done: false, created_at: new Date().toISOString()
        });
      }
      DemoDB.save();
      return { message: 'Task added successfully', task: task };
    }
    m = p.match(/^\/tasks\/(\d+)$/);
    if (m) {
      id = Number(m[1]);
      item = db.tasks.find(function (t) { return t.id === id; });
      if (!item) throw demoFail(404, 'Task not found');
      if (method === 'GET') return item;
      if (method === 'PUT') {
        body = body || {};
        if ('title' in body) {
          if (!String(body.title).trim()) throw demoFail(400, 'Title cannot be empty');
          item.title = String(body.title).trim();
        }
        if ('description' in body) item.description = String(body.description || '').trim();
        if ('subject_id' in body) item.subject_id = body.subject_id ? Number(body.subject_id) : null;
        if ('due_date' in body) item.due_date = body.due_date || null;
        if ('priority' in body) item.priority = body.priority;
        if ('completed' in body) demoSetCompleted(item, !!body.completed, db);
        DemoDB.save();
        return { message: 'Task updated successfully', task: item };
      }
      if (method === 'DELETE') {
        db.tasks = db.tasks.filter(function (t) { return t.id !== id; });
        db.reminders = db.reminders.filter(function (r) { return r.task_id !== id; });
        DemoDB.save();
        return { message: 'Task deleted successfully' };
      }
    }
    m = p.match(/^\/tasks\/(\d+)\/complete$/);
    if (m && method === 'PATCH') {
      id = Number(m[1]);
      item = db.tasks.find(function (t) { return t.id === id; });
      if (!item) throw demoFail(404, 'Task not found');
      demoSetCompleted(item, !item.completed, db);
      DemoDB.save();
      return { message: item.completed ? 'Task marked as completed' : 'Task marked as not completed', task: item };
    }

    /* ---------- schedule ---------- */
    if (method === 'GET' && p === '/schedule/week') {
      var week = {};
      DAYS.forEach(function (d) { week[d] = []; });
      db.schedule.forEach(function (s) { if (week[s.day]) week[s.day].push(demoSession(s, db)); });
      DAYS.forEach(function (d) { week[d].sort(function (a, b) { return a.start_time < b.start_time ? -1 : 1; }); });
      return week;
    }
    if (method === 'GET' && p === '/schedule/today') {
      var today = DAYS[(new Date().getDay() + 6) % 7];
      return {
        day: today,
        items: db.schedule.filter(function (s) { return s.day === today; })
          .sort(function (a, b) { return a.start_time < b.start_time ? -1 : 1; })
          .map(function (s) { return demoSession(s, db); })
      };
    }
    if (method === 'GET' && p === '/schedule') {
      list = db.schedule.slice();
      if (q.get('day')) list = list.filter(function (s) { return s.day === q.get('day'); });
      if (q.get('subject_id')) list = list.filter(function (s) { return s.subject_id === Number(q.get('subject_id')); });
      return list.sort(function (a, b) {
        if (DAYS.indexOf(a.day) !== DAYS.indexOf(b.day)) return DAYS.indexOf(a.day) - DAYS.indexOf(b.day);
        return a.start_time < b.start_time ? -1 : 1;
      }).map(function (s) { return demoSession(s, db); });
    }
    if (method === 'POST' && p === '/schedule') {
      body = body || {};
      demoValidateSession(body, db);
      var clash = demoConflict(db.schedule, body, null);
      if (clash) throw demoFail(409, 'This time overlaps with another study session', { conflict_with: demoSession(clash, db) });
      var session = {
        id: nextId(db.schedule),
        subject_id: Number(body.subject_id),
        day: String(body.day).toLowerCase(),
        start_time: body.start_time,
        end_time: body.end_time,
        note: String(body.note || '').trim()
      };
      db.schedule.push(session);
      DemoDB.save();
      return { message: 'Study session added successfully', item: demoSession(session, db) };
    }
    m = p.match(/^\/schedule\/(\d+)$/);
    if (m) {
      id = Number(m[1]);
      item = db.schedule.find(function (s) { return s.id === id; });
      if (!item) throw demoFail(404, 'Study session not found');
      if (method === 'GET') return demoSession(item, db);
      if (method === 'PUT') {
        body = body || {};
        var merged = {
          day: body.day !== undefined ? body.day : item.day,
          start_time: body.start_time !== undefined ? body.start_time : item.start_time,
          end_time: body.end_time !== undefined ? body.end_time : item.end_time,
          subject_id: body.subject_id !== undefined ? body.subject_id : item.subject_id,
          note: body.note !== undefined ? body.note : item.note
        };
        demoValidateSession(merged, db);
        var clash2 = demoConflict(db.schedule, merged, item.id);
        if (clash2) throw demoFail(409, 'This time overlaps with another study session', { conflict_with: demoSession(clash2, db) });
        item.day = String(merged.day).toLowerCase();
        item.start_time = merged.start_time;
        item.end_time = merged.end_time;
        item.subject_id = Number(merged.subject_id);
        item.note = String(merged.note || '').trim();
        DemoDB.save();
        return { message: 'Study session updated successfully', item: demoSession(item, db) };
      }
      if (method === 'DELETE') {
        db.schedule = db.schedule.filter(function (s) { return s.id !== id; });
        DemoDB.save();
        return { message: 'Study session deleted successfully' };
      }
    }

    /* ---------- progress ---------- */
    if (method === 'GET' && p === '/progress') {
      var weekAgo = Date.now() - 7 * 86400000;
      var overall = demoTaskStats(db.tasks);
      overall.completed_this_week = db.tasks.filter(function (t) {
        return t.completed && t.completed_at && new Date(t.completed_at).getTime() >= weekAgo;
      }).length;
      overall.weekly_study_hours = demoSessionHours(db.schedule);
      overall.subjects_count = db.subjects.length;
      return {
        overall: overall,
        subjects: db.subjects.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (s) {
          var stats = demoTaskStats(db.tasks.filter(function (t) { return t.subject_id === s.id; }));
          stats.subject_id = s.id;
          stats.subject_name = s.name;
          stats.weekly_study_hours = demoSessionHours(db.schedule.filter(function (x) { return x.subject_id === s.id; }));
          return stats;
        })
      };
    }
    m = p.match(/^\/progress\/subjects\/(\d+)$/);
    if (m) {
      id = Number(m[1]);
      var subj = db.subjects.find(function (s) { return s.id === id; });
      if (!subj) throw demoFail(404, 'Subject not found');
      var st = demoTaskStats(db.tasks.filter(function (t) { return t.subject_id === id; }));
      st.subject_id = subj.id;
      st.subject_name = subj.name;
      st.weekly_study_hours = demoSessionHours(db.schedule.filter(function (x) { return x.subject_id === id; }));
      return st;
    }

    /* ---------- reminders ---------- */
    if (method === 'GET' && p === '/reminders/due') {
      return db.reminders.filter(function (r) {
        return !r.is_done && new Date(r.remind_at).getTime() <= Date.now();
      }).sort(function (a, b) { return a.remind_at < b.remind_at ? -1 : 1; });
    }
    if (method === 'GET' && p === '/reminders') {
      list = db.reminders.slice();
      var status = q.get('status');
      if (status === 'upcoming') list = list.filter(function (r) { return !r.is_done && new Date(r.remind_at).getTime() > Date.now(); });
      else if (status === 'due') list = list.filter(function (r) { return !r.is_done && new Date(r.remind_at).getTime() <= Date.now(); });
      else if (status === 'done') list = list.filter(function (r) { return r.is_done; });
      if (q.get('task_id')) list = list.filter(function (r) { return r.task_id === Number(q.get('task_id')); });
      return list.sort(function (a, b) { return a.remind_at < b.remind_at ? -1 : 1; });
    }
    if (method === 'POST' && p === '/reminders') {
      body = body || {};
      var linked = null;
      if (body.task_id) {
        linked = db.tasks.find(function (t) { return t.id === Number(body.task_id); });
        if (!linked) throw demoFail(404, 'Task not found');
      }
      var msg = String(body.message || '').trim() || (linked ? 'Reminder: ' + linked.title : '');
      if (!msg) throw demoFail(400, 'message is required');
      if (!body.remind_at) throw demoFail(400, 'remind_at must be like 2026-12-20T18:00');
      var rem = {
        id: nextId(db.reminders), task_id: linked ? linked.id : null, message: msg,
        remind_at: body.remind_at, is_done: false, created_at: new Date().toISOString()
      };
      db.reminders.push(rem);
      DemoDB.save();
      return { message: 'Reminder added successfully', reminder: rem };
    }
    m = p.match(/^\/reminders\/(\d+)$/);
    if (m) {
      id = Number(m[1]);
      item = db.reminders.find(function (r) { return r.id === id; });
      if (!item) throw demoFail(404, 'Reminder not found');
      if (method === 'GET') return item;
      if (method === 'PUT') {
        body = body || {};
        if ('message' in body) {
          if (!String(body.message).trim()) throw demoFail(400, 'message cannot be empty');
          item.message = String(body.message).trim();
        }
        if ('remind_at' in body) item.remind_at = body.remind_at;
        if ('task_id' in body) item.task_id = body.task_id ? Number(body.task_id) : null;
        if ('is_done' in body) item.is_done = !!body.is_done;
        DemoDB.save();
        return { message: 'Reminder updated successfully', reminder: item };
      }
      if (method === 'DELETE') {
        db.reminders = db.reminders.filter(function (r) { return r.id !== id; });
        DemoDB.save();
        return { message: 'Reminder deleted successfully' };
      }
    }
    m = p.match(/^\/reminders\/(\d+)\/done$/);
    if (m && method === 'PATCH') {
      id = Number(m[1]);
      item = db.reminders.find(function (r) { return r.id === id; });
      if (!item) throw demoFail(404, 'Reminder not found');
      item.is_done = true;
      DemoDB.save();
      return { message: 'Reminder marked as done', reminder: item };
    }

    throw demoFail(404, 'Endpoint not found');
  }
};

function demoSession(session, db) {
  var subject = db.subjects.find(function (s) { return s.id === session.subject_id; });
  return {
    id: session.id,
    subject_id: session.subject_id,
    subject_name: subject ? subject.name : null,
    day: session.day,
    start_time: session.start_time,
    end_time: session.end_time,
    note: session.note
  };
}

function demoSetCompleted(task, completed, db) {
  if (completed && !task.completed) {
    task.completed_at = new Date().toISOString();
    db.reminders.forEach(function (r) { if (r.task_id === task.id) r.is_done = true; });
  }
  if (!completed) task.completed_at = null;
  task.completed = completed;
}

function demoValidateSession(body, db) {
  if (!body.day || DAYS.indexOf(String(body.day).toLowerCase()) === -1) {
    throw demoFail(400, 'day must be one of: ' + DAYS.join(', '));
  }
  if (!body.start_time || !body.end_time) throw demoFail(400, 'start_time and end_time must be like 14:30');
  if (String(body.end_time) <= String(body.start_time)) throw demoFail(400, 'end_time must be after start_time');
  if (!body.subject_id || !db.subjects.some(function (s) { return s.id === Number(body.subject_id); })) {
    throw demoFail(404, 'Subject not found');
  }
}

function demoConflict(items, candidate, ignoreId) {
  var day = String(candidate.day).toLowerCase();
  return items.find(function (item) {
    if (item.id === ignoreId || item.day !== day) return false;
    return String(candidate.start_time) < item.end_time && String(candidate.end_time) > item.start_time;
  }) || null;
}
