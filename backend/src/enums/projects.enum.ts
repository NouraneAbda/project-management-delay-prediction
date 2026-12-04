export const ProjectsStatusEnum = {
  IN_PROGRESS: "IN_PROGRESS",
  IN_REVIEW: "IN_REVIEW",
  DONE: "DONE",
} as const;

export const ProjectsPriorityEnum = {
  LOW: "LOW",
  MEDIUM: "MEDIUM",
  HIGH: "HIGH",
} as const;

export type ProjectsStatusEnumType = keyof typeof ProjectsStatusEnum;
export type ProjectsPriorityEnumType = keyof typeof ProjectsPriorityEnum;
