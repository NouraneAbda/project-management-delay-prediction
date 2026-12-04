import useWorkspaceId from "@/hooks/use-workspace-id";
import { getWorkspaceProjectsAnalyticsQueryFn } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Circle, Timer, Loader } from "lucide-react";

interface StatusCardProps {
  title: string;
  value: number;
  total: number;
  color: string;
  icon: React.ReactNode;
}

const StatusCard = ({ title, value, total, color, icon }: StatusCardProps) => {
  const percentage = total > 0 ? Math.round((value / total) * 100) : 0;

  return (
    <Card className="shadow-none border">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          {icon}
          {title}
        </CardTitle>
        <Badge className={color}>{percentage}%</Badge>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <div className="text-xs text-muted-foreground">of {total} projects</div>
        <div className="mt-3 h-2 w-full bg-secondary rounded-full overflow-hidden">
          <div
            className={`h-full ${color}`}
            style={{ width: `${percentage}%` }}></div>
        </div>
      </CardContent>
    </Card>
  );
};

const ProjectsAnalytics = () => {
  const workspaceId = useWorkspaceId();

  const { data, isPending } = useQuery({
    queryKey: ["workspace-projects-analytics", workspaceId],
    queryFn: () => getWorkspaceProjectsAnalyticsQueryFn(workspaceId),
    staleTime: 0,
    enabled: !!workspaceId,
  });

  const analytics = data?.analytics;
  const total = analytics?.total || 0;

  if (isPending) {
    return (
      <div className="flex justify-center items-center h-32">
        <Loader className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <StatusCard
        title="Not Started"
        value={analytics?.NOT_STARTED || 0}
        total={total}
        color="bg-secondary text-secondary-foreground"
        icon={<Circle className="h-4 w-4" />}
      />

      <StatusCard
        title="In Progress"
        value={analytics?.IN_PROGRESS || 0}
        total={total}
        color="bg-yellow-100 text-yellow-600"
        icon={<Timer className="h-4 w-4" />}
      />

      <StatusCard
        title="In Review"
        value={analytics?.IN_REVIEW || 0}
        total={total}
        color="bg-purple-100 text-purple-500"
        icon={<Timer className="h-4 w-4" />}
      />

      <StatusCard
        title="Done"
        value={analytics?.DONE || 0}
        total={total}
        color="bg-green-100 text-green-600"
        icon={<CheckCircle className="h-4 w-4" />}
      />
    </div>
  );
};

export default ProjectsAnalytics;
