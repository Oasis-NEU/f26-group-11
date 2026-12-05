import Link from "next/link";

export default function NotFound() {
  return (
    <div className="empty-state">
      <span className="eyebrow">A LITTLE OFF COURSE</span>
      <h1>Let’s get you back to your people.</h1>
      <p>We couldn’t find this page.</p>
      <Link href="/" className="button button-primary">
        Find courses
      </Link>
    </div>
  );
}
