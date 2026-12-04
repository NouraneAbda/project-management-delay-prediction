import mongoose, { Document, Schema } from "mongoose";
import {
  ProjectsPriorityEnum,
  ProjectsPriorityEnumType,
  ProjectsStatusEnum,
  ProjectsStatusEnumType,
} from "../enums/projects.enum";
import { generateTaskCode } from "../utils/uuid";

export interface ProjectsDocument extends Document {
  taskCode: string;
  title: string;
  description: string | null;
  project: mongoose.Types.ObjectId;
  workspace: mongoose.Types.ObjectId;
  status: ProjectsStatusEnumType;
  priority: ProjectsPriorityEnumType;
  assignedTo: mongoose.Types.ObjectId | null;
  createdBy: mongoose.Types.ObjectId;
  startDate: Date | null;
  dueDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ProjectsSchema = new Schema<ProjectsDocument>(
  {
    taskCode: {
      type: String,
      unique: true,
      default: generateTaskCode,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: null,
    },
    project: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    workspace: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(ProjectsStatusEnum),
      default: ProjectsStatusEnum.IN_PROGRESS,
    },
    priority: {
      type: String,
      enum: Object.values(ProjectsPriorityEnum),
      default: ProjectsPriorityEnum.MEDIUM,
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    startDate: {
      type: Date,
      default: null,
    },
    dueDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const ProjectskModel = mongoose.model<ProjectsDocument>(
  "Projects",
  ProjectsSchema,
  // Own collection: by default this would share "projects" with the Project model,
  // and the unique taskCode index would then allow only one project.
  "projectitems"
);

export default ProjectskModel;
