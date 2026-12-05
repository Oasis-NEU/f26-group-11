"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useApp } from "./provider";
import { Avatar } from "./ui";
import { Icon, type IconName } from "./icons";
import { displayName } from "@/lib/types";

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const app = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusable = () =>
      Array.from(
        sidebarRef.current?.querySelectorAll<HTMLElement>(
          "a[href], button:not(:disabled)",
        ) || [],
      );
    focusable()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
      if (event.key === "Tab") {
        const elements = focusable();
        const first = elements[0];
        const last = elements.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const onResize = () => {
      if (window.innerWidth > 760) setMenuOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.body.style.overflow = before;
      previous?.focus();
    };
  }, [menuOpen]);
  const authPage = path.startsWith("/auth");
  const navigation: { href: string; label: string; icon: IconName }[] = [
    { href: "/", label: "Find courses", icon: "grid" },
    { href: "/my-courses", label: "My courses", icon: "book" },
    { href: "/profile", label: "My profile", icon: "user" },
  ];
  const name = displayName(app.profile);

  return (
    <div className="app-layout">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <aside
        ref={sidebarRef}
        className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}
        role={menuOpen ? "dialog" : undefined}
        aria-modal={menuOpen || undefined}
        aria-label="Campus navigation"
      >
        <button
          className="icon-button sidebar-close"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        >
          <Icon name="close" size={18} />
        </button>
        <Link
          href="/"
          className="brand"
          onClick={() => setMenuOpen(false)}
          aria-label="KhouryConnect home"
        >
          <span className="brand-mark">
            k<span>c</span>
          </span>
          <span>
            khoury<span className="brand-light">connect</span>
            <small>BETTER TOGETHER.</small>
          </span>
        </Link>
        <div className="sidebar-section-label">YOUR CAMPUS, CONNECTED</div>
        <nav aria-label="Main navigation">
          {navigation.map((item) => (
            <Link
              href={item.href}
              key={item.href}
              className={`nav-link ${path === item.href ? "active" : ""}`}
              aria-current={path === item.href ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {item.href === "/my-courses" && app.joined.length > 0 && (
                <span className="nav-count">{app.joined.length}</span>
              )}
            </Link>
          ))}
        </nav>
        <div className="sidebar-divider" />
        <div className="sidebar-section-label section-row">
          MY COMMUNITIES
          <span>{app.joined.length.toString().padStart(2, "0")}</span>
        </div>
        <nav className="community-nav" aria-label="Joined communities">
          {app.joined.map((course, index) => (
            <Link
              key={course.community_id}
              href={`/courses/${course.slug}`}
              onClick={() => setMenuOpen(false)}
              className={`community-nav-link ${path === `/courses/${course.slug}` ? "active" : ""}`}
            >
              <span className={`course-dot tone-${index % 4}`} />
              <span>
                <strong>{course.course_code}</strong>
                <small>{course.course_name}</small>
              </span>
            </Link>
          ))}
        </nav>
        {!app.joined.length && (
          <p className="sidebar-hint">
            A little less studying alone.
            <br />
            Find a course to get started.
          </p>
        )}
        <div className="sidebar-bottom">
          <div className="campus-note">
            <span className="campus-note-icon">
              <Icon name="users" size={22} />
            </span>
            <strong>A familiar face in every class.</strong>
            <p>Your next study buddy might be one conversation away.</p>
            <Link href="/" onClick={() => setMenuOpen(false)}>
              Find your community <Icon name="plus" size={15} />
            </Link>
          </div>
          {app.signedIn ? (
            <Link
              href="/profile"
              className="sidebar-profile"
              onClick={() => setMenuOpen(false)}
            >
              <Avatar name={name} url={app.profile?.avatar_url} />
              <span>
                <strong>{name}</strong>
                <small>
                  {app.demo ? "Demo student" : "Northeastern student"}
                </small>
              </span>
              <Icon name="chevron" size={17} />
            </Link>
          ) : (
            <Link href="/auth" className="button button-primary sidebar-signin">
              Sign in
            </Link>
          )}
        </div>
      </aside>
      {menuOpen && (
        <div
          className="sidebar-overlay"
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <div className="workspace" inert={menuOpen || undefined}>
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button mobile-menu"
              aria-label="Open navigation"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <Icon name="menu" />
            </button>
            <span className="topbar-school">NORTHEASTERN UNIVERSITY</span>
            <span className="topbar-separator" />
            <span className="topbar-college">
              Khoury College of Computer Sciences
            </span>
          </div>
          <div className="topbar-right">
            {app.demo && (
              <span className="badge badge-demo">Demo workspace</span>
            )}
            {app.signedIn ? (
              <Link href="/profile" aria-label="View your profile">
                <Avatar name={name} url={app.profile?.avatar_url} />
              </Link>
            ) : (
              !authPage && (
                <Link
                  href="/auth"
                  className="button button-secondary button-small"
                >
                  Sign in <Icon name="user" size={15} />
                </Link>
              )
            )}
          </div>
        </header>
        {app.demo && (
          <div className="demo-banner">
            <span>
              <Icon name="info" size={15} />
              You’re exploring sample courses and conversations. Demo changes
              stay in this browser.
            </span>
            <button onClick={app.exitDemo}>Exit demo</button>
          </div>
        )}
        <main
          id="main-content"
          tabIndex={-1}
          className={`main-content ${authPage ? "auth-content" : ""}`}
        >
          {children}
        </main>
        <footer className="footer">
          <span>Made for the way Huskies learn.</span>
          <span>
            KhouryConnect <span aria-hidden="true">·</span> A student community
          </span>
        </footer>
      </div>
      {app.toast && (
        <div className="toast" role="status">
          <Icon name="check" size={18} />
          {app.toast}
        </div>
      )}
    </div>
  );
}
