/* Login / registration screen (sequence diagram 02 - Student login).
   The admin login screen (diagram 17) is admin/login.html. */

(function () {
  var mode = 'login';
  var form = document.getElementById('auth-form');
  var errBox = document.getElementById('auth-error');
  var nameField = document.getElementById('name-field');
  var title = document.getElementById('auth-title');
  var sub = document.getElementById('auth-sub');
  var submit = document.getElementById('auth-submit');
  var tabLogin = document.getElementById('tab-login');
  var tabRegister = document.getElementById('tab-register');

  document.getElementById('api-url').textContent = CONFIG.API_BASE_URL;

  /* already logged in? go straight in */
  if (getToken()) location.replace('dashboard.html');

  function showError(message) {
    errBox.textContent = message;
    errBox.classList.add('show');
  }
  function hideError() { errBox.classList.remove('show'); }

  function setMode(next) {
    mode = next;
    var registering = mode === 'register';
    tabLogin.classList.toggle('on', !registering);
    tabRegister.classList.toggle('on', registering);
    nameField.style.display = registering ? 'block' : 'none';
    title.textContent = registering ? 'Create your account' : 'Welcome back';
    sub.textContent = registering
      ? 'It takes a few seconds and it is free.'
      : 'Log in to open your study dashboard.';
    submit.textContent = registering ? 'Create account' : 'Log in';
    document.getElementById('password').setAttribute('autocomplete', registering ? 'new-password' : 'current-password');
    hideError();
  }

  tabLogin.addEventListener('click', function () { setMode('login'); });
  tabRegister.addEventListener('click', function () { setMode('register'); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    hideError();

    var email = document.getElementById('email').value.trim();
    var password = document.getElementById('password').value;
    var name = document.getElementById('name').value.trim();

    if (!email || !password) return showError('Email and password are required.');
    if (mode === 'register' && !name) return showError('Please enter your name.');

    submit.disabled = true;
    submit.textContent = mode === 'register' ? 'Creating...' : 'Logging in...';

    var request = mode === 'register' ? API.register(name, email, password) : API.login(email, password);

    request.then(function (res) {
      setSession(res.token, res.user, 'live');
      location.href = 'dashboard.html';
    }).catch(function (err) {
      submit.disabled = false;
      submit.textContent = mode === 'register' ? 'Create account' : 'Log in';
      if (err.status === undefined) {
        showError('Cannot reach the backend at ' + CONFIG.API_BASE_URL +
          '. Start it with "python app.py", or open the demo with sample data below.');
      } else {
        showError(err.message);
      }
    });
  });

  function openDemo() {
    DemoAPI.handle('POST', '/auth/login', { email: DEMO_LOGIN.email, password: DEMO_LOGIN.password })
      .then(function (res) {
        setSession(res.token, res.user, 'demo');
        location.href = 'dashboard.html';
      });
  }

  document.getElementById('demo-btn').addEventListener('click', openDemo);

  /* ?demo=1 opens the sample-data demo straight away (handy for screenshots) */
  if (new URLSearchParams(location.search).get('demo') === '1') openDemo();
})();
