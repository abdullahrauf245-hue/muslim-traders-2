import { Link } from "wouter";

export default function NotFound() {
  return (
    <main className="ds lg lost">
      <h1>This page does not exist</h1>
      <Link className="ds-button" href="/">
        Go to the homepage
      </Link>
    </main>
  );
}
