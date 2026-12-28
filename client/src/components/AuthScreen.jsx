import { useEffect, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { forgotPasswordRequest, resetPasswordRequest } from '../api/http.js';
import { useAuth } from '../context/AuthContext.jsx';
import { IconAlert } from './Icons.jsx';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HAS_GOOGLE_CLIENT_ID = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

const PASSWORD_RULES = [
  { key: 'length', label: 'At least 8 characters', test: (pw) => pw.length >= 8 },
  { key: 'uppercase', label: 'One uppercase letter', test: (pw) => /[A-Z]/.test(pw) },
  { key: 'lowercase', label: 'One lowercase letter', test: (pw) => /[a-z]/.test(pw) },
  { key: 'number', label: 'One number', test: (pw) => /[0-9]/.test(pw) },
  {
    key: 'special',
    label: 'One special character',
    test: (pw) => /[^A-Za-z0-9]/.test(pw),
  },
];

function getPasswordError(password) {
  if (!password) return 'Password is required';
  const missing = PASSWORD_RULES.filter((rule) => !rule.test(password));
  if (missing.length > 0) {
    return 'Password does not meet all requirements below.';
  }
  return '';
}

function PasswordChecklist({ password }) {
  return (
    <ul className="password-checklist" aria-label="Password requirements" aria-live="polite">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(password);
        return (
          <li key={rule.key} className={`pw-rule ${met ? 'is-met' : ''}`}>
            {met ? (
              <svg
                className="pw-rule-check"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            ) : (
              <span className="pw-rule-dot" aria-hidden="true" />
            )}
            <span>{rule.label}</span>
          </li>
        );
      })}
    </ul>
  );
}

function getGoogleButtonWidth() {
  if (typeof window === 'undefined') return '334';
  const clamped = Math.max(220, Math.min(334, Math.floor(window.innerWidth - 88)));
  return String(clamped);
}

