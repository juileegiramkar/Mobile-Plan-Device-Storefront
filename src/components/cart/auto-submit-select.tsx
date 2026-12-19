"use client";

import { useFormStatus } from "react-dom";

type Props = {
  name: string;
  label: string;
  defaultValue: string;
  children: React.ReactNode;
};

/** A select that submits its form on change; a no-JS fallback button is kept for keyboard users. */
export function AutoSubmitSelect({ name, label, defaultValue, children }: Props) {
  const { pending } = useFormStatus();
  return (
    <label className="flex items-center gap-2">
      <span className="text-muted">{label}</span>
      <select
        name={name}
        defaultValue={defaultValue}
        disabled={pending}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="rounded-lg border border-line bg-white px-2 py-1.5 font-medium disabled:opacity-60"
      >
        {children}
      </select>
      <noscript>
        <button type="submit" className="text-brand-600">Update</button>
      </noscript>
    </label>
  );
}
