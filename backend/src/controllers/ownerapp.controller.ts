import { Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import { HTTPSTATUS } from "../config/http.config";
import { getAIForecastService } from "../services/ai-forecast.service";

export const getAIForecastController = asyncHandler(
  async (req: Request, res: Response) => {
    const user = await UserModel.findById(req.user?._id);
    if (!user) {
      throw new Error("User not found");
    }
    // The forecast covers every workspace, so it needs a platform-wide permission.
    roleGuard(user.role as RoleType, [Permissions.VIEW_ALL_PROJECTS]);

    const result = await getAIForecastService();
    return res.status(HTTPSTATUS.OK).json(result);
  }
);
import { Permissions, RoleType } from "../enums/role.enum";
import { roleGuard } from "../utils/roleGuard";
import UserModel from "../models/user.model";
import WorkspaceModel from "../models/workspace.model";
import ProjectModel from "../models/project.model";
import MemberModel from "../models/member.model";
import RoleModel from "../models/roles-permission.model";
import TaskModel from "../models/task.model";
import AccountModel from "../models/acccount.model";
import { Types } from "mongoose";

interface PopulatedWorkspace {
  _id: Types.ObjectId;
  name: string;
}

interface PopulatedRole {
  _id: Types.ObjectId;
  name: string;
}

interface PopulatedMember {
  userId: Types.ObjectId;
  workspaceId: PopulatedWorkspace;
  role: PopulatedRole;
}

// Get all workspaces
export const getAllWorkspacesController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    if (!userId) {
      throw new Error("User not authenticated");
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    try {
      // Check permission but handle failure gracefully
      roleGuard(user.role, [Permissions.VIEW_ALL_WORKSPACES]);

      const workspaces = await WorkspaceModel.find()
        .populate("owner", "name email profilePicture")
        .lean();

      return res.status(HTTPSTATUS.OK).json({
        workspaces,
      });
    } catch (error) {
      // If permission check fails, return an appropriate response instead of crashing
      return res.status(HTTPSTATUS.FORBIDDEN).json({
        message: "You don't have permission to view all workspaces",
        workspaces: [],
      });
    }
  }
);

// Get all projects
export const getAllProjectsController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    if (!userId) {
      throw new Error("User not authenticated");
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    roleGuard(user.role, [Permissions.VIEW_ALL_PROJECTS]);

    const projects = await ProjectModel.find()
      .populate("workspace", "name")
      .populate("createdBy", "name email profilePicture")
      .lean();

    return res.status(HTTPSTATUS.OK).json({
      projects,
    });
  }
);

// Get all users with their roles
export const getAllUsersWithRolesController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    if (!userId) {
      throw new Error("User not authenticated");
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    roleGuard(user.role, [Permissions.VIEW_ALL_USERS]);

    const users = await UserModel.find({}, { password: 0 })
      .populate("currentWorkspace", "name")
      .lean();

    // Get all memberships to determine user roles in workspaces
    const memberships = await MemberModel.find()
      .populate<{ workspaceId: PopulatedWorkspace; role: PopulatedRole }>(
        "role",
        "name"
      )
      .populate("workspaceId", "name")
      .lean();

    // Map users with their roles in different workspaces
    const usersWithRoles = users.map((user) => {
      try {
        const userMemberships = memberships.filter(
          (m) =>
            m.userId && user._id && m.userId.toString() === user._id.toString()
        );

        return {
          ...user,
          workspaceRoles: userMemberships
            .filter((m) => m.workspaceId && m.role) // Filter out invalid memberships
            .map((m) => ({
              workspaceId: m.workspaceId?._id,
              workspaceName: m.workspaceId?.name || "Unknown Workspace",
              role: m.role?.name || "Unknown Role",
            })),
        };
      } catch (error) {
        console.error(`Error processing user ${user._id}:`, error);
        return {
          ...user,
          workspaceRoles: [],
        };
      }
    });

    return res.status(HTTPSTATUS.OK).json({
      users: usersWithRoles,
    });
  }
);

// Get all members
export const getAllMembersController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    if (!userId) {
      throw new Error("User not authenticated");
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    roleGuard(user.role, [Permissions.VIEW_ALL_MEMBERS]);

    const members = await MemberModel.find()
      .populate("userId", "name email profilePicture")
      .populate<{ workspaceId: PopulatedWorkspace; role: PopulatedRole }>(
        "workspaceId",
        "name"
      )
      .populate("role", "name")
      .lean();

    return res.status(HTTPSTATUS.OK).json({
      members,
    });
  }
);

