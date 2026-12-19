import { STATUS_META } from '../constants/statuses.js';

export default function StatusBadge({ status }) {
  const meta = STATUS_META[status] || { label: status, className: 'status-applied' };

  return (
    <span className={`status-badge ${meta.className}`}>
      <span className="status-dot" aria-hidden="true" />
      {meta.label}
    </span>
  );
}
