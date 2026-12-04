import { Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import {
  createTaskSchema,
  taskIdSchema,
  updateTaskSchema,
} from "../validation/task.validation";
import {
  projectIdSchema,
  segmentationclientSchema,
} from "../validation/project.validation";
import { workspaceIdSchema } from "../validation/workspace.validation";
import { Permissions, Roles } from "../enums/role.enum";
import { getMemberRoleInWorkspace } from "../services/member.service";
import { roleGuard } from "../utils/roleGuard";
import {
  createTaskService,
  deleteTaskService,
  getAllTasksService,
  getTaskByIdService,
  updateTaskService,
  fixTaskWorkspaceIds,
} from "../services/task.service";
import { HTTPSTATUS } from "../config/http.config";
import { AppError } from "../utils/appError";
import { predictTaskPriorityService } from "../services/ml.service";

export const predictTaskPriorityController = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const title = String(req.body.title || "").trim();
    const description = String(req.body.description || "");

    if (!title) {
      return res
        .status(HTTPSTATUS.BAD_REQUEST)
        .json({ message: "Title is required for prediction" });
    }

    const result = await predictTaskPriorityService(
      workspaceId,
      title,
      description
    );
    return res.status(HTTPSTATUS.OK).json(result);
  }
);
import TaskModel from "../models/task.model";
import mongoose from "mongoose";
import { TaskPriorityEnum, TaskStatusEnum } from "../enums/task.enum";

export const createTaskController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;

    const body = createTaskSchema.parse(req.body);
    const projectId = projectIdSchema.parse(req.params.projectId);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    // Get user's role in workspace
    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);

    // Check if user is a member of the workspace
    if (!role) {
      throw new AppError(
        "You must be a member of the workspace to create tasks",
        403
      );
    }

    const { task } = await createTaskService(
      workspaceId,
      projectId,
      userId,
      body
    );

    return res.status(HTTPSTATUS.OK).json({
      message: "Task created successfully",
      task,
    });
  }
);

export const updateTaskController = asyncHandler(
  async (req: Request, res: Response) => {
    console.log("Update Task Request Body:", JSON.stringify(req.body, null, 2));

    const userId = req.user?._id;
    const taskId = taskIdSchema.parse(req.params.id);
    const projectId = projectIdSchema.parse(req.params.projectId);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    // Get user's role in workspace
    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    if (!role) {
      throw new AppError(
        "You must be a member of the workspace to update tasks",
        403
      );
    }

    // Get the task to check ownership
    const task = await TaskModel.findOne({ _id: taskId });
    if (!task) {
      throw new AppError("Task not found", 404);
    }

    // Check if user is owner/admin or the task creator
    const isOwnerOrAdmin = role === Roles.OWNER || role === Roles.ADMIN;
    const isTaskCreator =
      task.createdBy && task.createdBy.toString() === userId?.toString();

    if (!isOwnerOrAdmin && !isTaskCreator) {
      throw new AppError(
        "Access denied: You can only edit tasks you created",
        403
      );
    }

    // Validate the update data
    const updateData = updateTaskSchema.parse(req.body);

    const { updatedTask } = await updateTaskService(
      workspaceId,
      projectId,
      taskId,
      updateData
    );

    return res.status(HTTPSTATUS.OK).json({
      message: "Task updated successfully",
      task: updatedTask,
    });
  }
);

export const getAllTasksController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;

    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const filters = {
      projectId: req.query.projectId as string | undefined,
      status: req.query.status
        ? (req.query.status as string)?.split(",")
        : undefined,
      priority: req.query.priority
        ? (req.query.priority as string)?.split(",")
        : undefined,
      assignedTo: req.query.assignedTo
        ? (req.query.assignedTo as string)?.split(",")
        : undefined,
      keyword: req.query.keyword as string | undefined,
      startDate: req.query.startDate as string | undefined,
      dueDate: req.query.dueDate as string | undefined,
    };

    const pagination = {
      pageSize: parseInt(req.query.pageSize as string) || 10,
      pageNumber: parseInt(req.query.pageNumber as string) || 1,
    };

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const result = await getAllTasksService(workspaceId, filters, pagination);

    return res.status(HTTPSTATUS.OK).json({
      message: "All tasks fetched successfully",
      ...result,
    });
  }
);

export const getTaskByIdController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;

    const taskId = taskIdSchema.parse(req.params.id);
    const projectId = projectIdSchema.parse(req.params.projectId);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const task = await getTaskByIdService(workspaceId, projectId, taskId);

    return res.status(HTTPSTATUS.OK).json({
      message: "Task fetched successfully",
      task,
    });
  }
);

export const deleteTaskController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    const taskId = taskIdSchema.parse(req.params.id);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    // Get user's role in workspace
    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    if (!role) {
      throw new AppError(
        "You must be a member of the workspace to delete tasks",
        403
      );
    }

    // Get the task to check ownership
    const task = await TaskModel.findOne({ _id: taskId });
    if (!task) {
      throw new AppError("Task not found", 404);
    }

    // Check if user is owner/admin or the task creator
    const isOwnerOrAdmin = role === Roles.OWNER || role === Roles.ADMIN;
    const isTaskCreator =
      task.createdBy && task.createdBy.toString() === userId?.toString();

    if (!isOwnerOrAdmin && !isTaskCreator) {
      throw new AppError(
        "Access denied: You can only delete tasks you created",
        403
      );
    }

    await deleteTaskService(workspaceId, taskId);

    return res.status(HTTPSTATUS.OK).json({
      message: "Task deleted successfully",
    });
  }
);

export const fixTaskWorkspaceIdsController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;

    // Make sure only admin users can run this operation
    // This would require additional implementation in a real application
    // to verify the user has admin privileges

    console.log(`User ${userId} initiating fix for task workspace IDs`);

    const result = await fixTaskWorkspaceIds();

    return res.status(HTTPSTATUS.OK).json({
      message: "Task workspace IDs fix operation completed",
      result,
    });
  }
);
