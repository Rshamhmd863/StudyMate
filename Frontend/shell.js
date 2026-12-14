/* Draws the sidebar and the top bar so each page only contains its own content. */

const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  subjects: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M8 7h8M8 11h5"/>',
  tasks: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 5.5l1.4 1.4L8 4.5M4 11.5l1.4 1.4L8 10.5M4 17.5l1.4 1.4L8 16.5"/>',
  schedule: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  progress: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  reminders: '<path d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5.5 2 6H4c.5-.5 2-2 2-6z"/><path d="M10 19a2 2 0 0 0 4 0"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16.5 5.5a3 3 0 0 1 0 5.6M18 20a5.5 5.5 0 0 0-2-4.2"/>',
  reports: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 8l-4 4 4 4M6 12h9"/>'
};

function icon(name) {
  return '<svg class="ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';
}

function renderShell(opts) {
  var admin = !!opts.admin;
  var base = admin ? '../' : '';
  var user = getUser() || { name: 'Student', email: '' };
  var demo = isDemo();

  var studentNav = [
    ['dashboard', 'Dashboard', 'dashboard.html'],
    ['subjects', 'Subjects', 'subjects.html'],
    ['tasks', 'Tasks', 'tasks.html'],
    ['schedule', 'Study schedule', 'schedule.html'],
    ['progress', 'Progress', 'progress.html'],
    ['reminders', 'Reminders', 'reminders.html']
  ];
  var adminNav = [
    ['users', 'Users', 'users.html'],
    ['subjects', 'Subjects', 'subjects.html'],
    ['reports', 'Reports', 'reports.html']
  ];
  var items = admin ? adminNav : studentNav;

  var navHtml = items.map(function (item) {
    var active = item[0] === opts.active ? ' active' : '';
    return '<a class="' + active.trim() + '" href="' + item[2] + '">' + icon(item[0]) + '<span>' + item[1] + '</span></a>';
  }).join('');

  var sidebar = '' +
    '<div class="brand">' +
      '<div class="brand-mark">' +
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M7 10v5c0 1.5 2.2 3 5 3s5-1.5 5-3v-5"/></svg>' +
      '</div>' +
      '<div><div class="brand-name">StudyMate</div><div class="brand-sub">' + (admin ? 'Admin' : 'Student') + '</div></div>' +
    '</div>' +
    '<nav class="nav">' + (admin ? '<div class="nav-label">Administration</div>' : '') + navHtml + '</nav>' +
    '<div class="sidebar-foot">' +
      (admin
        ? '<a href="../dashboard.html" style="text-decoration:none;color:var(--primary);font-weight:600">&larr; Student view</a><br>'
        : '') +
      '<span>StudyMate &middot; Member 3 frontend</span><br>' +
      '<a href="#" id="mode-toggle" style="font-size:11.5px">' + (demo ? 'Using sample data' : 'Connected to backend') + '</a>' +
    '</div>';

  document.getElementById('sidebar').innerHTML = sidebar;

  var topbar = '' +
    '<div>' +
      '<h1>' + esc(opts.title) + '</h1>' +
      (opts.subtitle ? '<div class="sub">' + esc(opts.subtitle) + '</div>' : '') +
    '</div>' +
    '<div class="topbar-right">' +
      '<span class="badge ' + (demo ? 'badge-demo' : 'badge-live') + '" title="' +
        (demo ? 'Screens are filled with sample data' : 'Data comes from the Flask API') + '">' +
        '<span class="dot"></span>' + (demo ? 'Sample data' : 'Live API') + '</span>' +
      '<div class="user-chip">' +
        '<div class="avatar">' + esc(initials(user.name)) + '</div>' +
        '<div class="who">' + esc(user.name) + '<small>' + esc(user.email || '') + '</small></div>' +
      '</div>' +
      '<button class="btn btn-sm" id="logout-btn" title="Log out">' + icon('logout') + '</button>' +
    '</div>';

  document.getElementById('topbar').innerHTML = topbar;

  document.getElementById('logout-btn').addEventListener('click', function () {
    clearSession();
    location.replace(base + 'index.html');
  });
  var toggle = document.getElementById('mode-toggle');
  if (toggle) {
    toggle.addEventListener('click', function (e) {
      e.preventDefault();
      if (isDemo()) {
        clearSession();
        location.href = base + 'index.html';
      } else {
        localStorage.setItem(KEYS.mode, 'demo');
        location.reload();
      }
    });
  }
}
