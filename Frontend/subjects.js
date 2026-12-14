/* Subjects screen: list / add / update / delete.
   Sequence diagrams 03, 04, 05, 06. */

(function () {
  if (!requireAuth()) return;
  renderShell({
    title: 'Subjects',
    subtitle: 'The courses you are studying this term.',
    active: 'subjects'
  });

  var grid = document.getElementById('subjects-grid');

  document.getElementById('add-subject').addEventListener('click', function () { openForm(null); });

  load();

  async function load() {
    grid.innerHTML = '<div class="card card-pad"><div class="skel" style="width:70%"></div></div>' +
      '<div class="card card-pad"><div class="skel" style="width:70%"></div></div>' +
      '<div class="card card-pad"><div class="skel" style="width:70%"></div></div>';
    try {
      var results = await Promise.all([API.getSubjects(), API.getProgress()]);
      render(results[0], results[1].subjects || []);
    } catch (err) {
      toast(err.message, 'error');
      grid.innerHTML = '<div class="card" style="grid-column:1/-1"><div class="empty"><h3>Could not load subjects</h3><p>' +
        esc(err.message) + '</p></div></div>';
    }
  }

  function subjectLine(subject) {
    var parts = [];
    if (subject.subject_code) parts.push(esc(subject.subject_code));
    if (subject.instructor_name) parts.push(esc(subject.instructor_name));
    return parts.length ? parts.join(' &middot; ') : 'No code or instructor';
  }

  function render(subjects, stats) {
    if (!subjects.length) {
      grid.innerHTML = '<div class="card" style="grid-column:1/-1">' +
        emptyState('No subjects yet', 'Add your first subject, then you can attach tasks and study sessions to it.') +
        '</div>';
      return;
    }

    grid.innerHTML = subjects.map(function (subject) {
      var s = stats.find(function (x) { return x.subject_id === subject.id; }) ||
        { total_tasks: 0, completed_tasks: 0, pending_tasks: 0, percentage: 0, weekly_study_hours: 0 };
      return '<div class="card card-pad" style="display:flex;flex-direction:column">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">' +
          '<div style="display:flex;gap:11px;align-items:center">' +
            '<div class="avatar-sm" style="width:38px;height:38px;border-radius:11px;font-size:15px">' +
              esc(subject.name.charAt(0).toUpperCase()) + '</div>' +
            '<div><h3>' + esc(subject.name) + '</h3>' +
            '<div class="muted" style="font-size:12.5px">' + subjectLine(subject) + '</div></div>' +
          '</div>' +
        '</div>' +

        '<div style="margin-top:16px">' +
          '<div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:6px">' +
            '<span class="muted">' + s.completed_tasks + ' of ' + s.total_tasks + ' tasks done</span>' +
            '<b>' + s.percentage + '%</b>' +
          '</div>' +
          '<div class="bar"><span style="width:' + Math.min(100, s.percentage) + '%"></span></div>' +
        '</div>' +

        '<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">' +
          '<span class="badge">' + s.pending_tasks + ' pending</span>' +
          '<span class="badge">' + s.weekly_study_hours + ' h / week</span>' +
        '</div>' +

        '<div style="display:flex;gap:8px;margin-top:16px;border-top:1px solid var(--line);padding-top:12px">' +
          '<button class="btn btn-sm" data-edit="' + subject.id + '">Edit</button>' +
          '<a class="btn btn-sm" href="tasks.html?subject_id=' + subject.id + '">Tasks</a>' +
          '<button class="btn btn-sm btn-danger" data-delete="' + subject.id + '" style="margin-left:auto">Delete</button>' +
        '</div>' +
      '</div>';
    }).join('');

    grid.querySelectorAll('[data-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = Number(btn.getAttribute('data-edit'));
        openForm(subjects.find(function (s) { return s.id === id; }));
      });
    });

    grid.querySelectorAll('[data-delete]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = Number(btn.getAttribute('data-delete'));
        var subject = subjects.find(function (s) { return s.id === id; });
        if (!confirm('Delete "' + subject.name + '"?\nIts tasks and study sessions will be deleted too.')) return;
        API.deleteSubject(id)
          .then(function () { toast('Subject deleted', 'success'); load(); })
          .catch(function (err) { toast(err.message, 'error'); });
      });
    });
  }

  function openForm(subject) {
    var editing = !!subject;
    var body =
      '<div class="field"><label for="s-name">Subject name</label>' +
        '<input id="s-name" maxlength="100" placeholder="e.g. Database Systems" value="' + esc(editing ? subject.name : '') + '">' +
      '</div>' +
      '<div class="row2">' +
        '<div class="field"><label for="s-code">Subject code <span class="muted">(optional)</span></label>' +
          '<input id="s-code" maxlength="20" placeholder="e.g. CS301" value="' + esc(editing ? (subject.subject_code || '') : '') + '"></div>' +
        '<div class="field"><label for="s-instructor">Instructor <span class="muted">(optional)</span></label>' +
          '<input id="s-instructor" maxlength="100" placeholder="e.g. Dr. Safaa" value="' + esc(editing ? (subject.instructor_name || '') : '') + '"></div>' +
      '</div>' +
      '<div class="form-error" id="s-error"></div>';

    var foot = '<button class="btn" onclick="closeModal()">Cancel</button>' +
      '<button class="btn btn-primary" id="s-save">' + (editing ? 'Save changes' : 'Add subject') + '</button>';

    openModal(modalShell(editing ? 'Edit subject' : 'New subject', body, foot));

    document.getElementById('s-save').addEventListener('click', async function () {
      var name = document.getElementById('s-name').value.trim();
      var payload = {
        name: name,
        subject_code: document.getElementById('s-code').value.trim(),
        instructor_name: document.getElementById('s-instructor').value.trim()
      };
      var errBox = document.getElementById('s-error');
      errBox.classList.remove('show');

      if (!name) {
        errBox.textContent = 'Name is required.';
        errBox.classList.add('show');
        return;
      }

      this.disabled = true;
      try {
        if (editing) await API.updateSubject(subject.id, payload);
        else await API.addSubject(payload);
        closeModal();
        toast(editing ? 'Subject updated' : 'Subject added', 'success');
        load();
      } catch (err) {
        this.disabled = false;
        errBox.textContent = err.message;
        errBox.classList.add('show');
      }
    });
  }
})();
