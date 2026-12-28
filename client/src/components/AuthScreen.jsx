import { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext.jsx';
import { IconAlert, IconBriefcase } from './Icons.jsx';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HAS_GOOGLE_CLIENT_ID = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

export default function AuthScreen() {
  const { login, register, loginWithGoogle } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRegister = mode === 'register';

  const switchMode = (nextMode) => {
    if (nextMode === mode || isSubmitting) return;
    setMode(nextMode);
    setFieldErrors({});
    setFormError('');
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
  };

  const validate = () => {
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
    } else if (isRegister && password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }

    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const errors = validate();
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

  const handleGoogleSuccess = async (credentialResponse) => {
    setFormError('');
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

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark" aria-hidden="true">
            <IconBriefcase className="icon-md" />
          </div>
          <div>
            <h1 className="brand-title">JobTrack</h1>
            <p className="brand-subtitle">Job Application Tracker</p>
          </div>
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={`auth-tab ${!isRegister ? 'is-active' : ''}`}
            onClick={() => switchMode('login')}
            disabled={isSubmitting}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={`auth-tab ${isRegister ? 'is-active' : ''}`}
            onClick={() => switchMode('register')}
            disabled={isSubmitting}
          >
            Register
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-heading">
            <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>
            <p>
              {isRegister
                ? 'Start tracking your applications privately in one place.'
                : 'Sign in to view and manage your job applications.'}
            </p>
          </div>

          {formError && (
            <div className="alert alert-error" role="alert">
              <IconAlert className="icon-sm" />
              <span>{formError}</span>
            </div>
          )}

          {isRegister && (
            <div className="form-field">
              <label htmlFor="auth-name">
                Full Name <span className="required">*</span>
              </label>
              <input
                id="auth-name"
                type="text"
                placeholder="e.g. Shreyas R"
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

          <div className="form-field">
            <label htmlFor="auth-email">
              Email <span className="required">*</span>
            </label>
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

          <div className="form-field">
            <label htmlFor="auth-password">
              Password <span className="required">*</span>
            </label>
            <input
              id="auth-password"
              type="password"
              placeholder={isRegister ? 'At least 6 characters' : 'Enter your password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearFieldError('password');
              }}
              className={fieldErrors.password ? 'has-error' : ''}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              disabled={isSubmitting}
            />
            {fieldErrors.password && (
              <span className="field-error" role="alert">
                {fieldErrors.password}
              </span>
            )}
          </div>

          <button type="submit" className="btn btn-primary auth-submit" disabled={isSubmitting}>
            {isSubmitting
              ? isRegister
                ? 'Creating account...'
                : 'Signing in...'
              : isRegister
                ? 'Create Account'
                : 'Sign In'}
          </button>
        </form>

        {HAS_GOOGLE_CLIENT_ID && (
          <>
            <div className="auth-divider" role="separator" aria-label="or">
              <span>or</span>
            </div>

            <div className="google-btn-wrap" aria-disabled={isSubmitting}>
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                text={isRegister ? 'signup_with' : 'signin_with'}
                shape="rectangular"
                size="large"
                width="368"
                theme="outline"
              />
            </div>
          </>
        )}

        <p className="auth-switch">
          {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button
            type="button"
            className="auth-link-btn"
            onClick={() => switchMode(isRegister ? 'login' : 'register')}
            disabled={isSubmitting}
          >
            {isRegister ? 'Login' : 'Register'}
          </button>
        </p>
      </div>
    </div>
  );
}
