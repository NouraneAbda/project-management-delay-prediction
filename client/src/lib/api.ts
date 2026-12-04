import API from "./axios-client";
import {
  AllMembersInWorkspaceResponseType,
  AllProjectPayloadType,
  AllProjectResponseType,
  AllTaskPayloadType,
  AllTaskResponseType,
  AnalyticsResponseType,
  ChangeWorkspaceMemberRoleType,
  CreateProjectPayloadType,
  CreateTaskPayloadType,
  CreateWorkspaceResponseType,
  EditProjectPayloadType,
  ProjectByIdPayloadType,
  ProjectResponseType,
  ProjectsAnalyticsResponseType,
  ResetPasswordRequestType,
  ResetPasswordResponseType,
} from "../types/api.type";
import {
  AllWorkspaceResponseType,
  CreateWorkspaceType,
  CurrentUserResponseType,
  LoginResponseType,
  loginType,
  registerType,
  WorkspaceByIdResponseType,
  EditWorkspaceType,
} from "@/types/api.type";

export const loginMutationFn = async (
  data: loginType
): Promise<LoginResponseType> => {
  const response = await API.post("/auth/login", data);
  return response.data;
};

export const registerMutationFn = async (data: registerType) =>
  await API.post("/auth/register", data);

export const logoutMutationFn = async () => await API.post("/auth/logout");

export const getCurrentUserQueryFn =
  async (): Promise<CurrentUserResponseType> => {
    const response = await API.get(`/user/current`);
    return response.data;
  };

export const forgotPasswordMutationFn = async (data: {
  email: string;
}): Promise<{ message: string }> => {
  const response = await API.post(`/auth/forgot-password`, data);
  return response.data;
};

export const resetPasswordMutationFn = async (
  data: ResetPasswordRequestType
): Promise<ResetPasswordResponseType> => {
  const response = await API.post(`/auth/reset-password`, data);
  return response.data;
};

export type PriorityPredictionType = {
  prediction: "LOW" | "MEDIUM" | "HIGH";
  probabilities: { label: string; probability: number }[];
  trainedOn: number;
};

export const predictTaskPriorityMutationFn = async ({
  workspaceId,
  title,
  description,
}: {
  workspaceId: string;
  title: string;
  description?: string;
}): Promise<PriorityPredictionType> => {
  const response = await API.post(
    `/task/workspace/${workspaceId}/predict-priority`,
    { title, description }
  );
  return response.data;
};

//********* WORKSPACE ****************
//************* */

export const createWorkspaceMutationFn = async (
  data: CreateWorkspaceType
): Promise<CreateWorkspaceResponseType> => {
  const response = await API.post(`/workspace/create/new`, data);
  return response.data;
};

export const editWorkspaceMutationFn = async ({
  workspaceId,
  data,
}: EditWorkspaceType) => {
  const response = await API.put(`/workspace/update/${workspaceId}`, data);
  return response.data;
};

export const getAllWorkspacesUserIsMemberQueryFn =
  async (): Promise<AllWorkspaceResponseType> => {
    const response = await API.get(`/workspace/all`);
    return response.data;
  };

export const getWorkspaceByIdQueryFn = async (
  workspaceId: string
): Promise<WorkspaceByIdResponseType> => {
  const response = await API.get(`/workspace/${workspaceId}`);
  return response.data;
};

export const getMembersInWorkspaceQueryFn = async (
  workspaceId: string
): Promise<AllMembersInWorkspaceResponseType> => {
  const response = await API.get(`/workspace/members/${workspaceId}`);
  return response.data;
};

export const getWorkspaceAnalyticsQueryFn = async (
  workspaceId: string
): Promise<AnalyticsResponseType> => {
  const response = await API.get(`/workspace/analytics/${workspaceId}`);
  return response.data;
};

export const changeWorkspaceMemberRoleMutationFn = async ({
  workspaceId,
  data,
}: ChangeWorkspaceMemberRoleType) => {
  const response = await API.put(
    `/workspace/change/member/role/${workspaceId}`,
    data
  );
  return response.data;
};

