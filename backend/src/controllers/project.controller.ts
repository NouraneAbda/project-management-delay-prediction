import { Request, Response, NextFunction } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import {
  createProjectSchema,
  projectIdSchema,
  updateProjectSchema,
} from "../validation/project.validation";
import { workspaceIdSchema } from "../validation/workspace.validation";
import { getMemberRoleInWorkspace } from "../services/member.service";
import { roleGuard } from "../utils/roleGuard";
import { Permissions, Roles } from "../enums/role.enum";
import {
  createProjectService,
  deleteProjectService,
  getProjectAnalyticsService,
  getProjectByIdAndWorkspaceIdService,
  getProjectsInWorkspaceService,
  updateProjectService,
  getWorkspaceProjectsAnalyticsService,
} from "../services/project.service";
import { HTTPSTATUS } from "../config/http.config";
import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from "../utils/appError";
import path from "path";
import fs from "fs";
import ProjectModel from "../models/project.model";
import mongoose from "mongoose";
import { AppError } from "../utils/appError";

export const createProjectController = asyncHandler(
  async (req: Request, res: Response) => {
    const body = createProjectSchema.parse(req.body);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const userId = req.user?._id;
    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.CREATE_PROJECT]);

    const { project } = await createProjectService(workspaceId, userId, body);

    return res.status(HTTPSTATUS.CREATED).json({
      message: "Project created successfully",
      project,
    });
  }
);

export const getAllProjectsInWorkspaceController = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const userId = req.user?._id;

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const pageSize = parseInt(req.query.pageSize as string) || 10;
    const pageNumber = parseInt(req.query.pageNumber as string) || 1;
    const searchQuery = req.query.keyword as string | undefined;

    const { projects, totalCount, totalPages, skip } =
      await getProjectsInWorkspaceService(
        workspaceId,
        pageSize,
        pageNumber,
        searchQuery
      );

    return res.status(HTTPSTATUS.OK).json({
      message: "Project fetched successfully",
      projects,
      pagination: {
        totalCount,
        pageSize,
        pageNumber,
        totalPages,
        skip,
        limit: pageSize,
      },
    });
  }
);

export const getProjectByIdAndWorkspaceIdController = asyncHandler(
  async (req: Request, res: Response) => {
    const projectId = projectIdSchema.parse(req.params.id);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const userId = req.user?._id;

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const { project } = await getProjectByIdAndWorkspaceIdService(
      workspaceId,
      projectId
    );

    return res.status(HTTPSTATUS.OK).json({
      message: "Project fetched successfully",
      project,
    });
  }
);

export const getProjectAnalyticsController = asyncHandler(
  async (req: Request, res: Response) => {
    const projectId = projectIdSchema.parse(req.params.id);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const userId = req.user?._id;

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const { analytics } = await getProjectAnalyticsService(
      workspaceId,
      projectId
    );

    return res.status(HTTPSTATUS.OK).json({
      message: "Project analytics retrieved successfully",
      analytics,
    });
  }
);

export const updateProjectController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;

    const projectId = projectIdSchema.parse(req.params.id);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const body = updateProjectSchema.parse(req.body);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.EDIT_PROJECT]);

    const { project } = await updateProjectService(
      workspaceId,
      projectId,
      body
    );

    return res.status(HTTPSTATUS.OK).json({
      message: "Project updated successfully",
      project,
    });
  }
);

export const deleteProjectController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;

    const projectId = projectIdSchema.parse(req.params.id);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.DELETE_PROJECT]);

    await deleteProjectService(workspaceId, projectId);

    return res.status(HTTPSTATUS.OK).json({
      message: "Project deleted successfully",
    });
  }
);

export const getWorkspaceProjectsAnalyticsController = asyncHandler(
  async (req: Request, res: Response) => {
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);
    const userId = req.user?._id;

    // Check if user has permission to view workspace
    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const { analytics } = await getWorkspaceProjectsAnalyticsService(
      workspaceId
    );

    return res.status(HTTPSTATUS.OK).json({
      message: "Workspace projects analytics retrieved successfully",
      analytics,
    });
  }
);

