import { z } from "zod";

export const US_STATES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "DC", "FL", "GA", "HI", "ID", "IL", "IN", "IA", "KS",
  "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", "NM", "NY", "NC",
  "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY",
] as const;

export const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(80),
  email: z.email("Enter a valid email address.").max(120),
  line1: z.string().trim().min(3, "Enter a street address.").max(120),
  line2: z.string().trim().max(120).optional().default(""),
  city: z.string().trim().min(2, "Enter a city.").max(80),
  state: z.enum(US_STATES, { message: "Choose a state." }),
  zip: z.string().trim().regex(/^\d{5}$/, "Enter a 5-digit ZIP code."),
  number: z.enum(["new", "transfer"]),
  agree: z.literal("on", { message: "Please accept the demo terms." }),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type CheckoutField = keyof CheckoutInput;

export type CheckoutState = {
  errors?: Partial<Record<CheckoutField | "form", string>>;
  values?: Partial<Record<CheckoutField, string>>;
} | null;

/** Turns a saved order back into form values. */
export function savedDetails(order: {
  fullName: string;
  email: string;
  shippingAddress: unknown;
  summary: unknown;
}): Partial<Record<CheckoutField, string>> {
  return {
    fullName: order.fullName,
    email: order.email,
    ...(order.shippingAddress as Pick<CheckoutInput, "line1" | "line2" | "city" | "state" | "zip">),
    number: (order.summary as Pick<CheckoutInput, "number">).number,
  };
}
