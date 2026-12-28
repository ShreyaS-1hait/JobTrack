import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { createJob, deleteJob, fetchJobs, updateJob } from './api/jobs.js';
import { EMPTY_COUNTS } from './constants/statuses.js';
import AuthScreen from './components/AuthScreen.jsx';
import LandingPage from './components/LandingPage.jsx';
import SummaryCards from './components/SummaryCards.jsx';
import PipelineInsights from './components/PipelineInsights.jsx';
import JobFilters from './components/JobFilters.jsx';
import JobTable from './components/JobTable.jsx';
import JobBoard from './components/JobBoard.jsx';
import JobDrawer from './components/JobDrawer.jsx';
import JobModal from './components/JobModal.jsx';
import DeleteModal from './components/DeleteModal.jsx';
import { IconAlert, IconClose, IconPlus } from './components/Icons.jsx';
import './App.css';

function JobTrackWorkspace({ user, onLogout }) {
  const [jobs, setJobs] = useState([]);
  const [counts, setCounts] = useState(EMPTY_COUNTS);
  const [statusFilter, setStatusFilter] = useState('All');
  const [platformFilter, setPlatformFilter] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sortValue, setSortValue] = useState('appliedDate:desc');
  const [viewMode, setViewMode] = useState('table');
  const [refreshTick, setRefreshTick] = useState(0);

  const [loadedFilterKey, setLoadedFilterKey] = useState('');
  const [fetchError, setFetchError] = useState('');
  const [actionError, setActionError] = useState('');
  const [toast, setToast] = useState('');

  const [selectedJob, setSelectedJob] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deletingJob, setDeletingJob] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  // Only show full loading skeleton on initial load or filter/search/sort changes,
  // not during silent refreshes triggered by quick status updates or edits.
  const filterKey = `${statusFilter}|${debouncedQuery}|${sortValue}`;
  const isLoading = loadedFilterKey !== filterKey;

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
        const nextJobs = Array.isArray(data?.jobs) ? data.jobs : [];
        setJobs(nextJobs);
        setCounts(data?.counts ? { ...EMPTY_COUNTS, ...data.counts } : EMPTY_COUNTS);
        setFetchError('');
        setLoadedFilterKey(filterKey);

        // Keep open detail drawer in sync with latest server data
        setSelectedJob((current) => {
          if (!current) return null;
          return nextJobs.find((item) => item._id === current._id) || current;
        });
      })
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setFetchError(error.message || 'Failed to load job applications.');
        setLoadedFilterKey(filterKey);
      });

    return () => controller.abort();
  }, [statusFilter, debouncedQuery, sortValue, refreshTick, filterKey]);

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
        const updated = await updateJob(editingJob._id, payload);
        if (selectedJob && selectedJob._id === editingJob._id && updated) {
          setSelectedJob(updated);
        }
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
    if (!job || job.status === nextStatus) return;

    const previousStatus = job.status;
    const previousJobs = jobs;
    const previousCounts = counts;
    const previousSelectedJob = selectedJob;

    setUpdatingStatusId(job._id);
    setActionError('');

    // Optimistically move card / update row and summary counts
    setJobs((prev) => {
      const nextList = prev.map((item) =>
        item._id === job._id ? { ...item, status: nextStatus } : item
      );
      return statusFilter !== 'All' && statusFilter !== nextStatus
        ? nextList.filter((item) => item._id !== job._id)
        : nextList;
    });
    setCounts((prev) => ({
      ...prev,
      [previousStatus]: Math.max(0, (prev[previousStatus] ?? 0) - 1),
      [nextStatus]: (prev[nextStatus] ?? 0) + 1,
    }));
    setSelectedJob((current) =>
      current && current._id === job._id ? { ...current, status: nextStatus } : current
    );

    try {
      const updated = await updateJob(job._id, { status: nextStatus });

      if (updated) {
        setJobs((prev) =>
          prev.map((item) => (item._id === job._id ? updated : item))
        );
        setSelectedJob((current) =>
          current && current._id === job._id ? updated : current
        );
      }

      setToast(`${job.company} moved to ${nextStatus}`);
      setRefreshTick((prev) => prev + 1);
    } catch (error) {
      // Revert optimistic UI state if backend update fails
      setJobs(previousJobs);
      setCounts(previousCounts);
      setSelectedJob(previousSelectedJob);
      setActionError(error.message || 'Failed to update application status.');
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleStatusChangeById = (jobId, nextStatus) => {
    const job = jobs.find((item) => item._id === jobId);
    if (!job || job.status === nextStatus) return;
    return handleQuickStatusChange(job, nextStatus);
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
      if (selectedJob && selectedJob._id === deletingJob._id) {
        setSelectedJob(null);
      }
      setToast(`Deleted ${deletingJob.company} — ${deletingJob.jobTitle}`);
      setDeletingJob(null);
      setRefreshTick((prev) => prev + 1);
    } catch (error) {
      setDeleteError(error.message || 'Failed to delete job application.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCloseDrawer = useCallback(() => {
    setSelectedJob(null);
  }, []);

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setStatusFilter('All');
    setPlatformFilter('All');
    setSortValue('appliedDate:desc');
  };

  const visibleJobs = useMemo(() => {
    if (platformFilter === 'All') return jobs;
    return jobs.filter((job) => (job.platform || 'Other') === platformFilter);
  }, [jobs, platformFilter]);

  const hasActiveFilters =
    statusFilter !== 'All' || platformFilter !== 'All' || debouncedQuery !== '';

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <img src="/favicon.svg" alt="" className="brand-logo" />
            </div>
            <div>
              <h1 className="brand-title">JobTrack</h1>
              <p className="brand-subtitle">Job Application Tracker</p>
            </div>
          </div>

          <div className="header-actions">
            <div className="user-chip" title={user.email}>
              <span className="user-name">{user.name}</span>
              <span className="user-email">{user.email}</span>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onLogout}
            >
              Logout
            </button>

            <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
              <IconPlus className="icon-sm" />
              <span>Add Application</span>
            </button>
          </div>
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

        <PipelineInsights counts={counts} />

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

        <section className="workspace-card" aria-label="Job applications workspace">
          <JobFilters
            searchInput={searchInput}
            onSearchChange={setSearchInput}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            platformFilter={platformFilter}
            onPlatformChange={setPlatformFilter}
            sortValue={sortValue}
            onSortChange={setSortValue}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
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
          ) : viewMode === 'board' ? (
            <JobBoard
              jobs={visibleJobs}
              loading={isLoading}
              hasActiveFilters={hasActiveFilters}
              selectedJobId={selectedJob?._id}
              updatingStatusId={updatingStatusId}
              onClearFilters={handleClearFilters}
              onAddNew={handleOpenCreate}
              onSelect={setSelectedJob}
              onEdit={handleOpenEdit}
              onDelete={handleOpenDelete}
              onQuickStatusChange={handleQuickStatusChange}
              onStatusChange={handleStatusChangeById}
            />
          ) : (
            <JobTable
              jobs={visibleJobs}
              loading={isLoading}
              hasActiveFilters={hasActiveFilters}
              selectedJobId={selectedJob?._id}
              updatingStatusId={updatingStatusId}
              onClearFilters={handleClearFilters}
              onAddNew={handleOpenCreate}
              onSelect={setSelectedJob}
              onEdit={handleOpenEdit}
              onDelete={handleOpenDelete}
              onQuickStatusChange={handleQuickStatusChange}
            />
          )}
        </section>
      </main>

      {selectedJob && (
        <JobDrawer
          job={selectedJob}
          isBlockedByModal={isModalOpen || Boolean(deletingJob)}
          onClose={handleCloseDrawer}
          onEdit={handleOpenEdit}
          onDelete={handleOpenDelete}
        />
      )}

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