export const uploadProjectContractController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id: projectId, workspaceId } = req.params;
    const userId = req.user?._id;

    if (!userId) {
      throw new AppError("You must be logged in to upload contracts", 401);
    }

    // Check if user has role of OWNER or ADMIN
    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    if (!role) {
      throw new AppError(
        "You must be a member of the workspace to upload contracts",
        403
      );
    }

    if (role !== Roles.OWNER && role !== Roles.ADMIN) {
      throw new AppError(
        "Access denied: Only workspace owners and admins can upload contracts",
        403
      );
    }

    // Check if file was uploaded
    if (!req.file) {
      throw new AppError("No file uploaded", 400);
    }

    // Get the file path
    const fileName = req.file.filename;
    const baseUrl = `${req.protocol}://${req.get("host")}`;
    const contractUrl = `${baseUrl}/api/project/${projectId}/workspace/${workspaceId}/contract/${fileName}`;

    // Update project with contract URL
    const project = await ProjectModel.findOneAndUpdate(
      { _id: projectId, workspace: workspaceId },
      { contractUrl },
      { new: true }
    );

    if (!project) {
      throw new AppError("Project not found", 404);
    }

    res.status(200).json({
      message: "Contract uploaded successfully",
      contractUrl,
    });
  } catch (error) {
    // If there's an error, we should delete the uploaded file if it exists
    if (req.file) {
      const filePath = req.file.path;
      fs.unlink(filePath, (err) => {
        if (err) console.error("Error deleting file:", err);
      });
    }
    next(error);
  }
};

export const serveContractFileController = asyncHandler(
  async (req: Request, res: Response) => {
    const { id: projectId, workspaceId } = req.params;
    const userId = req.user?._id;

    // Check if user has role of OWNER or ADMIN
    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    if (!role) {
      throw new AppError(
        "You must be a member of the workspace to view contracts",
        403
      );
    }

    if (role !== Roles.OWNER && role !== Roles.ADMIN) {
      throw new AppError(
        "Access denied: Only workspace owners and admins can view contracts",
        403
      );
    }

    // Get project to find contract URL
    const project = await ProjectModel.findOne({
      _id: projectId,
      workspace: workspaceId,
    });

    if (!project || !project.contractUrl) {
      throw new AppError("Contract not found", 404);
    }

    // Construct the file path using the filename from the URL
    const filePath = path.join(
      __dirname,
      "../../uploads/contracts",
      req.params.filename
    );

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      throw new AppError("Contract file not found", 404);
    }

    // Set headers for PDF file
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${req.params.filename}"`
    );

    // Send file
    res.sendFile(filePath, (err) => {
      if (err) {
        console.error("Error sending file:", err);
        res.status(500).json({ message: "Error serving contract file" });
      }
    });
  }
);

export const deleteProjectContractController = asyncHandler(
  async (req: Request, res: Response) => {
    const { id: projectId, workspaceId } = req.params;
    const userId = req.user?._id;

    // Check permissions
    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.EDIT_PROJECT]);

    // Get project to find contract URL
    const project = await ProjectModel.findOne({
      _id: projectId,
      workspace: workspaceId,
    });

    if (!project || !project.contractUrl) {
      throw new BadRequestException("Contract not found");
    }

    // Extract filename from contractUrl
    const fileName = project.contractUrl.split("/").pop();
    const filePath = path.join(__dirname, "../../uploads/contracts", fileName!);

    // Delete file if it exists
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Update project to remove contract URL
    project.contractUrl = undefined;
    await project.save();

    return res.status(HTTPSTATUS.OK).json({
      message: "Contract deleted successfully",
    });
  }
);

export const serveFileController = async (req: Request, res: Response) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(__dirname, "../../uploads/files", filename);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      throw new BadRequestException("File not found");
    }

    // Send the file
    res.sendFile(filePath);
  } catch (error) {
    throw error;
  }
};

export const uploadProjectFileController = asyncHandler(
  async (req: Request, res: Response) => {
    const { id: projectId, workspaceId } = req.params;
    const userId = req.user?._id;

    // Check if user is a member of the workspace
    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    if (!role) {
      throw new AppError(
        "You must be a member of the workspace to upload files",
        403
      );
    }

    // Check if file was uploaded
    if (!req.file) {
      throw new AppError("No file uploaded", 400);
    }

    // Get the file path
    const fileName = req.file.filename;
    const baseUrl = `${req.protocol}://${req.get("host")}`;
    const fileUrl = `${baseUrl}/api/project/${projectId}/workspace/${workspaceId}/file/${fileName}`;

    // Update project with new file
    const project = await ProjectModel.findOneAndUpdate(
      { _id: projectId, workspace: workspaceId },
      {
        $push: {
          files: {
            fileUrl,
            originalName: req.file.originalname,
            uploadedAt: new Date(),
            uploadedBy: userId,
          },
        },
      },
      { new: true }
    );

    if (!project) {
      throw new AppError("Project not found", 404);
    }

    res.status(200).json({
      message: "File uploaded successfully",
      fileUrl,
    });
  }
);
