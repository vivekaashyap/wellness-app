// js/auth.js
// Handles the login and register forms. Each form is optional on the page
// (only one exists per page), so we guard with `if (form)`.

document.addEventListener('DOMContentLoaded', () => {
  redirectIfLoggedIn();

  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideError('login-error');

      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;
      const submitBtn = loginForm.querySelector('button[type="submit"]');

      setLoading(submitBtn, true, 'Signing in...');
      try {
        const res = await apiRequest('/auth/login', {
          method: 'POST',
          auth: false,
          body: { email, password },
        });
        Auth.setSession(res.data.token, res.data);
        window.location.href = 'dashboard.html';
      } catch (err) {
        showError('login-error', err.message);
      } finally {
        setLoading(submitBtn, false, 'Sign In');
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideError('register-error');

      const name = document.getElementById('register-name').value.trim();
      const email = document.getElementById('register-email').value.trim();
      const password = document.getElementById('register-password').value;
      const confirmPassword = document.getElementById('register-confirm').value;
      const submitBtn = registerForm.querySelector('button[type="submit"]');

      if (password !== confirmPassword) {
        showError('register-error', 'Passwords do not match');
        return;
      }
      if (password.length < 6) {
        showError('register-error', 'Password must be at least 6 characters');
        return;
      }

      setLoading(submitBtn, true, 'Creating account...');
      try {
        const res = await apiRequest('/auth/register', {
          method: 'POST',
          auth: false,
          body: { name, email, password },
        });
        Auth.setSession(res.data.token, res.data);
        window.location.href = 'dashboard.html';
      } catch (err) {
        showError('register-error', err.message);
      } finally {
        setLoading(submitBtn, false, 'Create Account');
      }
    });
  }
});

function showError(elId, message) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
}

function hideError(elId) {
  const el = document.getElementById(elId);
  if (el) el.classList.remove('show');
}

function setLoading(btn, isLoading, label) {
  if (!btn) return;
  btn.disabled = isLoading;
  btn.textContent = label;
}
