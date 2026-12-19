import { JOB_STATUSES } from '../constants/statuses.js';

export default function PipelineInsights({ counts }) {
  const total = counts.total ?? 0;
  const activeCount =
    (counts.Applied ?? 0) + (counts.Assessment ?? 0) + (counts.Interview ?? 0);
  const interviewPct = total > 0 ? Math.round(((counts.Interview ?? 0) / total) * 100) : 0;
  const selectedPct = total > 0 ? Math.round(((counts.Selected ?? 0) / total) * 100) : 0;

  return (
    <section className="insights-strip" aria-label="Pipeline insights">
      <div className="insights-metric">
        <span className="insights-label">Active Pipeline</span>
        <span className="insights-value">{activeCount}</span>
      </div>

      <div
        className="pipeline-bar"
        role="img"
        aria-label={
          total > 0
            ? JOB_STATUSES.map((status) => `${status}: ${counts[status] ?? 0}`).join(', ')
            : 'No applications yet'
        }
      >
        {total > 0 &&
          JOB_STATUSES.map((status) => {
            const count = counts[status] ?? 0;
            if (count === 0) return null;
            const widthPct = (count / total) * 100;
            return (
              <span
                key={status}
                className={`pipeline-segment seg-${status.toLowerCase()}`}
                style={{ width: `${widthPct}%` }}
                title={`${status}: ${count} (${Math.round(widthPct)}%)`}
              />
            );
          })}
      </div>

      <div className="insights-rates">
        {total > 0 ? (
          <>
            <span className="rate-pill rate-interview">
              Interview <strong>{interviewPct}%</strong>
            </span>
            <span className="rate-pill rate-selected">
              Selected <strong>{selectedPct}%</strong>
            </span>
          </>
        ) : (
          <span className="insights-empty">Add applications to see pipeline breakdown</span>
        )}
      </div>
    </section>
  );
}
