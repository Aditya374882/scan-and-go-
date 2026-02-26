// ============================================
// Auth Module - Login, Register, Profile
// ============================================

// ---- Login ----
async function handleLogin(e) {
    e.preventDefault();
    const btn = document.getElementById('loginBtn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Logging in...';

    try {
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        const data = await api('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });

        // Store token and user
        APP.token = data.token;
        APP.user = data.user;
        localStorage.setItem('sg_token', data.token);

        updateAuthUI();
        showToast(`Welcome back, ${data.user.name}!`, 'success');

        // Redirect admin to admin dashboard
        if (data.user.role === 'admin') {
            window.location.href = '/admin.html';
            return;
        }

        loadCartBadge();
        navigateTo('home');
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<span class="material-symbols-outlined">login</span> Login';
    }
}

// ---- Register ----
async function handleRegister(e) {
    e.preventDefault();
    const btn = document.getElementById('registerBtn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Creating account...';

    try {
        const name = document.getElementById('regName').value;
        const email = document.getElementById('regEmail').value;
        const phone = document.getElementById('regPhone').value;
        const password = document.getElementById('regPassword').value;

        const data = await api('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ name, email, phone, password })
        });

        APP.token = data.token;
        APP.user = data.user;
        localStorage.setItem('sg_token', data.token);

        updateAuthUI();
        showToast('Account created successfully!', 'success');
        navigateTo('home');
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<span class="material-symbols-outlined">person_add</span> Create Account';
    }
}

// ---- Logout ----
function logout() {
    APP.token = null;
    APP.user = null;
    APP.cart = null;
    localStorage.removeItem('sg_token');
    updateAuthUI();
    document.getElementById('cartBadge').textContent = '0';
    showToast('Logged out successfully', 'info');
    navigateTo('home');
}

// ---- Load Profile ----
async function loadProfile() {
    try {
        const data = await api('/auth/profile');
        const user = data.user;

        document.getElementById('profileName').textContent = user.name;
        document.getElementById('profileEmail').textContent = user.email;
        document.getElementById('profileRole').textContent = user.role;
        document.getElementById('profName').value = user.name;
        document.getElementById('profPhone').value = user.phone || '';
        document.getElementById('profStreet').value = user.address?.street || '';
        document.getElementById('profCity').value = user.address?.city || '';
        document.getElementById('profState').value = user.address?.state || '';
        document.getElementById('profZip').value = user.address?.zip || '';

        // Login history
        const historyContainer = document.getElementById('loginHistoryList');
        if (data.loginHistory && data.loginHistory.length > 0) {
            historyContainer.innerHTML = data.loginHistory.map(entry => `
        <div class="login-entry">
          <div>
            <span class="material-symbols-outlined ${entry.status === 'success' ? 'login-success' : 'login-failed'}">
              ${entry.status === 'success' ? 'check_circle' : 'cancel'}
            </span>
            <span style="margin-left:8px">${entry.status === 'success' ? 'Successful Login' : 'Failed Attempt'}</span>
          </div>
          <div>
            <span style="color:var(--text-tertiary)">${entry.ipAddress}</span>
            <span style="margin-left:12px">${new Date(entry.loginAt).toLocaleString('en-IN')}</span>
          </div>
        </div>
      `).join('');
        }
    } catch (err) {
        showToast('Failed to load profile', 'error');
    }
}

// ---- Update Profile ----
async function updateProfile(e) {
    e.preventDefault();
    try {
        const data = await api('/auth/profile', {
            method: 'PUT',
            body: JSON.stringify({
                name: document.getElementById('profName').value,
                phone: document.getElementById('profPhone').value,
                address: {
                    street: document.getElementById('profStreet').value,
                    city: document.getElementById('profCity').value,
                    state: document.getElementById('profState').value,
                    zip: document.getElementById('profZip').value
                }
            })
        });

        APP.user = data.user;
        updateAuthUI();
        showToast('Profile updated successfully!', 'success');
        loadProfile();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
