import {
  PermissionType,
  TaskPriorityEnumType,
  TaskStatusEnumType,
} from "@/constant";

export type loginType = { email: string; password: string };
export type LoginResponseType = {
  message: string;
  user: {
    _id: string;
    currentWorkspace: string;
  };
};

export type registerType = {
  name: string;
  email: string;
  password: string;
};

// USER TYPE

// Define UserRoleType based on backend enum to avoid conflict
export type UserRoleType = "OWNERAPP" | "OWNER" | "ADMIN" | "MEMBER";

export type UserType = {
  _id: string;
  name: string;
  email: string;
  profilePicture: string | null;
  isActive: true; // Assuming this is always true for a logged-in user, otherwise boolean
  lastLogin: null | Date; // Adjusted to allow Date
  createdAt: Date;
  updatedAt: Date;
  currentWorkspace: {
    _id: string;
    name: string;
    owner: string;
    inviteCode: string;
  } | null; // Adjusted to allow null if user might not have a current workspace
  role: UserRoleType; // Use the renamed UserRoleType
  isAdminApp?: boolean; // Added based on backend model, optional
};

export type AuthUserType = Omit<UserType, "password">;

export type CurrentUserResponseType = {
  message: string;
  user: UserType;
};

//******** */ WORKSPACE TYPES ****************
// ******************************************
export type WorkspaceType = {
  _id: string;
  name: string;
  description?: string;
  owner: string;
  inviteCode: string;
};

export type CreateWorkspaceType = {
  name: string;
  description: string;
};

export type EditWorkspaceType = {
  workspaceId: string;
  data: {
    name: string;
    description: string;
  };
};

export type CreateWorkspaceResponseType = {
  message: string;
  workspace: WorkspaceType;
};

export type AllWorkspaceResponseType = {
  message: string;
  workspaces: WorkspaceType[];
};

export type WorkspaceWithMembersType = WorkspaceType & {
  members: {
    _id: string;
    userId: string;
    workspaceId: string;
    role: {
      _id: string;
      name: string;
      permissions: PermissionType[];
    };
    joinedAt: string;
    createdAt: string;
  }[];
};

export type WorkspaceByIdResponseType = {
  dueDate: string;
  assignedTo: string;
  status: string;
  priority: string;
  title: string;
  description: string;
  message: string;
  workspace: WorkspaceWithMembersType;
};

export type ChangeWorkspaceMemberRoleType = {
  workspaceId: string;
  data: {
    roleId: string;
    memberId: string;
  };
};

export type AllMembersInWorkspaceResponseType = {
  message: string;
  members: {
    _id: string;
    userId: {
      _id: string;
      name: string;
      email: string;
      profilePicture: string | null;
    };
    workspaceId: string;
    role: {
      _id: string;
      name: string; // This 'name' would be 'OWNER', 'ADMIN', 'MEMBER' from the RoleType object
    };
    joinedAt: string;
    createdAt: string;
  }[];
  roles: RoleType[]; // This refers to the existing RoleType object: { _id: string; name: string; }
};

export type AnalyticsResponseType = {
  message: string;
  analytics: {
    totalTasks: number;
    overdueTasks: number;
    completedTasks: number;
  };
};

export type ProjectsAnalyticsResponseType = {
  message: string;
  analytics: {
    NOT_STARTED: number;
    IN_PROGRESS: number;
    IN_REVIEW: number;
    DONE: number;
    NOT_SET: number;
    total: number;
  };
};

export type PaginationType = {
  totalCount: number;
  pageSize: number;
  pageNumber: number;
  totalPages: number;
  skip: number;
  limit: number;
};

export type RoleType = {
  _id: string;
  name: string;
};
// *********** MEMBER ****************

//******** */ PROJECT TYPES ****************
//****************************************** */
export type ProjectType = {
  _id: string;
  name: string;
  emoji: string;
  description: string;
  workspace: string;
  createdBy: {
    _id: string;
    name: string;
    profilePicture: string;
  };
  createdAt: string;
  updatedAt: string;
  objectives: string;
  methodology: string;
  budget: number;
  segmentationclient: string;
  startDate: string;
  dueDate: string;
  status: string;
  phase1: string;
  phase2: string;
  phase3: string;
  phase4: string;
  contractUrl?: string; // URL to the uploaded contract PDF
  files?: {
    fileUrl: string;
    originalName: string;
    uploadedAt: string;
    uploadedBy: {
      _id: string;
      name: string;
      profilePicture: string;
    };
  }[];
};