function getInitialResetToken() {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    return params.get('resetToken') || '';
  }
  return '';
}

function getInitialAuthView() {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('resetToken')) {
      return 'reset';
    }
    if (params.get('from') === 'extension') {
      return 'login';
    }
  }
  return 'landing';
}

function AppContent() {
  const { user, token, loading, logout } = useAuth();
  const [authView, setAuthView] = useState(getInitialAuthView);
  const [resetToken, setResetToken] = useState(getInitialResetToken);

  const handleClearResetToken = useCallback(() => {
    setResetToken('');
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.has('resetToken')) {
        params.delete('resetToken');
        const nextSearch = params.toString();
        const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    }
  }, []);

  const handleLogout = useCallback(() => {
    setAuthView('landing');
    setResetToken('');
    if (typeof window !== 'undefined' && (window.location.search || window.location.hash)) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    logout();
  }, [logout]);

  if (loading) {
    return (
      <div className="auth-page" aria-live="polite" aria-busy="true">
        <div className="auth-loading">
          <div className="brand-mark" aria-hidden="true">
            <img src="/favicon.svg" alt="" className="brand-logo" />
          </div>
          <p>Checking session...</p>
        </div>
      </div>
    );
  }

  if (authView === 'reset') {
    return (
      <AuthScreen
        key="reset"
        initialMode="reset"
        resetToken={resetToken}
        onClearResetToken={handleClearResetToken}
        onBackToHome={() => setAuthView('landing')}
      />
    );
  }

  if (!user || !token) {
    if (authView === 'login' || authView === 'register') {
      return (
        <AuthScreen
          key={authView}
          initialMode={authView}
          onBackToHome={() => setAuthView('landing')}
        />
      );
    }

    return (
      <LandingPage
        onLogin={() => setAuthView('login')}
        onGetStarted={() => setAuthView('register')}
      />
    );
  }

  return <JobTrackWorkspace key={user.id} user={user} onLogout={handleLogout} />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
