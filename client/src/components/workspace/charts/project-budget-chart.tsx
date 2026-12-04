import React, { useState, useEffect } from "react";
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  TooltipItem,
  Scale,
  CoreScaleOptions,
} from "chart.js";
import { Doughnut, Bar } from "react-chartjs-2";
import useWorkspaceId from "@/hooks/use-workspace-id";
import useGetProjectsInWorkspaceQuery from "@/hooks/api/use-get-projects";
import { Loader, Info } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProjectType } from "@/types/api.type";

// Register ChartJS components
ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

// Define color palette for the charts
const colorPalette = [
  "rgba(255, 99, 132, 0.7)",
  "rgba(54, 162, 235, 0.7)",
  "rgba(255, 206, 86, 0.7)",
  "rgba(75, 192, 192, 0.7)",
  "rgba(153, 102, 255, 0.7)",
  "rgba(255, 159, 64, 0.7)",
  "rgba(201, 203, 207, 0.7)",
  "rgba(255, 99, 132, 0.6)",
  "rgba(54, 162, 235, 0.6)",
  "rgba(255, 206, 86, 0.6)",
  "rgba(75, 192, 192, 0.6)",
  "rgba(153, 102, 255, 0.6)",
];

// Darker borders for each color
const borderColors = colorPalette.map((color) =>
  color.replace("0.7", "1").replace("0.6", "1")
);

// Debug info component
const DebugInfo: React.FC<{ projects: ProjectType[] | undefined }> = ({
  projects,
}) => {
  const [showDebug, setShowDebug] = useState(false);

  if (!projects) return null;

  return (
    <div className="mt-4 text-sm">
      <button
        onClick={() => setShowDebug(!showDebug)}
        className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
        <Info size={16} />
        {showDebug ? "Hide" : "Show"} Debug Info
      </button>

      {showDebug && (
        <div className="mt-2 p-4 bg-muted rounded border max-h-40 overflow-auto">
          <p>Found {projects.length} projects</p>
          <ul className="mt-2 space-y-1">
            {projects.slice(0, 5).map((project, index) => (
              <li key={index} className="flex flex-col">
                <span>Project: {project.name}</span>
                <span>Budget (raw): {project.budget}</span>
                <span>Status: {project.status}</span>
              </li>
            ))}
            {projects.length > 5 && <li>...and {projects.length - 5} more</li>}
          </ul>
        </div>
      )}
    </div>
  );
};

