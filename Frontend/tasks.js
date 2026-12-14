/* Tasks screen: list with filters, create, update, delete, mark completed.
   Sequence diagrams 07, 08, 09, 11, 12. */

(function () {
  if (!requireAuth()) return;
  renderShell({
    title: 'Tasks',
    subtitle: 'Assignments, revision and everything with a deadline.',
    active: 'tasks'
  });

  var params = new URLSearchParams(location.search);
  var body = document.getElementById('tasks-body');
  var countLabel = document.getElementById('task-count');
  var subjectSelect = document.getElementById('filter-subject');
  var subjects = [];

  document.getElementById('add-task').addEventListener('click', function () { openForm(null); });
  ['filter-status', 'filter-subject', 'filter-priority'].forEach(function (id) {
    document.getElementById(id).addEventListener('change', load);
  });

  loadSubjectsThenTasks();

  async function loadSubjectsThenTasks() {
    try {
      subjects = await API.getSubjects();
      subjectSelect.innerHTML = '<option value="">All subjects</option>' + subjects.map(function (s) {
        return '<option value="' + s.id + '">' + esc(s.name) + '</option>';
      }).join('');

      if (params.get('subject_id')) {
        subjectSelect.value = params.get('subject_id');
        document.getElementById('filter-status').value = 'all';
      }
      await load();

      if (params.get('new') === '1') openForm(null);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  function filters() {
    var status = document.getElementById('filter-status').value;
    var subject = subjectSelect.value;
    var priority = document.getElementById('filter-priority').value;
    var f = {};
    if (status === 'open') f.completed = 'false';
    if (status === 'done') f.completed = 'true';
    if (status === 'overdue') f.overdue = 'true';
    if (subject) f.subject_id = subject;
    if (priority) f.priority = priority;
    return f;
  }

  async function load() {
    body.innerHTML = skeletonRows(5);
    try {
      var tasks = await API.getTasks(filters());
      render(tasks);
    } catch (err) {
      toast(err.message, 'error');
      body.innerHTML = '<div class="empty"><h3>Could not load tasks</h3><p>' + esc(err.message) + '</p></div>';
    }
  }

  function subjectName(id) {
    var s = subjects.find(function (x) { return x.id === id; });
    return s ? s.name : null;
  }

  function render(tasks) {
    var open = tasks.filter(function (t) { return !t.completed; }).length;
    countLabel.textContent = tasks.length + ' task' + (tasks.length === 1 ? '' : 's') +
      (tasks.length ? ' - ' + open + ' still open' : '');

    if (!tasks.length) {
      body.innerHTML = emptyState('No tasks here', 'Try another filter, or add a task with the button above.');
      return;
    }

    body.innerHTML = '<table><thead><tr>' +
      '<th style="width:44px"></th><th>Task</th><th>Subject</th><th>Due</th><th>Priority</th><th class="t-right">Actions</th>' +
      '</tr></thead><tbody>' + tasks.map(function (task) {
        var overdue = isOverdue(task);
        var name = subjectName(task.subject_id);
        return '<tr>' +
          '<td><button class="check ' + (task.completed ? 'on' : '') + '" data-toggle="' + task.id + '" ' +
            'title="' + (task.completed ? 'Mark as not completed' : 'Mark as completed') + '">' +
            (task.completed ? '&#10003;' : '') + '</button></td>' +
          '<td>' +
            '<div style="font-weight:' + (task.completed ? '500' : '600') + ';' +
              (task.completed ? 'text-decoration:line-through;color:var(--muted)' : '') + '">' + esc(task.title) + '</div>' +
            (task.description ? '<div class="muted" style="font-size:12.5px;margin-top:2px">' + esc(task.description) + '</div>' : '') +
          '</td>' +
          '<td>' + (name ? '<span class="badge">' + esc(name) + '</span>' : '<span class="muted">-</span>') + '</td>' +
          '<td>' +
            '<div>' + (task.due_date ? fmtDateTime(task.due_date) : '<span class="muted">No due date</span>') + '</div>' +
            (task.due_date ? '<div class="muted" style="font-size:12px">' +
              (task.completed ? 'completed' : (overdue ? '<span style="color:#b42318;font-weight:600">overdue</span>' : relDay(task.due_date))) +
              '</div>' : '') +
          '</td>' +
          '<td>' + priorityBadge(task.priority) + '</td>' +
          '<td class="t-right"><div class="t-actions">' +
            '<button class="btn btn-sm" data-edit="' + task.id + '">Edit</button>' +
            '<button class="btn btn-sm btn-danger" data-delete="' + task.id + '">Delete</button>' +
          '</div></td>' +
        '</tr>';
      }).join('') + '</tbody></table>';

    body.querySelectorAll('[data-toggle]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        try {
          var res = await API.toggleTask(btn.getAttribute('data-toggle'));
          toast(res.message || 'Task updated', 'success');
          load();
        } catch (err) { toast(err.message, 'error'); }
      });
    });

    body.querySelectorAll('[data-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = Number(btn.getAttribute('data-edit'));
        openForm(tasks.find(function (t) { return t.id === id; }));
      });
    });

    body.querySelectorAll('[data-delete]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = Number(btn.getAttribute('data-delete'));
        var task = tasks.find(function (t) { return t.id === id; });
        if (!confirm('Delete "' + task.title + '"?')) return;
        API.deleteTask(id)
          .then(function () { toast('Task deleted', 'success'); load(); })
          .catch(function (err) { toast(err.message, 'error'); });
      });
    });
  }

  function openForm(task) {
    var editing = !!task;
    var options = subjects.map(function (s) {
      var selected = editing && task.subject_id === s.id ? ' selected' : '';
      return '<option value="' + s.id + '"' + selected + '>' + esc(s.name) + '</option>';
    }).join('');

    var preselectedSubject = params.get('subject_id');
    var bodyHtml =
      '<div class="field"><label for="t-title">Task title</label>' +
        '<input id="t-title" maxlength="150" placeholder="e.g. ERD for the library system" value="' +
        esc(editing ? task.title : '') + '"></div>' +

      '<div class="field"><label for="t-desc">Description <span class="muted">(optional)</span></label>' +
        '<textarea id="t-desc" maxlength="500" placeholder="What exactly needs to be done">' +
        esc(editing ? (task.description || '') : '') + '</textarea></div>' +

      '<div class="row2">' +
        '<div class="field"><label for="t-subject">Subject</label>' +
          '<select id="t-subject">' + options + '</select></div>' +
        '<div class="field"><label for="t-priority">Priority</label>' +
          '<select id="t-priority">' +
            '<option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>' +
          '</select></div>' +
      '</div>' +

      '<div class="field"><label for="t-due">Due date</label>' +
        '<input id="t-due" type="datetime-local" value="' + (editing ? toLocalInput(task.due_date) : '') + '">' +
        '<div class="help">Leave empty if there is no deadline.</div></div>' +

      (editing ? '' :
        '<div class="field"><label for="t-remind">Remind me before the deadline</label>' +
        '<select id="t-remind">' +
          '<option value="">No reminder</option>' +
          '<option value="30">30 minutes before</option>' +
          '<option value="60">1 hour before</option>' +
          '<option value="1440">1 day before</option>' +
          '<option value="2880">2 days before</option>' +
        '</select>' +
        '<div class="help">Creates a reminder for this task automatically.</div></div>') +

      '<div class="form-error" id="t-error"></div>';

    var foot = '<button class="btn" onclick="closeModal()">Cancel</button>' +
      '<button class="btn btn-primary" id="t-save">' + (editing ? 'Save changes' : 'Add task') + '</button>';

    openModal(modalShell(editing ? 'Edit task' : 'New task', bodyHtml, foot));

    document.getElementById('t-priority').value = editing ? task.priority : 'medium';
    if (!editing && preselectedSubject) document.getElementById('t-subject').value = preselectedSubject;

    document.getElementById('t-save').addEventListener('click', async function () {
      var errBox = document.getElementById('t-error');
      errBox.classList.remove('show');

      var payload = {
        title: document.getElementById('t-title').value.trim(),
        description: document.getElementById('t-desc').value.trim(),
        subject_id: document.getElementById('t-subject').value ? Number(document.getElementById('t-subject').value) : null,
        due_date: document.getElementById('t-due').value || null,
        priority: document.getElementById('t-priority').value
      };

      if (!payload.title) {
        errBox.textContent = 'Title is required.';
        errBox.classList.add('show');
        return;
      }

      if (!payload.subject_id) {
        errBox.textContent = 'Please choose a subject. Add one on the Subjects page first if the list is empty.';
        errBox.classList.add('show');
        return;
      }

      var remind = document.getElementById('t-remind');
      if (!editing && remind && remind.value) {
        if (!payload.due_date) {
          errBox.textContent = 'A due date is needed to create a reminder.';
          errBox.classList.add('show');
          return;
        }
        payload.remind_before_minutes = Number(remind.value);
      }

      this.disabled = true;
      try {
        if (editing) await API.updateTask(task.id, payload);
        else await API.addTask(payload);
        closeModal();
        toast(editing ? 'Task updated' : 'Task added', 'success');
        load();
      } catch (err) {
        this.disabled = false;
        errBox.textContent = err.message;
        errBox.classList.add('show');
      }
    });
  }
})();
