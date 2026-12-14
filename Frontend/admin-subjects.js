/* Admin - manage subjects (sequence diagram 19): list every subject with its
   owner, add / edit / delete. Real backend: /admin/subjects */

(function () {
  if (!requireAuth('../index.html')) return;
  renderShell({
    admin: true,
    title: 'Subjects',
    subtitle: 'All subjects across every account.',
    active: 'subjects'
  });

  var body = document.getElementById('subjects-body');
  var subjects = [];
  document.getElementById('add-subject').addEventListener('click', function () { openForm(null); });

  load();

  function load() {
    return API.adminSubjects().then(function (list) {
      subjects = list;
      render();
    }).catch(function (err) {
      toast(err.message, 'error');
      body.innerHTML = emptyState('Could not load subjects', err.message);
    });
  }

  function render() {
    if (!subjects.length) {
      body.innerHTML = emptyState('No subjects', 'Add the first subject with the button above.');
      return;
    }

    body.innerHTML = '<table><thead><tr>' +
      '<th>Subject</th><th>Owner</th><th>Tasks</th><th>Sessions / week</th><th class="t-right">Actions</th>' +
      '</tr></thead><tbody>' + subjects.map(function (s) {
        return '<tr>' +
          '<td style="font-weight:600">' + esc(s.name) + '</td>' +
          '<td>' + esc(s.owner) + '</td>' +
          '<td>' + s.tasks + '</td>' +
          '<td>' + s.sessions + '</td>' +
          '<td class="t-right"><div class="t-actions">' +
            '<button class="btn btn-sm" data-edit="' + s.id + '">Edit</button>' +
            '<button class="btn btn-sm btn-danger" data-delete="' + s.id + '">Delete</button>' +
          '</div></td>' +
        '</tr>';
      }).join('') + '</tbody></table>';

    body.querySelectorAll('[data-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openForm(subjects.find(function (s) { return s.id === Number(btn.getAttribute('data-edit')); }));
      });
    });

    body.querySelectorAll('[data-delete]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var subject = subjects.find(function (s) { return s.id === Number(btn.getAttribute('data-delete')); });
        if (!confirm('Delete "' + subject.name + '"? The owner\'s tasks for it are removed too.')) return;
        API.adminDeleteSubject(subject.id)
          .then(function () { toast('Subject deleted', 'success'); load(); })
          .catch(function (err) { toast(err.message, 'error'); });
      });
    });
  }

  function openForm(subject) {
    var editing = !!subject;

    API.adminUsers().then(function (owners) {
      if (!owners.length) {
        toast('There are no student accounts to own a subject yet.', 'error');
        return;
      }

      var bodyHtml =
        '<div class="field"><label for="as-name">Subject name</label>' +
          '<input id="as-name" maxlength="100" value="' + esc(editing ? subject.name : '') + '"></div>' +
        '<div class="field"><label for="as-owner">Owner</label><select id="as-owner">' +
          owners.map(function (o) {
            return '<option value="' + o.id + '"' + (editing && subject.owner_id === o.id ? ' selected' : '') + '>' + esc(o.name) + '</option>';
          }).join('') + '</select></div>' +
        '<div class="form-error" id="as-error"></div>';

      var foot = '<button class="btn" onclick="closeModal()">Cancel</button>' +
        '<button class="btn btn-primary" id="as-save">' + (editing ? 'Save changes' : 'Add subject') + '</button>';

      openModal(modalShell(editing ? 'Edit subject' : 'New subject', bodyHtml, foot));

      document.getElementById('as-save').addEventListener('click', function () {
        var payload = {
          name: document.getElementById('as-name').value.trim(),
          owner_id: Number(document.getElementById('as-owner').value)
        };
        var errBox = document.getElementById('as-error');

        if (!payload.name) {
          errBox.textContent = 'Name is required.';
          errBox.classList.add('show');
          return;
        }

        var request = editing ? API.adminUpdateSubject(subject.id, payload) : API.adminAddSubject(payload);
        request.then(function () {
          closeModal();
          toast(editing ? 'Subject updated' : 'Subject added', 'success');
          load();
        }).catch(function (err) {
          errBox.textContent = err.message;
          errBox.classList.add('show');
        });
      });
    }).catch(function (err) { toast(err.message, 'error'); });
  }
})();
