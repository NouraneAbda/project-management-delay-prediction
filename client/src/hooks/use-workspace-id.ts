import { useParams, useLocation } from "react-router-dom";

const useWorkspaceId = () => {
  const params = useParams();
  const location = useLocation();

  // Check if we're in the owner app dashboard
  const isOwnerAppDashboard = location.pathname.includes("/ownerapp/dashboard");

  // Owner app routes have no workspace: return an empty id
  if (isOwnerAppDashboard) {
    return "";
  }

  // Ensure we have a workspaceId
  if (!params.workspaceId) {
    console.warn("No workspaceId found in URL params");
    return "";
  }

  return params.workspaceId;
};

export default useWorkspaceId;
