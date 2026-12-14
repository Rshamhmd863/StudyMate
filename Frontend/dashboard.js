/* Student dashboard: the screen shown right after a successful login
   (sequence diagram 02 - "Show student dashboard"). */

(function () {
  if (!requireAuth()) return;

  var user = getUser() || { name: 'Student' };
  var hour = new Date().getHours();
  var greeting = hour < 12 ? 'Good morning' : (hour < 18 ? 'Good afternoon' : 'Good evening');
  var todayText = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

  renderShell({
    title: greeting + ', ' + (user.name || '').split(' ')[0],
    subtitle: 'Here is where you stand today, ' + todayText + '.',
    active: 'dashboard'
  });

  var todayList = document.getElementById('today-list');
  var upcoming = document.getElementById('upcoming-tasks');
  var remindersBox = document.getElementById('upcoming-reminders');
  var progressCard = document.getElementById('progress-card');
  var statsBox = document.getElementById('stats');

  todayList.innerHTML = skeletonRows(3);
  upcoming.innerHTML = skeletonRows(3);
  remindersBox.innerHTML = skeletonRows(3);

  load();

  async function load() {
    try {
      var results = await Promise.all([
        API.getProgress(),
        API.getToday(),
        API.getTasks({ completed: 'false' }),
        API.getReminders('upcoming')
      ]);
      renderStats(results[0].overall);
      renderProgress(results[0]);
      renderToday(results[1]);
      renderTasks(results[2]);
      renderReminders(results[3]);
    } catch (err) {
      toast(err.message, 'error');
      statsBox.innerHTML = '<div class="card" style="grid-column:1/-1"><div class="empty"><h3>Could not load the dashboard</h3><p>' +
        esc(err.message) + '</p></div></div>';
    }
  }

  function renderStats(o) {
    statsBox.innerHTML = '' +
      '<div class="card stat accent">' +
        '<div class="label">Completion</div>' +
        '<div class="value">' + o.percentage + '<small>%</small></div>' +
        '<div class="foot">' + o.completed_tasks + ' of ' + o.total_tasks + ' tasks done</div>' +
      '</div>' +
      '<div class="card stat">' +
        '<div class="label">Tasks left</div>' +
        '<div class="value">' + o.pending_tasks + '</div>' +
        '<div class="foot">' + (o.overdue_tasks ? o.overdue_tasks + ' overdue' : 'nothing overdue') + '</div>' +
      '</div>' +
      '<div class="card stat">' +
        '<div class="label">Done this week</div>' +
        '<div class="value">' + o.completed_this_week + '</div>' +
        '<div class="foot">tasks completed in the last 7 days</div>' +
      '</div>' +
      '<div class="card stat">' +
        '<div class="label">Weekly study hours</div>' +
        '<div class="value">' + o.weekly_study_hours + '<small> h</small></div>' +
        '<div class="foot">' + o.subjects_count + ' subjects in your plan</div>' +
      '</div>';
  }

  function renderProgress(data) {
    var o = data.overall;
    var subjects = (data.subjects || []).slice(0, 4);
    var html = donut(o.percentage) +
      '<div class="chart-legend" style="justify-content:center">' +
        '<span><span class="swatch" style="background:#4f46e5"></span>' + o.completed_tasks + ' completed</span>' +
        '<span><span class="swatch" style="background:#eef0f7"></span>' + o.pending_tasks + ' pending</span>' +
      '</div>';

    if (subjects.length) {
      html += '<div style="margin-top:18px;text-align:left">';
      subjects.forEach(function (s) {
        html += '<div style="margin-bottom:11px">' +
          '<div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:5px">' +
            '<span>' + esc(s.subject_name) + '</span><span class="muted">' + s.percentage + '%</span></div>' +
          '<div class="bar thin"><span style="width:' + Math.min(100, s.percentage) + '%"></span></div>' +
        '</div>';
      });
      html += '</div>';
    }
    progressCard.innerHTML = html;
  }

  function renderToday(today) {
    var items = (today && today.items) || [];
    if (!items.length) {
      todayList.innerHTML = '<div class="empty"><div class="big">' + svgIcon('calendar', 34) + '</div>' +
        '<h3>Nothing scheduled today</h3><p>Add a study session to your weekly plan.</p>' +
        '<a class="btn btn-primary btn-sm" style="margin-top:12px" href="schedule.html?new=1">Add a session</a></div>';
      return;
    }
    todayList.innerHTML = '<div class="list">' + items.map(function (item) {
      return '<div class="list-item">' +
        '<div class="avatar-sm">' + esc((item.subject_name || '?').charAt(0)) + '</div>' +
        '<div class="grow"><div class="title">' + esc(item.subject_name || 'Study session') + '</div>' +
        '<div class="meta">' + fmtTime(item.start_time) + ' - ' + fmtTime(item.end_time) +
        (item.note ? ' &middot; ' + esc(item.note) : '') + '</div></div>' +
        '<span class="badge">' + (durationLabel(item.start_time, item.end_time)) + '</span>' +
      '</div>';
    }).join('') + '</div>';
  }

  function durationLabel(start, end) {
    var s = start.split(':'), e = end.split(':');
    var mins = (Number(e[0]) * 60 + Number(e[1])) - (Number(s[0]) * 60 + Number(s[1]));
    if (mins < 60) return mins + ' min';
    var h = Math.floor(mins / 60), m = mins % 60;
    return h + 'h' + (m ? ' ' + m + 'm' : '');
  }

  function renderTasks(tasks) {
    var pending = tasks.filter(function (t) { return !t.completed; }).slice(0, 5);
    if (!pending.length) {
      upcoming.innerHTML = '<div class="empty"><div class="big">' + svgIcon('check', 34) + '</div>' +
        '<h3>No open tasks</h3><p>Everything on your list is done.</p></div>';
      return;
    }
    upcoming.innerHTML = '<div class="list">' + pending.map(function (task) {
      var overdue = isOverdue(task);
      return '<div class="list-item">' +
        '<button class="check" title="Mark as completed" data-complete="' + task.id + '"></button>' +
        '<div class="grow"><div class="title">' + esc(task.title) + '</div>' +
        '<div class="meta">' + (task.due_date ? fmtDateTime(task.due_date) + ' &middot; ' + relDay(task.due_date) : 'No due date') + '</div></div>' +
        (overdue ? '<span class="badge badge-overdue">Overdue</span> ' : '') +
        priorityBadge(task.priority) +
      '</div>';
    }).join('') + '</div>';

    upcoming.querySelectorAll('[data-complete]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        try {
          await API.toggleTask(btn.getAttribute('data-complete'));
          toast('Task marked as completed', 'success');
          load();
        } catch (err) { toast(err.message, 'error'); }
      });
    });
  }

  function renderReminders(reminders) {
    var next = (reminders || []).slice(0, 4);
    if (!next.length) {
      remindersBox.innerHTML = '<div class="empty"><div class="big">' + svgIcon('bell', 34) + '</div>' +
        '<h3>No reminders coming up</h3><p>Reminders are created with a task or on the reminders page.</p></div>';
      return;
    }
    remindersBox.innerHTML = '<div class="list">' + next.map(function (r) {
      return '<div class="list-item">' +
        '<span class="avatar-sm" style="background:#fef3e2;color:#a35a06">&#128276;</span>' +
        '<div class="grow"><div class="title">' + esc(r.message) + '</div>' +
        '<div class="meta">' + fmtDateTime(r.remind_at) + ' &middot; ' + relDay(r.remind_at) + '</div></div>' +
      '</div>';
    }).join('') + '</div>';
  }
})();
