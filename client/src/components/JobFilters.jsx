import { JOB_PLATFORMS, JOB_STATUSES, SORT_OPTIONS } from '../constants/statuses.js';
import { IconBoard, IconClose, IconSearch, IconTable } from './Icons.jsx';

export default function JobFilters({
  searchInput,
  onSearchChange,
  statusFilter,
  onStatusChange,
  platformFilter,
  onPlatformChange,
  sortValue,
  onSortChange,
  viewMode,
  onViewModeChange,
  counts,
}) {
  const tabs = ['All', ...JOB_STATUSES];

  return (
    <div className="filters-bar">
      <div className="filters-top">
        <div className="search-wrapper">
          <IconSearch className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search by company or job title..."
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search applications by company or job title"
          />
          {searchInput && (
            <button
              type="button"
              className="search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <IconClose className="icon-sm" />
            </button>
          )}
        </div>

        <div className="filters-controls">
          <label className="sort-control platform-filter">
            <span className="sr-only">Filter by platform</span>
            <select
              className="select-control"
              value={platformFilter}
              onChange={(e) => onPlatformChange(e.target.value)}
              aria-label="Filter applications by platform"
            >
              <option value="All">All Platforms</option>
              {JOB_PLATFORMS.map((platform) => (
                <option key={platform} value={platform}>
                  {platform}
                </option>
              ))}
            </select>
          </label>

          <label className="sort-control">
            <span className="sort-label">Sort</span>
            <select
              className="select-control"
              value={sortValue}
              onChange={(e) => onSortChange(e.target.value)}
              aria-label="Sort applications"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <div className="view-toggle" role="group" aria-label="Switch view mode">
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'table' ? 'is-active' : ''}`}
              onClick={() => onViewModeChange('table')}
              aria-pressed={viewMode === 'table'}
            >
              <IconTable className="icon-xs" />
              <span>Table</span>
            </button>
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'board' ? 'is-active' : ''}`}
              onClick={() => onViewModeChange('board')}
              aria-pressed={viewMode === 'board'}
            >
              <IconBoard className="icon-xs" />
              <span>Board</span>
            </button>
          </div>
        </div>
      </div>

      <div className="status-tabs" role="tablist" aria-label="Filter by application status">
        {tabs.map((tab) => {
          const isActive = statusFilter === tab;
          const tabCount = tab === 'All' ? counts.total ?? 0 : counts[tab] ?? 0;

          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`status-tab ${isActive ? 'is-active' : ''}`}
              onClick={() => onStatusChange(tab)}
            >
              <span>{tab}</span>
              <span className="tab-count">{tabCount}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
