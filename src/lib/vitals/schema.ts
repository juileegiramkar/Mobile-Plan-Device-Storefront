import { z } from "zod";
import { DEVICES, VITALS } from "./metrics";

/** One metric from one page load, as the browser reporter sends it. */
export const vitalReportSchema = z.object({
  /** web-vitals' id for this metric on this page load. */
  id: z.string().min(1).max(100),
  name: z.enum(VITALS),
  /** Milliseconds, except CLS. Ten minutes is far beyond any real value. */
  value: z.number().min(0).max(600_000),
  path: z.string().startsWith("/").max(300),
  device: z.enum(DEVICES),
  navigationType: z
    .string()
    .regex(/^[a-z-]{1,40}$/)
    .optional(),
});

export type VitalReport = z.infer<typeof vitalReportSchema>;
