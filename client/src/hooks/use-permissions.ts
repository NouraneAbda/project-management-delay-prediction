import { PermissionType } from "@/constant";
import { UserType, WorkspaceWithMembersType } from "@/types/api.type";
import { useEffect, useMemo, useState } from "react";

const usePermissions = (
  user: UserType | undefined | null,
  workspace: WorkspaceWithMembersType | undefined | null
) => {
  const [permissions, setPermissions] = useState<PermissionType[]>([]);

  useEffect(() => {
    if (user && workspace && Array.isArray(workspace.members)) {
      const member = workspace.members.find(
        (member) => member?.userId === user._id
      );
      if (member && member.role && Array.isArray(member.role.permissions)) {
        setPermissions(member.role.permissions);
      } else {
        setPermissions([]);
      }
    } else {
      setPermissions([]);
    }
  }, [user, workspace]);

  return useMemo(() => permissions, [permissions]);
};

export default usePermissions;
