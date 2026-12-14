/* Small shared helpers: escaping, date formatting, toasts, modals, charts. */

function esc(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* ---------- dates ---------- */
/* Backend sends ISO strings ("2026-12-20T18:00:00") and times as "14:30". */
function toDate(value) {
  if (!value) return null;
  var d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

function fmtDateTime(value) {
  var d = toDate(value);
  if (!d) return 'No due date';
  return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }) +
    ' at ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function fmtDate(value) {
  var d = toDate(value);
  if (!d) return '-';
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function fmtTime(hhmm) {
  if (!hhmm) return '';
  var parts = String(hhmm).split(':');
  var h = parseInt(parts[0], 10), m = parts[1] || '00';
  var ampm = h >= 12 ? 'PM' : 'AM';
  var h12 = h % 12 === 0 ? 12 : h % 12;
  return h12 + ':' + m + ' ' + ampm;
}

/* "Today", "Tomorrow", "in 3 days", "2 days overdue" */
function relDay(value) {
  var d = toDate(value);
  if (!d) return '';
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var that = new Date(d); that.setHours(0, 0, 0, 0);
  var days = Math.round((that - today) / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  if (days < 0) return Math.abs(days) + ' days ago';
  return 'in ' + days + ' days';
}

function isOverdue(task) {
  if (!task || task.completed || !task.due_date) return false;
  var d = toDate(task.due_date);
  return d ? d.getTime() < Date.now() : false;
}

/* For <input type="datetime-local"> */
function toLocalInput(value) {
  var d = toDate(value);
  if (!d) return '';
  var pad = function (n) { return String(n).padStart(2, '0'); };
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
    'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

/* ---------- toasts ---------- */
function toast(message, type) {
  var wrap = document.querySelector('.toast-wrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.className = 'toast-wrap';
    document.body.appendChild(wrap);
  }
  var el = document.createElement('div');
  el.className = 'toast ' + (type || '');
  el.textContent = message;
  wrap.appendChild(el);
  setTimeout(function () { el.remove(); }, 3800);
}

/* ---------- modal ---------- */
function openModal(html) {
  closeModal();
  var wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.id = 'modal-backdrop';
  wrap.innerHTML = html;
  wrap.addEventListener('click', function (e) { if (e.target === wrap) closeModal(); });
  document.body.appendChild(wrap);
  var first = wrap.querySelector('input, select, textarea');
  if (first) first.focus();
  return wrap;
}

function closeModal() {
  var el = document.getElementById('modal-backdrop');
  if (el) el.remove();
}

function modalShell(title, bodyHtml, footHtml) {
  return '<div class="modal">' +
    '<div class="modal-head"><h2>' + esc(title) + '</h2>' +
    '<button class="x" onclick="closeModal()" aria-label="Close">&times;</button></div>' +
    '<div class="modal-body">' + bodyHtml + '</div>' +
    (footHtml ? '<div class="modal-foot">' + footHtml + '</div>' : '') +
    '</div>';
}

/* ---------- badges ---------- */
function priorityBadge(priority) {
  var p = priority || 'medium';
  return '<span class="badge badge-' + esc(p) + '">' + esc(p.charAt(0).toUpperCase() + p.slice(1)) + '</span>';
}

/* ---------- charts (plain SVG / CSS, no chart library needed) ---------- */
function donut(percent, opts) {
  opts = opts || {};
  var size = opts.size || 150;
  var stroke = opts.stroke || 15;
  var color = opts.color || '#4f46e5';
  var pct = Math.max(0, Math.min(100, Number(percent) || 0));
  var r = (size - stroke) / 2;
  var c = 2 * Math.PI * r;
  var off = c * (1 - pct / 100);
  var cx = size / 2;
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" role="img">' +
    '<circle cx="' + cx + '" cy="' + cx + '" r="' + r + '" fill="none" stroke="#eef0f7" stroke-width="' + stroke + '"/>' +
    '<circle cx="' + cx + '" cy="' + cx + '" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="' + stroke +
    '" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) +
    '" transform="rotate(-90 ' + cx + ' ' + cx + ')"/>' +
    '<text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" font-size="' + Math.round(size / 5.4) +
    '" font-weight="700" fill="#1c1e2b">' + (Math.round(pct * 10) / 10) + '%</text>' +
    '</svg>';
}

/* Vertical bar chart: items = [{label, value}] */
function barChart(items, opts) {
  opts = opts || {};
  var max = Math.max.apply(null, items.map(function (i) { return i.value; }).concat([opts.minMax || 1]));
  var html = '<div class="bars">';
  items.forEach(function (item) {
    var h = Math.max(4, Math.round((item.value / max) * 100));
    html += '<div class="col">' +
      '<div style="font-size:11.5px;font-weight:600;color:#414561">' + esc(item.value) + '</div>' +
      '<div class="fill" style="height:' + h + '%;' + (opts.color ? 'background:' + opts.color : '') + '"></div>' +
      '<div class="cap">' + esc(item.label) + '</div>' +
      '</div>';
  });
  return html + '</div>';
}

/* Line icons used inside lists and empty states (no emoji fonts needed). */
const UI_ICONS = {
  bell: '<path d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5.5 2 6H4c.5-.5 2-2 2-6z"/><path d="M10 19a2 2 0 0 0 4 0"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M8 7h8M8 11h5"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'
};

function svgIcon(name, size, className) {
  size = size || 18;
  return '<svg class="' + (className || '') + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" ' +
    'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ' +
    'style="flex:none">' + (UI_ICONS[name] || '') + '</svg>';
}

function emptyState(title, text, iconName) {
  return '<div class="empty"><div class="big">' + svgIcon(iconName || 'book', 34, 'ico') + '</div>' +
    '<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p></div>';
}

function skeletonRows(rows) {
  var html = '';
  for (var i = 0; i < (rows || 3); i++) {
    html += '<div style="padding:14px 20px;border-bottom:1px solid var(--line)"><div class="skel" style="width:' +
      (40 + (i % 3) * 15) + '%"></div></div>';
  }
  return html;
}
