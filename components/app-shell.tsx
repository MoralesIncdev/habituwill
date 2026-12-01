import Link from "next/link";
import LogoutButton from "./auth/logout-button";

export function Wordmark() {
  return (
    <Link className="wordmark" href="/" aria-label="AnteHabit home">
      <span className="brand-mark" aria-hidden="true">
        a.
      </span>
      AnteHabit
    </Link>
  );
}
export function AppShell({
  children,
  demo = false,
  name = "Your group",
}: {
  children: React.ReactNode;
  demo?: boolean;
  name?: string;
}) {
  return (
    <div className="app-frame">
      <aside className="app-sidebar">
        <Wordmark />
        <div className="sidebar-note">CONSISTENCY, TOGETHER.</div>
        <nav aria-label="Main navigation">
          <Link className="nav-item" href={demo ? "/demo" : "/dashboard"}>
            <span aria-hidden="true">◫</span>Your challenges
          </Link>
          <Link
            className="nav-item"
            href={demo ? "/demo?view=rules" : "/challenges/new"}
          >
            <span aria-hidden="true">＋</span>
            {demo ? "Challenge rules" : "Create a challenge"}
          </Link>
        </nav>
        <div className="sidebar-bottom">
          <span className="eyebrow light">SMALL GROUP. REAL COMMITMENT.</span>
          <p>
            People who notice
            <br />
            when you show up.
          </p>
          <div className="profile-mini">
            <span className="avatar">{name.slice(0, 1)}</span>
            <span>
              {name}
              <small>{demo ? "Sample participant" : "AnteHabit member"}</small>
            </span>
          </div>
          {!demo && <LogoutButton />}
        </div>
      </aside>
      <div className="app-main">
        {demo && (
          <div className="demo-banner">
            <span>
              Sample challenge · fictional people and activity · saved only in
              this browser
            </span>
            <Link href="/signup">Create your own</Link>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
