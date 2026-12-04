import mongoose, { Document, Schema } from "mongoose";

export interface ProjectDocument extends Document {
  name: string;
  description: string | null; // Optional description for the project
  emoji: string;
  workspace: mongoose.Types.ObjectId;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
  startDate: Date | null;
  dueDate: Date | null;
  segmentationclient: string;
  objectives: string;
  methodology: string;
  budget: number;
  status: string; // Project status
  phase1: string;
  phase2: string;
  phase3: string;
  phase4: string;
  contractUrl?: string; // URL to the uploaded contract PDF
  files?: {
    fileUrl: string;
    originalName: string;
    uploadedAt: Date;
    uploadedBy: mongoose.Types.ObjectId;
  }[];
}

const projectSchema = new Schema<ProjectDocument>(
  {
    name: {
      type: String,
      required: [true, "Project name is required"],
      trim: true,
    },
    emoji: {
      type: String,
      required: false,
      trim: true,
      default: "📊",
    },
    description: {
      type: String,
      trim: true,
    },
    workspace: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: [true, "Workspace is required"],
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Created by is required"],
    },
    startDate: {
      type: Date,
      default: null,
    },
    dueDate: {
      type: Date,
      default: null,
    },
    segmentationclient: {
      type: String,
      required: true,
      trim: true,
    },
    objectives: {
      type: String,
      required: true,
      trim: true,
    },
    methodology: {
      type: String,
      required: true,
      trim: true,
    },
    budget: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["NOT_STARTED", "IN_PROGRESS", "IN_REVIEW", "DONE", "NOT_SET"],
      default: "NOT_SET",
    },
    phase1: {
      type: String,
      required: true,
      trim: true,
      default: "",
    },
    phase2: {
      type: String,
      required: true,
      trim: true,
      default: "",
    },
    phase3: {
      type: String,
      required: true,
      trim: true,
      default: "",
    },
    phase4: {
      type: String,
      required: true,
      trim: true,
      default: "",
    },
    contractUrl: {
      type: String,
      required: false,
      trim: true,
    },
    files: [
      {
        fileUrl: { type: String, required: true },
        originalName: { type: String, required: true },
        uploadedAt: { type: Date, required: true },
        uploadedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
      },
    ],
  },
  {
    timestamps: true,
  }
);

const ProjectModel = mongoose.model<ProjectDocument>("Project", projectSchema);
export default ProjectModel;
