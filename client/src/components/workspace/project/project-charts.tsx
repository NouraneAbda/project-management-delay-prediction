import React, { useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  TooltipItem,
  Scale,
  CoreScaleOptions,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import { ProjectType } from "@/types/api.type";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface ProjectChartsProps {
  projects: ProjectType[];
}

const ProjectCharts: React.FC<ProjectChartsProps> = ({ projects }) => {
  const [activeTab, setActiveTab] = useState("status");

  if (!projects || projects.length === 0) {
    return <div className="text-center py-6">No project data available.</div>;
  }

  // Extract project names for labels
  const projectNames = projects.map((project) => project.name);

  // Status chart data
  const statusChartData = {
    labels: projectNames,
    datasets: [
      {
        type: "bar" as const,
        label: "Not Started",
        data: projects.map((p) => (p.status === "NOT_STARTED" ? 1 : 0)),
        backgroundColor: "rgba(255, 99, 132, 0.5)",
        borderColor: "rgb(255, 99, 132)",
        borderWidth: 1,
      },
      {
        type: "bar" as const,
        label: "In Progress",
        data: projects.map((p) => (p.status === "IN_PROGRESS" ? 1 : 0)),
        backgroundColor: "rgba(54, 162, 235, 0.5)",
        borderColor: "rgb(54, 162, 235)",
        borderWidth: 1,
      },
      {
        type: "bar" as const,
        label: "In Review",
        data: projects.map((p) => (p.status === "IN_REVIEW" ? 1 : 0)),
        backgroundColor: "rgba(255, 206, 86, 0.5)",
        borderColor: "rgb(255, 206, 86)",
        borderWidth: 1,
      },
      {
        type: "bar" as const,
        label: "Done",
        data: projects.map((p) => (p.status === "DONE" ? 1 : 0)),
        backgroundColor: "rgba(75, 192, 192, 0.5)",
        borderColor: "rgb(75, 192, 192)",
        borderWidth: 1,
      },
    ],
  };

  const statusChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom" as const,
      },
      title: {
        display: true,
        text: "Project Status Distribution",
        font: {
          size: 14,
        },
      },
    },
    scales: {
      x: {
        stacked: true,
        title: {
          display: true,
          text: "Projects",
        },
      },
      y: {
        stacked: true,
        title: {
          display: true,
          text: "Count",
        },
        min: 0,
        max: 1,
        ticks: {
          stepSize: 1,
        },
      },
    },
  };

  // Prepare budget pyramid data
  const sortedProjects = [...projects].sort((a, b) => {
    let budgetA = 0;
    let budgetB = 0;

    try {
      // Handle various budget format possibilities
      if (a.budget) {
        const cleanedBudgetA = a.budget.toString().replace(/[^0-9.-]+/g, "");
        budgetA = parseFloat(cleanedBudgetA || "0");
        if (isNaN(budgetA)) budgetA = 0;
      }

      if (b.budget) {
        const cleanedBudgetB = b.budget.toString().replace(/[^0-9.-]+/g, "");
        budgetB = parseFloat(cleanedBudgetB || "0");
        if (isNaN(budgetB)) budgetB = 0;
      }
    } catch (error) {
      console.error("Error parsing budget values:", error);
      // Default to 0 if parsing fails
      budgetA = 0;
      budgetB = 0;
    }

    return budgetB - budgetA; // Descending order
  });

  // Limit to top 10 projects for better visualization
  const topProjects = sortedProjects.slice(0, 10);

  // Budget chart data
  const budgetChartData = {
    labels: topProjects.map((p) => p.name),
    datasets: [
      {
        label: "Budget",
        data: topProjects.map((p) => {
          try {
            if (!p.budget) return 0;
            const cleanedBudget = p.budget.toString().replace(/[^0-9.-]+/g, "");
            const parsed = parseFloat(cleanedBudget || "0");
            return isNaN(parsed) ? 0 : parsed;
          } catch (error) {
            console.error(`Error parsing budget for project ${p.name}:`, error);
            return 0;
          }
        }),
        backgroundColor: [
          "rgba(255, 99, 132, 0.6)",
          "rgba(54, 162, 235, 0.6)",
          "rgba(255, 206, 86, 0.6)",
          "rgba(75, 192, 192, 0.6)",
          "rgba(153, 102, 255, 0.6)",
          "rgba(255, 159, 64, 0.6)",
          "rgba(201, 203, 207, 0.6)",
          "rgba(255, 159, 64, 0.6)",
          "rgba(201, 203, 207, 0.6)",
          "rgba(255, 99, 132, 0.6)",
        ],
        borderColor: [
          "rgb(255, 99, 132)",
          "rgb(54, 162, 235)",
          "rgb(255, 206, 86)",
          "rgb(75, 192, 192)",
          "rgb(153, 102, 255)",
          "rgb(255, 159, 64)",
          "rgb(201, 203, 207)",
          "rgb(255, 159, 64)",
          "rgb(201, 203, 207)",
          "rgb(255, 99, 132)",
        ],
        borderWidth: 1,
      },
    ],
  };

  const budgetChartOptions = {
    indexAxis: "y" as const,
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: true,
        text: "Project Budget Pyramid (TND)",
        font: {
          size: 14,
        },
      },
      tooltip: {
        callbacks: {
          label: function (context: TooltipItem<"bar">) {
            const value = context.raw as number;
            return `Budget: ${formatCurrency(value, true)}`;
          },
        },
      },
    },
    scales: {
      x: {
        title: {
          display: true,
          text: "Budget Amount (TND)",
        },
        ticks: {
          callback: function (
            this: Scale<CoreScaleOptions>,
            value: string | number
          ) {
            return formatCurrency(Number(value));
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
    <div className="w-full space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Project Analytics Dashboard</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs
            defaultValue="status"
            value={activeTab}
            onValueChange={setActiveTab}>
            <TabsList className="mb-4">
              <TabsTrigger value="status">Status Distribution</TabsTrigger>
              <TabsTrigger value="budget">Budget Pyramid</TabsTrigger>
            </TabsList>

            <TabsContent value="status" className="space-y-4">
              <div className="h-[400px]">
                <Bar data={statusChartData} options={statusChartOptions} />
              </div>
            </TabsContent>

            <TabsContent value="budget" className="space-y-4">
              <div className="h-[400px]">
                <Bar data={budgetChartData} options={budgetChartOptions} />
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProjectCharts;
