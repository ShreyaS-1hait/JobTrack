import { useEffect } from 'react';
import { IconAlert, IconClose } from './Icons.jsx';

export default function DeleteModal({ job, isDeleting, error, onCancel, onConfirm }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !isDeleting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDeleting, onCancel]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) onCancel();
      }}
    >
      <div className="modal-panel modal-sm">
        <div className="modal-header">
          <h2 id="delete-modal-title">Delete Application</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onCancel}
            disabled={isDeleting}
            aria-label="Close dialog"
          >
            <IconClose className="icon-sm" />
          </button>
        </div>

        <div className="modal-body">
          <p className="delete-copy">
            Are you sure you want to delete your application for{' '}
            <strong>{job.jobTitle}</strong> at <strong>{job.company}</strong>? This
            action cannot be undone.
          </p>

          {error && (
            <div className="alert alert-error" role="alert">
              <IconAlert className="icon-sm" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Delete Application'}
          </button>
        </div>
      </div>
    </div>
  );
}
