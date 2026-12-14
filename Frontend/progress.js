/* Progress screen (sequence diagram 16): the backend computes
   completed / total * 100 from the tasks and returns it. */

(function () {
  if (!requireAuth()) return;
  renderShell({
    title: 'Progress',
    subtitle: 'How much of each subject you have finished.',
    active: 'progress'
  });

  load();

  async function load() {
    try {
      var data = await API.getProgress();
      renderOverall(data.overall);
      renderSubjectChart(data.subjects || []);
      renderHoursChart(data.subjects || []);
      renderTable(data.subjects || []);
    } catch (err) {
      toast(err.message, 'error');
      document.getElementById('subject-table').innerHTML =
        '<div class="empty"><h3>Could not load progress</h3><p>' + esc(err.message) + '</p></div>';
    }
  }

  function renderOverall(o) {
    document.getElementById('overall-donut').innerHTML = donut(o.percentage, { size: 168, stroke: 16 });
    document.getElementById('overall-legend').innerHTML =
      '<span><span class="swatch" style="background:#4f46e5"></span>' + o.completed_tasks + ' completed</span>' +
      '<span><span class="swatch" style="background:#eef0f7"></span>' + o.pending_tasks + ' pending</span>';
    document.getElementById('kv-completed').textContent = o.completed_tasks + ' / ' + o.total_tasks;
    document.getElementById('kv-pending').textContent = o.pending_tasks;
    document.getElementById('kv-overdue').textContent = o.overdue_tasks;
    document.getElementById('kv-week').textContent = o.completed_this_week;
    document.getElementById('kv-hours').textContent = o.weekly_study_hours + ' h';
  }

  function renderSubjectChart(subjects) {
    var box = document.getElementById('subject-chart');
    if (!subjects.length) {
      box.innerHTML = '<div class="empty"><h3>No subjects yet</h3><p>Add a subject to see progress.</p></div>';
      return;
    }
    box.innerHTML = subjects.map(function (s) {
      return '<div style="margin-bottom:14px">' +
        '<div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px">' +
          '<span style="font-weight:600">' + esc(s.subject_name) + '</span>' +
          '<span class="muted">' + s.completed_tasks + '/' + s.total_tasks + ' &middot; ' + s.percentage + '%</span>' +
        '</div>' +
        '<div class="bar"><span style="width:' + Math.min(100, s.percentage) + '%"></span></div>' +
      '</div>';
    }).join('');
  }

  function renderHoursChart(subjects) {
    var box = document.getElementById('hours-chart');
    if (!subjects.length) {
      box.innerHTML = '<div class="empty"><h3>No study hours</h3><p>Add study sessions to the schedule.</p></div>';
      return;
    }
    var items = subjects.map(function (s) {
      return { label: shortName(s.subject_name), value: s.weekly_study_hours };
    });
    box.innerHTML = barChart(items, { minMax: 1 }) +
      '<div class="muted" style="font-size:12.5px;margin-top:8px">Hours planned per week in the study schedule.</div>';
  }

  function shortName(name) {
    var words = String(name).split(' ');
    return words.length > 1 ? words[0] + ' ' + words[1].charAt(0) + '.' : name;
  }

  function renderTable(subjects) {
    var box = document.getElementById('subject-table');
    if (!subjects.length) {
      box.innerHTML = emptyState('Nothing to show yet', 'Add subjects and tasks to see the breakdown.');
      return;
    }
    box.innerHTML = '<table><thead><tr>' +
      '<th>Subject</th><th>Tasks</th><th>Completed</th><th>Pending</th><th>Overdue</th><th>Completion</th><th class="t-right">Hours / week</th>' +
      '</tr></thead><tbody>' + subjects.map(function (s) {
        return '<tr>' +
          '<td style="font-weight:600">' + esc(s.subject_name) + '</td>' +
          '<td>' + s.total_tasks + '</td>' +
          '<td>' + s.completed_tasks + '</td>' +
          '<td>' + s.pending_tasks + '</td>' +
          '<td>' + (s.overdue_tasks ? '<span class="badge badge-overdue">' + s.overdue_tasks + '</span>' : '<span class="muted">0</span>') + '</td>' +
          '<td style="min-width:150px">' +
            '<div style="display:flex;align-items:center;gap:9px">' +
              '<div class="bar thin" style="flex:1"><span style="width:' + Math.min(100, s.percentage) + '%"></span></div>' +
              '<b style="font-size:13px">' + s.percentage + '%</b>' +
            '</div>' +
          '</td>' +
          '<td class="t-right">' + s.weekly_study_hours + '</td>' +
        '</tr>';
      }).join('') + '</tbody></table>';
  }
})();
