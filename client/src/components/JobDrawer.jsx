import { useEffect } from 'react';
import { formatDate, formatDateTime, getSafeHttpUrl } from '../utils/format.js';
import StatusBadge from './StatusBadge.jsx';
import {
  IconCalendar,
  IconClock,
  IconClose,
  IconEdit,
  IconExternalLink,
  IconMapPin,
  IconTrash,
} from './Icons.jsx';

export default function JobDrawer({
  job,
  isBlockedByModal,
  onClose,
  onEdit,
  onDelete,
}) {
  const safeUrl = getSafeHttpUrl(job.jobUrl);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isBlockedByModal) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isBlockedByModal, onClose]);

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="drawer-panel">
        <header className="drawer-header">
          <div className="drawer-title-group">
            <p className="drawer-company">{job.company}</p>
            <h2 id="drawer-title" className="drawer-title">
              {job.jobTitle}
            </h2>
            <div className="drawer-status-row">
              <StatusBadge status={job.status} />
              <span className="platform-badge">{job.platform || 'Other'}</span>
            </div>
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close application details"
          >
            <IconClose className="icon-sm" />
          </button>
        </header>

        <div className="drawer-body">
          <div className="drawer-meta-grid">
            <div className="drawer-meta-item">
              <span className="drawer-meta-label">
                <IconMapPin className="icon-xs" />
                Location
              </span>
              <span className="drawer-meta-value">{job.location || 'Not specified'}</span>
            </div>

            <div className="drawer-meta-item">
              <span className="drawer-meta-label">
                <IconCalendar className="icon-xs" />
                Applied Date
              </span>
              <span className="drawer-meta-value">{formatDate(job.appliedDate)}</span>
            </div>
          </div>

          {safeUrl && (
            <div className="drawer-section">
              <h3 className="drawer-section-title">Job Posting</h3>
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="drawer-url-link"
              >
                <span className="drawer-url-text">{safeUrl}</span>
                <IconExternalLink className="icon-xs" />
              </a>
            </div>
          )}

          <div className="drawer-section">
            <h3 className="drawer-section-title">Description</h3>
            {job.description ? (
              <p className="drawer-text">{job.description}</p>
            ) : (
              <p className="drawer-placeholder">No job description added.</p>
            )}
          </div>

          <div className="drawer-section">
            <h3 className="drawer-section-title">Notes</h3>
            {job.notes ? (
              <p className="drawer-text drawer-notes">{job.notes}</p>
            ) : (
              <p className="drawer-placeholder">No notes added yet.</p>
            )}
          </div>

          <div className="drawer-timestamps">
            <div className="timestamp-item">
              <IconClock className="icon-xs" />
              <span>Created {formatDateTime(job.createdAt)}</span>
            </div>
            <div className="timestamp-item">
              <IconClock className="icon-xs" />
              <span>Updated {formatDateTime(job.updatedAt)}</span>
            </div>
          </div>
        </div>

        <footer className="drawer-footer">
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={() => onDelete(job)}
          >
            <IconTrash className="icon-sm" />
            <span>Delete</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onEdit(job)}>
            <IconEdit className="icon-sm" />
            <span>Edit Application</span>
          </button>
        </footer>
      </aside>
    </div>
  );
}
