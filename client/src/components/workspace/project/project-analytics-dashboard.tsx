import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ProjectsAnalytics from "@/components/workspace/project/projects-analytics";
import ProjectChartsContainer from "@/components/workspace/project/project-charts-container";
import ErrorBoundary from "@/components/error/error-boundary";

const ProjectAnalyticsDashboard = () => {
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
        <ProjectChartsContainer />
      </ErrorBoundary>
    </div>
  );
};

export default ProjectAnalyticsDashboard;
