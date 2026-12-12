import { z } from "zod";

export const executiveReportQuerySchema = z.object({
  city: z.string().trim().min(1).max(120).optional(),
  country: z
    .string()
    .trim()
    .length(2)
    .regex(/^[A-Z]{2}$/)
    .optional(),
  asOf: z.coerce.date().optional(),
});

export const propertyLocationFilterSchema = z.object({
  city: z.string().trim().min(1).max(120).optional(),
  country: z
    .string()
    .trim()
    .length(2)
    .regex(/^[A-Z]{2}$/)
    .optional(),
});

export type ExecutiveReportQuery = z.infer<typeof executiveReportQuerySchema>;
export type PropertyLocationFilter = z.infer<typeof propertyLocationFilterSchema>;
