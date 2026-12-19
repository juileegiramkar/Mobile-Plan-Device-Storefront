"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { parseFilters, phonesHref, type SearchParams } from "@/lib/catalog/filters";

/**
 * The only client part of the filter panel: a plain GET form (works without
 * JavaScript) that, with JavaScript, navigates to the canonical URL for the
 * new filters on every change. The fieldsets are server-rendered children,
 * so showing the pending state re-renders this element alone, not every
 * checkbox, which keeps each click cheap (INP).
 */

function toParams(entries: Iterable<[string, FormDataEntryValue]>): SearchParams {
  const params: SearchParams = {};
  for (const [key, value] of entries) {
    if (typeof value !== "string" || value === "") continue;
    const existing = params[key];
    params[key] = existing === undefined ? value : [existing, value].flat();
  }
  return params;
}

/** Canonical first-page URL for the filters in the form. */
function hrefFor(form: HTMLFormElement) {
  return phonesHref({ ...parseFilters(toParams(new FormData(form))), page: 1 });
}

type Props = {
  formId: string;
  /** Canonical URL of the filters the server rendered this form from. */
  renderedHref: string;
  children: React.ReactNode;
};

export function FilterForm({ formId, renderedHref, children }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function submit(form: HTMLFormElement) {
    const href = hrefFor(form);
    startTransition(() => router.push(href, { scroll: false }));
  }

  // A tap that lands before hydration checks the box but fires no handler.
  // Once hydrated, apply any filters that differ from the URL.
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const href = hrefFor(form);
    if (href !== renderedHref) startTransition(() => router.push(href, { scroll: false }));
  }, [router, renderedHref]);

  const isPrice = (target: EventTarget) => target instanceof HTMLInputElement && target.type === "number";

  return (
    <form
      action="/phones"
      method="get"
      id={formId}
      ref={formRef}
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
