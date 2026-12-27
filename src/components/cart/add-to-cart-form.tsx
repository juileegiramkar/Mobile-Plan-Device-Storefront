"use client";

import { useActionState } from "react";
import { addDeviceLine, type AddToCartState } from "@/lib/cart/actions";

/** Wraps the phone configurator so its hidden inputs post to the cart action. */
export function AddToCartForm({ children }: { children: React.ReactNode }) {
  const [state, formAction] = useActionState<AddToCartState, FormData>(addDeviceLine, null);
  return (
    <form action={formAction}>
      {children}
      {state?.error && (
        <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}