// Get all admins
export const getAllAdminsController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    if (!userId) {
      throw new Error("User not authenticated");
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    roleGuard(user.role, [Permissions.VIEW_ALL_ADMINS]);

    const adminRole = await RoleModel.findOne({ name: "ADMIN" });
    if (!adminRole) {
      throw new Error("Admin role not found");
    }

    const admins = await MemberModel.find({ role: adminRole._id })
      .populate("userId", "name email profilePicture")
      .populate<{ workspaceId: PopulatedWorkspace }>("workspaceId", "name")
      .lean();

    return res.status(HTTPSTATUS.OK).json({
      admins,
    });
  }
);

// Get all owners
export const getAllOwnersController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    if (!userId) {
      throw new Error("User not authenticated");
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    roleGuard(user.role, [Permissions.VIEW_ALL_OWNERS]);

    const ownerRole = await RoleModel.findOne({ name: "OWNER" });
    if (!ownerRole) {
      throw new Error("Owner role not found");
    }

    const owners = await MemberModel.find({ role: ownerRole._id })
      .populate("userId", "name email profilePicture")
      .populate<{ workspaceId: PopulatedWorkspace }>("workspaceId", "name")
      .lean();

    return res.status(HTTPSTATUS.OK).json({
      owners,
    });
  }
);

// Delete project
export const deleteProjectController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    if (!userId) {
      throw new Error("User not authenticated");
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    roleGuard(user.role, [Permissions.DELETE_PROJECT]);

    const { projectId } = req.params;
    if (!projectId) {
      throw new Error("Project ID is required");
    }

    const project = await ProjectModel.findById(projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    await TaskModel.deleteMany({ project: projectId });
    await ProjectModel.findByIdAndDelete(projectId);

    return res.status(HTTPSTATUS.OK).json({
      message: "Project deleted successfully",
    });
  }
);

// Delete user
export const deleteUserController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    if (!userId) {
      throw new Error("User not authenticated");
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Use MANAGE_ALL_USERS permission instead of DELETE_USER
    roleGuard(user.role, [Permissions.MANAGE_ALL_USERS]);

    const { userId: targetUserId } = req.params;
    if (!targetUserId) {
      throw new Error("User ID is required");
    }

    // Don't allow deleting yourself
    if (targetUserId === userId.toString()) {
      throw new Error("Cannot delete your own account");
    }

    const targetUser = await UserModel.findById(targetUserId);
    if (!targetUser) {
      throw new Error("User not found");
    }

    // Delete all memberships of the user
    await MemberModel.deleteMany({ userId: targetUserId });

    // Delete the login account too, otherwise the email can never sign up again
    await AccountModel.deleteMany({ userId: targetUserId });

    // Delete the user
    await UserModel.findByIdAndDelete(targetUserId);

    return res.status(HTTPSTATUS.OK).json({
      message: "User deleted successfully",
    });
  }
);

// Get project chart data
export const getProjectChartDataController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;
    if (!userId) {
      throw new Error("User not authenticated");
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    roleGuard(user.role, [Permissions.VIEW_ALL_PROJECTS]);

    const projects = await ProjectModel.find()
      .populate<{ workspace: PopulatedWorkspace }>("workspace", "name")
      .populate("createdBy", "name email profilePicture")
      .lean();

    // Calculate timeline progress
    const timelineProgress = projects.map((project) => {
      // Ensure we have valid dates
      const startDate = project.startDate
        ? new Date(project.startDate)
        : new Date();
      const dueDate = project.dueDate
        ? new Date(project.dueDate)
        : new Date(startDate.getTime() + 30 * 24 * 60 * 60 * 1000); // Default to 30 days if no due date
      const today = new Date();

      const totalDuration = dueDate.getTime() - startDate.getTime();
      const elapsedDuration = today.getTime() - startDate.getTime();

      const timelineProgress = Math.min(
        100,
        Math.max(0, (elapsedDuration / totalDuration) * 100)
      );

      // Calculate status progress
      let statusProgress = 0;
      switch (project.status) {
        case "NOT_STARTED":
          statusProgress = 0;
          break;
        case "IN_PROGRESS":
          statusProgress = 33;
          break;
        case "IN_REVIEW":
          statusProgress = 66;
          break;
        case "DONE":
          statusProgress = 100;
          break;
        default:
          statusProgress = 0;
      }

      return {
        projectId: project._id,
        name: project.name,
        workspace: project.workspace?.name || "Unknown Workspace",
        timelineProgress,
        statusProgress,
        budget: project.budget || 0,
        startDate: project.startDate,
        dueDate: project.dueDate,
        status: project.status,
        segmentationClient: project.segmentationclient || "Uncategorized",
      };
    });

    // Calculate budget distribution
    const budgetDistribution = projects.map((project) => ({
      projectId: project._id,
      name: project.name,
      workspace: project.workspace?.name || "Unknown Workspace",
      budget: project.budget || 0,
      segmentationClient: project.segmentationclient || "Uncategorized",
    }));

    return res.status(HTTPSTATUS.OK).json({
      timelineProgress,
      budgetDistribution,
    });
  }
);
