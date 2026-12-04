import { FileUp, FileText, Loader } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ProjectType } from "@/types/api.type";
import { useState, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import useWorkspaceId from "@/hooks/use-workspace-id";
import { uploadProjectFileMutationFn } from "@/lib/api";

interface UploadFileDialogProps {
  project: ProjectType;
  children?: ReactNode;
}

const UploadFileDialog = ({ project, children }: UploadFileDialogProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const workspaceId = useWorkspaceId();

  const onClose = () => {
    setIsOpen(false);
    setSelectedFile(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const uploadFileMutation = useMutation({
    mutationFn: async () => {
      if (!selectedFile || !workspaceId || !project._id) return;

      return uploadProjectFileMutationFn({
        projectId: project._id,
        workspaceId,
        file: selectedFile,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["allprojects", workspaceId],
        exact: false,
      });
      queryClient.invalidateQueries({
        queryKey: ["projects", workspaceId],
        exact: false,
      });
      queryClient.invalidateQueries({
        queryKey: ["project", workspaceId, project._id],
        exact: true,
      });
      toast({
        title: "File uploaded",
        description: `File for "${project.name}" has been uploaded successfully.`,
      });
      onClose();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: `Failed to upload file: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const handleUpload = () => {
    if (!selectedFile) {
      toast({
        title: "No file selected",
        description: "Please select a file to upload",
        variant: "destructive",
      });
      return;
    }
    uploadFileMutation.mutate();
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button variant="outline" size="sm">
            <FileUp className="h-4 w-4 mr-2" />
            Upload File
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upload File for {project.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="file">Select File</Label>
            <div className="flex items-center gap-2">
              <Input
                id="file"
                type="file"
                onChange={handleFileChange}
                className="file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
              />
            </div>
          </div>

          {selectedFile && (
            <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-md">
              <FileText className="text-red-500 h-6 w-6" />
              <span className="text-sm font-medium truncate">
                {selectedFile.name}
              </span>
              <span className="text-xs text-muted-foreground ml-auto">
                {Math.round(selectedFile.size / 1024)} KB
              </span>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleUpload}
              disabled={!selectedFile || uploadFileMutation.isPending}>
              {uploadFileMutation.isPending && (
                <Loader className="mr-2 h-4 w-4 animate-spin" />
              )}
              Upload File
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UploadFileDialog;
