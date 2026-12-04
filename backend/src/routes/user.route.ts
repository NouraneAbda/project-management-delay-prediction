import { Router } from "express";
import { 
  getCurrentUserController,
  getAllUsersController,
  getAllWorkspacesController,
  getAllProjectsController
} from "../controllers/user.controller";

const userRoutes = Router();

userRoutes.get("/current", getCurrentUserController);
userRoutes.get("/all-users", getAllUsersController);
userRoutes.get("/all-workspaces", getAllWorkspacesController);
userRoutes.get("/all-projects", getAllProjectsController);

export default userRoutes;
