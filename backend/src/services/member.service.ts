import { ErrorCodeEnum } from "../enums/error-code.enum";
import { Roles } from "../enums/role.enum";
import MemberModel from "../models/member.model";
import RoleModel from "../models/roles-permission.model";
import WorkspaceModel from "../models/workspace.model";
import UserModel from "../models/user.model";
import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from "../utils/appError";

export const getMemberRoleInWorkspace = async (
  userId: string,
  workspaceId: string
) => {
  // Add validation for workspaceId
  if (!workspaceId || workspaceId === "undefined") {
    throw new BadRequestException("Invalid workspace ID");
  }

  // First check if user has OWNERAPP role - they can access any workspace
  const user = await UserModel.findById(userId).select("role");
  if (user && user.role === Roles.OWNERAPP) {
    return { role: Roles.OWNERAPP };
  }

  const workspace = await WorkspaceModel.findById(workspaceId);
  if (!workspace) {
    throw new NotFoundException("Workspace not found");
  }

  // Check if user is the workspace owner
  if (workspace.owner.toString() === userId) {
    return { role: Roles.OWNER };
  }

  // Check if user is a member of this workspace
  const member = await MemberModel.findOne({
    userId,
    workspaceId,
  }).populate("role");

  if (!member) {
    throw new UnauthorizedException(
      "You are not a member of this workspace",
      ErrorCodeEnum.ACCESS_UNAUTHORIZED
    );
  }

  const roleName = member.role?.name;

  return { role: roleName };
};

// ... rest of the file remains unchanged

export const joinWorkspaceByInviteService = async (
  userId: string,
  inviteCode: string
) => {
  // Find workspace by invite code
  const workspace = await WorkspaceModel.findOne({ inviteCode }).exec();
  if (!workspace) {
    throw new NotFoundException("Invalid invite code or workspace not found");
  }

  // Check if user is already a member
  const existingMember = await MemberModel.findOne({
    userId,
    workspaceId: workspace._id,
  }).exec();

  if (existingMember) {
    throw new BadRequestException("You are already a member of this workspace");
  }

  const role = await RoleModel.findOne({ name: Roles.MEMBER });

  if (!role) {
    throw new NotFoundException("Role not found");
  }

  // Add user to workspace as a member
  const newMember = new MemberModel({
    userId,
    workspaceId: workspace._id,
    role: role._id,
  });
  await newMember.save();

  return { workspaceId: workspace._id, role: role.name };
};


export const removeWorkspaceMemberService = async (
  requesterId: string,
  workspaceId: string,
  memberId: string
) => {
  const workspace = await WorkspaceModel.findById(workspaceId);
  if (!workspace) throw new NotFoundException("Workspace not found");

  // Only owner can remove members
  if (workspace.owner.toString() !== requesterId) {
    throw new UnauthorizedException("Only the workspace owner can remove members");
  }

  // Prevent owner from removing themselves
  if (memberId === requesterId) {
    throw new BadRequestException("Owner cannot remove themselves");
  }

  const member = await MemberModel.findOneAndDelete({
    userId: memberId,
    workspaceId,
  });

  if (!member) throw new NotFoundException("Member not found in workspace");
};
