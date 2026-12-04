import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { DataTableColumnHeader } from "./table-column-header";
import { ProjectRowActions } from "./project-row-actions";
import { Checkbox } from "@/components/ui/checkbox";
import { ProjectType } from "@/types/api.type";
import { getAvatarColor, getAvatarFallbackText } from "@/lib/helper";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Circle, CheckCircle, Timer, FileText } from "lucide-react";
import { ProjectStatusEnum } from "@/constant";

// Helper function to determine project status based on the status field or dates
const getProjectStatus = (project: ProjectType) => {
  // If a valid status is provided, use it
  if (project.status && project.status !== ProjectStatusEnum.NOT_SET) {
    switch (project.status) {
      case ProjectStatusEnum.NOT_STARTED:
        return {
          status: "Not Started",
          className: "bg-secondary text-secondary-foreground",
          icon: Circle,
        };
      case ProjectStatusEnum.IN_PROGRESS:
        return {
          status: "In Progress",
          className: "bg-yellow-100 text-yellow-600",
          icon: Timer,
        };
      case ProjectStatusEnum.IN_REVIEW:
        return {
          status: "In Review",
          className: "bg-purple-100 text-purple-500",
          icon: Timer,
        };
      case ProjectStatusEnum.DONE:
        return {
          status: "Completed",
          className: "bg-green-100 text-green-600",
          icon: CheckCircle,
        };
      default:
        break;
    }
  }

  // If no valid status or it's NOT_SET, derive it from dates
  if (!project.startDate && !project.dueDate) {
    return {
      status: "Not Set",
      className: "bg-gray-100 text-gray-600",
      icon: Circle,
    };
  }

  const now = new Date();
  const startDate = project.startDate ? new Date(project.startDate) : null;
  const dueDate = project.dueDate ? new Date(project.dueDate) : null;

  if (startDate && startDate > now) {
    return {
      status: "Not Started",
      className: "bg-secondary text-secondary-foreground",
      icon: Circle,
    };
  }

  if (dueDate && dueDate < now) {
    return {
      status: "Completed",
      className: "bg-green-100 text-green-600",
      icon: CheckCircle,
    };
  }

  return {
    status: "In Progress",
    className: "bg-yellow-100 text-yellow-600",
    icon: Timer,
  };
};

export const getProjectColumns = (): ColumnDef<ProjectType>[] => {
  const columns: ColumnDef<ProjectType>[] = [
    {
      id: "_id",
      header: ({ table }) => (
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
          className="translate-y-[2px]"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
          className="translate-y-[2px]"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "name",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Project Name" />
      ),
      cell: ({ row }) => {
        return (
          <div className="flex items-center gap-2">
            <span className="text-xl">{row.original.emoji}</span>
            <span className="block lg:max-w-[220px] max-w-[200px] font-medium">
              {row.original.name}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "segmentationclient",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Segmentationclient" />
      ),
      cell: ({ row }) => {
        return (
          <span className="block text-ellipsis w-[150px] truncate text-sm">
            {row.original.segmentationclient || "N/A"}
          </span>
        );
      },
    },
    {
      accessorKey: "budget",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Budget" />
      ),
      cell: ({ row }) => {
        return (
          <span className="lg:max-w-[150px] text-sm truncate block">
            {row.original.budget || "N/A"}
          </span>
        );
      },
    },
    {
      id: "status",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Status" />
      ),
      cell: ({ row }) => {
        const project = row.original;
        const { status, className, icon: Icon } = getProjectStatus(project);

        return (
          <div className="flex items-center">
            <Badge className={`flex gap-1 items-center ${className}`}>
              <Icon className="h-4 w-4" />
              <span>{status}</span>
            </Badge>
          </div>
        );
      },
    },
    {
      accessorKey: "startDate",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Start Date" />
      ),
      cell: ({ row }) => {
        return (
          <span className="lg:max-w-[100px] text-sm">
            {row.original.startDate
              ? format(new Date(row.original.startDate), "PPP")
              : "N/A"}
          </span>
        );
      },
    },
    {
      accessorKey: "dueDate",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Due Date" />
      ),
      cell: ({ row }) => {
        return (
          <span className="lg:max-w-[100px] text-sm">
            {row.original.dueDate
              ? format(new Date(row.original.dueDate), "PPP")
              : "N/A"}
          </span>
        );
      },
    },
    {
      accessorKey: "createdBy",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Created By" />
      ),
      cell: ({ row }) => {
        const creator = row.original.createdBy;
        if (!creator) return null;

        const name = creator.name || "";
        const initials = getAvatarFallbackText(name);
        const avatarColor = getAvatarColor(name);

        return (
          <div className="flex items-center gap-1">
            <Avatar className="h-6 w-6">
              <AvatarImage src={creator.profilePicture || ""} alt={name} />
              <AvatarFallback className={avatarColor}>
                {initials}
              </AvatarFallback>
            </Avatar>
            <span className="block text-ellipsis w-[100px] truncate">
              {name}
            </span>
          </div>
        );
      },
    },
    {
      id: "contract",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Contract" />
      ),
      cell: ({ row }) => {
        const hasContract = !!row.original.contractUrl;
        return (
          <div className="flex items-center">
            <Badge
              variant="outline"
              className={`flex gap-1 items-center ${
                hasContract ? "text-green-600" : "text-gray-500"
              }`}>
              <FileText className="h-4 w-4" />
              <span>{hasContract ? "Available" : "Not uploaded"}</span>
            </Badge>
          </div>
        );
      },
    },
    {
      id: "actions",
      cell: ({ row }) => <ProjectRowActions row={row} />,
    },
  ];

  return columns;
};