export const deleteWorkspaceMutationFn = async (
  workspaceId: string
): Promise<{
  message: string;
  currentWorkspace: string;
}> => {
  const response = await API.delete(`/workspace/delete/${workspaceId}`);
  return response.data;
};

//*******MEMBER ****************

export const invitedUserJoinWorkspaceMutationFn = async (
  iniviteCode: string
): Promise<{
  message: string;
  workspaceId: string;
}> => {
  const response = await API.post(`/member/workspace/${iniviteCode}/join`);
  return response.data;
};

//********* */
//********* PROJECTS
export const createProjectMutationFn = async ({
  workspaceId,
  data,
}: CreateProjectPayloadType): Promise<ProjectResponseType> => {
  const response = await API.post(
    `/project/workspace/${workspaceId}/create`,
    data
  );
  return response.data;
};

export const uploadProjectContractMutationFn = async ({
  projectId,
  workspaceId,
  file,
}: {
  projectId: string;
  workspaceId: string;
  file: File;
}): Promise<{ message: string; contractUrl: string }> => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await API.post(
    `/project/${projectId}/workspace/${workspaceId}/upload-contract`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return response.data;
};

export const editProjectMutationFn = async ({
  projectId,
  workspaceId,
  data,
}: EditProjectPayloadType): Promise<ProjectResponseType> => {
  const response = await API.put(
    `/project/${projectId}/workspace/${workspaceId}/update`,
    data
  );
  return response.data;
};

export const getProjectsInWorkspaceQueryFn = async ({
  workspaceId,
  pageSize = 10,
  pageNumber = 1,
  searchQuery,
  keyword,
}: AllProjectPayloadType): Promise<AllProjectResponseType> => {
  const search = searchQuery || keyword;
  const searchParam = search
    ? `&keyword=${encodeURIComponent(search)}`
    : "";
  const response = await API.get(
    `/project/workspace/${workspaceId}/all?pageSize=${pageSize}&pageNumber=${pageNumber}${searchParam}`
  );
  return response.data;
};

export const getProjectByIdQueryFn = async ({
  workspaceId,
  projectId,
}: ProjectByIdPayloadType): Promise<ProjectResponseType> => {
  const response = await API.get(
    `/project/${projectId}/workspace/${workspaceId}`
  );
  return response.data;
};

export const getProjectAnalyticsQueryFn = async ({
  workspaceId,
  projectId,
}: ProjectByIdPayloadType): Promise<AnalyticsResponseType> => {
  const response = await API.get(
    `/project/${projectId}/workspace/${workspaceId}/analytics`
  );
  return response.data;
};

export const getWorkspaceProjectsAnalyticsQueryFn = async (
  workspaceId: string
): Promise<ProjectsAnalyticsResponseType> => {
  const response = await API.get(`/project/workspace/${workspaceId}/analytics`);
  return response.data;
};

export const deleteProjectMutationFn = async ({
  workspaceId,
  projectId,
}: ProjectByIdPayloadType): Promise<{
  message: string;
}> => {
  const response = await API.delete(
    `/project/${projectId}/workspace/${workspaceId}/delete`
  );
  return response.data;
};

//*******TASKS ********************************
//************************* */

export const createTaskMutationFn = async ({
  workspaceId,
  projectId,
  data,
}: CreateTaskPayloadType) => {
  const response = await API.post(
    `/task/project/${projectId}/workspace/${workspaceId}/create`,
    data
  );
  return response.data;
};

export const editTaskMutationFn = async ({
  workspaceId,
  taskId,
  projectId,
  data,
}: {
  workspaceId: string;
  taskId: string;
  projectId: string;
  data: Partial<{
    title: string;
    description?: string;
    priority: "LOW" | "MEDIUM" | "HIGH";
    status: "BACKLOG" | "TODO" | "IN_PROGRESS" | "DONE" | "IN_REVIEW";
    assignedTo: string;
    dueDate: string;
    startDate: string;
  }>;
}) => {
  // Remove any undefined or null values
  const cleanData = Object.fromEntries(
    Object.entries(data).filter(([_, value]) => value != null)
  );

  const response = await API.put(
    `/task/${taskId}/project/${projectId}/workspace/${workspaceId}/update`,
    cleanData
  );
  return response.data;
};

