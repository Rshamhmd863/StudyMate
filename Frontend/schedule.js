/* Study schedule screen: weekly calendar + create / update / delete sessions.
   Sequence diagrams 13 and 14. The backend returns 409 when two sessions
   overlap, and the error is shown inside the form. */

(function () {
  if (!requireAuth()) return;
  renderShell({
    title: 'Study schedule',
    subtitle: 'Your fixed study slots for the week.',
    active: 'schedule'
  });

  var DAYS = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
  var params = new URLSearchParams(location.search);
  var weekBox = document.getElementById('week');
  var subjects = [];
  var week = {};

  document.getElementById('add-session').addEventListener('click', function () { openForm(null); });

  load();

  function todayName() {
    return ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][new Date().getDay()];
  }

  function cap(day) { return day.charAt(0).toUpperCase() + day.slice(1); }

  async function load() {
    weekBox.innerHTML = '<div class="day-col"><div class="skel" style="width:60%"></div></div>'.repeat(7);
    try {
      var results = await Promise.all([API.getWeek(), API.getSubjects()]);
      week = results[0];
      subjects = results[1];
      render();
      if (params.get('new') === '1' && !document.getElementById('modal-backdrop')) openForm(null);
    } catch (err) {
      toast(err.message, 'error');
      weekBox.innerHTML = '<div class="empty" style="grid-column:1/-1"><h3>Could not load the schedule</h3><p>' +
        esc(err.message) + '</p></div>';
    }
  }

  function minutes(item) {
    var s = item.start_time.split(':'), e = item.end_time.split(':');
    return (Number(e[0]) * 60 + Number(e[1])) - (Number(s[0]) * 60 + Number(s[1]));
  }

  function render() {
    var totalMinutes = 0;
    var today = todayName();

    weekBox.innerHTML = DAYS.map(function (day) {
      var items = week[day] || [];
      items.forEach(function (item) { totalMinutes += minutes(item); });
      var isToday = day === today;

      return '<div class="day-col' + (isToday ? ' today' : '') + '">' +
        '<h4><span>' + cap(day) + (isToday ? ' &middot; today' : '') + '</span>' +
          '<span>' + (items.length ? items.length : '') + '</span></h4>' +
        (items.length ? items.map(function (item) {
          return '<div class="session">' +
            '<div class="s-sub">' + esc(item.subject_name || 'Study session') + '</div>' +
            '<div class="s-time">' + fmtTime(item.start_time) + ' - ' + fmtTime(item.end_time) + '</div>' +
            (item.note ? '<div class="s-note">' + esc(item.note) + '</div>' : '') +
            '<div class="s-actions">' +
              '<button data-edit="' + item.id + '">edit</button>' +
              '<button data-delete="' + item.id + '">delete</button>' +
            '</div>' +
          '</div>';
        }).join('') : '<div class="muted" style="font-size:12px">No sessions</div>') +
      '</div>';
    }).join('');

    document.getElementById('week-total').textContent =
      Math.round((totalMinutes / 60) * 10) / 10 + ' hours planned';

    weekBox.querySelectorAll('[data-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = Number(btn.getAttribute('data-edit'));
        var item = null;
        DAYS.forEach(function (d) { (week[d] || []).forEach(function (x) { if (x.id === id) item = x; }); });
        openForm(item);
      });
    });

    weekBox.querySelectorAll('[data-delete]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = Number(btn.getAttribute('data-delete'));
        if (!confirm('Delete this study session?')) return;
        API.deleteSession(id)
          .then(function () { toast('Session deleted', 'success'); load(); })
          .catch(function (err) { toast(err.message, 'error'); });
      });
    });
  }

  function openForm(item) {
    var editing = !!item;
    var dayOptions = DAYS.map(function (d) {
      var selected = editing && item.day === d ? ' selected' : (!editing && d === todayName() ? ' selected' : '');
      return '<option value="' + d + '"' + selected + '>' + cap(d) + '</option>';
    }).join('');

    var subjectOptions = subjects.map(function (s) {
      var selected = editing && item.subject_id === s.id ? ' selected' : '';
      return '<option value="' + s.id + '"' + selected + '>' + esc(s.name) + '</option>';
    }).join('');

    var bodyHtml =
      '<div class="field"><label for="c-subject">Subject</label>' +
        '<select id="c-subject">' + subjectOptions + '</select></div>' +
      '<div class="field"><label for="c-day">Day</label><select id="c-day">' + dayOptions + '</select></div>' +
      '<div class="row2">' +
        '<div class="field"><label for="c-start">Start time</label>' +
          '<input id="c-start" type="time" value="' + (editing ? item.start_time : '10:00') + '"></div>' +
        '<div class="field"><label for="c-end">End time</label>' +
          '<input id="c-end" type="time" value="' + (editing ? item.end_time : '11:00') + '"></div>' +
      '</div>' +
      '<div class="field"><label for="c-note">Note <span class="muted">(optional)</span></label>' +
        '<input id="c-note" maxlength="200" placeholder="e.g. Revision before quiz" value="' +
        esc(editing ? (item.note || '') : '') + '"></div>' +
      '<div class="form-error" id="c-error"></div>';

    var foot = '<button class="btn" onclick="closeModal()">Cancel</button>' +
      '<button class="btn btn-primary" id="c-save">' + (editing ? 'Save changes' : 'Add session') + '</button>';

    openModal(modalShell(editing ? 'Edit study session' : 'New study session', bodyHtml, foot));

    if (!subjects.length) {
      var err0 = document.getElementById('c-error');
      err0.textContent = 'Add a subject first - every session belongs to one subject.';
      err0.classList.add('show');
    }

    document.getElementById('c-save').addEventListener('click', async function () {
      var errBox = document.getElementById('c-error');
      errBox.classList.remove('show');

      var payload = {
        subject_id: document.getElementById('c-subject').value ? Number(document.getElementById('c-subject').value) : null,
        day: document.getElementById('c-day').value,
        start_time: document.getElementById('c-start').value,
        end_time: document.getElementById('c-end').value,
        note: document.getElementById('c-note').value.trim()
      };

      if (!payload.subject_id) {
        errBox.textContent = 'Choose a subject.';
        errBox.classList.add('show');
        return;
      }
      if (!payload.start_time || !payload.end_time) {
        errBox.textContent = 'Start and end time are required.';
        errBox.classList.add('show');
        return;
      }
      if (payload.end_time <= payload.start_time) {
        errBox.textContent = 'End time must be after start time.';
        errBox.classList.add('show');
        return;
      }

      this.disabled = true;
      try {
        if (editing) await API.updateSession(item.id, payload);
        else await API.addSession(payload);
        closeModal();
        toast(editing ? 'Session updated' : 'Study session added', 'success');
        load();
      } catch (err) {
        this.disabled = false;
        var message = err.message;
        if (err.status === 409 && err.data && err.data.conflict_with) {
          var c = err.data.conflict_with;
          message = 'This time overlaps with ' + (c.subject_name || 'another session') + ' (' +
            fmtTime(c.start_time) + ' - ' + fmtTime(c.end_time) + ' on ' + cap(c.day) + ').';
        }
        errBox.textContent = message;
        errBox.classList.add('show');
      }
    });
  }
})();
