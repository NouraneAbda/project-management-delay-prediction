import { useState } from "react";
import { Row } from "@tanstack/react-table";
import { MoreHorizontal, FileText, FileUp, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/resuable/confirm-dialog";
import { ProjectType } from "@/types/api.type";
import EditProjectDialog from "@/components/workspace/project/edit-project-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  deleteProjectMutationFn,
  deleteProjectContractMutationFn,
} from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import useWorkspaceId from "@/hooks/use-workspace-id";
import UploadContractDialog from "@/components/workspace/project/upload-contract-dialog";
import PermissionsGuard from "@/components/resuable/permission-guard";
import { Permissions } from "@/constant";

interface ProjectRowActionsProps {
  row: Row<ProjectType>;
}

export function ProjectRowActions({ row }: ProjectRowActionsProps) {
  const [openDeleteDialog, setOpenDialog] = useState(false);
  const [openDeleteContractDialog, setOpenDeleteContractDialog] =
    useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const workspaceId = useWorkspaceId();

  const projectId = row.original._id as string;
  const projectName = row.original.name;
  const project = row.original;

  const { mutate: deleteProject, isPending } = useMutation({
    mutationFn: deleteProjectMutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects", workspaceId] });
      queryClient.invalidateQueries({
        queryKey: ["workspace-analytics", workspaceId],
      });
      toast({
        title: "Project deleted",
        description: `"${projectName}" has been deleted successfully.`,
      });
      setOpenDialog(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: `Failed to delete project: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const { mutate: deleteContract, isPending: isContractDeleting } = useMutation(
    {
      mutationFn: deleteProjectContractMutationFn,
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: ["allprojects", workspaceId],
        });
        queryClient.invalidateQueries({ queryKey: ["projects", workspaceId] });
        queryClient.invalidateQueries({
          queryKey: ["project", workspaceId, projectId],
        });
        toast({
          title: "Contract deleted",
          description: `Contract for "${projectName}" has been deleted successfully.`,
        });
        setOpenDeleteContractDialog(false);
      },
      onError: (error: Error) => {
        toast({
          title: "Error",
          description: `Failed to delete contract: ${error.message}`,
          variant: "destructive",
        });
      },
    }
  );

  const handleConfirm = () => {
    if (workspaceId && projectId) {
      deleteProject({ workspaceId, projectId });
    }
  };

  const handleViewDetails = () => {
    navigate(`/workspace/${workspaceId}/project/${projectId}`);
  };

  const handleDeleteContract = () => {
    if (workspaceId && projectId) {
      deleteContract({ workspaceId, projectId });
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="flex h-8 w-8 p-0 data-[state=open]:bg-muted">
            <MoreHorizontal className="h-4 w-4" />
            <span className="sr-only">Open menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[160px]">
          <DropdownMenuItem onClick={handleViewDetails}>
            View details
          </DropdownMenuItem>
          <EditProjectDialog project={project}>
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
              Edit project
            </DropdownMenuItem>
          </EditProjectDialog>
          <DropdownMenuSeparator />

          {/* Contract Management Section */}
          {project.contractUrl ? (
            <>
              <DropdownMenuItem asChild>
                <a
                  href={project.contractUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center">
                  <FileText className="mr-2 h-4 w-4" />
                  View Contract
                </a>
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() => setOpenDeleteContractDialog(true)}
                className="text-red-600">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Contract
              </DropdownMenuItem>
            </>
          ) : (
            <UploadContractDialog project={project}>
              <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                <FileUp className="mr-2 h-4 w-4" />
                Upload Contract
              </DropdownMenuItem>
            </UploadContractDialog>
          )}

          <DropdownMenuSeparator />
          <PermissionsGuard requiredPermission={Permissions.DELETE_PROJECT}>
            <DropdownMenuItem
              className="text-red-600"
              onClick={() => setOpenDialog(true)}>
              Delete project
            </DropdownMenuItem>
          </PermissionsGuard>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        isOpen={openDeleteDialog}
        onClose={() => setOpenDialog(false)}
        title="Delete Project"
        description={`Are you sure you want to delete "${projectName}"? This action cannot be undone.`}
        onConfirm={handleConfirm}
        isLoading={isPending}
      />

      <ConfirmDialog
        isOpen={openDeleteContractDialog}
        onClose={() => setOpenDeleteContractDialog(false)}
        title="Delete Contract"
        description={`Are you sure you want to delete the contract for "${projectName}"? This action cannot be undone.`}
        onConfirm={handleDeleteContract}
        isLoading={isContractDeleting}
      />
    </>
  );
}
