import Link from "next/link";
export default function NotFound() {
  return <div className="wrap page-section empty-state"><h1>We couldn’t find that page.</h1><Link className="button" href="/shoes">Browse all shoes</Link></div>;
}
