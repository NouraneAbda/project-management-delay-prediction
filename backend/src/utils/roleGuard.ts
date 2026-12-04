import { PermissionType, Permissions, Roles } from "../enums/role.enum";
import { UnauthorizedException } from "./appError";
import { RolePermissions } from "./role-permission";

export const roleGuard = (
  role: keyof typeof RolePermissions,
  requiredPermissions: PermissionType[]
) => {
  // Special case for OWNERAPP - they have all permissions
  if (role === Roles.OWNERAPP) {
    return; // OWNERAPP has all permissions, so we can return early
  }
  
  // Check if the role exists in RolePermissions
  if (!role || !RolePermissions[role]) {
    throw new UnauthorizedException(
      "Invalid role or role permissions not defined"
    );
  }
  
  const permissions = RolePermissions[role];

  const hasPermission = requiredPermissions.every((permission) =>
    permissions.includes(permission)
  );

  if (!hasPermission) {
    throw new UnauthorizedException(
      "You do not have the necessary permissions to perform this action"
    );
  }
};
