"use client";
import { useRouter } from "next/navigation";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const router = useRouter();
  return <div className="wrap page-section empty-state"><h1>We couldn’t load this page.</h1>
    <button className="button" onClick={() => { router.refresh(); reset(); }}>Retry</button>
  </div>;
}
