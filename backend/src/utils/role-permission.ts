import {
  Roles,
  Permissions,
  PermissionType,
  RoleType,
} from "../enums/role.enum";

export const RolePermissions: Record<RoleType, Array<PermissionType>> = {
  OWNERAPP: [
    // View all permissions
    Permissions.VIEW_ALL_WORKSPACES,
    Permissions.VIEW_ALL_USERS,
    Permissions.VIEW_ALL_PROJECTS,
    Permissions.VIEW_ALL_MEMBERS,
    Permissions.VIEW_ALL_ADMINS,
    Permissions.VIEW_ALL_OWNERS,

    // Manage all permissions
    Permissions.MANAGE_ALL_WORKSPACES,
    Permissions.MANAGE_ALL_USERS,
    Permissions.MANAGE_ALL_PROJECTS,
    Permissions.MANAGE_ALL_MEMBERS,
    Permissions.MANAGE_ALL_ADMINS,
    Permissions.MANAGE_ALL_OWNERS,

    // Workspace permissions
    Permissions.CREATE_WORKSPACE,
    Permissions.EDIT_WORKSPACE,
    Permissions.DELETE_WORKSPACE,
    Permissions.MANAGE_WORKSPACE_SETTINGS,

    // Member permissions
    Permissions.ADD_MEMBER,
    Permissions.CHANGE_MEMBER_ROLE,
    Permissions.REMOVE_MEMBER,

    // Project permissions
    Permissions.CREATE_PROJECT,
    Permissions.EDIT_PROJECT,
    Permissions.DELETE_PROJECT,

    // Task permissions
    Permissions.CREATE_TASK,
    Permissions.EDIT_TASK,
    Permissions.DELETE_TASK,

    // Contract permissions
    Permissions.VIEW_CONTRACT,
    Permissions.UPLOAD_CONTRACT,
    Permissions.DELETE_CONTRACT,

    // View only permission
    Permissions.VIEW_ONLY,
  ],
  OWNER: [
    Permissions.CREATE_WORKSPACE,
    Permissions.EDIT_WORKSPACE,
    Permissions.DELETE_WORKSPACE,
    Permissions.MANAGE_WORKSPACE_SETTINGS,

    Permissions.ADD_MEMBER,
    Permissions.CHANGE_MEMBER_ROLE,
    Permissions.REMOVE_MEMBER,

    Permissions.CREATE_PROJECT,
    Permissions.EDIT_PROJECT,
    Permissions.DELETE_PROJECT,

    Permissions.CREATE_TASK,
    Permissions.EDIT_TASK,
    Permissions.DELETE_TASK,

    Permissions.VIEW_ONLY,

    Permissions.VIEW_CONTRACT,
    Permissions.UPLOAD_CONTRACT,
    Permissions.DELETE_CONTRACT,
  ],
  ADMIN: [
    Permissions.ADD_MEMBER,
    Permissions.CREATE_PROJECT,
    Permissions.EDIT_PROJECT,
    Permissions.DELETE_PROJECT,
    Permissions.CREATE_TASK,
    Permissions.EDIT_TASK,
    Permissions.DELETE_TASK,
    Permissions.MANAGE_WORKSPACE_SETTINGS,
    Permissions.VIEW_ONLY,
    Permissions.VIEW_CONTRACT,
    Permissions.UPLOAD_CONTRACT,
    Permissions.DELETE_CONTRACT,
  ],
  MEMBER: [
    Permissions.VIEW_ONLY,
    Permissions.CREATE_TASK,
    Permissions.EDIT_TASK,
    Permissions.DELETE_TASK,
    Permissions.UPLOAD_PROJECT_FILE,
  ],
};