export type CreateProjectPayloadType = {
  workspaceId: string;
  data: {
    emoji: string;
    name: string;
    description: string;
    objectives: string;
    methodology: string;
    budget: number;
    segmentationclient: string;
    startDate: string;
    dueDate: string;
    status: string;
    phase1: string;
    phase2: string;
    phase3: string;
    phase4: string;
  };
};

export type ProjectResponseType = {
  message: "Project created successfully";
  project: ProjectType;
};

export type EditProjectPayloadType = {
  workspaceId: string;
  projectId: string;
  data: {
    emoji: string;
    name: string;
    description: string;
    objectives: string;
    methodology: string;
    budget: number;
    segmentationclient: string;
    startDate: string;
    dueDate: string;
    status: string;
    phase1: string;
    phase2: string;
    phase3: string;
    phase4: string;
  };
};

//ALL PROJECTS IN WORKSPACE TYPE
export type AllProjectPayloadType = {
  workspaceId: string;
  pageSize?: number;
  pageNumber?: number;
  searchQuery?: string;
  keyword?: string;
  skip?: boolean;
};

export type AllProjectResponseType = {
  message: string;
  projects: ProjectType[];
  pagination: PaginationType;
};

// SINGLE PROJECT IN WORKSPACE TYPE
export type ProjectByIdPayloadType = {
  workspaceId: string;
  projectId: string;
};

//********** */ TASK TYPES ************************
//************************************************* */

export type CreateTaskPayloadType = {
  workspaceId: string;
  projectId: string;
  data: {
    title: string;
    description: string;
    priority: TaskPriorityEnumType;
    status: TaskStatusEnumType;
    assignedTo: string;
    dueDate: string;
  };
};

export type EditTaskPayloadType = {
  workspaceId: string;
  projectId: string;
  data: {
    title: string;
    description?: string; // Optional field
    priority: TaskPriorityEnumType; // Use the appropriate type for priority
    status: TaskStatusEnumType; // Use the appropriate type for status
    assignedTo: string;
    dueDate: string; // ISO string format
  };
};

export type TaskType = {
  projectId: string | undefined;
  _id: string;
  title: string;
  description?: string;
  project?: ProjectType; // ✅ Now includes all ProjectType properties
  task?: TaskType;
  priority: TaskPriorityEnumType;
  status: TaskStatusEnumType;
  assignedTo: {
    _id: string;
    name: string;
    profilePicture: string | null;
  } | null;
  createdBy?: string;
  startDate: string;
  dueDate: string;
  taskCode: string;
  delayRisk?: {
    probability: number;
    label: "LOW" | "MEDIUM" | "HIGH";
    reasons: string[];
  } | null;
  createdAt?: string;
  updatedAt?: string;
};

export type AllTaskPayloadType = {
  workspaceId: string;
  projectId?: string | null;
  keyword?: string | null;
  priority?: TaskPriorityEnumType | null;
  status?: TaskStatusEnumType | null;
  assignedTo?: string | null;
  startDate?: string | null;
  dueDate?: string | null;
  pageNumber?: number | null;
  pageSize?: number | null;
};

export type AllTaskResponseType = {
  message: string;
  tasks: TaskType[];
  pagination: PaginationType;
};

// Add these types for reset password
export type ResetPasswordRequestType = {
  email: string;
  newPassword: string;
  confirmPassword: string;
};

export type ResetPasswordResponseType = {
  message: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  user: any;
};

// --- OwnerApp Types ---
export type OwnerAppWorkspaceType = {
  _id: string;
  name: string;
  description?: string;
  owner?: { name: string; email: string; profilePicture?: string };
};

export type OwnerAppProjectType = {
  _id: string;
  name: string;
  workspace?: { name: string };
  createdBy?: { name: string; email: string; profilePicture?: string };
};

export type OwnerAppUserWithRolesType = {
  _id: string;
  name: string;
  email: string;
  profilePicture?: string;
  workspaceRoles: {
    workspaceId: string;
    workspaceName: string;
    role: string;
  }[];
};
