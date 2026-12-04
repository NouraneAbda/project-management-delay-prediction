import React, { useEffect, useState } from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ChartOptions,
  ChartData,
} from "chart.js";
import { ProjectType } from "@/types/api.type";
import { differenceInDays, format, parseISO } from "date-fns";

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

interface ProjectPhasesChartProps {
  project: ProjectType;
}

type ProjectChartData = ChartData<"bar", number[], string>;

const ProjectPhasesChart: React.FC<ProjectPhasesChartProps> = ({ project }) => {
  const [chartData, setChartData] = useState<ProjectChartData | null>(null);
  const [options, setOptions] = useState<ChartOptions<"bar">>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!project) {
      setIsLoading(false);
      setError("No project data available");
      return;
    }

    setIsLoading(true);
    setError(null);

    // Parse dates with validation
    let startDate: Date | null = null;
    let dueDate: Date | null = null;

    try {
      if (project.startDate) {
        startDate = parseISO(project.startDate);
        if (isNaN(startDate.getTime())) {
          throw new Error("Invalid start date");
        }
      }
      if (project.dueDate) {
        dueDate = parseISO(project.dueDate);
        if (isNaN(dueDate.getTime())) {
          throw new Error("Invalid due date");
        }
      }
    } catch (error) {
      console.error("Error parsing dates:", error);
      setError("Error parsing project dates");
      setIsLoading(false);
      return;
    }

    // If either date is invalid or not provided, show a message
    if (!startDate || !dueDate) {
      setChartData({
        labels: ["Project Timeline"],
        datasets: [
          {
            label: "No timeline data available",
            data: [1],
            backgroundColor: "rgba(200, 200, 200, 0.7)",
            borderColor: "rgba(200, 200, 200, 1)",
            borderWidth: 1,
            barPercentage: 1,
            categoryPercentage: 1,
          },
        ],
      });

      setOptions({
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
          },
          title: {
            display: true,
            text: "Project Timeline (No dates set)",
            font: {
              size: 14,
            },
          },
        },
        scales: {
          x: {
            display: false,
          },
          y: {
            display: false,
          },
        },
      });
      setIsLoading(false);
      return;
    }

    // Calculate project duration in days (inclusive of both start and end dates)
    const totalDuration = differenceInDays(dueDate, startDate) + 1;

    // If invalid dates or zero duration, exit
    if (totalDuration <= 0) {
      setError("Invalid project duration");
      setIsLoading(false);
      return;
    }

    // Calculate phase durations
    const phaseDuration = Math.floor(totalDuration / 4);
    const lastPhaseDuration = totalDuration - phaseDuration * 3; // Remaining days in the last phase

    // Phase colors
    const phaseColors = [
      "rgba(255, 99, 132, 0.7)",
      "rgba(54, 162, 235, 0.7)",
      "rgba(255, 206, 86, 0.7)",
      "rgba(75, 192, 192, 0.7)",
    ];

    // Format the dates for display
    const formattedStartDate = format(startDate, "MMM d, yyyy");
    const formattedDueDate = format(dueDate, "MMM d, yyyy");

    const data: ProjectChartData = {
      labels: ["Project Timeline"],
      datasets: [
        {
          label: `Phase 1: ${project.phase1}`,
          data: [phaseDuration],
          backgroundColor: phaseColors[0],
          borderColor: phaseColors[0].replace("0.7", "1"),
          borderWidth: 1,
          barPercentage: 1,
          categoryPercentage: 1,
          stack: "Stack 0",
        },
        {
          label: `Phase 2: ${project.phase2}`,
          data: [phaseDuration],
          backgroundColor: phaseColors[1],
          borderColor: phaseColors[1].replace("0.7", "1"),
          borderWidth: 1,
          barPercentage: 1,
          categoryPercentage: 1,
          stack: "Stack 0",
        },
        {
          label: `Phase 3: ${project.phase3}`,
          data: [phaseDuration],
          backgroundColor: phaseColors[2],
          borderColor: phaseColors[2].replace("0.7", "1"),
          borderWidth: 1,
          barPercentage: 1,
          categoryPercentage: 1,
          stack: "Stack 0",
        },
        {
          label: `Phase 4: ${project.phase4}`,
          data: [lastPhaseDuration],
          backgroundColor: phaseColors[3],
          borderColor: phaseColors[3].replace("0.7", "1"),
          borderWidth: 1,
          barPercentage: 1,
          categoryPercentage: 1,
          stack: "Stack 0",
        },
      ],
    };

    setChartData(data);

    const chartOptions: ChartOptions<"bar"> = {
      indexAxis: "y", // Horizontal bar chart
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
        },
        title: {
          display: true,
          text: `Project Timeline (${formattedStartDate} - ${formattedDueDate})`,
          font: {
            size: 14,
          },
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              return context.dataset.label || "";
            },
          },
        },
      },
      scales: {
        x: {
          stacked: true,
          title: {
            display: true,
            text: "Duration (days)",
          },
          ticks: {
            stepSize: Math.ceil(totalDuration / 8),
          },
        },
        y: {
          stacked: true,
          title: {
            display: false,
          },
        },
      },
    };

    setOptions(chartOptions);
    setIsLoading(false);
  }, [project]);

  if (isLoading) {
    return (
      <div className="w-full bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border dark:border-slate-700">
        <h3 className="text-lg font-medium mb-2">Project Phases Timeline</h3>
        <div className="h-[180px] flex items-center justify-center">
          <p className="text-muted-foreground">Loading chart data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border dark:border-slate-700">
        <h3 className="text-lg font-medium mb-2">Project Phases Timeline</h3>
        <div className="h-[180px] flex items-center justify-center">
          <p className="text-destructive">{error}</p>
        </div>
      </div>
    );
  }

  if (!chartData || !options) {
    return (
      <div className="w-full bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border dark:border-slate-700">
        <h3 className="text-lg font-medium mb-2">Project Phases Timeline</h3>
        <div className="h-[180px] flex items-center justify-center">
          <p className="text-muted-foreground">No chart data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border dark:border-slate-700">
      <h3 className="text-lg font-medium mb-2">Project Phases Timeline</h3>
      <div className="h-[180px]">
        <Bar data={chartData} options={options} />
      </div>
    </div>
  );
};

export default ProjectPhasesChart;
