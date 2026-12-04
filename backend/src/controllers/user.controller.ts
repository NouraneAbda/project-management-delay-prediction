import { Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import { HTTPSTATUS } from "../config/http.config";
import { getCurrentUserService } from "../services/user.service";
import { roleGuard } from "../utils/roleGuard";
import { Permissions } from "../enums/role.enum";
import UserModel from "../models/user.model";
import WorkspaceModel from "../models/workspace.model";
import ProjectModel from "../models/project.model";

export const getCurrentUserController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;

    const { user } = await getCurrentUserService(userId);

    return res.status(HTTPSTATUS.OK).json({
      message: "User fetch successfully",
      user,
    });
  }
);

export const getAllUsersController = asyncHandler(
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

    const users = await UserModel.find({}, { password: 0 });
    return res.status(HTTPSTATUS.OK).json({
      users,
    });
  }
);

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

    roleGuard(user.role, [Permissions.VIEW_ALL_WORKSPACES]);

    const workspaces = await WorkspaceModel.find()
      .populate("owner", "firstName lastName email")
      .populate("members.user", "firstName lastName email");
    
    return res.status(HTTPSTATUS.OK).json({
      workspaces,
    });
  }
);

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
      .populate("owner", "firstName lastName email")
      .populate("members.user", "firstName lastName email");
    
    return res.status(HTTPSTATUS.OK).json({
      projects,
    });
  }
);
