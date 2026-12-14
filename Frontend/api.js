/* One place for every backend call.
   Live mode  -> fetch() against the Flask API in StudyMate_Backend (Member 2).
   Demo mode  -> the same calls, answered by js/demo-data.js with sample data,
                 so the screens can be shown even without the backend running. */

function http(method, path, body) {
  var headers = { 'Content-Type': 'application/json' };
  var token = getToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;

  return fetch(CONFIG.API_BASE_URL + path, {
    method: method,
    headers: headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  }).then(function (res) {
    return res.text().then(function (text) {
      var data = null;
      try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }

      if (!res.ok) {
        /* token missing/expired -> back to the login screen */
        if (res.status === 401 && path !== '/auth/login' && path !== '/auth/register' && path !== '/admin/login') {
          clearSession();
          location.replace((location.pathname.indexOf('/admin/') > -1 ? '../' : '') + 'index.html');
        }
        var err = new Error((data && data.error) || ('Request failed (' + res.status + ')'));
        err.status = res.status;
        err.data = data;
        throw err;
      }
      return data;
    });
  });
}

/* Routes each call to the live backend or to the demo data, based on the
   mode stored with the session. */
function call(method, path, body) {
  if (isDemo()) return DemoAPI.handle(method, path, body);
  return http(method, path, body);
}

function qs(params) {
  var p = new URLSearchParams();
  Object.keys(params || {}).forEach(function (k) {
    var v = params[k];
    if (v !== undefined && v !== null && v !== '') p.append(k, v);
  });
  var s = p.toString();
  return s ? '?' + s : '';
}

const API = {
  /* ---- auth ---- */
  login: function (email, password) { return call('POST', '/auth/login', { email: email, password: password }); },
  register: function (name, email, password) { return call('POST', '/auth/register', { name: name, email: email, password: password }); },
  me: function () { return call('GET', '/auth/me'); },
  updateMe: function (body) { return call('PUT', '/auth/me', body); },

  /* ---- subjects ---- */
  getSubjects: function () { return call('GET', '/subjects'); },
  addSubject: function (body) { return call('POST', '/subjects', body); },
  updateSubject: function (id, body) { return call('PUT', '/subjects/' + id, body); },
  deleteSubject: function (id) { return call('DELETE', '/subjects/' + id); },

  /* ---- tasks ---- */
  getTasks: function (filters) { return call('GET', '/tasks' + qs(filters)); },
  addTask: function (body) { return call('POST', '/tasks', body); },
  updateTask: function (id, body) { return call('PUT', '/tasks/' + id, body); },
  toggleTask: function (id) { return call('PATCH', '/tasks/' + id + '/complete'); },
  deleteTask: function (id) { return call('DELETE', '/tasks/' + id); },

  /* ---- schedule ---- */
  getWeek: function () { return call('GET', '/schedule/week'); },
  getToday: function () { return call('GET', '/schedule/today'); },
  getSchedule: function (filters) { return call('GET', '/schedule' + qs(filters)); },
  addSession: function (body) { return call('POST', '/schedule', body); },
  updateSession: function (id, body) { return call('PUT', '/schedule/' + id, body); },
  deleteSession: function (id) { return call('DELETE', '/schedule/' + id); },

  /* ---- progress ---- */
  getProgress: function () { return call('GET', '/progress'); },
  getSubjectProgress: function (id) { return call('GET', '/progress/subjects/' + id); },

  /* ---- reminders ---- */
  getReminders: function (status) { return call('GET', '/reminders' + qs({ status: status })); },
  getDueReminders: function () { return call('GET', '/reminders/due'); },
  addReminder: function (body) { return call('POST', '/reminders', body); },
  updateReminder: function (id, body) { return call('PUT', '/reminders/' + id, body); },
  markReminderDone: function (id) { return call('PATCH', '/reminders/' + id + '/done'); },
  deleteReminder: function (id) { return call('DELETE', '/reminders/' + id); },

  /* ---- admin (always the real backend; sequence diagrams 17-20) ---- */
  adminLogin: function (email, password) { return http('POST', '/admin/login', { email: email, password: password }); },
  adminUsers: function () { return http('GET', '/admin/users'); },
  adminUpdateUser: function (id, body) { return http('PUT', '/admin/users/' + id, body); },
  adminDeleteUser: function (id) { return http('DELETE', '/admin/users/' + id); },
  adminSubjects: function () { return http('GET', '/admin/subjects'); },
  adminAddSubject: function (body) { return http('POST', '/admin/subjects', body); },
  adminUpdateSubject: function (id, body) { return http('PUT', '/admin/subjects/' + id, body); },
  adminDeleteSubject: function (id) { return http('DELETE', '/admin/subjects/' + id); },
  adminReport: function (period) { return http('GET', '/admin/reports' + qs({ period: period })); }
};
