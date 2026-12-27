"use client";

import { Button, type ButtonProps } from "@aster/react";
import { useFormStatus } from "react-dom";

type Props = Pick<ButtonProps, "children" | "variant" | "size" | "block"> & { pendingLabel?: string };

/** Submits a server action, and ignores further presses until it is done. */
export function SubmitButton({ children, pendingLabel, ...button }: Props) {
  const { pending } = useFormStatus();
  return (
    <Button {...button} type="submit" busy={pending}>
      {pending && pendingLabel ? pendingLabel : children}
    </Button>
  );
}