function PasswordEyeIcon({ visible }) {
  if (visible) {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    );
  }

  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export default function AuthScreen({
  initialMode = 'login',
  resetToken = '',
  onClearResetToken,
  onBackToHome,
}) {
  const { login, register, loginWithGoogle } = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [resetDone, setResetDone] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [googleWidth, setGoogleWidth] = useState(getGoogleButtonWidth);

  const isRegister = mode === 'register';
  const isForgot = mode === 'forgot';
  const isReset = mode === 'reset';

  useEffect(() => {
    const handleResize = () => setGoogleWidth(getGoogleButtonWidth());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const switchMode = (nextMode) => {
    if (nextMode === mode || isSubmitting) return;
    setMode(nextMode);
    setFieldErrors({});
    setFormError('');
    setFormSuccess('');
    setResetDone(false);
    setShowPassword(false);
    setShowConfirmPassword(false);
    setPasswordTouched(false);
  };

  const clearFieldError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (formError) setFormError('');
    if (formSuccess) setFormSuccess('');
  };

  const validateAuth = () => {
    const errors = {};
    if (isRegister && !name.trim()) {
      errors.name = 'Name is required';
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errors.email = 'Email is required';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address';
    }

    if (!password) {
      errors.password = 'Password is required';
    } else if (isRegister) {
      const pwError = getPasswordError(password);
      if (pwError) errors.password = pwError;
    }

    return errors;
  };

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setFormSuccess('');
    if (isRegister) setPasswordTouched(true);

    const errors = validateAuth();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    try {
      if (isRegister) {
        await register(name.trim(), email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
    } catch (error) {
      if (error?.errors && Object.keys(error.errors).length > 0) {
        setFieldErrors(error.errors);
      }
      setFormError(error?.message || 'Authentication failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setFormSuccess('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setFieldErrors({ email: 'Enter a valid email address' });
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await forgotPasswordRequest(trimmedEmail);
      setFormSuccess(
        data?.message ||
          'If an account exists for that email, a reset link has been sent.'
      );
    } catch (error) {
      setFormError(error?.message || 'Could not send reset link. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    setFormSuccess('');
    setPasswordTouched(true);

    const errors = {};
    const pwError = getPasswordError(password);
    if (pwError) {
      errors.password = pwError;
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your new password';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await resetPasswordRequest(resetToken, password);
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setShowConfirmPassword(false);
      setPasswordTouched(false);
      setResetDone(true);
      setFormSuccess(data?.message || 'Password updated. You can now sign in.');
      if (onClearResetToken) onClearResetToken();
    } catch (error) {
      setFormError(error?.message || 'This reset link is invalid or has expired.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setFormError('');
    setFormSuccess('');
    setFieldErrors({});

    const credential = credentialResponse?.credential;
    if (!credential) {
      setFormError('Google did not return a credential token. Please try again.');
      return;
    }

    setIsSubmitting(true);
    try {
      await loginWithGoogle(credential);
    } catch (error) {
      setFormError(error?.message || 'Google sign-in failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleError = () => {
    setFormError('Google sign-in was cancelled or failed. Please try again.');
  };

  const handleBack = () => {
    if (onClearResetToken && isReset) onClearResetToken();
    onBackToHome();
  };

  return (
    <div className="auth-page">
      {onBackToHome && (
        <header className="auth-topbar">
          <button type="button" className="auth-back-btn" onClick={handleBack}>
            &larr; Back to home
          </button>
        </header>
      )}

      <main className="auth-center">
        <div className="auth-card">
          <div className="auth-brand">
            <img src="/favicon.svg" alt="" className="auth-brand-logo" />
            <span className="auth-brand-name">JobTrack</span>
          </div>

          {isForgot ? (
            <form className="auth-form" onSubmit={handleForgotSubmit} noValidate>
              <div className="auth-heading">
                <h1>Reset your password</h1>
                <p>Enter your email and we will send you a reset link.</p>
              </div>

              {formError && (
                <div className="alert alert-error" role="alert">
                  <IconAlert className="icon-sm" />
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div className="alert alert-success" role="status" aria-live="polite">
                  <span>{formSuccess}</span>
                </div>
              )}

              <div className="auth-field">
                <label htmlFor="auth-email">Email</label>
                <input
                  id="auth-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                  className={fieldErrors.email ? 'has-error' : ''}
                  autoComplete="email"
                  autoFocus
                  disabled={isSubmitting}
                />
                {fieldErrors.email && (
                  <span className="field-error" role="alert">
                    {fieldErrors.email}
                  </span>
                )}
              </div>

              <button type="submit" className="auth-submit" disabled={isSubmitting}>
                {isSubmitting ? 'Sending reset link...' : 'Send reset link'}
              </button>

              <button
                type="button"
                className="auth-inline-back"
                onClick={() => switchMode('login')}
                disabled={isSubmitting}
              >
                Back to sign in
              </button>
            </form>
          ) : isReset ? (
            <form className="auth-form" onSubmit={handleResetSubmit} noValidate>
              <div className="auth-heading">
                <h1>Choose a new password</h1>
                <p>
                  {resetDone
                    ? 'Your password has been updated.'
                    : 'Enter a new password for your account.'}
                </p>
              </div>

              {formError && (
                <div className="alert alert-error" role="alert">
                  <IconAlert className="icon-sm" />
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div className="alert alert-success" role="status" aria-live="polite">
                  <span>{formSuccess}</span>
                </div>
              )}

              {resetDone ? (
                <button
                  type="button"
                  className="auth-submit"
                  onClick={() => switchMode('login')}
                >
                  Sign in
                </button>
              ) : (
                <>
                  <div className="auth-field">
                    <label htmlFor="reset-password">New password</label>
                    <div className="password-input-wrap">
                      <input
                        id="reset-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="At least 8 characters"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setPasswordTouched(true);
                          clearFieldError('password');
                        }}
                        className={`has-toggle ${fieldErrors.password ? 'has-error' : ''}`}
                        autoComplete="new-password"
                        autoFocus
                        disabled={isSubmitting}
                      />
                      <button
                        type="button"
                        className="password-toggle-btn"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        disabled={isSubmitting}
                      >
                        <PasswordEyeIcon visible={showPassword} />
                      </button>
                    </div>
                    {(password.length > 0 || passwordTouched) && (
                      <PasswordChecklist password={password} />
                    )}
                    {fieldErrors.password && (
                      <span className="field-error" role="alert">
                        {fieldErrors.password}
                      </span>
                    )}
                  </div>

                  <div className="auth-field">
                    <label htmlFor="reset-confirm-password">Confirm password</label>
                    <div className="password-input-wrap">
                      <input
                        id="reset-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder="Re-enter your password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          clearFieldError('confirmPassword');
                        }}
                        className={`has-toggle ${fieldErrors.confirmPassword ? 'has-error' : ''}`}
                        autoComplete="new-password"
                        disabled={isSubmitting}
                      />
                      <button
                        type="button"
                        className="password-toggle-btn"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={
                          showConfirmPassword
                            ? 'Hide confirm password'
                            : 'Show confirm password'
                        }
                        disabled={isSubmitting}
                      >
                        <PasswordEyeIcon visible={showConfirmPassword} />
                      </button>
                    </div>
                    {fieldErrors.confirmPassword && (
                      <span className="field-error" role="alert">
                        {fieldErrors.confirmPassword}
                      </span>
                    )}
                  </div>

                  <button type="submit" className="auth-submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Resetting password...' : 'Reset password'}
                  </button>
                </>
              )}
            </form>
          ) : (
            <div className="auth-form">
              <div className="auth-heading">
                <h1>{isRegister ? 'Create your account' : 'Welcome back'}</h1>
                <p>
                  {isRegister
                    ? 'Start keeping track of your applications.'
                    : 'Sign in to pick up where you left off.'}
                </p>
              </div>

              {formError && (
                <div className="alert alert-error" role="alert">
                  <IconAlert className="icon-sm" />
                  <span>{formError}</span>
                </div>
              )}

              {HAS_GOOGLE_CLIENT_ID && (
                <>
                  <div className="google-btn-wrap" aria-disabled={isSubmitting}>
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={handleGoogleError}
                      text={isRegister ? 'signup_with' : 'signin_with'}
                      shape="rectangular"
                      size="large"
                      width={googleWidth}
                      theme="outline"
                    />
                  </div>

                  <div className="auth-divider" role="separator" aria-label="or">
                    <span>or</span>
                  </div>
                </>
              )}

              <form className="auth-fields" onSubmit={handleAuthSubmit} noValidate>
                {isRegister && (
                  <div className="auth-field">
                    <label htmlFor="auth-name">Full name</label>
                    <input
                      id="auth-name"
                      type="text"
                      placeholder="Your name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        clearFieldError('name');
                      }}
                      className={fieldErrors.name ? 'has-error' : ''}
                      autoComplete="name"
                      autoFocus
                      disabled={isSubmitting}
                    />
                    {fieldErrors.name && (
                      <span className="field-error" role="alert">
                        {fieldErrors.name}
                      </span>
                    )}
                  </div>
                )}

                <div className="auth-field">
                  <label htmlFor="auth-email">Email</label>
                  <input
                    id="auth-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError('email');
                    }}
                    className={fieldErrors.email ? 'has-error' : ''}
                    autoComplete="email"
                    autoFocus={!isRegister}
                    disabled={isSubmitting}
                  />
                  {fieldErrors.email && (
                    <span className="field-error" role="alert">
                      {fieldErrors.email}
                    </span>
                  )}
                </div>

                <div className="auth-field">
                  <div className="label-row">
                    <label htmlFor="auth-password">Password</label>
                    {!isRegister && (
                      <button
                        type="button"
                        className="label-link-btn"
                        onClick={() => switchMode('forgot')}
                        disabled={isSubmitting}
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="password-input-wrap">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder={isRegister ? 'At least 8 characters' : 'Your password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (isRegister) setPasswordTouched(true);
                        clearFieldError('password');
                      }}
                      className={`has-toggle ${fieldErrors.password ? 'has-error' : ''}`}
                      autoComplete={isRegister ? 'new-password' : 'current-password'}
                      disabled={isSubmitting}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      disabled={isSubmitting}
                    >
                      <PasswordEyeIcon visible={showPassword} />
                    </button>
                  </div>
                  {isRegister && (password.length > 0 || passwordTouched) && (
                    <PasswordChecklist password={password} />
                  )}
                  {fieldErrors.password && (
                    <span className="field-error" role="alert">
                      {fieldErrors.password}
                    </span>
                  )}
                </div>

                <button type="submit" className="auth-submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? isRegister
                      ? 'Creating account...'
                      : 'Signing in...'
                    : isRegister
                      ? 'Create account'
                      : 'Sign in'}
                </button>
              </form>
            </div>
          )}
        </div>

        {!isForgot && !isReset && (
          <p className="auth-switch">
            {isRegister ? 'Already have an account?' : 'New to JobTrack?'}{' '}
            <button
              type="button"
              className="auth-link-btn"
              onClick={() => switchMode(isRegister ? 'login' : 'register')}
              disabled={isSubmitting}
            >
              {isRegister ? 'Sign in' : 'Create an account'}
            </button>
          </p>
        )}
      </main>
    </div>
  );
}
