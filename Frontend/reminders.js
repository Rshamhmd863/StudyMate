/* Reminders screen (sequence diagram 15): create a reminder for a task,
   list upcoming / due / done, mark done or delete. */

(function () {
  if (!requireAuth()) return;
  renderShell({
    title: 'Reminders',
    subtitle: 'What the system should nudge you about.',
    active: 'reminders'
  });

  var box = document.getElementById('reminders-body');
  var status = 'upcoming';
  var tasks = [];

  document.querySelectorAll('[data-tab]').forEach(function (tab) {
    tab.addEventListener('click', function () {
      status = tab.getAttribute('data-tab');
      document.querySelectorAll('[data-tab]').forEach(function (t) { t.classList.toggle('on', t === tab); });
      load();
    });
  });

  document.getElementById('add-reminder').addEventListener('click', function () { openForm(); });

  load();

  async function load() {
    box.innerHTML = skeletonRows(4);
    try {
      var results = await Promise.all([API.getReminders(status), API.getTasks()]);
      tasks = results[1];
      render(results[0]);
    } catch (err) {
      toast(err.message, 'error');
      box.innerHTML = '<div class="empty"><h3>Could not load reminders</h3><p>' + esc(err.message) + '</p></div>';
    }
  }

  function taskTitle(id) {
    var t = tasks.find(function (x) { return x.id === id; });
    return t ? t.title : null;
  }

  function render(reminders) {
    if (!reminders.length) {
      var text = status === 'due' ? 'Nothing is due right now.'
        : status === 'done' ? 'No reminders have been completed yet.'
        : 'You have no upcoming reminders.';
      box.innerHTML = emptyState('All clear', text, 'bell');
      return;
    }

    box.innerHTML = '<div class="list">' + reminders.map(function (r) {
      var due = new Date(r.remind_at).getTime() <= Date.now();
      var linked = taskTitle(r.task_id);
      return '<div class="list-item">' +
        '<span class="avatar-sm" style="background:' + (r.is_done ? '#e7f8f1' : (due ? '#fdeaea' : '#fef3e2')) +
          ';color:' + (r.is_done ? '#067a55' : (due ? '#b42318' : '#a35a06')) + '">' + svgIcon('bell', 15) + '</span>' +
        '<div class="grow">' +
          '<div class="title" style="' + (r.is_done ? 'text-decoration:line-through;color:var(--muted)' : '') + '">' +
            esc(r.message) + '</div>' +
          '<div class="meta">' + fmtDateTime(r.remind_at) + ' &middot; ' + relDay(r.remind_at) +
            (linked ? ' &middot; task: ' + esc(linked) : '') + '</div>' +
        '</div>' +
        (r.is_done ? '<span class="badge badge-done">Done</span>'
          : (due ? '<span class="badge badge-overdue">Due</span>' : '<span class="badge">Upcoming</span>')) +
        '<div class="t-actions" style="margin-left:8px">' +
          (r.is_done ? '' : '<button class="btn btn-sm" data-done="' + r.id + '">Mark done</button>') +
          '<button class="btn btn-sm btn-danger" data-delete="' + r.id + '">Delete</button>' +
        '</div>' +
      '</div>';
    }).join('') + '</div>';

    box.querySelectorAll('[data-done]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.markReminderDone(btn.getAttribute('data-done'))
          .then(function () { toast('Reminder marked as done', 'success'); load(); })
          .catch(function (err) { toast(err.message, 'error'); });
      });
    });

    box.querySelectorAll('[data-delete]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!confirm('Delete this reminder?')) return;
        API.deleteReminder(btn.getAttribute('data-delete'))
          .then(function () { toast('Reminder deleted', 'success'); load(); })
          .catch(function (err) { toast(err.message, 'error'); });
      });
    });
  }

  function openForm() {
    var taskOptions = tasks.filter(function (t) { return !t.completed; }).map(function (t) {
      return '<option value="' + t.id + '">' + esc(t.title) + '</option>';
    }).join('');

    var bodyHtml =
      '<div class="field"><label for="r-task">Linked task <span class="muted">(optional)</span></label>' +
        '<select id="r-task"><option value="">No task</option>' + taskOptions + '</select>' +
        '<div class="help">If you leave the message empty it becomes "Reminder: &lt;task title&gt;".</div></div>' +
      '<div class="field"><label for="r-message">Message</label>' +
        '<input id="r-message" maxlength="200" placeholder="e.g. Start the SRS draft"></div>' +
      '<div class="field"><label for="r-when">Remind me at</label>' +
        '<input id="r-when" type="datetime-local" value="' + toLocalInput(new Date(Date.now() + 3600000).toISOString()) + '"></div>' +
      '<div class="form-error" id="r-error"></div>';

    var foot = '<button class="btn" onclick="closeModal()">Cancel</button>' +
      '<button class="btn btn-primary" id="r-save">Add reminder</button>';

    openModal(modalShell('New reminder', bodyHtml, foot));

    document.getElementById('r-save').addEventListener('click', async function () {
      var errBox = document.getElementById('r-error');
      errBox.classList.remove('show');

      var payload = {
        message: document.getElementById('r-message').value.trim(),
        remind_at: document.getElementById('r-when').value,
        task_id: document.getElementById('r-task').value ? Number(document.getElementById('r-task').value) : null
      };

      if (!payload.remind_at) {
        errBox.textContent = 'Choose the date and time for the reminder.';
        errBox.classList.add('show');
        return;
      }
      if (!payload.message && !payload.task_id) {
        errBox.textContent = 'Write a message or link a task.';
        errBox.classList.add('show');
        return;
      }

      this.disabled = true;
      try {
        await API.addReminder(payload);
        closeModal();
        toast('Reminder added', 'success');
        load();
      } catch (err) {
        this.disabled = false;
        errBox.textContent = err.message;
        errBox.classList.add('show');
      }
    });
  }
})();
