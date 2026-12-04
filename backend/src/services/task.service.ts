import mongoose from "mongoose";
import { TaskPriorityEnum, TaskStatusEnum } from "../enums/task.enum";
import { toHistoryTask } from "../ml/features";
import { createDelayScorer } from "../ml/predict";
import MemberModel from "../models/member.model";
import ProjectModel from "../models/project.model";
import TaskModel from "../models/task.model";
import { BadRequestException, NotFoundException } from "../utils/appError";

const getTaskHistory = async (workspaceId: string) => {
  const tasks = await TaskModel.find({ workspace: workspaceId })
    .select("createdAt dueDate completedAt status priority title description assignedTo")
    .lean();
  return tasks.map(toHistoryTask);
};

export const createTaskService = async (
  workspaceId: string,
  projectId: string,
  userId: string,
  body: {
    title: string;
    description?: string;
    priority: string;
    status: string;
    assignedTo?: string | null;
    dueDate?: string;
    startDate?: string;
  }
) => {
  const {
    title,
    description,
    priority,
    status,
    assignedTo,
    dueDate,
    startDate,
  } = body;

  const project = await ProjectModel.findById(projectId);

  if (!project || project.workspace.toString() !== workspaceId.toString()) {
    throw new NotFoundException(
      "Project not found or does not belong to this workspace"
    );
  }
  if (assignedTo) {
    const isAssignedUserMember = await MemberModel.exists({
      userId: assignedTo,
      workspaceId,
    });

    if (!isAssignedUserMember) {
      throw new Error("Assigned user is not a member of this workspace.");
    }
  }
  const task = new TaskModel({
    title,
    description,
    priority: priority || TaskPriorityEnum.MEDIUM,
    status: status || TaskStatusEnum.TODO,
    completedAt: status === TaskStatusEnum.DONE ? new Date() : null,
    assignedTo,
    createdBy: userId,
    workspace: workspaceId,
    project: projectId,
    dueDate,
    startDate,
  });

  await task.save();

  const history = await getTaskHistory(workspaceId);
  const delayRisk = createDelayScorer(history)(toHistoryTask(task));

  return { task: { ...task.toObject(), delayRisk } };
};

export const updateTaskService = async (
  workspaceId: string,
  projectId: string,
  taskId: string,
  body: any
) => {
  console.log("Update Task Service Body:", JSON.stringify(body, null, 2));

  const project = await ProjectModel.findById(projectId);

  if (!project || project.workspace.toString() !== workspaceId.toString()) {
    throw new NotFoundException(
      "Project not found or does not belong to this workspace"
    );
  }

  const task = await TaskModel.findById(taskId);

  if (!task || task.project.toString() !== projectId.toString()) {
    throw new NotFoundException(
      "Task not found or does not belong to this project"
    );
  }

  // Only update fields that are provided and valid
  const updateFields: any = {};

  if (body.title !== undefined) {
    if (typeof body.title !== "string" || body.title.trim().length === 0) {
      throw new BadRequestException("Title must be a non-empty string");
    }
    updateFields.title = body.title.trim();
  }

  if (body.description !== undefined) {
    updateFields.description = body.description;
  }

  if (body.priority !== undefined) {
    if (!Object.values(TaskPriorityEnum).includes(body.priority)) {
      throw new BadRequestException("Invalid priority value");
    }
    updateFields.priority = body.priority;
  }

  if (body.status !== undefined) {
    if (!Object.values(TaskStatusEnum).includes(body.status)) {
      throw new BadRequestException("Invalid status value");
    }
    updateFields.status = body.status;
    // Record when the task was finished; the delay model learns from this date.
    if (body.status !== TaskStatusEnum.DONE) {
      updateFields.completedAt = null;
    } else if (task.status !== TaskStatusEnum.DONE) {
      updateFields.completedAt = new Date();
    }
  }

  if (body.assignedTo !== undefined) {
    updateFields.assignedTo = body.assignedTo;
  }

  if (body.dueDate !== undefined) {
    updateFields.dueDate = body.dueDate;
  }

  if (body.startDate !== undefined) {
    updateFields.startDate = body.startDate;
  }

  console.log("Update Fields:", JSON.stringify(updateFields, null, 2));

  if (Object.keys(updateFields).length === 0) {
    throw new BadRequestException("No valid fields to update");
  }

  const updatedTask = await TaskModel.findByIdAndUpdate(taskId, updateFields, {
    new: true,
  });

  if (!updatedTask) {
    throw new BadRequestException("Failed to update task");
  }

  return { updatedTask };
};

