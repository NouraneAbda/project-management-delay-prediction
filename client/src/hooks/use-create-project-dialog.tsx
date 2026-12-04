import { parseAsBoolean, useQueryState } from "nuqs";
import { useQuery } from "@tanstack/react-query";
import { getProjectsInWorkspaceQueryFn } from "@/lib/api";
import useWorkspaceId from "./use-workspace-id";
import { toast } from "@/hooks/use-toast";

const useCreateProjectDialog = () => {
  const [open, setOpen] = useQueryState(
    "new-project",
    parseAsBoolean.withDefault(false)
  );
  const workspaceId = useWorkspaceId();

  const { data: projectsData, refetch } = useQuery({
    queryKey: ["allprojects", workspaceId],
    queryFn: () =>
      getProjectsInWorkspaceQueryFn({
        workspaceId: workspaceId || "",
        pageSize: 1,
        pageNumber: 1,
      }),
    enabled: false, // Disable automatic query
  });

  const onOpen = async () => {
    // Only check for existing projects when the dialog is about to be opened
    await refetch();
    const hasExistingProject =
      projectsData?.projects && projectsData.projects.length > 0;

    if (hasExistingProject) {
      toast({
        title: "Error",
        description: "Only one project per workspace is allowed",
        variant: "destructive",
      });
      return;
    }
    setOpen(true);
  };

  const onClose = () => setOpen(false);

  return {
    open,
    onOpen,
    onClose,
  };
};

export default useCreateProjectDialog;
