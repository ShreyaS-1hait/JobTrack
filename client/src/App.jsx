import { useCallback, useEffect, useState } from 'react';
import { createJob, deleteJob, fetchJobs, updateJob } from './api/jobs.js';
import { EMPTY_COUNTS } from './constants/statuses.js';
import SummaryCards from './components/SummaryCards.jsx';
import JobFilters from './components/JobFilters.jsx';
import JobTable from './components/JobTable.jsx';
import JobModal from './components/JobModal.jsx';
import DeleteModal from './components/DeleteModal.jsx';
import { IconAlert, IconBriefcase, IconClose, IconPlus } from './components/Icons.jsx';
import './App.css';

export default function App() {
  const [jobs, setJobs] = useState([]);
  const [counts, setCounts] = useState(EMPTY_COUNTS);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sortValue, setSortValue] = useState('appliedDate:desc');
  const [refreshTick, setRefreshTick] = useState(0);

  const [loadedKey, setLoadedKey] = useState('');
  const [fetchError, setFetchError] = useState('');
  const [actionError, setActionError] = useState('');
  const [toast, setToast] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deletingJob, setDeletingJob] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  const queryKey = `${statusFilter}|${debouncedQuery}|${sortValue}|${refreshTick}`;
  const isLoading = loadedKey !== queryKey;

  // Debounce search input before sending query to backend
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Auto-dismiss transient success toast
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  // Fetch filtered/sorted applications and global status counts
  useEffect(() => {
    const controller = new AbortController();
    const [sortBy, order] = sortValue.split(':');

    fetchJobs({
      status: statusFilter,
      q: debouncedQuery,
      sortBy,
      order,
      signal: controller.signal,
    })
      .then((data) => {
        setJobs(Array.isArray(data?.jobs) ? data.jobs : []);
        setCounts(data?.counts ? { ...EMPTY_COUNTS, ...data.counts } : EMPTY_COUNTS);
        setFetchError('');
        setLoadedKey(queryKey);
      })
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setFetchError(error.message || 'Failed to load job applications.');
        setLoadedKey(queryKey);
      });

    return () => controller.abort();
  }, [statusFilter, debouncedQuery, sortValue, refreshTick, queryKey]);

  const handleOpenCreate = () => {
    setEditingJob(null);
    setActionError('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (job) => {
    setEditingJob(job);
    setActionError('');
    setIsModalOpen(true);
  };

  const handleCloseModal = useCallback(() => {
    if (isSaving) return;
    setIsModalOpen(false);
    setEditingJob(null);
  }, [isSaving]);

  const handleSaveJob = async (payload) => {
    setIsSaving(true);
    try {
      if (editingJob) {
        await updateJob(editingJob._id, payload);
        setToast(`Updated ${payload.company} — ${payload.jobTitle}`);
      } else {
        await createJob(payload);
        setToast(`Added ${payload.company} — ${payload.jobTitle}`);
      }
      setIsModalOpen(false);
      setEditingJob(null);
      setActionError('');
      setRefreshTick((prev) => prev + 1);
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickStatusChange = async (job, nextStatus) => {
    if (job.status === nextStatus) return;

    setUpdatingStatusId(job._id);
    setActionError('');
    try {
      await updateJob(job._id, { status: nextStatus });
      setToast(`${job.company} moved to ${nextStatus}`);
      setRefreshTick((prev) => prev + 1);
    } catch (error) {
      setActionError(error.message || 'Failed to update application status.');
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleOpenDelete = (job) => {
    setDeletingJob(job);
    setDeleteError('');
  };

  const handleCancelDelete = useCallback(() => {
    if (isDeleting) return;
    setDeletingJob(null);
    setDeleteError('');
  }, [isDeleting]);

  const handleConfirmDelete = async () => {
    if (!deletingJob) return;
    setIsDeleting(true);
    setDeleteError('');

    try {
      await deleteJob(deletingJob._id);
      setToast(`Deleted ${deletingJob.company} — ${deletingJob.jobTitle}`);
      setDeletingJob(null);
      setRefreshTick((prev) => prev + 1);
    } catch (error) {
      setDeleteError(error.message || 'Failed to delete job application.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setStatusFilter('All');
    setSortValue('appliedDate:desc');
  };

  const hasActiveFilters = statusFilter !== 'All' || debouncedQuery !== '';

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <IconBriefcase className="icon-md" />
            </div>
            <div>
              <h1 className="brand-title">JobTrack</h1>
              <p className="brand-subtitle">Job Application Tracker</p>
            </div>
          </div>

          <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
            <IconPlus className="icon-sm" />
            <span>Add Application</span>
          </button>
        </div>
      </header>

      <main className="main-content">
        {toast && (
          <div className="toast" role="status" aria-live="polite">
            <span>{toast}</span>
            <button
              type="button"
              className="toast-close"
              onClick={() => setToast('')}
              aria-label="Dismiss notification"
            >
              <IconClose className="icon-xs" />
            </button>
          </div>
        )}

        <SummaryCards
          counts={counts}
          activeStatus={statusFilter}
          onSelectStatus={setStatusFilter}
        />

        {actionError && (
          <div className="alert alert-error banner" role="alert">
            <IconAlert className="icon-sm" />
            <span>{actionError}</span>
            <button
              type="button"
              className="alert-dismiss"
              onClick={() => setActionError('')}
              aria-label="Dismiss error"
            >
              <IconClose className="icon-xs" />
            </button>
          </div>
        )}

        <section className="workspace-card" aria-label="Job applications list">
          <JobFilters
            searchInput={searchInput}
            onSearchChange={setSearchInput}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            sortValue={sortValue}
            onSortChange={setSortValue}
            counts={counts}
          />

          {fetchError ? (
            <div className="state-card error-state" role="alert">
              <div className="error-icon">
                <IconAlert />
              </div>
              <h3>Could not load applications</h3>
              <p>{fetchError}</p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setRefreshTick((prev) => prev + 1)}
              >
                Try again
              </button>
            </div>
          ) : (
            <JobTable
              jobs={jobs}
              loading={isLoading}
              hasActiveFilters={hasActiveFilters}
              updatingStatusId={updatingStatusId}
              onClearFilters={handleClearFilters}
              onAddNew={handleOpenCreate}
              onEdit={handleOpenEdit}
              onDelete={handleOpenDelete}
              onQuickStatusChange={handleQuickStatusChange}
            />
          )}
        </section>
      </main>

      {isModalOpen && (
        <JobModal
          key={editingJob?._id || 'new-job'}
          job={editingJob}
          isSaving={isSaving}
          onClose={handleCloseModal}
          onSubmit={handleSaveJob}
        />
      )}

      {deletingJob && (
        <DeleteModal
          job={deletingJob}
          isDeleting={isDeleting}
          error={deleteError}
          onCancel={handleCancelDelete}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
