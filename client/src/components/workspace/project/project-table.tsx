import React, { useState, useEffect } from "react";
import { DataTable } from "./table/table";
import { getProjectColumns } from "./table/project-columns";
import useWorkspaceId from "@/hooks/use-workspace-id";
import useGetProjectsInWorkspaceQuery from "@/hooks/api/use-get-projects";
import { useParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

interface ProjectTableProps {
  pageSize?: number;
  pageNumber?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  projectId?: string;
}

const ProjectTable: React.FC<ProjectTableProps> = ({
  pageSize = 10,
  pageNumber = 1,
  onPageChange,
  onPageSizeChange,
  projectId: propProjectId,
}) => {
  const params = useParams();
  const projectId = propProjectId || params.projectId;
  const workspaceId = useWorkspaceId();
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");

  // Debounce search query to avoid too many API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const { data, isPending } = useGetProjectsInWorkspaceQuery({
    workspaceId,
    pageNumber,
    pageSize,
    keyword: debouncedSearchQuery,
  });

  const projects = data?.projects || [];
  const pagination = data?.pagination;

  // Filter projects based on projectId only (search is now handled by backend)
  const filteredProjects = React.useMemo(
    () => projects.filter((project) => !projectId || project._id === projectId),
    [projects, projectId]
  );

  const columns = React.useMemo(() => getProjectColumns(), []);

  // In project details context, we don't need pagination or search
  const showPagination = !projectId;
  const showSearch = !projectId;

  // If we're in project details and have no data, show a message
  if (projectId && filteredProjects.length === 0 && !isPending) {
    return (
      <Card className="p-6 text-center">
        <p className="text-muted-foreground">Project details not available</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {showSearch && (
        <div className="flex justify-start">
          <div className="relative w-[300px]">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 h-4 w-4" />
            <Input
              placeholder="Search projects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      )}
      <DataTable
        columns={columns}
        data={filteredProjects}
        isLoading={isPending}
        pagination={
          showPagination
            ? {
                totalCount: pagination?.totalCount || 0,
                pageNumber,
                pageSize,
              }
            : undefined
        }
        onPageChange={showPagination ? onPageChange : undefined}
        onPageSizeChange={showPagination ? onPageSizeChange : undefined}
        key={JSON.stringify(filteredProjects)}
      />
    </div>
  );
};

export default ProjectTable;
