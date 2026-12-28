"use client";

import { SORTS, type Sort } from "@/lib/catalog/filters";

/** Lives outside the filter form in the DOM but submits with it. */
export function SortSelect({ formId, value }: { formId: string; value: Sort }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted">Sort by</span>
      <select
        name="sort"
        form={formId}
        defaultValue={value}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="rounded-lg border border-line bg-raised px-2 py-1.5 font-medium"
      >
        {Object.entries(SORTS).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
