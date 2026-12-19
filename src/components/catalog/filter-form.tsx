"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { parseFilters, phonesHref, type SearchParams } from "@/lib/catalog/filters";

/**
 * The only client part of the filter panel: a plain GET form (works without
 * JavaScript) that, with JavaScript, navigates to the canonical URL for the
 * new filters on every change. The fieldsets are server-rendered children,
 * so showing the pending state re-renders this element alone, not every
 * checkbox, which keeps each click cheap (INP).
 */
export function FilterForm({ formId, children }: { formId: string; children: React.ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function submit(form: HTMLFormElement) {
    const params: SearchParams = {};
    for (const [key, value] of new FormData(form)) {
      if (typeof value !== "string" || value === "") continue;
      const existing = params[key];
      params[key] = existing === undefined ? value : [existing, value].flat();
    }
    const next = parseFilters(params);
    startTransition(() => router.push(phonesHref({ ...next, page: 1 }), { scroll: false }));
  }

  const isPrice = (target: EventTarget) => target instanceof HTMLInputElement && target.type === "number";

  return (
    <form
      action="/phones"
      method="get"
      id={formId}
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        submit(e.currentTarget);
      }}
      onChange={(e) => {
        // Price inputs submit on blur or Enter instead of on every keystroke.
        if (!isPrice(e.target)) submit(e.currentTarget);
      }}
      onBlur={(e) => {
        if (isPrice(e.target)) submit(e.currentTarget);
      }}
      className={pending ? "text-ink opacity-70 transition-opacity" : "text-ink"}
    >
      {children}
    </form>
  );
}
