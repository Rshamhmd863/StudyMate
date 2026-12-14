/* Admin - reports (sequence diagram 20): pick a report type and a period,
   then show totals and charts, or "no data for this period".
   Real backend: GET /admin/reports?period=<days> */

(function () {
  if (!requireAuth('../index.html')) return;
  renderShell({
    admin: true,
    title: 'Reports',
    subtitle: 'Usage and progress across the whole system.',
    active: 'reports'
  });

  var out = document.getElementById('report-out');

  document.getElementById('run-report').addEventListener('click', run);
  document.getElementById('report-type').addEventListener('change', run);
  document.getElementById('report-period').addEventListener('change', run);

  run();

  function run() {
    var type = document.getElementById('report-type').value;
    var period = Number(document.getElementById('report-period').value);

    API.adminReport(period).then(function (r) {
      show(r, type, period);
    }).catch(function (err) {
      toast(err.message, 'error');
      out.innerHTML = emptyState('Could not load the report', err.message);
    });
  }

  function show(r, type, period) {
    if (r.empty) {
      out.innerHTML = emptyState('No data for this period', 'No accounts or tasks were created in the last ' + period + ' days. Try a longer period.');
      return;
    }

    var kpis = '' +
      '<div class="card stat"><div class="label">New users</div><div class="value">' + r.new_users + '</div>' +
        '<div class="foot">in the last ' + period + ' days</div></div>' +
      '<div class="card stat"><div class="label">Total users</div><div class="value">' + r.total_users + '</div>' +
        '<div class="foot">' + r.active_users + ' active</div></div>' +
      '<div class="card stat"><div class="label">Tasks</div><div class="value">' + r.total_tasks + '</div>' +
        '<div class="foot">' + r.completed_tasks + ' completed</div></div>' +
      '<div class="card stat accent"><div class="label">Completion rate</div><div class="value">' + r.completion_rate +
        '<small>%</small></div><div class="foot">' + r.avg_tasks_per_user + ' tasks per new user</div></div>';

    var main = '';
    if (type === 'usage') {
      main = '<div class="card-pad"><h3 style="margin-bottom:12px">New accounts per week</h3>' +
        barChart(r.series) +
        '<p class="muted" style="font-size:12.5px;margin-top:10px">' + r.new_users + ' new accounts and ' +
        r.total_subjects + ' subjects in the system.</p></div>';
    } else if (type === 'tasks') {
      main = '<div class="card-pad"><h3 style="margin-bottom:12px">Tasks per subject (top 5)</h3>' +
        barChart(r.top_subjects.map(function (s) { return { label: s.name.split(' ')[0], value: s.tasks }; })) +
        '<table style="margin-top:16px"><thead><tr><th>Subject</th><th>Owner</th><th class="t-right">Tasks</th></tr></thead><tbody>' +
        r.top_subjects.map(function (s) {
          return '<tr><td style="font-weight:600">' + esc(s.name) + '</td><td>' + esc(s.owner) + '</td><td class="t-right">' + s.tasks + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    } else {
      main = '<div class="card-pad"><h3 style="margin-bottom:12px">Completion by account</h3>' +
        barChart(r.per_user.map(function (u) { return { label: u.name.split(' ')[0], value: u.value }; })) +
        '<div class="muted" style="font-size:12.5px;margin-top:10px">Average completion is ' + r.completion_rate + '%.</div></div>';
    }

    out.innerHTML = '<div class="grid g4">' + kpis + '</div><div class="card mt16">' + main + '</div>';
  }
})();
