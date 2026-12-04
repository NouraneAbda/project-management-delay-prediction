import React, { useState, useEffect } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ChartData,
  ChartOptions,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import useWorkspaceId from "@/hooks/use-workspace-id";
import useGetProjectsInWorkspaceQuery from "@/hooks/api/use-get-projects";
import { Loader } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const ProjectPyramidChart: React.FC = () => {
  const workspaceId = useWorkspaceId();
  const { data, isPending, error } = useGetProjectsInWorkspaceQuery({
    workspaceId,
    pageNumber: 1,
    pageSize: 100, // Get all projects to sort by budget
  });

  const [chartData, setChartData] = useState<ChartData<"bar"> | null>(null);
  const [chartOptions, setChartOptions] = useState<ChartOptions<"bar"> | null>(
    null
  );

  useEffect(() => {
    if (!data?.projects || data.projects.length === 0) return;

    // Sort projects by budget (highest to lowest)
    const sortedProjects = [...data.projects].sort((a, b) => {
      const budgetA = parseFloat(String(a.budget ?? "").replace(/[^0-9.-]+/g, "") || "0");
      const budgetB = parseFloat(String(b.budget ?? "").replace(/[^0-9.-]+/g, "") || "0");
      return budgetB - budgetA;
    });

    // Take the top 10 projects for better visualization
    const topProjects = sortedProjects.slice(0, 10);

    // Prepare labels and data
    const projectLabels = topProjects.map((p) => p.name);
    const budgetData = topProjects.map((p) => {
      try {
        return parseFloat(String(p.budget ?? "").replace(/[^0-9.-]+/g, "") || "0");
      } catch {
        return 0;
      }
    });

    // Generate a gradient of colors for the pyramid
    const backgroundColors = [
      "rgba(255, 99, 132, 0.8)",
      "rgba(255, 99, 132, 0.7)",
      "rgba(255, 159, 64, 0.7)",
      "rgba(255, 205, 86, 0.7)",
      "rgba(75, 192, 192, 0.7)",
      "rgba(54, 162, 235, 0.7)",
      "rgba(153, 102, 255, 0.7)",
      "rgba(201, 203, 207, 0.7)",
      "rgba(255, 159, 64, 0.6)",
      "rgba(255, 99, 132, 0.6)",
    ];

    // Prepare chart data
    const pyramidData: ChartData<"bar"> = {
      labels: projectLabels,
      datasets: [
        {
          label: "Budget",
          data: budgetData,
          backgroundColor: backgroundColors,
          borderColor: backgroundColors.map((color) =>
            color.replace("0.7", "1").replace("0.8", "1").replace("0.6", "1")
          ),
          borderWidth: 1,
        },
      ],
    };

    // Set chart options
    const options: ChartOptions<"bar"> = {
      indexAxis: "y" as const, // Horizontal bar chart for pyramid effect
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false, // Hide legend since we have only one dataset
        },
        title: {
          display: true,
          text: "Project Budget Pyramid",
          font: {
            size: 16,
          },
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              return `Budget: ${formatCurrency(context.parsed.x)}`;
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          title: {
            display: true,
            text: "Budget Amount",
          },
          ticks: {
            callback: function (value) {
              return formatCurrency(value as number);
            },
          },
        },
        y: {
          title: {
            display: true,
            text: "Project Name",
          },
        },
      },
    };

    setChartData(pyramidData);
    setChartOptions(options);
  }, [data]);

  if (isPending) {
    return (
      <div className="flex justify-center items-center h-full">
        <Loader className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !data?.projects || data.projects.length === 0) {
    return (
      <div className="flex justify-center items-center h-full">
        <p className="text-muted-foreground">
          {error ? "Error loading data." : "No project data available."}
        </p>
      </div>
    );
  }

  if (!chartData || !chartOptions) {
    return (
      <div className="flex justify-center items-center h-full">
        <p className="text-muted-foreground">Preparing chart data...</p>
      </div>
    );
  }

  return <Bar data={chartData} options={chartOptions} />;
};

export default ProjectPyramidChart;
