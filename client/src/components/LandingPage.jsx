import './LandingPage.css';

const PORTALS = [
  'LinkedIn',
  'Indeed',
  'Glassdoor',
  'Wellfound',
  'YC Jobs',
  'HiringCafe',
  'We Work Remotely',
  'Naukri',
];

const PREVIEW_COLUMNS = [
  {
    key: 'applied',
    title: 'Applied',
    dotClass: 'dot-accent',
    cards: [
      {
        initial: 'S',
        company: 'Stripe',
        role: 'Full-Stack Developer',
        source: 'LinkedIn',
        date: 'Dec 24',
      },
      {
        initial: 'R',
        company: 'Razorpay',
        role: 'Backend Engineer',
        source: 'HiringCafe',
        date: 'Dec 22',
      },
    ],
  },
  {
    key: 'interview',
    title: 'Interview',
    dotClass: 'dot-neutral',
    cards: [
      {
        initial: 'L',
        company: 'Linear',
        role: 'Frontend Engineer',
        source: 'Wellfound',
        date: 'Round 2 · Tue',
      },
      {
        initial: 'N',
        company: 'Notion',
        role: 'Software Engineer',
        source: 'Indeed',
        date: 'Tech screen',
      },
    ],
  },
  {
    key: 'offer',
    title: 'Offer',
    dotClass: 'dot-emerald',
    cards: [
      {
        initial: 'V',
        company: 'Vercel',
        role: 'Product Engineer',
        source: 'YC Jobs',
        date: 'Offer received',
        isOffer: true,
      },
    ],
  },
];

