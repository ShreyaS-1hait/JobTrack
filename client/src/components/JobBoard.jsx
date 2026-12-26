import { useRef, useState } from 'react';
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

export default function JobBoard({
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
  onStatusChange,
}) {
  const [draggedJobId, setDraggedJobId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);
  const draggedJobRef = useRef(null);
  const didDragRef = useRef(false);

  if (loading) {
    return (
      <div className="board-loading" aria-live="polite" aria-busy="true">
        {JOB_STATUSES.map((status) => (
          <div key={status} className="board-column board-column-skeleton">
            <div className="board-column-header">
              <div className="skeleton-block w-50" />
            </div>
            <div className="board-column-body">
              <div className="board-skeleton-card">
                <div className="skeleton-block w-70" />
                <div className="skeleton-block w-50" />
                <div className="skeleton-block w-40" />
              </div>
              <div className="board-skeleton-card">
                <div className="skeleton-block w-60" />
                <div className="skeleton-block w-45" />
              </div>
            </div>
          </div>
        ))}
        <p className="sr-only">Loading board view…</p>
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

  const jobsByStatus = JOB_STATUSES.reduce((acc, status) => {
    acc[status] = [];
    return acc;
  }, {});

  for (const job of jobs) {
    const bucket = jobsByStatus[job.status] ? job.status : 'Applied';
    jobsByStatus[bucket].push(job);
  }

  const handleCardKeyDown = (event, job) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(job);
    }
  };

  const handleDragStart = (event, job) => {
    if (event.target instanceof Element && event.target.closest('select, button, a')) {
      event.preventDefault();
      return;
    }

    didDragRef.current = true;
    draggedJobRef.current = { id: job._id, status: job.status };
    setDraggedJobId(job._id);

    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData(
      'application/json',
      JSON.stringify({ jobId: job._id, status: job.status })
    );
    event.dataTransfer.setData('text/plain', job._id);
  };

  const handleDragEnd = () => {
    draggedJobRef.current = null;
    setDraggedJobId(null);
    setDragOverColumn(null);
    setTimeout(() => {
      didDragRef.current = false;
    }, 0);
  };

  const handleColumnDragOver = (event, targetStatus) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';

    const sourceStatus = draggedJobRef.current?.status;
    if (sourceStatus && sourceStatus === targetStatus) {
      if (dragOverColumn === targetStatus) setDragOverColumn(null);
      return;
    }

    if (dragOverColumn !== targetStatus) {
      setDragOverColumn(targetStatus);
    }
  };

  const handleColumnDragLeave = (event, targetStatus) => {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    if (dragOverColumn === targetStatus) {
      setDragOverColumn(null);
    }
  };

  const handleColumnDrop = (event, targetStatus) => {
    event.preventDefault();

    let payload = draggedJobRef.current;
    if (!payload) {
      try {
        const parsed = JSON.parse(event.dataTransfer.getData('application/json'));
        if (parsed?.jobId) {
          payload = { id: parsed.jobId, status: parsed.status };
        }
      } catch {
        payload = null;
      }
    }

    draggedJobRef.current = null;
    setDraggedJobId(null);
    setDragOverColumn(null);

    if (!payload?.id || payload.status === targetStatus) return;

    if (onStatusChange) {
      onStatusChange(payload.id, targetStatus);
    }
  };

  const handleCardClick = (job) => {
    if (didDragRef.current) return;
    onSelect(job);
  };

  return (
    <div className="board-scroll" aria-label="Kanban board view">
      <div className="board-grid">
        {JOB_STATUSES.map((status) => {
          const columnJobs = jobsByStatus[status];
          const isDragOver = dragOverColumn === status;
          return (
            <div
              key={status}
              className={`board-column col-${status.toLowerCase()} ${isDragOver ? 'is-drag-over' : ''}`}
              onDragOver={(e) => handleColumnDragOver(e, status)}
              onDragLeave={(e) => handleColumnDragLeave(e, status)}
              onDrop={(e) => handleColumnDrop(e, status)}
            >
              <div className="board-column-header">
                <div className="board-column-title">
                  <span className="column-dot" aria-hidden="true" />
                  <span>{status}</span>
                </div>
                <span className="column-count">{columnJobs.length}</span>
              </div>

              <div className="board-column-body">
                {columnJobs.length === 0 ? (
                  <div className="board-column-empty">
                    {isDragOver ? 'Drop to move here' : 'No applications'}
                  </div>
                ) : (
                  columnJobs.map((job) => {
                    const safeUrl = getSafeHttpUrl(job.jobUrl);
                    const isUpdating = updatingStatusId === job._id;
                    const isSelected = selectedJobId === job._id;
                    const isDragging = draggedJobId === job._id;

                    return (
                      <article
                        key={job._id}
                        draggable={!isUpdating}
                        className={`kanban-card ${isSelected ? 'is-selected' : ''} ${isDragging ? 'is-dragging' : ''}`}
                        onDragStart={(e) => handleDragStart(e, job)}
                        onDragEnd={handleDragEnd}
                        onClick={() => handleCardClick(job)}
                        onKeyDown={(e) => handleCardKeyDown(e, job)}
                        tabIndex={0}
                        role="button"
                        aria-label={`View details for ${job.jobTitle} at ${job.company}`}
                      >
                        <div className="kanban-card-top">
                          <div className="kanban-card-heading">
                            <div className="company-name">
                              <span className="truncate-text">{job.company}</span>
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
                            <div className="job-title truncate-text">{job.jobTitle}</div>
                          </div>
                        </div>

                        <div className="kanban-card-meta">
                          <StatusBadge status={job.status} />
                          <span className="platform-badge">{job.platform || 'Other'}</span>
                          <span className="meta-item">
                            <IconCalendar className="icon-xs" />
                            {formatDate(job.appliedDate)}
                          </span>
                          {job.location && (
                            <span className="meta-item kanban-location">
                              <IconMapPin className="icon-xs" />
                              <span className="truncate-text">{job.location}</span>
                            </span>
                          )}
                        </div>

                        <div
                          className="kanban-card-footer"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <select
                            className="inline-status-select kanban-status-select"
                            value={job.status}
                            disabled={isUpdating}
                            aria-label={`Update status for ${job.jobTitle} at ${job.company}`}
                            onChange={(e) => onQuickStatusChange(job, e.target.value)}
                          >
                            {JOB_STATUSES.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>

                          <div className="row-actions">
                            <button
                              type="button"
                              className="icon-btn icon-btn-sm"
                              onClick={() => onEdit(job)}
                              title="Edit application"
                              aria-label={`Edit ${job.jobTitle} at ${job.company}`}
                            >
                              <IconEdit className="icon-xs" />
                            </button>
                            <button
                              type="button"
                              className="icon-btn icon-btn-sm icon-btn-danger"
                              onClick={() => onDelete(job)}
                              title="Delete application"
                              aria-label={`Delete ${job.jobTitle} at ${job.company}`}
                            >
                              <IconTrash className="icon-xs" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
