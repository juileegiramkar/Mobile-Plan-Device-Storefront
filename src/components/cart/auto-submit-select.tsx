"use client";

import { SelectField, type SelectFieldProps } from "@aster/react";
import { useFormStatus } from "react-dom";

type FieldProps = Pick<SelectFieldProps, "name" | "label" | "options" | "defaultValue" | "required">;

type Props = FieldProps & {
  action: (formData: FormData) => Promise<void>;
  lineId: number;
  className?: string;
};

/** Changes one setting of a cart line as soon as it is picked; without JavaScript a button does. */
export function AutoSubmitSelect({ action, lineId, className, ...field }: Props) {
  return (
    // React resets a form after its action, which would show the old choice again.
    <form action={action} onReset={(event) => event.preventDefault()} className={className}>
      <input type="hidden" name="lineId" value={lineId} />
      <Select {...field} />
      <noscript>
        <button type="submit" className="mt-1 text-sm font-medium text-link">Update</button>
      </noscript>
    </form>
  );
}

function Select(field: FieldProps) {
  const { pending } = useFormStatus();
  return (
    <SelectField
      {...field}
      // Not disabled while saving: that would drop keyboard focus.
      className={pending ? "opacity-60" : undefined}
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
    />
  );
}
