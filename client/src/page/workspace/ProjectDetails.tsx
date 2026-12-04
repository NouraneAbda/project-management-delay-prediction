import { Separator } from "@/components/ui/separator";
import ProjectAnalytics from "@/components/workspace/project/project-analytics";
import ProjectHeader from "@/components/workspace/project/project-header";
import ProjectTable from "@/components/workspace/project/project-table";
import ProjectPhasesChart from "@/components/workspace/project/project-phases-chart";
import TaskTable from "@/components/workspace/task/task-table";
import { useParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import useWorkspaceId from "@/hooks/use-workspace-id";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getProjectByIdQueryFn, deleteProjectFileMutationFn } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import UploadContractDialog from "@/components/workspace/project/upload-contract-dialog";
import UploadFileDialog from "@/components/workspace/project/upload-file-dialog";
import { Button } from "@/components/ui/button";
import { FileUp, FileText, Download, Trash2 } from "lucide-react";
import { format } from "date-fns";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
//import { Popover } from "@/components/ui/popover";
//import { useState } from "react";

const ProjectDetails = () => {
  const { projectId } = useParams();
  const workspaceId = useWorkspaceId();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  //const [emoji] = useState("📊");

  // Fetch project details to pass to the chart
  const { data: projectData, isLoading } = useQuery({
    queryKey: ["project", workspaceId, projectId],
    queryFn: () =>
      getProjectByIdQueryFn({
        workspaceId: workspaceId || "",
        projectId: projectId || "",
      }),
    enabled: !!workspaceId && !!projectId,
  });

  const deleteFileMutation = useMutation({
    mutationFn: deleteProjectFileMutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["project", workspaceId, projectId],
      });
      toast({
        title: "File deleted",
        description: "The file has been successfully deleted.",
      });
    },
    onError: (error: Error) => {
      console.error("Error deleting file:", error);
      toast({
        title: "Error",
        description:
          error.message || "Failed to delete the file. Please try again.",
        variant: "destructive",
      });
    },
  });

  if (!workspaceId || !projectId) {
    return null;
  }

  const project = projectData?.project;

  const handleDeleteFile = (fileUrl: string) => {
    deleteFileMutation.mutate({
      workspaceId,
      projectId,
      fileUrl,
    });
  };

  return (
    <div className="w-full space-y-6 py-4 md:pt-3">
      <div className="flex justify-between items-center">
        <ProjectHeader />

        {project && (
          <div className="flex items-center gap-2">
            {/* <PopoverTrigger asChild> */}
            <Button
              variant="outline"
              className="font-normal size-[60px] !p-2 !shadow-none mt-2 items-center rounded-full">
              {/* <span className="text-4xl">{emoji}</span> */}
            </Button>
            {/* </PopoverTrigger> */}
            {/* <PopoverContent align="start" className="!p-0 z-[100]"> */}
            {/* <EmojiPickerComponent onSelectEmoji={handleEmojiSelection} /> */}
            {/* </PopoverContent> */}

            <UploadFileDialog project={project}>
              <Button variant="outline">
                <FileUp className="h-4 w-4 mr-2" />
                Upload File
              </Button>
            </UploadFileDialog>

            {project.contractUrl ? (
              <Button variant="outline" asChild>
                <a
                  href={project.contractUrl}
                  target="_blank"
                  rel="noopener noreferrer">
                  <FileText className="h-4 w-4 mr-2" />
                  <span>View Contract</span>
                  <Download className="h-3 w-3 ml-1" />
                </a>
              </Button>
            ) : null}
            <UploadContractDialog project={project}>
              <Button variant="outline">
                <FileUp className="h-4 w-4 mr-2" />
                {project.contractUrl ? "Update Contract" : "Upload Contract"}
              </Button>
            </UploadContractDialog>
          </div>
        )}
      </div>

      {project?.files && project.files.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Project Files</h3>
          <div className="grid gap-4">
            {project.files.map((file) => (
              <div
                key={file.fileUrl}
                className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">{file.originalName}</p>
                    <p className="text-sm text-muted-foreground">
                      Uploaded by {file.uploadedBy?.name || "Unknown user"} on{" "}
                      {format(new Date(file.uploadedAt), "MMM d, yyyy")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" asChild>
                    <a
                      href={file.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer">
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </a>
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This action cannot be undone. This will permanently
                          delete the file "{file.originalName}".
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDeleteFile(file.fileUrl)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-5">
        <ProjectAnalytics />
        <Separator />

        {/* Project Phases Timeline Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Project Phases Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-[180px] w-full" />
              </div>
            ) : project ? (
              <ProjectPhasesChart project={project} />
            ) : (
              <p className="text-center text-muted-foreground py-4">
                Project data not available
              </p>
            )}
          </CardContent>
        </Card>

        {/* Project Details Section */}
        <Card>
          <CardHeader>
            <CardTitle>Project Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              The table below shows the key information about this project
              including segmentationclient, budget, and timeline.
            </p>
            <ProjectTable projectId={projectId} />
          </CardContent>
        </Card>

        {/* Task Table Section */}
        <Card>
          <CardHeader>
            <CardTitle>Project Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <TaskTable />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ProjectDetails;
