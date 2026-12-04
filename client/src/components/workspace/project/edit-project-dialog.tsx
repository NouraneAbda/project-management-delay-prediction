import { Edit3 } from "lucide-react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import EditProjectForm from "./edit-project-form";
import { ProjectType } from "@/types/api.type";
import { useState, ReactNode } from "react";
import PermissionsGuard from "@/components/resuable/permission-guard";
import { Permissions } from "@/constant";

interface EditProjectDialogProps {
  project?: ProjectType;
  children?: ReactNode;
}

const EditProjectDialog = ({ project, children }: EditProjectDialogProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const onClose = () => {
    setIsOpen(false);
  };

  return (
    <PermissionsGuard requiredPermission={Permissions.EDIT_PROJECT}>
      <Dialog modal={true} open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          {children || (
            <button>
              <Edit3 className="w-5 h-5" />
            </button>
          )}
        </DialogTrigger>
        <DialogContent className="sm:max-w-lg border-0">
          <EditProjectForm project={project} onClose={onClose} />
        </DialogContent>
      </Dialog>
    </PermissionsGuard>
  );
};

export default EditProjectDialog;
