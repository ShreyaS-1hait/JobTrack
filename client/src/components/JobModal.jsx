import { useEffect, useState } from 'react';
import { JOB_PLATFORMS, JOB_STATUSES } from '../constants/statuses.js';
import { IconAlert, IconClose } from './Icons.jsx';

function toDateInputValue(value) {
  if (!value) return new Date().toISOString().slice(0, 10);
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
}

function validateForm(values) {
  const errors = {};

  if (!values.company.trim()) {
    errors.company = 'Company name is required';
  }

  if (!values.jobTitle.trim()) {
    errors.jobTitle = 'Job title is required';
  }

  const trimmedUrl = values.jobUrl.trim();
  if (trimmedUrl) {
    try {
      const parsed = new URL(trimmedUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.jobUrl = 'URL must start with http:// or https://';
      }
    } catch {
      errors.jobUrl = 'Enter a valid URL starting with http:// or https://';
    }
  }

  return errors;
}

export default function JobModal({ job, isSaving, onClose, onSubmit }) {
  const isEditing = Boolean(job);

  const [values, setValues] = useState(() => ({
    company: job?.company || '',
    jobTitle: job?.jobTitle || '',
    location: job?.location || '',
    status: job?.status || 'Applied',
    platform: job?.platform || 'Other',
    appliedDate: toDateInputValue(job?.appliedDate),
    jobUrl: job?.jobUrl || '',
    description: job?.description || '',
    notes: job?.notes || '',
  }));

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSaving, onClose]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (formError) setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const validationErrors = validateForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    const payload = {
      company: values.company.trim(),
      jobTitle: values.jobTitle.trim(),
      location: values.location.trim(),
      status: values.status,
      platform: values.platform || 'Other',
      appliedDate: values.appliedDate || undefined,
      jobUrl: values.jobUrl.trim(),
      description: values.description.trim(),
      notes: values.notes.trim(),
    };

    try {
      await onSubmit(payload);
    } catch (error) {
      if (error?.errors && Object.keys(error.errors).length > 0) {
        setFieldErrors(error.errors);
      }
      setFormError(error?.message || 'Failed to save job application.');
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="job-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div className="modal-panel modal-lg">
        <div className="modal-header">
          <div>
            <h2 id="job-modal-title">
              {isEditing ? 'Edit Application' : 'Add New Application'}
            </h2>
            <p className="modal-subtitle">
              {isEditing
                ? 'Update the details or notes for this application.'
                : 'Log a new role you have applied for.'}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close dialog"
          >
            <IconClose className="icon-sm" />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit} noValidate>
          {formError && (
            <div className="alert alert-error" role="alert">
              <IconAlert className="icon-sm" />
              <span>{formError}</span>
            </div>
          )}

          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="company">
                Company <span className="required">*</span>
              </label>
              <input
                id="company"
                name="company"
                type="text"
                placeholder="e.g. Stripe"
                value={values.company}
                onChange={handleChange}
                className={fieldErrors.company ? 'has-error' : ''}
                autoFocus
                disabled={isSaving}
              />
              {fieldErrors.company && (
                <span className="field-error" role="alert">
                  {fieldErrors.company}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="jobTitle">
                Job Title <span className="required">*</span>
              </label>
              <input
                id="jobTitle"
                name="jobTitle"
                type="text"
                placeholder="e.g. Frontend Engineer"
                value={values.jobTitle}
                onChange={handleChange}
                className={fieldErrors.jobTitle ? 'has-error' : ''}
                disabled={isSaving}
              />
              {fieldErrors.jobTitle && (
                <span className="field-error" role="alert">
                  {fieldErrors.jobTitle}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="location">Location</label>
              <input
                id="location"
                name="location"
                type="text"
                placeholder="e.g. Remote, Bengaluru, New York"
                value={values.location}
                onChange={handleChange}
                className={fieldErrors.location ? 'has-error' : ''}
                disabled={isSaving}
              />
              {fieldErrors.location && (
                <span className="field-error" role="alert">
                  {fieldErrors.location}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="platform">Platform</label>
              <select
                id="platform"
                name="platform"
                value={values.platform}
                onChange={handleChange}
                className={fieldErrors.platform ? 'has-error' : ''}
                disabled={isSaving}
              >
                {JOB_PLATFORMS.map((platform) => (
                  <option key={platform} value={platform}>
                    {platform}
                  </option>
                ))}
              </select>
              {fieldErrors.platform && (
                <span className="field-error" role="alert">
                  {fieldErrors.platform}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                value={values.status}
                onChange={handleChange}
                className={fieldErrors.status ? 'has-error' : ''}
                disabled={isSaving}
              >
                {JOB_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
              {fieldErrors.status && (
                <span className="field-error" role="alert">
                  {fieldErrors.status}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="appliedDate">Applied Date</label>
              <input
                id="appliedDate"
                name="appliedDate"
                type="date"
                value={values.appliedDate}
                onChange={handleChange}
                className={fieldErrors.appliedDate ? 'has-error' : ''}
                disabled={isSaving}
              />
              {fieldErrors.appliedDate && (
                <span className="field-error" role="alert">
                  {fieldErrors.appliedDate}
                </span>
              )}
            </div>

            <div className="form-field form-field-full">
              <label htmlFor="jobUrl">Job URL</label>
              <input
                id="jobUrl"
                name="jobUrl"
                type="url"
                placeholder="https://company.com/careers/role"
                value={values.jobUrl}
                onChange={handleChange}
                className={fieldErrors.jobUrl ? 'has-error' : ''}
                disabled={isSaving}
              />
              {fieldErrors.jobUrl && (
                <span className="field-error" role="alert">
                  {fieldErrors.jobUrl}
                </span>
              )}
            </div>

            <div className="form-field form-field-full">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                rows={3}
                placeholder="Key responsibilities, tech stack, or compensation details..."
                value={values.description}
                onChange={handleChange}
                disabled={isSaving}
              />
            </div>

            <div className="form-field form-field-full">
              <label htmlFor="notes">Notes</label>
              <textarea
                id="notes"
                name="notes"
                rows={3}
                placeholder="Referral name, interview dates, follow-up reminders..."
                value={values.notes}
                onChange={handleChange}
                disabled={isSaving}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              {isSaving
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Create Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