export default function LandingPage({ onLogin, onGetStarted }) {
  const handleSeeHowItWorks = (event) => {
    event.preventDefault();
    const target = document.getElementById('how-it-works');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="lp-page">
      <header className="lp-nav">
        <div className="lp-container lp-nav-inner">
          <a href="#top" className="lp-brand" onClick={(e) => e.preventDefault()}>
            <img src="/favicon.svg" alt="" className="lp-brand-icon" />
            <span>JobTrack</span>
          </a>

          <nav className="lp-nav-actions" aria-label="Primary">
            <button type="button" className="lp-nav-link" onClick={onLogin}>
              Log in
            </button>
            <button
              type="button"
              className="lp-btn-ink lp-btn-sm"
              onClick={onGetStarted}
            >
              Get started
            </button>
          </nav>
        </div>
      </header>

      <main id="top">
        <section className="lp-hero">
          <div className="lp-container">
            <div className="lp-hero-grid">
              <div className="lp-hero-inner">
                <h1 className="lp-headline">
                  Keep track of every job you apply for.
                </h1>
                <p className="lp-subheading">
                  Save postings in one click, move applications from applied to offer, and
                  keep your interview notes next to each role. No messy spreadsheets.
                </p>
                <div className="lp-hero-actions">
                  <button
                    type="button"
                    className="lp-btn-ink"
                    onClick={onGetStarted}
                  >
                    Start tracking
                  </button>
                  <a
                    href="#how-it-works"
                    className="lp-text-link"
                    onClick={handleSeeHowItWorks}
                  >
                    See how it works
                  </a>
                </div>
              </div>

              <aside className="lp-hero-ledger" aria-label="Snapshot">
                <div className="lp-ledger-row">
                  <span className="lp-ledger-num">15</span>
                  <span className="lp-ledger-label">Job sites supported</span>
                </div>
                <div className="lp-ledger-row">
                  <span className="lp-ledger-num">5</span>
                  <span className="lp-ledger-label">Stages from applied to offer</span>
                </div>
                <div className="lp-ledger-row">
                  <span className="lp-ledger-num">1</span>
                  <span className="lp-ledger-label">Click to save from any tab</span>
                </div>
              </aside>
            </div>

            <div className="lp-portals" aria-label="Supported job portals">
              <span className="lp-portals-label">Works with</span>
              <div className="lp-portals-list">
                {PORTALS.map((portal) => (
                  <span key={portal} className="lp-portal-item">
                    {portal}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="lp-preview" aria-label="JobTrack Kanban board preview">
          <div className="lp-container">
            <div className="lp-preview-frame">
              <div className="lp-preview-bar" aria-hidden="true">
                <div className="lp-preview-views">
                  <span className="lp-view-item is-active">Board</span>
                  <span className="lp-view-item">Table</span>
                </div>

                <div className="lp-preview-summary">
                  <span>5 active</span>
                  <span className="lp-summary-sep" />
                  <span>2 interviewing</span>
                  <span className="lp-summary-sep" />
                  <span className="lp-summary-offer">1 offer</span>
                </div>
              </div>

              <div className="lp-preview-rule" aria-hidden="true">
                <span className="lp-rule-applied" />
                <span className="lp-rule-interview" />
                <span className="lp-rule-offer" />
              </div>

              <div className="lp-board">
                {PREVIEW_COLUMNS.map((col) => (
                  <div key={col.key} className="lp-column">
                    <div className="lp-column-head">
                      <span className="lp-column-title">
                        <span className={`lp-dot ${col.dotClass}`} aria-hidden="true" />
                        {col.title}
                      </span>
                      <span className="lp-column-count">{col.cards.length}</span>
                    </div>

                    <div className="lp-column-cards">
                      {col.cards.map((card) => (
                        <div
                          key={`${card.company}-${card.role}`}
                          className={`lp-job-card ${card.isOffer ? 'is-offer-card' : ''}`}
                        >
                          <div className="lp-job-head">
                            <span className="lp-monogram" aria-hidden="true">
                              {card.initial}
                            </span>
                            <div className="lp-job-titles">
                              <div className="lp-job-company">{card.company}</div>
                              <div className="lp-job-role">{card.role}</div>
                            </div>
                          </div>
                          <div className="lp-job-footer">
                            <span className="lp-source-tag">{card.source}</span>
                            <span
                              className={`lp-job-date ${card.isOffer ? 'is-offer' : ''}`}
                            >
                              {card.date}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="lp-features" aria-label="How JobTrack works">
          <div className="lp-container">
            {/* 01 */}
            <div className="lp-feature-row">
              <div className="lp-feature-copy">
                <span className="lp-feature-index">01</span>
                <h2 className="lp-feature-title">
                  Board and table, your choice.
                </h2>
                <p className="lp-feature-desc">
                  Drag cards across stages when you want the big picture, or switch to a
                  simple table to search and sort by date.
                </p>
                <span className="lp-feature-note">
                  Move applications in a second. No spreadsheets to update.
                </span>
              </div>

              <div className="lp-snippet-box" aria-hidden="true">
                <div className="lp-snippet-panel">
                  <div className="lp-mini-switch">
                    <div className="lp-mini-tabs">
                      <span className="lp-mini-tab">Board</span>
                      <span className="lp-mini-tab is-active">Table</span>
                    </div>
                    <span className="lp-mini-count">3 shown</span>
                  </div>
                  <div className="lp-mini-table">
                    <div className="lp-mini-tr">
                      <div className="lp-mini-role">
                        <strong>Frontend Engineer</strong>
                        <small>Linear · Wellfound</small>
                      </div>
                      <span className="lp-mini-date">Dec 19</span>
                      <span className="lp-mini-status">
                        <span className="lp-dot dot-accent" />
                        Interview
                      </span>
                    </div>
                    <div className="lp-mini-tr">
                      <div className="lp-mini-role">
                        <strong>Product Engineer</strong>
                        <small>Vercel · YC Jobs</small>
                      </div>
                      <span className="lp-mini-date">Dec 16</span>
                      <span className="lp-mini-status is-offer">
                        <span className="lp-dot dot-emerald" />
                        Offer
                      </span>
                    </div>
                    <div className="lp-mini-tr">
                      <div className="lp-mini-role">
                        <strong>Full-Stack Developer</strong>
                        <small>Stripe · LinkedIn</small>
                      </div>
                      <span className="lp-mini-date">Dec 24</span>
                      <span className="lp-mini-status">
                        <span className="lp-dot dot-neutral" />
                        Applied
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 02 */}
            <div className="lp-feature-row is-reversed">
              <div className="lp-feature-copy">
                <span className="lp-feature-index">02</span>
                <h2 className="lp-feature-title">
                  Save roles without copy-pasting.
                </h2>
                <p className="lp-feature-desc">
                  Click the Chrome extension on LinkedIn, Indeed, Wellfound, or HiringCafe
                  to pull in the company, role, and link right away.
                </p>
                <span className="lp-feature-note">
                  Works with your Google or email login.
                </span>
              </div>

              <div className="lp-snippet-box" aria-hidden="true">
                <div className="lp-snippet-panel lp-mini-ext">
                  <div className="lp-ext-head">
                    <img src="/favicon.svg" alt="" />
                    <span>JobTrack Quick Add</span>
                  </div>
                  <div className="lp-ext-group">
                    <small>Company</small>
                    <div>Stripe</div>
                  </div>
                  <div className="lp-ext-group">
                    <small>Job title</small>
                    <div>Full-Stack Developer</div>
                  </div>
                  <div className="lp-ext-url">linkedin.com/jobs/view/41298031</div>
                  <div className="lp-ext-foot">
                    <span className="lp-source-tag">LinkedIn</span>
                    <span className="lp-ext-saved">
                      <span className="lp-dot dot-emerald" />
                      Saved
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 03 */}
            <div className="lp-feature-row">
              <div className="lp-feature-copy">
                <span className="lp-feature-index">03</span>
                <h2 className="lp-feature-title">
                  Keep your notes with the job.
                </h2>
                <p className="lp-feature-desc">
                  Store referral names, interview prep, job descriptions, and status dates
                  inside each application so nothing gets buried.
                </p>
                <span className="lp-feature-note">
                  Only you can see your applications.
                </span>
              </div>

              <div className="lp-snippet-box" aria-hidden="true">
                <div className="lp-snippet-panel lp-mini-drawer">
                  <div className="lp-drawer-head">
                    <small>Linear</small>
                    <strong>Frontend Engineer</strong>
                  </div>
                  <div className="lp-drawer-dates">
                    <span>Applied Dec 19</span>
                    <span>Remote</span>
                  </div>
                  <div className="lp-drawer-note">
                    <small>Notes</small>
                    <p>Spoke with hiring manager. Portfolio review scheduled Tuesday.</p>
                  </div>
                  <div className="lp-timeline">
                    <div className="lp-timeline-item">
                      <span className="lp-dot dot-neutral" />
                      <span>Applied</span>
                      <time>Dec 19</time>
                    </div>
                    <div className="lp-timeline-item">
                      <span className="lp-dot dot-neutral" />
                      <span>Assessment</span>
                      <time>Dec 22</time>
                    </div>
                    <div className="lp-timeline-item is-current">
                      <span className="lp-dot dot-accent" />
                      <span>Interview</span>
                      <time>Dec 26</time>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-closing" aria-label="Get started">
          <div className="lp-container lp-closing-inner">
            <h2 className="lp-closing-title">Ready to ditch the spreadsheet?</h2>
            <p className="lp-closing-sub">
              Free to use. Sign in with Google or email.
            </p>
            <button
              type="button"
              className="lp-btn-ink"
              onClick={onGetStarted}
            >
              Create a free account
            </button>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <span className="lp-footer-brand">
            <img src="/favicon.svg" alt="" />
            JobTrack
          </span>
          <span className="lp-footer-copy">&copy; 2026 JobTrack</span>
        </div>
      </footer>
    </div>
  );
}