export const getAllTasksService = async (
  workspaceId: string,
  filters: {
    projectId?: string;
    status?: string[];
    priority?: string[];
    assignedTo?: string[];
    keyword?: string;
    dueDate?: string;
  },
  pagination: {
    pageSize: number;
    pageNumber: number;
  }
) => {
  const query: Record<string, any> = {
    workspace: workspaceId,
  };

  if (filters.projectId) {
    query.project = filters.projectId;
  }

  if (filters.status && filters.status?.length > 0) {
    query.status = { $in: filters.status };
  }

  if (filters.priority && filters.priority?.length > 0) {
    query.priority = { $in: filters.priority };
  }

  if (filters.assignedTo && filters.assignedTo?.length > 0) {
    query.assignedTo = { $in: filters.assignedTo };
  }

  if (filters.keyword && filters.keyword !== undefined) {
    query.title = { $regex: filters.keyword, $options: "i" };
  }

  if (filters.dueDate) {
    query.dueDate = {
      $eq: new Date(filters.dueDate),
    };
  }

  //Pagination Setup
  const { pageSize, pageNumber } = pagination;
  const skip = (pageNumber - 1) * pageSize;

  const [tasks, totalCount, history] = await Promise.all([
    TaskModel.find(query)
      .skip(skip)
      .limit(pageSize)
      .sort({ createdAt: -1 })
      .populate("assignedTo", "_id name profilePicture -password")
      .populate("project", "_id emoji name"),
    TaskModel.countDocuments(query),
    getTaskHistory(workspaceId),
  ]);

  const totalPages = Math.ceil(totalCount / pageSize);
  const delayRiskOf = createDelayScorer(history);
  const tasksWithRisk = tasks.map((task) => ({
    ...task.toObject(),
    delayRisk: delayRiskOf(toHistoryTask(task.toObject())),
  }));

  return {
    tasks: tasksWithRisk,
    pagination: {
      pageSize,
      pageNumber,
      totalCount,
      totalPages,
      skip,
    },
  };
};

export const getTaskByIdService = async (
  workspaceId: string,
  projectId: string,
  taskId: string
) => {
  const project = await ProjectModel.findById(projectId);

  if (!project || project.workspace.toString() !== workspaceId.toString()) {
    throw new NotFoundException(
      "Project not found or does not belong to this workspace"
    );
  }

  const task = await TaskModel.findOne({
    _id: taskId,
    workspace: workspaceId,
    project: projectId,
  }).populate("assignedTo", "_id name profilePicture -password");

  if (!task) {
    throw new NotFoundException("Task not found.");
  }

  return task;
};

export const deleteTaskService = async (
  workspaceId: string,
  taskId: string
) => {
  const task = await TaskModel.findOneAndDelete({
    _id: taskId,
    workspace: workspaceId,
  });

  if (!task) {
    throw new NotFoundException(
      "Task not found or does not belong to the specified workspace"
    );
  }

  return;
};

export const fixTaskWorkspaceIds = async () => {
  try {
    // Find all tasks that might have missing or incorrect workspace IDs
    const tasks = await TaskModel.find({});

    console.log(`Checking ${tasks.length} tasks for workspace ID issues`);

    let updates = 0;

    // Iterate through each task and ensure it has the correct workspace ID
    for (const task of tasks) {
      // Get the project this task belongs to
      const project = await ProjectModel.findById(task.project);

      if (
        project &&
        (!task.workspace ||
          task.workspace.toString() !== project.workspace.toString())
      ) {
        console.log(
          `Task ${task._id} (${task.title}) has incorrect workspace ID. Updating from ${task.workspace} to ${project.workspace}`
        );

        // Update the task with the correct workspace ID from its project
        task.workspace = project.workspace;
        await task.save();
        updates++;
      }
    }

    console.log(`Fixed ${updates} tasks with workspace ID issues`);
    return { fixed: updates, total: tasks.length };
  } catch (error) {
    console.error("Error fixing task workspace IDs:", error);
    throw error;
  }
};
