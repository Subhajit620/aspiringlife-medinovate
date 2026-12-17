document.addEventListener('DOMContentLoaded', () => {
    // ─────────────────────────────────────────────────────────────────────────
    // Backend: PHP + MongoDB (see /backend). Replaces the old Google Apps
    // Script endpoint, whose doPost() was broken (POST always failed while
    // GET worked — every login/register attempt silently failed). Same
    // request/response shape is kept below so nothing else in this file
    // (or the HTML forms) needed to change.
    // ─────────────────────────────────────────────────────────────────────────

    const authOverlay  = document.getElementById('authOverlay');
    const loginCard    = document.getElementById('loginCard');
    const registerCard = document.getElementById('registerCard');
    const closeBtn     = document.getElementById('closeAuth');

    const loginTrigger    = document.querySelectorAll('.login-trigger');
    const registerTrigger = document.querySelectorAll('.register-trigger');

    // ═══════════════════════════════════════════════════════════════════════
    // ① PASSWORD TOGGLE (Eye Icon) — works for ANY .password-toggle button
    // ═══════════════════════════════════════════════════════════════════════
    document.querySelectorAll('.password-toggle').forEach(btn => {
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            const targetId = this.getAttribute('data-target');
            const input    = document.getElementById(targetId);
            if (!input) return;

            const icon = this.querySelector('i');
            if (input.type === 'password') {
                input.type  = 'text';
                icon.classList.replace('fa-eye', 'fa-eye-slash');
            } else {
                input.type  = 'password';
                icon.classList.replace('fa-eye-slash', 'fa-eye');
            }
        });
    });

    // ═══════════════════════════════════════════════════════════════════════
    // ② PASSWORD STRENGTH INDICATOR
    // ═══════════════════════════════════════════════════════════════════════
    const registerPassword = document.getElementById('registerPassword');
    const strengthWrapper  = document.getElementById('strengthWrapper');
    const strengthLabel    = document.getElementById('strengthLabel');

    function checkStrength(password) {
        let score = 0;
        if (password.length >= 8)                    score++;
        if (/[A-Z]/.test(password))                  score++;
        if (/[0-9]/.test(password))                  score++;
        if (/[^A-Za-z0-9]/.test(password))           score++;
        return score;
    }

    if (registerPassword) {
        registerPassword.addEventListener('input', function () {
            const val = this.value;
            if (!val) {
                strengthWrapper.style.display = 'none';
                strengthWrapper.className = 'strength-wrapper';
                return;
            }
            strengthWrapper.style.display = 'block';
            const score = checkStrength(val);
            const levels = ['', 'strength-weak', 'strength-fair', 'strength-good', 'strength-strong'];
            const labels = ['', 'Weak 😟', 'Fair 🙂', 'Good 👍', 'Strong 💪'];
            strengthWrapper.className = 'strength-wrapper ' + (levels[score] || 'strength-weak');
            strengthLabel.textContent = labels[score] || 'Weak 😟';
        });
    }

    // ═══════════════════════════════════════════════════════════════════════
    // ③ FIELD VALIDATION HELPERS
    // ═══════════════════════════════════════════════════════════════════════
    function setFieldState(input, isValid, message) {
        input.classList.remove('is-valid', 'is-invalid');
        const existing = input.parentElement.querySelector('.field-error') ||
                         (input.parentElement.parentElement && input.parentElement.parentElement.querySelector('.field-error'));
        if (existing) existing.remove();

        if (isValid) {
            input.classList.add('is-valid');
        } else {
            input.classList.add('is-invalid');
            const err = document.createElement('span');
            err.className = 'field-error';
            err.textContent = message;
            // Append after the wrapper div or after the input
            const wrapper = input.closest('.password-wrapper') || input.parentElement;
            wrapper.insertAdjacentElement('afterend', err);
        }
        return isValid;
    }

    function clearFieldState(input) {
        input.classList.remove('is-valid', 'is-invalid');
        const parent = input.closest('.form-group');
        if (parent) {
            parent.querySelectorAll('.field-error').forEach(el => el.remove());
        }
    }

    // Real-time validation on blur
    function attachBlurValidation(input, validator) {
        input.addEventListener('blur', () => validator(input));
        input.addEventListener('input', () => clearFieldState(input));
    }

    // Validators
    function validateName(input) {
        const v = input.value.trim();
        if (!v)           return setFieldState(input, false, '⚠ Name is required.');
        if (v.length < 2) return setFieldState(input, false, '⚠ Name must be at least 2 characters.');
        return setFieldState(input, true, '');
    }

    function validatePhone(input) {
        const v = input.value.trim();
        if (!v) return setFieldState(input, false, '⚠ Phone / Email is required.');
        // Accept 10-digit phone OR email format
        const isPhone = /^\d{7,15}$/.test(v);
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
        if (!isPhone && !isEmail)
            return setFieldState(input, false, '⚠ Enter a valid phone number or email address.');
        return setFieldState(input, true, '');
    }

    function validateLoginId(input) {
        const v = input.value.trim();
        if (!v) return setFieldState(input, false, '⚠ Mobile / Email is required.');
        return setFieldState(input, true, '');
    }

    function validatePassword(input, isRegister = false) {
        const v = input.value;
        if (!v) return setFieldState(input, false, '⚠ Password is required.');
        if (isRegister) {
            if (v.length < 8)              return setFieldState(input, false, '⚠ Min 8 characters required.');
            if (!/[A-Z]/.test(v))          return setFieldState(input, false, '⚠ Include at least one uppercase letter.');
            if (!/[0-9]/.test(v))          return setFieldState(input, false, '⚠ Include at least one number.');
            if (!/[^A-Za-z0-9]/.test(v))   return setFieldState(input, false, '⚠ Include at least one special character (!@#$...).');
        }
        return setFieldState(input, true, '');
    }

    // ═══════════════════════════════════════════════════════════════════════
    // ④ MODAL HELPERS
    // ═══════════════════════════════════════════════════════════════════════
    // ═══════════════════════════════════════════════════════════════════════
    // ④ MODAL HELPERS
    // ═══════════════════════════════════════════════════════════════════════

    // Clear any browser-autofilled values when modal opens
    function clearAutoFill() {
        document.querySelectorAll('#registerForm input, #loginForm input').forEach(input => {
            // readonly trick: prevents autofill from firing, then we remove it
            input.setAttribute('readonly', true);
            input.value = '';
            input.classList.remove('is-valid', 'is-invalid');
            setTimeout(() => input.removeAttribute('readonly'), 100);
        });
        document.querySelectorAll('.field-error').forEach(el => el.remove());
        document.querySelectorAll('.auth-message').forEach(el => el.remove());
        if (strengthWrapper) {
            strengthWrapper.style.display = 'none';
            strengthWrapper.className = 'strength-wrapper';
        }
    }

    const openModal = (initialState = 'login') => {
        authOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';
        // Small delay so browser autofill fires first, then we clear it
        setTimeout(clearAutoFill, 50);
        initialState === 'login' ? setLoginActive() : setRegisterActive();
    };

    const closeModal = () => {
        authOverlay.classList.remove('active');
        document.body.style.overflow = '';
    };

    const setLoginActive = () => {
        loginCard.classList.remove('form-tiny', 'form-inactive');
        loginCard.classList.add('form-main');
        registerCard.classList.remove('form-main', 'form-inactive');
        registerCard.classList.add('form-tiny');
    };

    const setRegisterActive = () => {
        registerCard.classList.remove('form-tiny', 'form-inactive');
        registerCard.classList.add('form-main');
        loginCard.classList.remove('form-main', 'form-inactive');
        loginCard.classList.add('form-tiny');
    };

    // ─── Trigger Listeners ────────────────────────────────────────────────────
    loginTrigger.forEach(btn => btn.addEventListener('click', async (e) => {
        e.preventDefault();
        const saved = sessionStorage.getItem('amh_user');
        if (saved) {
            try {
                const user = JSON.parse(saved);
                // sessionStorage can outlive the real server session (idle
                // timeout, a cleared cookie, logging in elsewhere) — confirm
                // with the backend before trusting it. Skipping this used to
                // send people straight into dashboard.html only to have its
                // own (real) session check immediately bounce them back out.
                const me = await AMH_API.apiFetch('/auth/me.php').catch(() => ({ success: false }));
                if (me.success && me.data.role === 'patient') {
                    window.location.href = user.hasProfile ? 'dashboard.html' : 'account-setup.html';
                    return;
                }
                sessionStorage.removeItem('amh_user');
                sessionStorage.removeItem('amh_avatar');
                resetNavbarToLoggedOut();
            } catch (err) {}
        }
        openModal('login');
    }));

    registerTrigger.forEach(btn => btn.addEventListener('click', (e) => {
        e.preventDefault();
        if (sessionStorage.getItem('amh_user')) {
            sessionStorage.removeItem('amh_user');
            sessionStorage.removeItem('amh_avatar');
            // Best-effort: also end the real server-side session. Client state
            // is already cleared above regardless of whether this succeeds.
            AMH_API.apiFetch('/auth/logout.php', { method: 'POST' }).catch(() => {});
            window.location.href = 'index.html';
            return;
        }
        openModal('register');
    }));

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (authOverlay) {
        authOverlay.addEventListener('click', (e) => {
            if (e.target === authOverlay) closeModal();
        });
    }

    // ─── Card Swap ───────────────────────────────────────────────────────────
    if (loginCard) {
        loginCard.addEventListener('click', () => {
            if (loginCard.classList.contains('form-tiny')) setLoginActive();
        });
    }

    if (registerCard) {
        registerCard.addEventListener('click', () => {
            if (registerCard.classList.contains('form-tiny')) setRegisterActive();
        });
    }

    // ─── Stop propagation for interactive elements ────────────────────────────
    document.querySelectorAll('.auth-card input, .auth-card button, .auth-card a')
        .forEach(el => el.addEventListener('click', (e) => {
            if (!el.closest('.auth-card').classList.contains('form-tiny')) {
                e.stopPropagation();
            }
        }));

    // ═══════════════════════════════════════════════════════════════════════
    // ⑤ UI FEEDBACK
    // ═══════════════════════════════════════════════════════════════════════
    function showMessage(formEl, message, isSuccess) {
        const existing = formEl.querySelector('.auth-message');
        if (existing) existing.remove();

        const msg = document.createElement('div');
        msg.className = 'auth-message';
        msg.style.cssText = `
            margin-top: 10px;
            padding: 10px 14px;
            border-radius: 10px;
            font-size: 0.85rem;
            font-weight: 500;
            text-align: center;
            background: ${isSuccess ? '#d1fae5' : '#fee2e2'};
            color: ${isSuccess ? '#065f46' : '#991b1b'};
            border: 1px solid ${isSuccess ? '#6ee7b7' : '#fca5a5'};
        `;
        msg.textContent = message;
        formEl.appendChild(msg);
    }

    function setButtonLoading(btn, isLoading, originalText) {
        btn.disabled = isLoading;
        btn.style.opacity = isLoading ? '0.7' : '1';
        btn.innerHTML = isLoading
            ? '<i class="fas fa-spinner fa-spin me-2"></i>Please wait...'
            : originalText;
    }

    // ═══════════════════════════════════════════════════════════════════════
    // ⑥ REGISTER FORM — with blur validation + strength check
    // ═══════════════════════════════════════════════════════════════════════
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        const nameInput   = registerForm.querySelector('input[type="text"]');
        const phoneInput  = registerForm.querySelector('input[type="tel"]');
        const passInput   = document.getElementById('registerPassword');

        // Attach blur validators
        if (nameInput)  attachBlurValidation(nameInput,  validateName);
        if (phoneInput) attachBlurValidation(phoneInput, validatePhone);
        if (passInput)  attachBlurValidation(passInput,  (i) => validatePassword(i, true));

        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            // Run all validators
            const okName  = nameInput  ? validateName(nameInput)             : true;
            const okPhone = phoneInput ? validatePhone(phoneInput)            : true;
            const okPass  = passInput  ? validatePassword(passInput, true)    : true;
            if (!okName || !okPhone || !okPass) return;

            // Extra: block weak passwords
            if (passInput && checkStrength(passInput.value) < 3) {
                setFieldState(passInput, false, '⚠ Password is too weak. Use uppercase, number & symbol.');
                return;
            }

            const promoOptIn   = document.getElementById('promoRegister')?.checked || false;
            const submitBtn    = registerForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            setButtonLoading(submitBtn, true, originalText);

            try {
                const result = await AMH_API.apiFetch('/auth/patient-register.php', {
                    method: 'POST',
                    body: {
                        name:     nameInput.value.trim(),
                        mobile:   phoneInput.value.trim(),
                        password: passInput.value,
                        promo:    promoOptIn
                    }
                });
                showMessage(registerForm, result.message, result.success);

                if (result.success) {
                    registerForm.reset();
                    if (strengthWrapper) { strengthWrapper.style.display = 'none'; strengthWrapper.className = 'strength-wrapper'; }
                    setTimeout(() => setLoginActive(), 2000);
                }
            } catch (err) {
                showMessage(registerForm, '⚠ ' + (err.message || 'Connection failed. Please try again.'), false);
            } finally {
                setButtonLoading(submitBtn, false, originalText);
            }
        });
    }

    // ═══════════════════════════════════════════════════════════════════════
    // ⑦ LOGIN FORM — with validation
    // ═══════════════════════════════════════════════════════════════════════
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        const mobileInput = loginForm.querySelector('input[type="text"]');
        const passInput   = document.getElementById('loginPassword');

        if (mobileInput) attachBlurValidation(mobileInput, validateLoginId);
        if (passInput)   attachBlurValidation(passInput,   (i) => validatePassword(i, false));

        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const okId   = mobileInput ? validateLoginId(mobileInput)      : true;
            const okPass = passInput   ? validatePassword(passInput, false) : true;
            if (!okId || !okPass) return;

            const submitBtn    = loginForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            setButtonLoading(submitBtn, true, originalText);

            try {
                const result = await AMH_API.apiFetch('/auth/patient-login.php', {
                    method: 'POST',
                    body: {
                        mobile:   mobileInput.value.trim(),
                        password: passInput.value
                    }
                });

                if (result.success) {
                    // ── Save session FIRST, then navigate ─────────────────────
                    const userData = {
                        name:       result.name   || 'User',
                        mobile:     mobileInput.value.trim(),
                        hasProfile: result.hasProfile || false
                    };
                    sessionStorage.setItem('amh_user', JSON.stringify(userData));

                    // Show success then navigate
                    showMessage(loginForm, '✅ ' + result.message, true);
                    submitBtn.innerHTML = '<i class="fas fa-check me-1"></i> Redirecting...';

                    // Navigate after short delay — always to account-setup first
                    // account-setup will auto-redirect to dashboard if profile exists
                    setTimeout(() => {
                        if (result.hasProfile) {
                            window.location.replace('dashboard.html');
                        } else {
                            window.location.replace('account-setup.html');
                        }
                    }, 1000);

                } else {
                    showMessage(loginForm, result.message, false);
                    setButtonLoading(submitBtn, false, originalText);
                }
            } catch (err) {
                showMessage(loginForm, '⚠ ' + (err.message || 'Connection failed. Please try again.'), false);
                setButtonLoading(submitBtn, false, originalText);
            }
        });
    }

    // ═══════════════════════════════════════════════════════════════════════
    // ⑧ NAVBAR UPDATE after Login
    // ═══════════════════════════════════════════════════════════════════════
    function updateNavbarForLoggedInUser(name) {
        document.querySelectorAll('.login-trigger').forEach(btn => {
            btn.innerHTML = `<i class="fas fa-user me-1"></i>${name}`;
            btn.style.background = 'rgba(255,255,255,0.2)';
        });

        document.querySelectorAll('.register-trigger').forEach(btn => {
            btn.innerHTML = '<i class="fas fa-sign-out-alt me-1"></i>Logout';
        });
    }

    // Undoes the above — used when a cached "logged in" flag turns out to be
    // stale (real server session expired/missing), so the nav goes back to
    // Login/Register instead of showing a name for a session that's gone.
    function resetNavbarToLoggedOut() {
        document.querySelectorAll('.login-trigger').forEach(btn => {
            btn.innerHTML = '<i class="fas fa-sign-in-alt me-1"></i>Login';
            btn.style.background = '';
        });
        document.querySelectorAll('.register-trigger').forEach(btn => {
            btn.innerHTML = '<i class="fas fa-user-plus me-1"></i>Register';
        });
    }

    // ─── Restore session on page load ─────────────────────────────────────────
    const savedUser = sessionStorage.getItem('amh_user');
    if (savedUser) {
        try {
            const user = JSON.parse(savedUser);
            updateNavbarForLoggedInUser(user.name);
        } catch (e) {
            sessionStorage.removeItem('amh_user');
        }
    }
});
