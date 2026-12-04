import useWorkspaceId from "@/hooks/use-workspace-id";
import AnalyticsCard from "./common/analytics-card";
import { useQuery } from "@tanstack/react-query";
import { getWorkspaceAnalyticsQueryFn } from "@/lib/api";
import { Loader } from "lucide-react";

const WorkspaceAnalytics = () => {
  const workspaceId = useWorkspaceId();

  console.log("WorkspaceAnalytics - Current workspace ID:", workspaceId);

  const { data, isPending, error } = useQuery({
    queryKey: ["workspace-analytics", workspaceId],
    queryFn: () => getWorkspaceAnalyticsQueryFn(workspaceId),
    staleTime: 0,
    enabled: !!workspaceId,
  });

  console.log("WorkspaceAnalytics - Query result:", { data, isPending, error });

  const analytics = data?.analytics;

  if (error) {
    console.error("Error fetching analytics:", error);
    return (
      <div className="text-red-500 p-4">
        Error loading analytics. Please try again later.
      </div>
    );
  }

  if (isPending) {
    return (
      <div className="flex justify-center items-center h-32">
        <Loader className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:gap-5 lg:grid-cols-2 xl:grid-cols-3">
      <AnalyticsCard
        isLoading={isPending}
        title="Total Task"
        value={analytics?.totalTasks || 0}
      />
      <AnalyticsCard
        isLoading={isPending}
        title="Overdue Task"
        value={analytics?.overdueTasks || 0}
      />
      <AnalyticsCard
        isLoading={isPending}
        title="Completed Task"
        value={analytics?.completedTasks || 0}
      />
    </div>
  );
};

export default WorkspaceAnalytics;