const ProjectBudgetChart: React.FC = () => {
  const workspaceId = useWorkspaceId();
  const { data, isPending, error } = useGetProjectsInWorkspaceQuery({
    workspaceId,
    pageNumber: 1,
    pageSize: 100, // Get all projects
  });

  const [activeTab, setActiveTab] = useState("doughnut");
  const [parsedProjects, setParsedProjects] = useState<
    (ProjectType & { parsedBudget: number })[]
  >([]);

  // Parse and sort projects by budget
  const parseBudget = (
    budgetValue: string | number | null | undefined
  ): number => {
    try {
      // Handle undefined, null, or invalid values
      if (budgetValue === undefined || budgetValue === null) {
        return 0;
      }

      // Convert to string first to ensure we can process it
      const budgetStr = String(budgetValue);

      // If it's just a plain number, use that
      if (!isNaN(Number(budgetStr))) {
        return Number(budgetStr);
      }

      // Otherwise, try to extract numbers from it
      // This handles formats like "$1,000", "1000 USD", etc.
      const cleanedBudget = budgetStr.replace(/[^0-9.-]+/g, "");
      const parsed = parseFloat(cleanedBudget || "0");

      return isNaN(parsed) ? 0 : parsed;
    } catch (e) {
      console.error("Error parsing budget:", e);
      return 0;
    }
  };

  useEffect(() => {
    if (!data?.projects || data.projects.length === 0) return;

    try {
      // Parse and sort projects by budget
      const projects = [...data.projects];
      const parsed = projects.map((project) => {
        return {
          ...project,
          parsedBudget: parseBudget(project.budget),
        };
      });

      // Sort by budget (highest to lowest)
      const sorted = parsed.sort((a, b) => b.parsedBudget - a.parsedBudget);
      setParsedProjects(sorted);
    } catch (e) {
      console.error("Error preparing budget chart data:", e);
    }
  }, [data]);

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
          {error
            ? `Error loading data: ${error.toString()}`
            : "No project data available."}
        </p>
      </div>
    );
  }

  // If no parsed projects, show message
  if (parsedProjects.length === 0) {
    return (
      <div className="flex flex-col justify-center items-center h-full">
        <p className="text-muted-foreground mb-4">
          Unable to parse project budget data.
        </p>
        <DebugInfo projects={data.projects} />
      </div>
    );
  }

  // Calculate total budget
  const totalBudget = parsedProjects.reduce(
    (sum, project) => sum + project.parsedBudget,
    0
  );

  // Prepare data for doughnut chart
  // If more than 10 projects, group the smaller ones as "Others"
  let chartProjects = parsedProjects;
  let othersBudget = 0;

  if (parsedProjects.length > 10) {
    chartProjects = parsedProjects.slice(0, 9);
    othersBudget = parsedProjects
      .slice(9)
      .reduce((sum, project) => sum + project.parsedBudget, 0);
  }

  // Prepare labels, data, and colors
  const projectLabels = chartProjects.map((project) => project.name);
  const projectData = chartProjects.map((project) => project.parsedBudget);

  // Add "Others" category if needed
  if (othersBudget > 0) {
    projectLabels.push("Others");
    projectData.push(othersBudget);
  }

  // Ensure we have enough colors
  const chartColors = colorPalette.slice(0, projectLabels.length);
  const chartBorders = borderColors.slice(0, projectLabels.length);

  // Doughnut chart data
  const doughnutData = {
    labels: projectLabels,
    datasets: [
      {
        label: "Budget",
        data: projectData,
        backgroundColor: chartColors,
        borderColor: chartBorders,
        borderWidth: 1,
      },
    ],
  };

  // Doughnut chart options
  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "right" as const,
      },
      title: {
        display: true,
        text: "Project Budget Distribution (TND)",
        font: {
          size: 16,
        },
      },
      tooltip: {
        callbacks: {
          label: function (context: TooltipItem<"doughnut">) {
            const value = context.raw as number;
            const total = context.dataset.data.reduce(
              (sum: number, val: number) => sum + val,
              0
            );
            const percentage = Math.round((value / total) * 100);
            // Show with decimals in tooltip for more precision
            return `${context.label}: ${formatCurrency(
              value,
              true
            )} (${percentage}%)`;
          },
        },
      },
    },
  };

  // Bar chart data (horizontal)
  const barData = {
    labels: projectLabels,
    datasets: [
      {
        label: "Budget",
        data: projectData,
        backgroundColor: chartColors,
        borderColor: chartBorders,
        borderWidth: 1,
      },
    ],
  };

  // Bar chart options
  const barOptions = {
    indexAxis: "y" as const,
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: true,
        text: "Project Budget Comparison (TND)",
        font: {
          size: 16,
        },
      },
      tooltip: {
        callbacks: {
          label: function (context: TooltipItem<"bar">) {
            const value = context.raw as number;
            // Show with decimals in tooltip for more precision
            return `Budget: ${formatCurrency(value, true)}`;
          },
        },
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        title: {
          display: true,
          text: "Budget Amount (TND)",
        },
        ticks: {
          callback: function (
            this: Scale<CoreScaleOptions>,
            tickValue: string | number
          ) {
            return formatCurrency(Number(tickValue));
          },
        },
      },
      y: {
        title: {
          display: true,
          text: "Projects",
        },
      },
    },
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex justify-between items-center">
          <span>Project Budget Overview (TND)</span>
          <span className="text-lg font-medium">
            Total: {formatCurrency(totalBudget)}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="doughnut">Doughnut Chart</TabsTrigger>
            <TabsTrigger value="bar">Bar Chart</TabsTrigger>
          </TabsList>

          <TabsContent value="doughnut" className="h-[400px]">
            <Doughnut data={doughnutData} options={doughnutOptions} />
          </TabsContent>

          <TabsContent value="bar" className="h-[400px]">
            <Bar data={barData} options={barOptions} />
          </TabsContent>
        </Tabs>

        <DebugInfo projects={data.projects} />
      </CardContent>
    </Card>
  );
};

export default ProjectBudgetChart;
