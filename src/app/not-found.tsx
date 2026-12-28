import { Button } from "@aster/react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page py-24 text-center">
      <p className="text-sm font-semibold text-link">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">We couldn&apos;t find that page</h1>
      <p className="mt-2 text-muted">The phone or page may have moved.</p>
      <Button as={Link} href="/phones" className="mt-6">
        Browse phones
      </Button>
    </div>
  );
}
