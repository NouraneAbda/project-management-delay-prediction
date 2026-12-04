import { z } from "zod";

export const emojiSchema = z.string().trim().optional();
export const nameSchema = z.string().trim().min(1).max(255);
export const descriptionSchema = z.string().trim().optional();
export const segmentationclientSchema = z.string().trim().min(1).max(255);
export const objectivesSchema = z.string().trim().min(1).max(255);
export const budgetSchema = z.number().min(0, {
  message: "Budget must be a positive number",
});
export const methodologySchema = z.string().trim().min(1).max(255);
export const phase1Schema = z
  .string()
  .trim()
  .min(1, {
    message: "Phase 1 is required",
  })
  .max(255);
export const phase2Schema = z
  .string()
  .trim()
  .min(1, {
    message: "Phase 2 is required",
  })
  .max(255);
export const phase3Schema = z
  .string()
  .trim()
  .min(1, {
    message: "Phase 3 is required",
  })
  .max(255);
export const phase4Schema = z
  .string()
  .trim()
  .min(1, {
    message: "Phase 4 is required",
  })
  .max(255);
export const statusSchema = z
  .enum(["NOT_STARTED", "IN_PROGRESS", "IN_REVIEW", "DONE", "NOT_SET"])
  .default("NOT_SET");

export const projectIdSchema = z.string().trim().min(1);
export const dueDateSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      return !isNaN(Date.parse(val));
    },
    {
      message: "Invalid date format. Please provide a valid date string.",
    }
  );

export const startDateSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      return !isNaN(Date.parse(val));
    },
    {
      message: "Invalid date format. Please provide a valid date string.",
    }
  );

export const createProjectSchema = z.object({
  emoji: emojiSchema,
  name: nameSchema,
  description: descriptionSchema,
  segmentationclient: segmentationclientSchema,
  objectives: objectivesSchema,
  methodology: methodologySchema,
  budget: budgetSchema,
  startDate: startDateSchema,
  dueDate: dueDateSchema,
  status: statusSchema,
  phase1: phase1Schema,
  phase2: phase2Schema,
  phase3: phase3Schema,
  phase4: phase4Schema,
});

export const updateProjectSchema = z.object({
  emoji: emojiSchema,
  name: nameSchema,
  description: descriptionSchema,
  segmentationclient: segmentationclientSchema,
  objectives: objectivesSchema,
  methodology: methodologySchema,
  budget: z.number().optional(), // Ensure this is z.number() instead of z.string()
  dueDate: dueDateSchema,
  startDate: startDateSchema,
  status: statusSchema,
  phase1: phase1Schema,
  phase2: phase2Schema,
  phase3: phase3Schema,
  phase4: phase4Schema,
});
