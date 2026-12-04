import API from "@/lib/axios-client";
import {
  OwnerAppWorkspaceType,
  OwnerAppProjectType,
  OwnerAppUserWithRolesType,
} from "@/types/api.type";

export const fetchOwnerAppWorkspaces = async (): Promise<
  OwnerAppWorkspaceType[]
> => {
  const { data } = await API.get("/ownerapp/workspaces");
  return data.workspaces;
};

export const fetchOwnerAppProjects = async (): Promise<
  OwnerAppProjectType[]
> => {
  const { data } = await API.get("/ownerapp/projects");
  return data.projects;
};

export const fetchOwnerAppUsers = async (): Promise<
  OwnerAppUserWithRolesType[]
> => {
  const { data } = await API.get("/ownerapp/users");
  return data.users;
};

export const deleteOwnerAppProject = async (
  projectId: string
): Promise<void> => {
  await API.delete(`/ownerapp/projects/${projectId}`);
};

export const deleteOwnerAppUser = async (userId: string): Promise<void> => {
  await API.delete(`/ownerapp/users/${userId}`);
};

export interface ProjectChartData {
  timelineProgress: {
    projectId: string;
    name: string;
    workspace: string;
    timelineProgress: number;
    statusProgress: number;
    budget: number;
    startDate: string | null;
    dueDate: string | null;
    status: string;
    segmentationClient: string;
  }[];
  budgetDistribution: {
    projectId: string;
    name: string;
    workspace: string;
    budget: number;
    segmentationClient: string;
  }[];
}

export const fetchOwnerAppProjectCharts =
  async (): Promise<ProjectChartData> => {
    const { data } = await API.get("/ownerapp/projects/charts");
    return data;
  };
