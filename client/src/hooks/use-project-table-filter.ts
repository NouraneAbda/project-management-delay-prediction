import {
  ProjectPriorityEnum,
  ProjectPriorityEnumType,
  ProjectStatusEnum,
  ProjectStatusEnumType,
} from "@/constant";
import { parseAsString, parseAsStringEnum, useQueryStates } from "nuqs";

const useProjectTableFilter = () => {
  return useQueryStates({
    status: parseAsStringEnum<ProjectStatusEnumType>(
      Object.values(ProjectStatusEnum)
    ),
    priority: parseAsStringEnum<ProjectPriorityEnumType>(
      Object.values(ProjectPriorityEnum)
    ),
    keyword: parseAsString,
    projectId: parseAsString,
    assigneeId: parseAsString,
  });
};

export default useProjectTableFilter;
