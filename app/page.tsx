import Link from "next/link";

const features = [
  ["01", "Unified records", "One secure clinical timeline for visits, notes, prescriptions, allergies, and results."],
  ["02", "Smart scheduling", "Live appointment availability, queue visibility, and clear reminders for everyone."],
  ["03", "Care coordination", "Doctors, patients, and hospital teams stay aligned from admission to follow-up."],
];

export default function Home() {
  return (
    <main className="landing">
      <nav className="topbar shell">
        <Link className="brand" href="/">
          <span className="brand-mark">M</span>
          <span>mediflow</span>
        </Link>
        <div className="nav-links">
          <a href="#platform">Platform</a>
          <a href="#security">Security</a>
          <Link className="text-button" href="/login">Sign in</Link>
          <Link className="button button-dark" href="/register">Get started</Link>
        </div>
      </nav>

      <section className="hero shell">
        <div className="eyebrow"><span />CARE, BEAUTIFULLY CONNECTED</div>
        <h1>One hospital.<br />One <em>flow.</em></h1>
        <p className="hero-copy">A modern care platform that gives clinical teams clarity and gives patients confidence at every step.</p>
        <div className="hero-actions">
          <Link className="button button-primary" href="/register">Create your account <span>→</span></Link>
          <Link className="button button-ghost" href="/login">Open your workspace</Link>
        </div>

        <div className="care-card">
          <div className="care-card-main">
            <div className="mini-label">TODAY&apos;S CARE OVERVIEW</div>
            <div className="metric-row">
              <div><strong>24</strong><span>Appointments</span></div>
              <div><strong>06</strong><span>In care now</span></div>
              <div><strong>92%</strong><span>On-time rate</span></div>
            </div>
            <div className="flow-line"><i /><i /><i /><i /><i /></div>
          </div>
          <div className="next-card">
            <div className="mini-label">UP NEXT</div>
            <div className="avatar">AM</div>
            <strong>Amara Mensah</strong>
            <span>Cardiology review</span>
            <small>10:30 AM · Room 204</small>
          </div>
        </div>
      </section>

      <section className="feature-section shell" id="platform">
        <div className="section-heading">
          <span>BUILT AROUND PEOPLE</span>
          <h2>Less administration.<br /><em>More care.</em></h2>
        </div>
        <div className="feature-grid">
          {features.map(([number, title, copy]) => (
            <article key={number}>
              <span>{number}</span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="trust-section" id="security">
        <div className="shell trust-inner">
          <div><span className="mini-label">SECURE BY DESIGN</span><h2>Private care deserves<br />serious protection.</h2></div>
          <p>Role-based access, encrypted sessions, audit-ready records, and strict data boundaries keep every clinical interaction protected.</p>
        </div>
      </section>
    </main>
  );
}
