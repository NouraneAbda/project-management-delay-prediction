import { Router } from "express";
import {
  createTaskController,
  deleteTaskController,
  getAllTasksController,
  getTaskByIdController,
  updateTaskController,
  fixTaskWorkspaceIdsController,
  predictTaskPriorityController,
} from "../controllers/task.controller";
import isAuthenticated from "../middlewares/isAuthenticated.middleware";

const taskRoutes = Router();

taskRoutes.post(
  "/project/:projectId/workspace/:workspaceId/create",
  createTaskController
);

taskRoutes.delete("/:id/workspace/:workspaceId/delete", deleteTaskController);

taskRoutes.put(
  "/:id/project/:projectId/workspace/:workspaceId/update",
  updateTaskController
);

taskRoutes.get("/workspace/:workspaceId/all", getAllTasksController);

taskRoutes.post(
  "/workspace/:workspaceId/predict-priority",
  predictTaskPriorityController
);

taskRoutes.get(
  "/:id/project/:projectId/workspace/:workspaceId",
  getTaskByIdController
);

taskRoutes.post(
  "/fix-workspace-ids",
  isAuthenticated,
  fixTaskWorkspaceIdsController
);

export default taskRoutes;
