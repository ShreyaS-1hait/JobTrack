import { JOB_STATUSES } from '../constants/statuses.js';
import { formatDate, getSafeHttpUrl } from '../utils/format.js';
import StatusBadge from './StatusBadge.jsx';
import {
  IconBriefcase,
  IconCalendar,
  IconEdit,
  IconExternalLink,
  IconMapPin,
  IconPlus,
  IconTrash,
} from './Icons.jsx';

export default function JobTable({
  jobs,
  loading,
  hasActiveFilters,
  selectedJobId,
  updatingStatusId,
  onClearFilters,
  onAddNew,
  onSelect,
  onEdit,
  onDelete,
  onQuickStatusChange,
}) {
  if (loading) {
    return (
      <div className="state-card" aria-live="polite" aria-busy="true">
        <div className="skeleton-list">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="skeleton-row">
              <div className="skeleton-block w-30" />
              <div className="skeleton-block w-25" />
              <div className="skeleton-block w-15" />
              <div className="skeleton-block w-20" />
            </div>
          ))}
        </div>
        <p className="sr-only">Loading job applications…</p>
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div className="state-card empty-state">
        <div className="empty-icon">
          <IconBriefcase />
        </div>
        <h3>{hasActiveFilters ? 'No matching applications' : 'No job applications yet'}</h3>
        <p>
          {hasActiveFilters
            ? 'Try adjusting your search query or clearing the status filter.'
            : 'Start tracking your job search by adding your first application.'}
        </p>
        <div className="empty-actions">
          {hasActiveFilters ? (
            <button type="button" className="btn btn-secondary" onClick={onClearFilters}>
              Clear filters
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onAddNew}>
              <IconPlus className="icon-sm" />
              Add Application
            </button>
          )}
        </div>
      </div>
    );
  }

  const handleRowKeyDown = (event, job) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(job);
    }
  };

  return (
    <div className="jobs-container">
      {/* Desktop table view */}
      <div className="table-wrapper">
        <table className="jobs-table">
          <thead>
            <tr>
              <th>Company &amp; Role</th>
              <th>Location</th>
              <th>Applied Date</th>
              <th>Status</th>
              <th>Quick Update</th>
              <th className="th-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => {
              const safeUrl = getSafeHttpUrl(job.jobUrl);
              const isUpdating = updatingStatusId === job._id;
              const isSelected = selectedJobId === job._id;

              return (
                <tr
                  key={job._id}
                  className={`clickable-row ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => onSelect(job)}
                  onKeyDown={(e) => handleRowKeyDown(e, job)}
                  tabIndex={0}
                  aria-label={`View details for ${job.jobTitle} at ${job.company}`}
                >
                  <td className="cell-primary">
                    <div className="company-name">
                      <span>{job.company}</span>
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-link-icon"
                          title={`Open ${job.company} job posting`}
                          aria-label={`Open job posting for ${job.jobTitle} at ${job.company}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <IconExternalLink className="icon-xs" />
                        </a>
                      )}
                    </div>
                    <div className="job-title-row">
                      <span className="job-title">{job.jobTitle}</span>
                      <span className="platform-badge">{job.platform || 'Other'}</span>
                    </div>
                  </td>
                  <td className="cell-muted">{job.location || '—'}</td>
                  <td className="cell-muted cell-nowrap">{formatDate(job.appliedDate)}</td>
                  <td>
                    <StatusBadge status={job.status} />
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <select
                      className="inline-status-select"
                      value={job.status}
                      disabled={isUpdating}
                      aria-label={`Update status for ${job.jobTitle} at ${job.company}`}
                      onChange={(e) => onQuickStatusChange(job, e.target.value)}
                    >
                      {JOB_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="cell-actions" onClick={(e) => e.stopPropagation()}>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => onEdit(job)}
                        title="Edit application"
                        aria-label={`Edit ${job.jobTitle} at ${job.company}`}
                      >
                        <IconEdit className="icon-sm" />
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        onClick={() => onDelete(job)}
                        title="Delete application"
                        aria-label={`Delete ${job.jobTitle} at ${job.company}`}
                      >
                        <IconTrash className="icon-sm" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile card view */}
      <div className="mobile-cards">
        {jobs.map((job) => {
          const safeUrl = getSafeHttpUrl(job.jobUrl);
          const isUpdating = updatingStatusId === job._id;
          const isSelected = selectedJobId === job._id;

          return (
            <article
              key={job._id}
              className={`job-card clickable-card ${isSelected ? 'is-selected' : ''}`}
              onClick={() => onSelect(job)}
              onKeyDown={(e) => handleRowKeyDown(e, job)}
              tabIndex={0}
              role="button"
              aria-label={`View details for ${job.jobTitle} at ${job.company}`}
            >
              <div className="job-card-header">
                <div className="job-card-title-group">
                  <div className="company-name">
                    <span>{job.company}</span>
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-link-icon"
                        aria-label={`Open job posting for ${job.jobTitle} at ${job.company}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <IconExternalLink className="icon-xs" />
                      </a>
                    )}
                  </div>
                  <div className="job-title">{job.jobTitle}</div>
                </div>
                <StatusBadge status={job.status} />
              </div>

              <div className="job-card-meta">
                <span className="platform-badge">{job.platform || 'Other'}</span>
                {job.location && (
                  <span className="meta-item">
                    <IconMapPin className="icon-xs" />
                    {job.location}
                  </span>
                )}
                <span className="meta-item">
                  <IconCalendar className="icon-xs" />
                  {formatDate(job.appliedDate)}
                </span>
              </div>

              <div className="job-card-footer" onClick={(e) => e.stopPropagation()}>
                <select
                  className="inline-status-select"
                  value={job.status}
                  disabled={isUpdating}
                  aria-label={`Update status for ${job.jobTitle} at ${job.company}`}
                  onChange={(e) => onQuickStatusChange(job, e.target.value)}
                >
                  {JOB_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>

                <div className="row-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => onEdit(job)}
                    aria-label={`Edit ${job.jobTitle} at ${job.company}`}
                  >
                    <IconEdit className="icon-sm" />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    onClick={() => onDelete(job)}
                    aria-label={`Delete ${job.jobTitle} at ${job.company}`}
                  >
                    <IconTrash className="icon-sm" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
