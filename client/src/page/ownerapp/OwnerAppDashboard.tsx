import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  fetchOwnerAppWorkspaces,
  fetchOwnerAppProjects,
  fetchOwnerAppUsers,
  deleteOwnerAppProject,
  deleteOwnerAppUser,
  fetchOwnerAppProjectCharts,
  type ProjectChartData,
} from "@/lib/api/ownerapp";
import type {
  OwnerAppWorkspaceType,
  OwnerAppProjectType,
  OwnerAppUserWithRolesType,
} from "@/types/api.type";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/resuable/confirm-dialog";
import { toast } from "@/hooks/use-toast";
import { Line, Bar, Pie, Doughnut } from "react-chartjs-2";
import AIForecastChart from "./AIForecastChart";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ChartOptions,
  ChartData,
  TooltipItem,
  Scale,
  CoreScaleOptions,
  ArcElement,
  DoughnutController,
} from "chart.js";

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  DoughnutController
);

export default function OwnerAppDashboard() {
  const [activeTab, setActiveTab] = useState<
    "workspaces" | "projects" | "users" | "charts"
  >("workspaces");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{
    type: "project" | "user";
    id: string;
    name: string;
  } | null>(null);

  const queryClient = useQueryClient();

  const { data: workspaces, isLoading: loadingWorkspaces } = useQuery<
    OwnerAppWorkspaceType[]
  >({
    queryKey: ["ownerapp-workspaces"],
    queryFn: fetchOwnerAppWorkspaces,
  });

  const { data: projects, isLoading: loadingProjects } = useQuery<
    OwnerAppProjectType[]
  >({
    queryKey: ["ownerapp-projects"],
    queryFn: fetchOwnerAppProjects,
  });

  const {
    data: users,
    isLoading: loadingUsers,
    error: usersError,
    refetch: refetchUsers,
  } = useQuery<OwnerAppUserWithRolesType[]>({
    queryKey: ["ownerapp-users"],
    queryFn: fetchOwnerAppUsers,
    retry: 1,
  });

  const {
    data: chartData,
    isLoading: loadingCharts,
    error: chartsError,
  } = useQuery<ProjectChartData>({
    queryKey: ["ownerapp-project-charts"],
    queryFn: fetchOwnerAppProjectCharts,
  });

  const deleteProjectMutation = useMutation({
    mutationFn: deleteOwnerAppProject,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ownerapp-projects"] });
      queryClient.invalidateQueries({ queryKey: ["ownerapp-project-charts"] });
      toast({
        title: "Success",
        description: "Project deleted successfully",
        variant: "success",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: deleteOwnerAppUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ownerapp-users"] });
      toast({
        title: "Success",
        description: "User deleted successfully",
        variant: "success",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleDelete = (type: "project" | "user", id: string, name: string) => {
    setItemToDelete({ type, id, name });
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (!itemToDelete) return;

    if (itemToDelete.type === "project") {
      deleteProjectMutation.mutate(itemToDelete.id);
    } else {
      deleteUserMutation.mutate(itemToDelete.id);
    }

    setDeleteDialogOpen(false);
    setItemToDelete(null);
  };

  const renderProjectCharts = () => {
    if (loadingCharts) {
      return (
        <div className="flex items-center justify-center h-32">
          Loading charts...
        </div>
      );
    }

    if (chartsError) {
      return (
        <div className="p-6 border border-destructive/50 rounded-md bg-destructive/10">
          <p className="text-destructive font-medium mb-2">
            Error loading charts: {(chartsError as Error).message}
          </p>
          <p className="mb-4 text-muted-foreground">
            There was a problem loading the chart data. Please try again later.
          </p>
        </div>
      );
    }

    if (!chartData) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          No chart data available
        </div>
      );
    }

    // Calculate status distribution
    const statusCounts = chartData.timelineProgress.reduce((acc, project) => {
      acc[project.status] = (acc[project.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const statusData: ChartData<"pie"> = {
      labels: Object.keys(statusCounts).map((status) =>
        status
          .split("_")
          .map(
            (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
          )
          .join(" ")
      ),
      datasets: [
        {
          data: Object.values(statusCounts),
          backgroundColor: [
            "rgba(255, 99, 132, 0.5)", // NOT_STARTED
            "rgba(54, 162, 235, 0.5)", // IN_PROGRESS
            "rgba(255, 206, 86, 0.5)", // IN_REVIEW
            "rgba(75, 192, 192, 0.5)", // DONE
          ],
          borderColor: [
            "rgb(255, 99, 132)",
            "rgb(54, 162, 235)",
            "rgb(255, 206, 86)",
            "rgb(75, 192, 192)",
          ],
          borderWidth: 1,
        },
      ],
    };

    const statusOptions: ChartOptions<"pie"> = {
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
        tooltip: {
          callbacks: {
            label: function (tooltipItem: TooltipItem<"pie">) {
              const value = tooltipItem.raw as number;
              const total = Object.values(statusCounts).reduce(
                (a, b) => a + b,
                0
              );
              const percentage = ((value / total) * 100).toFixed(1);
              return `${tooltipItem.label}: ${value} (${percentage}%)`;
            },
          },
        },
      },
    };

    const timelineData: ChartData<"line"> = {
      labels: chartData.timelineProgress.map((p) => p.name),
      datasets: [
        {
          label: "Timeline Progress",
          data: chartData.timelineProgress.map((p) => p.timelineProgress),
          borderColor: "rgb(54, 162, 235)",
          backgroundColor: "rgba(54, 162, 235, 0.5)",
          tension: 0.3,
        },
        {
          label: "Status Progress",
          data: chartData.timelineProgress.map((p) => p.statusProgress),
          borderColor: "rgb(75, 192, 192)",
          backgroundColor: "rgba(75, 192, 192, 0.5)",
          tension: 0.3,
        },
      ],
    };

    const budgetData: ChartData<"bar"> = {
      labels: chartData.budgetDistribution.map((p) => p.name),
      datasets: [
        {
          label: "Budget",
          data: chartData.budgetDistribution.map((p) => p.budget),
          backgroundColor: "rgba(153, 102, 255, 0.5)",
          borderColor: "rgb(153, 102, 255)",
          borderWidth: 1,
        },
      ],
    };

    const timelineOptions: ChartOptions<"line"> = {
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
                tooltipItem.dataset.label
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

    const budgetOptions: ChartOptions<"bar"> = {
      indexAxis: "y" as const,
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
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
            label: function (tooltipItem: TooltipItem<"bar">) {
              const value = tooltipItem.parsed.x;
              return `Budget: ${value.toLocaleString("en-US", {
                style: "currency",
                currency: "TND",
              })}`;
            },
          },
        },
      },
      scales: {
        x: {
          type: "linear",
          title: {
            display: true,
            text: "Budget Amount (TND)",
          },
          ticks: {
            callback: function (
              this: Scale<CoreScaleOptions>,
              tickValue: number | string
            ) {
              if (typeof tickValue === "number") {
                return tickValue.toLocaleString("en-US", {
                  style: "currency",
                  currency: "TND",
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                });
              }
              return tickValue;
            },
          },
        },
        y: {
          type: "category",
          title: {
            display: true,
            text: "Projects",
          },
        },
      },
    };

    // Calculate client segmentation based on segmentationClient attribute
    const clientSegmentation = chartData.timelineProgress.reduce(
      (acc, project) => {
        const clientName = project.segmentationClient || "Uncategorized";
        if (!acc[clientName]) {
          acc[clientName] = {
            count: 0,
            projects: [],
          };
        }
        acc[clientName].count += 1;
        acc[clientName].projects.push(project.name);
        return acc;
      },
      {} as Record<string, { count: number; projects: string[] }>
    );

    // Generate beautiful colors for the segments
    const generateColors = (count: number) => {
      const baseColors = [
        "rgba(54, 162, 235, 0.8)", // Blue
        "rgba(255, 99, 132, 0.8)", // Pink
        "rgba(75, 192, 192, 0.8)", // Teal
        "rgba(255, 206, 86, 0.8)", // Yellow
        "rgba(153, 102, 255, 0.8)", // Purple
        "rgba(255, 159, 64, 0.8)", // Orange
        "rgba(199, 199, 199, 0.8)", // Gray
        "rgba(83, 102, 255, 0.8)", // Indigo
        "rgba(40, 159, 64, 0.8)", // Green
        "rgba(210, 199, 199, 0.8)", // Light Gray
      ];

      return Array.from(
        { length: count },
        (_, i) => baseColors[i % baseColors.length]
      );
    };

    const clientSegmentationData: ChartData<"doughnut"> = {
      labels: Object.keys(clientSegmentation).map(
        (client) => `${client} (${clientSegmentation[client].count} projects)`
      ),
      datasets: [
        {
          data: Object.values(clientSegmentation).map((client) => client.count),
          backgroundColor: generateColors(
            Object.keys(clientSegmentation).length
          ),
          borderColor: "rgba(255, 255, 255, 0.8)",
          borderWidth: 2,
          hoverOffset: 15,
          hoverBorderWidth: 3,
        },
      ],
    };

    const clientSegmentationOptions: ChartOptions<"doughnut"> = {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "60%",
      plugins: {
        legend: {
          position: "right" as const,
          labels: {
            padding: 20,
            font: {
              size: 12,
              weight: "normal",
            },
            usePointStyle: true,
            pointStyle: "circle",
          },
        },
        title: {
          display: true,
          text: "Client Segmentation Distribution",
          font: {
            size: 18,
            weight: "bold",
          },
          padding: {
            top: 10,
            bottom: 20,
          },
        },
        tooltip: {
          backgroundColor: "rgba(0, 0, 0, 0.8)",
          padding: 12,
          titleFont: {
            size: 14,
            weight: "bold",
          },
          bodyFont: {
            size: 13,
          },
          callbacks: {
            label: function (tooltipItem: TooltipItem<"doughnut">) {
              const clientName = tooltipItem.label.split(" (")[0];
              const clientData = clientSegmentation[clientName];
              const value = clientData.count;
              const total = Object.values(clientSegmentation).reduce(
                (a, b) => a + b.count,
                0
              );
              const percentage = ((value / total) * 100).toFixed(1);
              return [
                `${clientName}: ${value} projects (${percentage}%)`,
                `Projects: ${clientData.projects.join(", ")}`,
              ];
            },
          },
        },
      },
      animation: {
        animateScale: true,
        animateRotate: true,
      },
    };

    return (
      <div className="grid gap-6">
        <AIForecastChart />
        <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border dark:border-slate-700">
          <h3 className="text-lg font-medium mb-4">Project Progress</h3>
          <div className="h-[400px]">
            <Line data={timelineData} options={timelineOptions} />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border dark:border-slate-700">
            <h3 className="text-lg font-medium mb-4">Project Status</h3>
            <div className="h-[300px]">
              <Pie data={statusData} options={statusOptions} />
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border dark:border-slate-700">
            <h3 className="text-lg font-medium mb-4">Project Budgets</h3>
            <div className="h-[300px]">
              <Bar data={budgetData} options={budgetOptions} />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-sm border dark:border-slate-700">
          <h3 className="text-lg font-medium mb-4">Client Segmentation</h3>
          <div className="h-[400px]">
            <Doughnut
              data={clientSegmentationData}
              options={clientSegmentationOptions}
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="flex items-center justify-between px-6 py-4 border-b">
        <h1 className="text-2xl font-bold">TriTUX-PM Admin</h1>
        <div className="flex gap-2">
          <Button
            variant={activeTab === "workspaces" ? "default" : "outline"}
            onClick={() => setActiveTab("workspaces")}
            className="px-4">
            All Workspaces
          </Button>
          <Button
            variant={activeTab === "projects" ? "default" : "outline"}
            onClick={() => setActiveTab("projects")}
            className="px-4">
            All Projects
          </Button>
          <Button
            variant={activeTab === "users" ? "default" : "outline"}
            onClick={() => setActiveTab("users")}
            className="px-4">
            All Users
          </Button>
          <Button
            variant={activeTab === "charts" ? "default" : "outline"}
            onClick={() => setActiveTab("charts")}
            className="px-4">
            Charts
          </Button>
        </div>
      </div>

      <main className="p-6">
        {activeTab === "workspaces" && (
          <section>
            <div className="mb-6">
              <h2 className="text-xl font-semibold">All Workspaces</h2>
              <p className="text-muted-foreground">
                Manage all workspaces in your system
              </p>
            </div>
            {loadingWorkspaces ? (
              <div className="flex items-center justify-center h-32">
                Loading workspaces...
              </div>
            ) : (
              <div className="rounded-md border">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="p-4 text-left font-medium">Name</th>
                      <th className="p-4 text-left font-medium">Owner</th>
                      <th className="p-4 text-left font-medium">Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workspaces?.map((workspace) => (
                      <tr key={workspace._id} className="border-b">
                        <td className="p-4">{workspace.name}</td>
                        <td className="p-4">
                          {workspace.owner?.name || "N/A"}
                        </td>
                        <td className="p-4">{workspace.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === "projects" && (
          <section>
            <div className="mb-6">
              <h2 className="text-xl font-semibold">All Projects</h2>
              <p className="text-muted-foreground">
                Overview of all projects across workspaces
              </p>
            </div>
            {loadingProjects ? (
              <div className="flex items-center justify-center h-32">
                Loading projects...
              </div>
            ) : (
              <div className="rounded-md border">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="p-4 text-left font-medium">Name</th>
                      <th className="p-4 text-left font-medium">Workspace</th>
                      <th className="p-4 text-left font-medium">Created By</th>
                      <th className="p-4 text-left font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects?.map((project) => (
                      <tr key={project._id} className="border-b">
                        <td className="p-4">{project.name}</td>
                        <td className="p-4">
                          {project.workspace?.name || "N/A"}
                        </td>
                        <td className="p-4">
                          {project.createdBy?.name || "N/A"}
                        </td>
                        <td className="p-4">
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() =>
                              handleDelete("project", project._id, project.name)
                            }
                            disabled={deleteProjectMutation.isPending}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === "users" && (
          <section>
            <div className="mb-6">
              <h2 className="text-xl font-semibold">All Users</h2>
              <p className="text-muted-foreground">
                Manage system users and their roles
              </p>
            </div>
            {loadingUsers ? (
              <div className="flex items-center justify-center h-32">
                Loading users...
              </div>
            ) : usersError ? (
              <div className="p-6 border border-destructive/50 rounded-md bg-destructive/10">
                <p className="text-destructive font-medium mb-2">
                  Error loading users: {(usersError as Error).message}
                </p>
                <p className="mb-4 text-muted-foreground">
                  There was a problem with the server. Please try again later or
                  contact support.
                </p>
                <Button onClick={() => refetchUsers()}>Try Again</Button>
              </div>
            ) : !users || users.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No users found
              </div>
            ) : (
              <div className="rounded-md border">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="p-4 text-left font-medium">Name</th>
                      <th className="p-4 text-left font-medium">Email</th>
                      <th className="p-4 text-left font-medium">
                        Workspace Roles
                      </th>
                      <th className="p-4 text-left font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user._id} className="border-b">
                        <td className="p-4">{user.name}</td>
                        <td className="p-4">{user.email}</td>
                        <td className="p-4">
                          {Array.isArray(user.workspaceRoles) &&
                          user.workspaceRoles.length > 0 ? (
                            <ul className="space-y-1">
                              {user.workspaceRoles.map((role, idx) => (
                                <li key={idx} className="text-sm">
                                  <span className="font-medium">
                                    {role.workspaceName}
                                  </span>
                                  : {role.role}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <span className="text-muted-foreground">
                              No workspace roles
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() =>
                              handleDelete("user", user._id, user.name)
                            }
                            disabled={deleteUserMutation.isPending}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === "charts" && (
          <section>
            <div className="mb-6">
              <h2 className="text-xl font-semibold">Project Analytics</h2>
              <p className="text-muted-foreground">
                Visual overview of project progress and budgets
              </p>
            </div>
            {renderProjectCharts()}
          </section>
        )}
      </main>

      <ConfirmDialog
        isOpen={deleteDialogOpen}
        isLoading={
          deleteProjectMutation.isPending || deleteUserMutation.isPending
        }
        onClose={() => {
          setDeleteDialogOpen(false);
          setItemToDelete(null);
        }}
        onConfirm={confirmDelete}
        title="Delete Confirmation"
        description={`Are you sure you want to delete ${
          itemToDelete?.type === "project" ? "the project" : "the user"
        } "${itemToDelete?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
      />
    </div>
  );
}
