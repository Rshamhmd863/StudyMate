/* Admin - manage users (sequence diagram 18): list, edit, deactivate, delete.
   Real backend: GET/PUT/DELETE /admin/users */

(function () {
  if (!requireAuth('../index.html')) return;
  renderShell({
    admin: true,
    title: 'Users',
    subtitle: 'Every student account in StudyMate.',
    active: 'users'
  });

  var body = document.getElementById('users-body');
  var search = document.getElementById('user-search');
  var query = '';
  var allUsers = [];

  search.addEventListener('input', function () { query = search.value.toLowerCase(); render(); });

  load();

  function load() {
    return API.adminUsers().then(function (users) {
      allUsers = users;
      renderStats();
      render();
    }).catch(function (err) {
      toast(err.message, 'error');
      body.innerHTML = emptyState('Could not load users', err.message);
    });
  }

  function renderStats() {
    var total = allUsers.length;
    var active = allUsers.filter(function (u) { return u.status === 'active'; }).length;
    var tasks = allUsers.reduce(function (s, u) { return s + u.tasks; }, 0);
    var done = allUsers.reduce(function (s, u) { return s + u.completed; }, 0);

    document.getElementById('admin-stats').innerHTML =
      '<div class="card stat"><div class="label">Total users</div><div class="value">' + total + '</div><div class="foot">registered accounts</div></div>' +
      '<div class="card stat"><div class="label">Active</div><div class="value">' + active + '</div><div class="foot">' + (total - active) + ' deactivated</div></div>' +
      '<div class="card stat"><div class="label">Tasks created</div><div class="value">' + tasks + '</div><div class="foot">across all users</div></div>' +
      '<div class="card stat accent"><div class="label">Completion rate</div><div class="value">' +
        (tasks ? Math.round((done * 100 / tasks) * 10) / 10 : 0) + '<small>%</small></div>' +
        '<div class="foot">' + done + ' of ' + tasks + ' tasks</div></div>';
  }

  function render() {
    var users = allUsers.filter(function (u) {
      return !query || u.name.toLowerCase().indexOf(query) > -1 || u.email.toLowerCase().indexOf(query) > -1;
    });

    if (!users.length) {
      body.innerHTML = emptyState('No users found', allUsers.length ? 'Nothing matches that search.' : 'No student has registered yet.');
      return;
    }

    body.innerHTML = '<table><thead><tr>' +
      '<th>User</th><th>Subjects</th><th>Tasks</th><th>Completion</th><th>Status</th><th>Joined</th><th class="t-right">Actions</th>' +
      '</tr></thead><tbody>' + users.map(function (u) {
        var pct = u.tasks ? Math.round((u.completed * 100 / u.tasks) * 10) / 10 : 0;
        return '<tr>' +
          '<td><div style="display:flex;align-items:center;gap:10px">' +
            '<div class="avatar-sm">' + esc(initials(u.name)) + '</div>' +
            '<div><div style="font-weight:600">' + esc(u.name) + '</div>' +
            '<div class="muted" style="font-size:12.5px">' + esc(u.email) + '</div></div>' +
          '</div></td>' +
          '<td>' + u.subjects + '</td>' +
          '<td>' + u.completed + ' / ' + u.tasks + '</td>' +
          '<td style="min-width:130px"><div style="display:flex;align-items:center;gap:8px">' +
            '<div class="bar thin" style="flex:1"><span style="width:' + Math.min(100, pct) + '%"></span></div>' +
            '<b style="font-size:12.5px">' + pct + '%</b></div></td>' +
          '<td>' + (u.status === 'active'
            ? '<span class="badge badge-done">Active</span>'
            : '<span class="badge">Inactive</span>') + '</td>' +
          '<td class="muted">' + fmtDate(u.joined) + '</td>' +
          '<td class="t-right"><div class="t-actions">' +
            '<button class="btn btn-sm" data-edit="' + u.id + '">Edit</button>' +
            '<button class="btn btn-sm" data-toggle="' + u.id + '">' + (u.status === 'active' ? 'Deactivate' : 'Activate') + '</button>' +
            '<button class="btn btn-sm btn-danger" data-delete="' + u.id + '">Delete</button>' +
          '</div></td>' +
        '</tr>';
      }).join('') + '</tbody></table>';

    body.querySelectorAll('[data-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () { openEdit(Number(btn.getAttribute('data-edit'))); });
    });

    body.querySelectorAll('[data-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var user = findUser(btn.getAttribute('data-toggle'));
        var next = user.status === 'active' ? 'inactive' : 'active';
        API.adminUpdateUser(user.id, { status: next })
          .then(function () { toast(user.name + ' is now ' + next, 'success'); load(); })
          .catch(function (err) { toast(err.message, 'error'); });
      });
    });

    body.querySelectorAll('[data-delete]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var user = findUser(btn.getAttribute('data-delete'));
        if (!confirm('Delete ' + user.name + '? Their subjects and tasks are removed too.')) return;
        API.adminDeleteUser(user.id)
          .then(function () { toast('User deleted', 'success'); load(); })
          .catch(function (err) { toast(err.message, 'error'); });
      });
    });
  }

  function findUser(id) {
    return allUsers.find(function (u) { return u.id === Number(id); });
  }

  function openEdit(id) {
    var user = findUser(id);

    var bodyHtml =
      '<div class="field"><label for="u-name">Name</label><input id="u-name" value="' + esc(user.name) + '"></div>' +
      '<div class="field"><label for="u-email">Email</label><input id="u-email" type="email" value="' + esc(user.email) + '"></div>' +
      '<div class="field"><label for="u-status">Status</label><select id="u-status">' +
        '<option value="active"' + (user.status === 'active' ? ' selected' : '') + '>Active</option>' +
        '<option value="inactive"' + (user.status === 'inactive' ? ' selected' : '') + '>Inactive</option>' +
      '</select></div>' +
      '<div class="form-error" id="u-error"></div>';

    var foot = '<button class="btn" onclick="closeModal()">Cancel</button>' +
      '<button class="btn btn-primary" id="u-save">Save changes</button>';

    openModal(modalShell('Edit user', bodyHtml, foot));

    document.getElementById('u-save').addEventListener('click', function () {
      var errBox = document.getElementById('u-error');
      var payload = {
        name: document.getElementById('u-name').value.trim(),
        email: document.getElementById('u-email').value.trim(),
        status: document.getElementById('u-status').value
      };

      if (!payload.name || !payload.email) {
        errBox.textContent = 'Name and email are required.';
        errBox.classList.add('show');
        return;
      }

      API.adminUpdateUser(user.id, payload).then(function () {
        closeModal();
        toast('User updated', 'success');
        load();
      }).catch(function (err) {
        errBox.textContent = err.message;
        errBox.classList.add('show');
      });
    });
  }
})();
