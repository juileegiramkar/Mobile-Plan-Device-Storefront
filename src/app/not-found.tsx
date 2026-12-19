import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page py-24 text-center">
      <p className="text-sm font-semibold text-brand-600">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">We couldn&apos;t find that page</h1>
      <p className="mt-2 text-muted">The phone or page may have moved.</p>
      <Link
        href="/phones"
        className="mt-6 inline-block rounded-full bg-brand-600 px-5 py-3 font-semibold text-white hover:bg-brand-700"
      >
        Browse phones
      </Link>
    </div>
  );
}
