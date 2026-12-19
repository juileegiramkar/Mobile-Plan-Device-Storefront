"use client";

import { useFormStatus } from "react-dom";

type Props = {
  children: React.ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "secondary" | "link";
  className?: string;
};

const STYLES = {
  primary: "rounded-full bg-brand-600 px-5 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60",
  secondary: "rounded-full border border-ink/20 px-4 py-2.5 text-sm font-semibold hover:border-ink disabled:opacity-60",
  link: "text-sm font-medium text-muted underline-offset-2 hover:text-ink hover:underline disabled:opacity-60",
};

export function SubmitButton({ children, pendingLabel, variant = "primary", className = "" }: Props) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-disabled={pending} className={`${STYLES[variant]} ${className}`}>
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
