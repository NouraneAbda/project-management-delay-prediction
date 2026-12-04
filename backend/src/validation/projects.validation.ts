import { z } from "zod";
import {
  ProjectsPriorityEnum,
  ProjectsStatusEnum,
} from "../enums/projects.enum";

export const titleSchema = z.string().trim().min(1).max(255);
export const descriptionSchema = z.string().trim().optional();

export const assignedToSchema = z.string().trim().min(1).nullable().optional();

export const prioritySchema = z.enum(
  Object.values(ProjectsPriorityEnum) as [string, ...string[]]
);

export const statusSchema = z.enum(
  Object.values(ProjectsStatusEnum) as [string, ...string[]]
);

export const dueDateSchema = z
  .string()
  .trim()
  .optional()
  .refine(
    (val) => {
      return !val || !isNaN(Date.parse(val));
    },
    {
      message: "Invalid date format. Please provide a valid date string.",
    }
  );
export const startDateSchema = z
  .string()
  .trim()
  .optional()
  .refine(
    (val) => {
      return !val || !isNaN(Date.parse(val));
    },
    {
      message: "Invalid date format. Please provide a valid date string.",
    }
  );

export const ProjectsIdSchema = z.string().trim().min(1);

export const createProjectsSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  priority: prioritySchema,
  status: statusSchema,
  assignedTo: assignedToSchema,
  startDate: startDateSchema,
  dueDate: dueDateSchema,
});

export const updateProjectsSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  priority: prioritySchema,
  status: statusSchema,
  assignedTo: assignedToSchema,
  startDate: startDateSchema,
  dueDate: dueDateSchema,
});
