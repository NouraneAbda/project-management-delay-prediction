import { Router } from "express";
import { joinWorkspaceController } from "../controllers/member.controller";
import { removeWorkspaceMemberController } from "../controllers/member.controller";
import isAuthenticated from "../middlewares/isAuthenticated.middleware";

const memberRoutes = Router();

memberRoutes.post("/workspace/:inviteCode/join", joinWorkspaceController);
memberRoutes.delete(
  "/workspace/:workspaceId/member/:memberId",
  isAuthenticated,
  removeWorkspaceMemberController
);

export default memberRoutes;
