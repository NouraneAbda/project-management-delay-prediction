import { Router } from "express";
import {
  createProjectsController,
  deleteProjectsController,
  getAllProjectsController,
  getProjectsByIdController,
  updateProjectsController,
} from "../controllers/projects.controller";

const projectsRoutes = Router();

projectsRoutes.post(
  "/project/:projectId/workspace/:workspaceId/create",
  createProjectsController
);

projectsRoutes.delete(
  "/:id/workspace/:workspaceId/delete",
  deleteProjectsController
);

projectsRoutes.put(
  "/:id/project/:projectId/workspace/:workspaceId/update",
  updateProjectsController
);

projectsRoutes.get("/workspace/:workspaceId/all", getAllProjectsController);

projectsRoutes.get(
  "/:id/project/:projectId/workspace/:workspaceId",
  getProjectsByIdController
);

export default projectsRoutes;
