import mongoose from "mongoose";
import ProjectModel from "../models/project.model";
import TaskModel from "../models/task.model";
import { NotFoundException, BadRequestException } from "../utils/appError";
import { TaskStatusEnum } from "../enums/task.enum";

export const createProjectService = async (
  workspaceId: string,
  userId: string,
  body: {
    name: string;
    description?: string;
    emoji?: string;
    segmentationclient: string;
    objectives: string;
    methodology: string;
    budget: number;
    status: string;
    phase1: string;
    phase2: string;
    phase3: string;
    phase4: string;
    startDate: string;
    dueDate: string;
  }
) => {
  const {
    name,
    description,
    emoji,
    segmentationclient,
    objectives,
    methodology,
    budget,
    status,
    phase1,
    phase2,
    phase3,
    phase4,
    startDate,
    dueDate,
  } = body;

  // Check if a project already exists for this workspace
  const existingProject = await ProjectModel.findOne({
    workspace: new mongoose.Types.ObjectId(workspaceId),
  }).select("_id name");

  if (existingProject) {
    throw new BadRequestException(
      `A project named "${existingProject.name}" already exists in this workspace. Only one project is allowed per workspace.`
    );
  }

  // Validate dates
  const startDateObj = new Date(startDate);
  const dueDateObj = new Date(dueDate);

  if (isNaN(startDateObj.getTime()) || isNaN(dueDateObj.getTime())) {
    throw new BadRequestException("Invalid date format provided");
  }

  if (startDateObj > dueDateObj) {
    throw new BadRequestException("Start date must be before due date");
  }

  // Create the new project
  const project = new ProjectModel({
    name,
    description,
    emoji,
    workspace: new mongoose.Types.ObjectId(workspaceId),
    createdBy: new mongoose.Types.ObjectId(userId),
    segmentationclient,
    objectives,
    methodology,
    budget,
    status,
    phase1,
    phase2,
    phase3,
    phase4,
    startDate: startDateObj,
    dueDate: dueDateObj,
  });

  await project.save();
  return { project };
};

export const getProjectsInWorkspaceService = async (
  workspaceId: string,
  pageSize: number,
  pageNumber: number,
  searchQuery?: string
) => {
  // Build the query object
  const query: any = { workspace: new mongoose.Types.ObjectId(workspaceId) };

  // Add search condition if searchQuery is provided
  if (searchQuery) {
    query.name = { $regex: searchQuery, $options: "i" };
  }

  // Get total count of documents
  const totalCount = await ProjectModel.countDocuments(query);

  const skip = (pageNumber - 1) * pageSize;

  const projects = await ProjectModel.find(query)
    .skip(skip)
    .limit(pageSize)
    .populate("createdBy", "_id name profilePicture -password")
    .select(
      "_id emoji name description startDate dueDate segmentationclient budget objectives methodology status phase1 phase2 phase3 phase4 contractUrl files"
    )
    .populate({
      path: "files.uploadedBy",
      select: "name profilePicture",
    })
    .sort({ createdAt: -1 });

  const totalPages = Math.ceil(totalCount / pageSize);
  const plainProjects = projects.map((project) => project.toObject());

  return { projects: plainProjects, totalCount, totalPages, skip };
};

export const getProjectByIdAndWorkspaceIdService = async (
  workspaceId: string,
  projectId: string
) => {
  const project = await ProjectModel.findOne({
    _id: new mongoose.Types.ObjectId(projectId),
    workspace: new mongoose.Types.ObjectId(workspaceId),
  })
    .select(
      "_id emoji name description startDate dueDate segmentationclient budget objectives methodology status phase1 phase2 phase3 phase4 contractUrl files"
    )
    .populate({
      path: "files.uploadedBy",
      select: "name profilePicture",
    });

  if (!project) {
    throw new NotFoundException(
      "Project not found or does not belong to the specified workspace"
    );
  }

  return { project };
};

