import { Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import { z } from "zod";
import { HTTPSTATUS } from "../config/http.config";
import { joinWorkspaceByInviteService } from "../services/member.service";
import { removeWorkspaceMemberService } from "../services/member.service";

export const joinWorkspaceController = asyncHandler(
  async (req: Request, res: Response) => {
    const inviteCode = z.string().parse(req.params.inviteCode);
    const userId = req.user?._id;

    const { workspaceId, role } = await joinWorkspaceByInviteService(
      userId,
      inviteCode
    );

    return res.status(HTTPSTATUS.OK).json({
      message: "Successfully joined the workspace",
      workspaceId,
      role,
    });
  }
);

export const removeWorkspaceMemberController = asyncHandler(
  async (req: Request, res: Response) => {
    const { workspaceId, memberId } = req.params;
    const userId = req.user?._id;
    await removeWorkspaceMemberService(userId, workspaceId, memberId);
    return res.status(200).json({ message: "Member removed successfully" });
  }
);
