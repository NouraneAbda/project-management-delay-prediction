import React from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import useWorkspaceId from "@/hooks/use-workspace-id";
import useGetProjectsInWorkspaceQuery from "@/hooks/api/use-get-projects";
import { Loader } from "lucide-react";

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const ProjectBarChart: React.FC = () => {
  const workspaceId = useWorkspaceId();
  const { data, isPending, error } = useGetProjectsInWorkspaceQuery({
    workspaceId,
    pageNumber: 1,
    pageSize: 30, // Fetch enough projects for the chart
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

  // Count projects by status
  const projects = data.projects;
  const statusCounts = {
    NOT_STARTED: projects.filter((p) => p.status === "NOT_STARTED").length,
    IN_PROGRESS: projects.filter((p) => p.status === "IN_PROGRESS").length,
    IN_REVIEW: projects.filter((p) => p.status === "IN_REVIEW").length,
    DONE: projects.filter((p) => p.status === "DONE").length,
    NOT_SET: projects.filter((p) => p.status === "NOT_SET").length,
  };

  // Simple chart data
  const chartData = {
    labels: ["Project Status Distribution"],
    datasets: [
      {
        label: "Not Started",
        data: [statusCounts.NOT_STARTED],
        backgroundColor: "rgba(255, 99, 132, 0.7)",
        borderColor: "rgb(255, 99, 132)",
        borderWidth: 1,
      },
      {
        label: "In Progress",
        data: [statusCounts.IN_PROGRESS],
        backgroundColor: "rgba(54, 162, 235, 0.7)",
        borderColor: "rgb(54, 162, 235)",
        borderWidth: 1,
      },
      {
        label: "In Review",
        data: [statusCounts.IN_REVIEW],
        backgroundColor: "rgba(255, 206, 86, 0.7)",
        borderColor: "rgb(255, 206, 86)",
        borderWidth: 1,
      },
      {
        label: "Done",
        data: [statusCounts.DONE],
        backgroundColor: "rgba(75, 192, 192, 0.7)",
        borderColor: "rgb(75, 192, 192)",
        borderWidth: 1,
      },
      {
        label: "Not Set",
        data: [statusCounts.NOT_SET],
        backgroundColor: "rgba(153, 102, 255, 0.7)",
        borderColor: "rgb(153, 102, 255)",
        borderWidth: 1,
      },
    ],
  };

  // Simple chart options
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "right" as const,
      },
      title: {
        display: true,
        text: "Project Status Distribution",
        font: {
          size: 16,
        },
      },
    },
    scales: {
      x: {
        stacked: true,
      },
      y: {
        stacked: true,
        beginAtZero: true,
      },
    },
  };

  return <Bar data={chartData} options={chartOptions} />;
};

export default ProjectBarChart;