export const getProjectAnalyticsService = async (
  workspaceId: string,
  projectId: string
) => {
  const project = await ProjectModel.findOne({
    _id: new mongoose.Types.ObjectId(projectId),
    workspace: new mongoose.Types.ObjectId(workspaceId),
  });

  if (!project) {
    throw new NotFoundException(
      "Project not found or does not belong to this workspace"
    );
  }

  const currentDate = new Date();

  //USING Mongoose aggregate
  const taskAnalytics = await TaskModel.aggregate([
    {
      $match: {
        project: new mongoose.Types.ObjectId(projectId),
      },
    },
    {
      $facet: {
        totalTasks: [{ $count: "count" }],
        overdueTasks: [
          {
            $match: {
              dueDate: { $lt: currentDate },
              startDate: { $lt: currentDate },
              status: {
                $ne: TaskStatusEnum.DONE,
              },
            },
          },
          {
            $count: "count",
          },
        ],
        completedTasks: [
          {
            $match: {
              status: TaskStatusEnum.DONE,
            },
          },
          { $count: "count" },
        ],
      },
    },
  ]);

  const _analytics = taskAnalytics[0];

  const analytics = {
    totalTasks: _analytics.totalTasks[0]?.count || 0,
    overdueTasks: _analytics.overdueTasks[0]?.count || 0,
    completedTasks: _analytics.completedTasks[0]?.count || 0,
  };

  return {
    analytics,
  };
};

export const updateProjectService = async (
  workspaceId: string,
  projectId: string,
  body: {
    emoji?: string;
    name: string;
    description?: string;
    segmentationclient?: string;
    objectives?: string;
    methodology?: string;
    budget?: number;
    startDate?: string;
    dueDate?: string;
    status?: string;
    phase1?: string;
    phase2?: string;
    phase3?: string;
    phase4?: string;
  }
) => {
  const {
    name,
    emoji,
    description,
    segmentationclient,
    objectives,
    methodology,
    budget,
    startDate,
    dueDate,
    status,
    phase1,
    phase2,
    phase3,
    phase4,
  } = body;

  const project = await ProjectModel.findOne({
    _id: new mongoose.Types.ObjectId(projectId),
    workspace: new mongoose.Types.ObjectId(workspaceId),
  });

  if (!project) {
    throw new NotFoundException(
      "Project not found or does not belong to the specified workspace"
    );
  }

  if (emoji) project.emoji = emoji;
  if (name) project.name = name;
  if (description) project.description = description;
  if (segmentationclient) project.segmentationclient = segmentationclient;
  if (objectives) project.objectives = objectives;
  if (methodology) project.methodology = methodology;
  if (budget) project.budget = budget;
  if (startDate) project.startDate = new Date(startDate);
  if (dueDate) project.dueDate = new Date(dueDate);
  if (status) project.status = status;
  if (phase1) project.phase1 = phase1;
  if (phase2) project.phase2 = phase2;
  if (phase3) project.phase3 = phase3;
  if (phase4) project.phase4 = phase4;

  await project.save();

  return { project };
};

export const deleteProjectService = async (
  workspaceId: string,
  projectId: string
) => {
  const project = await ProjectModel.findOne({
    _id: new mongoose.Types.ObjectId(projectId),
    workspace: new mongoose.Types.ObjectId(workspaceId),
  });

  if (!project) {
    throw new NotFoundException(
      "Project not found or does not belong to the specified workspace"
    );
  }

  await project.deleteOne();

  await TaskModel.deleteMany({
    project: project._id,
  });

  return project;
};

export const getWorkspaceProjectsAnalyticsService = async (
  workspaceId: string
) => {
  // Find the total count of projects
  const totalProjects = await ProjectModel.countDocuments({
    workspace: new mongoose.Types.ObjectId(workspaceId),
  });

  // Count projects by status
  const statusCounts = await ProjectModel.aggregate([
    {
      $match: {
        workspace: new mongoose.Types.ObjectId(workspaceId),
      },
    },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
      },
    },
  ]);

  // Define the type for status analytics
  interface StatusAnalytics {
    NOT_STARTED: number;
    IN_PROGRESS: number;
    IN_REVIEW: number;
    DONE: number;
    NOT_SET: number;
    total: number;
    [key: string]: number; // Index signature for dynamic access
  }

  // Convert the array of status counts to an object
  const statusAnalytics: StatusAnalytics = {
    NOT_STARTED: 0,
    IN_PROGRESS: 0,
    IN_REVIEW: 0,
    DONE: 0,
    NOT_SET: 0,
    total: totalProjects,
  };

  // Fill in the actual counts
  statusCounts.forEach((item) => {
    if (item._id && typeof item._id === "string") {
      statusAnalytics[item._id] = item.count;
    }
  });

  return {
    analytics: statusAnalytics,
  };
};
