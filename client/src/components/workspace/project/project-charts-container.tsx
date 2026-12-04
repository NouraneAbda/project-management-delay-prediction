import React from "react";
import useWorkspaceId from "@/hooks/use-workspace-id";
import useGetProjectsInWorkspaceQuery from "@/hooks/api/use-get-projects";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import ProjectCharts from "./project-charts";
import { Loader } from "lucide-react";
import ErrorBoundary from "@/components/error/error-boundary";
import ProjectsAnalytics from "./projects-analytics";

interface ProjectChartsContainerProps {
  pageSize?: number;
  pageNumber?: number;
}

const ProjectChartsContainer: React.FC<ProjectChartsContainerProps> = ({
  pageSize = 100, // Fetch more projects for better chart data
  pageNumber = 1,
}) => {
  const workspaceId = useWorkspaceId();
  const { data, isPending, error } = useGetProjectsInWorkspaceQuery({
    workspaceId,
    pageNumber,
    pageSize,
  });

  if (isPending) {
    return (
      <>
        <Card>
          <CardHeader>
            <CardTitle>Project Charts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex justify-center items-center h-64">
              <Loader className="h-8 w-8 animate-spin text-primary" />
            </div>
          </CardContent>
        </Card>
        <ErrorBoundary>
          <Card>
            <CardHeader>
              <CardTitle>Projects Status Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <ProjectsAnalytics />
            </CardContent>
          </Card>
        </ErrorBoundary>
      </>
    );
  }

  if (error || !data?.projects || data.projects.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Project Charts</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            {error ? (
              <p>Error loading chart data. Please try again later.</p>
            ) : (
              <p>No project data available to display charts.</p>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Projects Status Overview */}
      <ErrorBoundary>
        <Card>
          <CardHeader>
            <CardTitle>Projects Status Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <ProjectsAnalytics />
          </CardContent>
        </Card>
      </ErrorBoundary>

      {/* Project Charts */}
      <ErrorBoundary>
        <ProjectCharts projects={data.projects} />
      </ErrorBoundary>
    </div>
  );
};

export default ProjectChartsContainer;
