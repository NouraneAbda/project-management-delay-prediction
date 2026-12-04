import { Router } from "express";
import {
  getAllWorkspacesController,
  getAllProjectsController,
  getAllUsersWithRolesController,
  getAllMembersController,
  getAllAdminsController,
  getAllOwnersController,
  deleteProjectController,
  deleteUserController,
  getProjectChartDataController,
  getAIForecastController,
} from "../controllers/ownerapp.controller";

const router = Router();

// Apply authentication middleware to all routes

// Get all workspaces
router.get("/workspaces", getAllWorkspacesController);

// Get all projects
router.get("/projects", getAllProjectsController);

// Get all users with their roles
router.get("/users", getAllUsersWithRolesController);

// Get all members
router.get("/members", getAllMembersController);

// Get all admins
router.get("/admins", getAllAdminsController);

// Get all owners
router.get("/owners", getAllOwnersController);

// Delete project
router.delete("/projects/:projectId", deleteProjectController);

// Delete user
router.delete("/users/:userId", deleteUserController);

// Get project chart data
router.get("/projects/charts", getProjectChartDataController);

// AI: neural-network forecast of weekly task activity
router.get("/ai/forecast", getAIForecastController);

export default router;
