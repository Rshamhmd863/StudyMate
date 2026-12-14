/* Admin login (sequence diagram 17): POST /admin/login.
   The backend only accepts an account whose role is "admin". */

(function () {
  var current = getUser();
  if (getToken() && current && current.role === 'admin') location.replace('users.html');

  var form = document.getElementById('admin-form');
  var errBox = document.getElementById('admin-error');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errBox.classList.remove('show');

    var email = document.getElementById('email').value.trim();
    var password = document.getElementById('password').value;

    API.adminLogin(email, password).then(function (res) {
      setSession(res.token, res.user, 'live');
      location.href = 'users.html';
    }).catch(function (err) {
      errBox.textContent = err.status === undefined
        ? 'Cannot reach the backend at ' + CONFIG.API_BASE_URL + '. Start it with "python app.py".'
        : err.message;
      errBox.classList.add('show');
    });
  });
})();
