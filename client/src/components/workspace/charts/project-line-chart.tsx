import React from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  TooltipItem,
} from "chart.js";
import { Line } from "react-chartjs-2";
import useWorkspaceId from "@/hooks/use-workspace-id";
import useGetProjectsInWorkspaceQuery from "@/hooks/api/use-get-projects";
import { Loader } from "lucide-react";

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const ProjectLineChart: React.FC = () => {
  const workspaceId = useWorkspaceId();
  const { data, isPending, error } = useGetProjectsInWorkspaceQuery({
    workspaceId,
    pageNumber: 1,
    pageSize: 15, // Limit to a reasonable number of projects for the line chart
  });

  // If loading, show loader
  if (isPending) {
    return (
      <div className="flex justify-center items-center h-full">
        <Loader className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // If error or no data, show message
  if (error || !data?.projects || data.projects.length === 0) {
    return (
      <div className="flex justify-center items-center h-full">
        <p className="text-muted-foreground">
          {error ? "Error loading data." : "No project data available."}
        </p>
      </div>
    );
  }

  // Sort projects by start date
  const sortedProjects = [...data.projects].sort((a, b) => {
    return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
  });

  // Prepare data for the line chart
  const projectNames = sortedProjects.map((project) => project.name);

  // Get the current date to calculate days passed since start
  const now = new Date();

  // Calculate days between start date and now for each project
  const daysSinceStart = sortedProjects.map((project) => {
    const startDate = new Date(project.startDate);
    const timeDiff = now.getTime() - startDate.getTime();
    return Math.floor(timeDiff / (1000 * 3600 * 24)); // Convert milliseconds to days
  });

  // Calculate days between start date and due date for timeline length
  const daysInTimeline = sortedProjects.map((project) => {
    const startDate = new Date(project.startDate);
    const dueDate = new Date(project.dueDate);
    const timeDiff = dueDate.getTime() - startDate.getTime();
    return Math.max(1, Math.floor(timeDiff / (1000 * 3600 * 24))); // Ensure at least 1 day
  });

  // Calculate completion percentage based on status
  const completionPercentage = sortedProjects.map((project) => {
    switch (project.status) {
      case "NOT_STARTED":
        return 0;
      case "IN_PROGRESS":
        return 33;
      case "IN_REVIEW":
        return 66;
      case "DONE":
        return 100;
      default:
        return 0;
    }
  });

  // Prepare chart data
  const chartData = {
    labels: projectNames,
    datasets: [
      {
        label: "Project Timeline Progress",
        data: sortedProjects.map((_project, index) => {
          // Calculate percentage of time elapsed
          return Math.min(
            100,
            (daysSinceStart[index] / daysInTimeline[index]) * 100
          );
        }),
        borderColor: "rgb(54, 162, 235)",
        backgroundColor: "rgba(54, 162, 235, 0.5)",
        tension: 0.3,
      },
      {
        label: "Project Status Progress",
        data: completionPercentage,
        borderColor: "rgb(75, 192, 192)",
        backgroundColor: "rgba(75, 192, 192, 0.5)",
        tension: 0.3,
      },
    ],
  };

  // Set chart options
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top" as const,
      },
      title: {
        display: true,
        text: "Project Timeline vs. Status Progress",
        font: {
          size: 16,
        },
      },
      tooltip: {
        callbacks: {
          label: function (tooltipItem: TooltipItem<"line">) {
            return `${
              tooltipItem.dataset.label || ""
            }: ${tooltipItem.parsed.y.toFixed(0)}%`;
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        title: {
          display: true,
          text: "Completion Percentage",
        },
      },
    },
  };

  return <Line data={chartData} options={chartOptions} />;
};

export default ProjectLineChart;