export const getTaskById = async ({
  workspaceId,
  projectId,
}: ProjectByIdPayloadType): Promise<ProjectResponseType> => {
  const response = await API.get(
    `/project/${projectId}/workspace/${workspaceId}`
  );
  return response.data;
};

export const getAllTasksQueryFn = async ({
  workspaceId,
  keyword,
  projectId,
  assignedTo,
  priority,
  status,
  dueDate,
  pageNumber,
  pageSize,
}: AllTaskPayloadType): Promise<AllTaskResponseType> => {
  const baseUrl = `/task/workspace/${workspaceId}/all`;

  const queryParams = new URLSearchParams();
  if (keyword) queryParams.append("keyword", keyword);
  if (projectId) queryParams.append("projectId", projectId);
  if (assignedTo) queryParams.append("assignedTo", assignedTo);
  if (priority) queryParams.append("priority", priority);
  if (status) queryParams.append("status", status);
  if (dueDate) queryParams.append("dueDate", dueDate);
  if (pageNumber) queryParams.append("pageNumber", pageNumber?.toString());
  if (pageSize) queryParams.append("pageSize", pageSize?.toString());

  const url = queryParams.toString() ? `${baseUrl}?${queryParams}` : baseUrl;
  const response = await API.get(url);
  return response.data;
};

export const getTaskeByIdQueryFn = async ({
  workspaceId,
  projectId,
  taskId,
}: {
  workspaceId: string;
  projectId: string;
  taskId: string;
}) => {
  const response = await fetch(
    `/api/workspace/${workspaceId}/project/${projectId}/task/${taskId}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to fetch task");
  }

  const data = await response.json();
  return data.task;
};

export const deleteTaskMutationFn = async ({
  workspaceId,
  taskId,
}: {
  workspaceId: string;
  taskId: string;
}): Promise<{
  message: string;
}> => {
  const response = await API.delete(
    `/task/${taskId}/workspace/${workspaceId}/delete`
  );
  return response.data;
};

export const deleteProjectContractMutationFn = async ({
  workspaceId,
  projectId,
}: {
  workspaceId: string;
  projectId: string;
}) => {
  const response = await API.delete(
    `/project/${projectId}/workspace/${workspaceId}/contract`
  );
  return response.data;
};

export const removeWorkspaceMemberMutationFn = async ({
  workspaceId,
  memberId,
}: {
  workspaceId: string;
  memberId: string;
}) => {
  await API.delete(`/member/workspace/${workspaceId}/member/${memberId}`);
};

export const uploadProjectFileMutationFn = async ({
  projectId,
  workspaceId,
  file,
}: {
  projectId: string;
  workspaceId: string;
  file: File;
}): Promise<{ message: string; fileUrl: string }> => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await API.post(
    `/project/${projectId}/workspace/${workspaceId}/upload-file`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return response.data;
};

export const getProjectFilesQueryFn = async ({
  projectId,
  workspaceId,
}: {
  projectId: string;
  workspaceId: string;
}): Promise<{
  files: {
    filename: string;
    originalName: string;
    url: string;
    size: number;
    uploadedAt: string;
  }[];
}> => {
  const response = await API.get(
    `/project/${projectId}/workspace/${workspaceId}/files`
  );
  return response.data;
};

export const deleteProjectFileMutationFn = async ({
  workspaceId,
  projectId,
  fileUrl,
}: {
  workspaceId: string;
  projectId: string;
  fileUrl: string;
}) => {
  console.log("Deleting file:", { workspaceId, projectId, fileUrl }); // Debug log
  const response = await API.delete(
    `/project/${projectId}/workspace/${workspaceId}/file`,
    {
      data: { fileUrl },
      headers: {
        "Content-Type": "application/json",
      },
    }
  );
  return response.data;
};

//********* CHEF-SPECIFIC API ENDPOINTS ****************

// Removing all chef API endpoints
