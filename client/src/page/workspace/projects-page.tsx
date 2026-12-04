import React, { useState, useEffect } from "react";
import ProjectTable from "@/components/workspace/project/project-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, Info } from "lucide-react";
import useWorkspaceId from "@/hooks/use-workspace-id";
import useGetProjectsInWorkspaceQuery from "@/hooks/api/use-get-projects";
import ErrorBoundary from "@/components/error/error-boundary";
import { ProjectType } from "@/types/api.type";

// Debug component to show any errors that occur
const DebugErrorDisplay = ({ error }: { error: Error | null }) => {
  const [showDetails, setShowDetails] = useState(false);

  if (!error) return null;

  return (
    <Card className="mb-6 border-red-300 bg-red-50">
      <CardHeader>
        <CardTitle className="flex items-center text-red-600">
          <AlertCircle className="mr-2 h-5 w-5" />
          Error Loading Projects
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-2">{error.message}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowDetails(!showDetails)}>
          {showDetails ? "Hide" : "Show"} Technical Details
        </Button>

        {showDetails && (
          <pre className="mt-2 p-4 bg-gray-900 text-gray-100 rounded text-xs overflow-x-auto">
            {error.stack}
          </pre>
        )}
      </CardContent>
    </Card>
  );
};

// Debug component to show project data information
const ProjectDataDebug = ({
  projects,
}: {
  projects: ProjectType[] | undefined;
}) => {
  const [showDebug, setShowDebug] = useState(false);

  if (!projects || projects.length === 0) return null;

  return (
    <Card className="mb-6">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center text-sm">
          <Info className="mr-2 h-4 w-4" />
          Project Data Information
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto"
            onClick={() => setShowDebug(!showDebug)}>
            {showDebug ? "Hide" : "Show"} Debug Info
          </Button>
        </CardTitle>
      </CardHeader>

      {showDebug && (
        <CardContent>
          <div className="text-sm">
            <p>Found {projects.length} projects</p>
            <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-4">
              {projects.slice(0, 2).map((project, index) => (
                <Card key={index} className="p-4 text-xs">
                  <p>
                    <strong>Name:</strong> {project.name}
                  </p>
                  <p>
                    <strong>ID:</strong> {project._id}
                  </p>
                  <p>
                    <strong>Status:</strong> {project.status}
                  </p>
                  <p>
                    <strong>Budget (raw):</strong>{" "}
                    {JSON.stringify(project.budget)}
                  </p>
                  <p>
                    <strong>Created:</strong>{" "}
                    {new Date(project.createdAt).toLocaleString()}
                  </p>
                  <p>
                    <strong>Updated:</strong>{" "}
                    {new Date(project.updatedAt).toLocaleString()}
                  </p>
                  <p>
                    <strong>Dates:</strong> {project.startDate} →{" "}
                    {project.dueDate}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
};

const ProjectsPageContent = () => {
  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const workspaceId = useWorkspaceId();

  // Test the API directly
  const {
    data,
    isPending,
    error: fetchError,
  } = useGetProjectsInWorkspaceQuery({
    workspaceId,
    pageNumber: 1,
    pageSize: 5,
  });

  // Handle and capture any errors
  useEffect(() => {
    if (fetchError) {
      console.error("Error fetching projects:", fetchError);
      setError(fetchError as Error);
    }

    if (!isPending) {
      setIsLoading(false);
    }

    // Log the first project if available (for debugging)
    if (data?.projects && data.projects.length > 0) {
      console.log("Project sample:", data.projects[0]);
    }
  }, [data, isPending, fetchError]);

  const handlePageChange = (page: number) => {
    setPageNumber(page);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
          <p className="text-muted-foreground">
            Manage your projects and view their segmentation clients, budgets,
            and timelines.
          </p>
        </div>

        <Button onClick={handleRefresh}>Refresh Page</Button>
      </div>

      {/* Display any errors that occur */}
      <DebugErrorDisplay error={error} />

      {/* Display project data debug info */}
      {data?.projects && <ProjectDataDebug projects={data.projects} />}

      {/* Display loading state */}
      {isLoading && (
        <Card className="p-6">
          <div className="flex justify-center items-center h-20">
            <div className="text-primary animate-pulse">
              Loading projects...
            </div>
          </div>
        </Card>
      )}

      {/* Only render components if not loading and no errors */}
      {!isLoading && !error && (
        <ErrorBoundary>
          <Card>
            <CardHeader>
              <CardTitle>Projects List</CardTitle>
            </CardHeader>
            <CardContent>
              <ProjectTable
                pageNumber={pageNumber}
                pageSize={pageSize}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
              />
            </CardContent>
          </Card>
        </ErrorBoundary>
      )}
    </div>
  );
};

// Wrap the entire page with ErrorBoundary
const ProjectsPage: React.FC = () => {
  return (
    <ErrorBoundary>
      <ProjectsPageContent />
    </ErrorBoundary>
  );
};

export default ProjectsPage;
