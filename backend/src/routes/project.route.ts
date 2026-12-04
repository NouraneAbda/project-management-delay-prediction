import { Router } from "express";
import {
  createProjectController,
  deleteProjectController,
  getAllProjectsInWorkspaceController,
  getProjectAnalyticsController,
  getProjectByIdAndWorkspaceIdController,
  updateProjectController,
  getWorkspaceProjectsAnalyticsController,
  uploadProjectContractController,
  deleteProjectContractController,
  serveContractFileController,
  uploadProjectFileController,
  serveFileController,
} from "../controllers/project.controller";
import { uploadContract, uploadFile } from "../utils/file-upload";
import multer from "multer";
import isAuthenticated from "../middlewares/isAuthenticated.middleware";
import { Roles } from "../enums/role.enum";
import path from "path";
import fs from "fs";
import ProjectModel from "../models/project.model";
import { Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";

const projectRoutes = Router();

// File routes - Place these before other routes to avoid conflicts
projectRoutes.post(
  "/:id/workspace/:workspaceId/upload-file",
  isAuthenticated,
  uploadFile.single("file"),
  uploadProjectFileController
);

projectRoutes.get(
  "/:id/workspace/:workspaceId/file/:filename",
  isAuthenticated,
  serveFileController
);

projectRoutes.delete(
  "/:id/workspace/:workspaceId/file",
  isAuthenticated,
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const { id: projectId, workspaceId } = req.params;
      const { fileUrl } = req.body;

      if (!fileUrl) {
        return res
          .status(400)
          .json({ message: "fileUrl is required in request body" });
      }

      console.log("Delete file request:", { projectId, workspaceId, fileUrl });

      const project = await ProjectModel.findOne({
        _id: projectId,
        workspace: workspaceId,
      });

      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }

      if (
        !project.files ||
        !Array.isArray(project.files) ||
        project.files.length === 0
      ) {
        return res.status(404).json({ message: "No files found in project" });
      }

      // Extract the filename from the full URL
      const filename = fileUrl.split("/").pop();
      if (!filename) {
        return res.status(400).json({ message: "Invalid file URL" });
      }

      console.log("Looking for file:", filename);

      // Find the file in the files array
      const fileIndex = project.files.findIndex((file: any) => {
        if (!file || !file.fileUrl) return false;
        return file.fileUrl.includes(filename);
      });

      if (fileIndex === -1) {
        return res.status(404).json({ message: "File not found in project" });
      }

      // Remove the file from the files array
      project.files.splice(fileIndex, 1);

      // Ensure all remaining files have the required fields
      project.files = project.files.map((file: any) => ({
        fileUrl: file.fileUrl || "",
        originalName: file.originalName || "",
        uploadedAt: file.uploadedAt || new Date(),
        uploadedBy: file.uploadedBy || req.user?._id || project.createdBy,
      }));

      // Save the updated project with validation disabled
      await project.save({ validateBeforeSave: false });

      // Delete the actual file from storage
      const filePath = path.join(
        process.cwd(),
        "uploads",
        "project-files",
        filename
      );

      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
          console.log("File deleted from storage successfully");
        } else {
          console.log("File not found in storage, but removed from project");
        }
      } catch (fsError) {
        console.error("Error deleting file from storage:", fsError);
        // Continue even if file deletion fails - at least the reference is removed
      }

      return res.status(200).json({
        message: "File deleted successfully",
      });
    } catch (error) {
      console.error("Error in delete file route:", error);
      return res.status(500).json({
        message: "Error deleting file",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  })
);

// Other project routes
projectRoutes.post("/workspace/:workspaceId/create", createProjectController);

projectRoutes.put(
  "/:id/workspace/:workspaceId/update",
  updateProjectController
);

projectRoutes.delete(
  "/:id/workspace/:workspaceId/delete",
  deleteProjectController
);

projectRoutes.get(
  "/workspace/:workspaceId/all",
  getAllProjectsInWorkspaceController
);

projectRoutes.get(
  "/workspace/:workspaceId/analytics",
  getWorkspaceProjectsAnalyticsController
);

projectRoutes.get(
  "/:id/workspace/:workspaceId/analytics",
  getProjectAnalyticsController
);

projectRoutes.get(
  "/:id/workspace/:workspaceId",
  getProjectByIdAndWorkspaceIdController
);

projectRoutes.post(
  "/:id/workspace/:workspaceId/upload-contract",
  uploadContract.single("file"),
  uploadProjectContractController
);

projectRoutes.get(
  "/:id/workspace/:workspaceId/contract/:filename",
  serveContractFileController
);

projectRoutes.delete(
  "/:id/workspace/:workspaceId/contract",
  deleteProjectContractController
);

export default projectRoutes;
