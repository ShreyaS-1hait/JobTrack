import { JOB_STATUSES, STATUS_META } from '../constants/statuses.js';

export default function SummaryCards({ counts, activeStatus, onSelectStatus }) {
  const cards = [
    { key: 'All', label: 'Total Applications', count: counts.total ?? 0, className: 'card-total' },
    ...JOB_STATUSES.map((status) => ({
      key: status,
      label: STATUS_META[status].label,
      count: counts[status] ?? 0,
      className: `card-${status.toLowerCase()}`,
    })),
  ];

  return (
    <section className="summary-grid" aria-label="Application summary counts">
      {cards.map((card) => {
        const isActive = activeStatus === card.key;
        return (
          <button
            key={card.key}
            type="button"
            className={`summary-card ${card.className} ${isActive ? 'is-active' : ''}`}
            onClick={() => onSelectStatus(card.key)}
            aria-pressed={isActive}
          >
            <span className="summary-label">{card.label}</span>
            <span className="summary-count">{card.count}</span>
          </button>
        );
      })}
    </section>
  );
}
