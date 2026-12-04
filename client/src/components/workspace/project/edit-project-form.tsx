import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "../../ui/textarea";
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import useWorkspaceId from "@/hooks/use-workspace-id";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { editProjectMutationFn, getProjectByIdQueryFn } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { CalendarIcon, Loader } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { ProjectStatusEnum } from "@/constant";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProjectType } from "@/types/api.type";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";

export default function EditProjectForm({
  onClose,
  project: projectProp,
}: {
  onClose: () => void;
  project?: ProjectType;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const workspaceId = useWorkspaceId();
  const { projectId: routeProjectId } = useParams<{ projectId: string }>();

  // Use the project ID from either the prop or the route
  const projectId = projectProp?._id || routeProjectId;

  // Fetch existing project data only if we don't have a project prop
  const { data: projectData, isLoading: isLoadingProject } = useQuery({
    queryKey: ["project", workspaceId, projectId],
    queryFn: () =>
      getProjectByIdQueryFn({
        workspaceId: workspaceId || "",
        projectId: projectId!,
      }),
    enabled: !!workspaceId && !!projectId && !projectProp,
  });

  const { mutate, isPending } = useMutation({
    mutationFn: editProjectMutationFn,
  });

  const formSchema = z.object({
    name: z.string().trim().min(1, {
      message: "Name is required",
    }),
    description: z.string().trim(),
    segmentationclient: z.string().trim(),
    objectives: z.string().trim(),
    methodology: z.string().trim(),
    budget: z.coerce.number().min(0, {
      message: "Budget must be a positive number",
    }),
    startDate: z.date({
      required_error: "Start date is required",
    }),
    dueDate: z.date({
      required_error: "Due date is required",
    }),
    status: z.enum(
      Object.values(ProjectStatusEnum) as [keyof typeof ProjectStatusEnum],
      {
        required_error: "Status is required",
      }
    ),
    phase1: z.string().trim(),
    phase2: z.string().trim(),
    phase3: z.string().trim(),
    phase4: z.string().trim(),
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      segmentationclient: "",
      objectives: "",
      methodology: "",
      budget: 0,
      startDate: new Date(),
      dueDate: new Date(),
      status: "NOT_SET",
      phase1: "",
      phase2: "",
      phase3: "",
      phase4: "",
    },
  });

  // Update form when project data is loaded or when projectProp changes
  useEffect(() => {
    // If project prop is provided, use it directly
    if (projectProp) {
      form.reset({
        name: projectProp.name || "",
        description: projectProp.description || "",
        segmentationclient: projectProp.segmentationclient || "",
        objectives: projectProp.objectives || "",
        methodology: projectProp.methodology || "",
        budget: projectProp.budget || 0,
        startDate: projectProp.startDate
          ? new Date(projectProp.startDate)
          : new Date(),
        dueDate: projectProp.dueDate
          ? new Date(projectProp.dueDate)
          : new Date(),
        status: (projectProp.status ||
          "NOT_SET") as keyof typeof ProjectStatusEnum,
        phase1: projectProp.phase1 || "",
        phase2: projectProp.phase2 || "",
        phase3: projectProp.phase3 || "",
        phase4: projectProp.phase4 || "",
      });
    }
    // Otherwise use the fetched data
    else if (projectData && projectData.project) {
      const project = projectData.project;

      // Set form values
      form.reset({
        name: project.name || "",
        description: project.description || "",
        segmentationclient: project.segmentationclient || "",
        objectives: project.objectives || "",
        methodology: project.methodology || "",
        budget: project.budget || 0,
        startDate: project.startDate ? new Date(project.startDate) : new Date(),
        dueDate: project.dueDate ? new Date(project.dueDate) : new Date(),
        status: (project.status || "NOT_SET") as keyof typeof ProjectStatusEnum,
        phase1: project.phase1 || "",
        phase2: project.phase2 || "",
        phase3: project.phase3 || "",
        phase4: project.phase4 || "",
      });
    }
  }, [projectData, form, projectProp]);

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    if (isPending || !projectId || !workspaceId) return;

    const payload = {
      workspaceId,
      projectId,
      data: {
        emoji: projectProp?.emoji || "📊", // Keep existing emoji
        ...values,
        dueDate: values.dueDate.toISOString(),
        startDate: values.startDate.toISOString(),
      },
    };

    mutate(payload, {
      onSuccess: (data) => {
        const project = data.project;

        // Invalidate queries to refresh data
        queryClient.invalidateQueries({
          queryKey: ["allprojects", workspaceId],
        });
        queryClient.invalidateQueries({
          queryKey: ["project", workspaceId, projectId],
        });

        toast({
          title: "Success",
          description: "Project updated successfully",
          variant: "success",
        });

        navigate(`/workspace/${workspaceId}/project/${project._id}`);
        setTimeout(() => onClose(), 500);
      },
      onError: (error) => {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  };

  return (
    <div className="w-full h-auto max-w-full">
      <div className="h-full">
        <div className="mb-5 pb-2 border-b">
          <h1
            className="text-xl tracking-[-0.16px] dark:text-[#fcfdffef] font-semibold mb-1
           text-center sm:text-left">
            Update Project
          </h1>
          <p className="text-muted-foreground text-sm leading-tight">
            Update the project details to refine task management
          </p>
        </div>

        {isLoadingProject ? (
          <div className="flex justify-center items-center py-10">
            <Loader className="h-8 w-8 animate-spin" />
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <div className="mb-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="dark:text-[#f1f7feb5] text-sm">
                        Project title
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Website Redesign"
                          className="!h-[48px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="mb-4">
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="dark:text-[#f1f7feb5] text-sm">
                        Project Description
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          rows={3}
                          placeholder="Projects Description"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="mb-4">
                <FormField
                  control={form.control}
                  name="objectives"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="dark:text-[#f1f7feb5] text-sm">
                        Project Objectives
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder="Projects Objectives"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="mb-4">
                <FormField
                  control={form.control}
                  name="methodology"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="dark:text-[#f1f7feb5] text-sm">
                        Project Methodology
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder="SCRUM Methodology"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="mb-4">
                <FormField
                  control={form.control}
                  name="budget"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="dark:text-[#f1f7feb5] text-sm">
                        Project Budget
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Enter project budget"
                          {...field}
                          onChange={(e) =>
                            field.onChange(Number(e.target.value))
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="mb-4">
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel className="dark:text-[#f1f7feb5] text-sm">
                        Start Date
                      </FormLabel>
                      <Dialog>
                        <DialogTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "!h-[48px] pl-3 text-left font-normal w-full",
                                !field.value && "text-muted-foreground"
                              )}>
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px] z-[100]">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) =>
                              date <
                                new Date(new Date().setHours(0, 0, 0, 0)) ||
                              date > new Date("2100-12-31")
                            }
                            initialFocus
                          />
                        </DialogContent>
                      </Dialog>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="mb-4">
                <FormField
                  control={form.control}
                  name="dueDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel className="dark:text-[#f1f7feb5] text-sm">
                        Due Date
                      </FormLabel>
                      <Dialog>
                        <DialogTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "!h-[48px] pl-3 text-left font-normal w-full",
                                !field.value && "text-muted-foreground"
                              )}>
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px] z-[100]">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) =>
                              date < new Date(form.getValues("startDate")) ||
                              date > new Date("2100-12-31")
                            }
                            initialFocus
                          />
                        </DialogContent>
                      </Dialog>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <br></br>

              <div className="mb-4">
                <FormField
                  control={form.control}
                  name="segmentationclient"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="dark:text-[#f1f7feb5] text-sm">
                        Segmentation Client
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder="Segmentation and Target Client"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="mb-4">
                <FormField
                  control={form.control}
                  name="phase1"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="dark:text-[#f1f7feb5] text-sm">
                        Phase 1
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder="Phase 1 description"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="mb-4">
                <FormField
                  control={form.control}
                  name="phase2"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="dark:text-[#f1f7feb5] text-sm">
                        Phase 2
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder="Phase 2 description"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="mb-4">
                <FormField
                  control={form.control}
                  name="phase3"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="dark:text-[#f1f7feb5] text-sm">
                        Phase 3
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder="Phase 3 description"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="mb-4">
                <FormField
                  control={form.control}
                  name="phase4"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="dark:text-[#f1f7feb5] text-sm">
                        Phase 4
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder="Phase 4 description"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="mb-4">
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="dark:text-[#f1f7feb5] text-sm">
                        Project Status
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value={ProjectStatusEnum.NOT_SET}>
                            Not Set
                          </SelectItem>
                          <SelectItem value={ProjectStatusEnum.NOT_STARTED}>
                            Not Started
                          </SelectItem>
                          <SelectItem value={ProjectStatusEnum.IN_PROGRESS}>
                            In Progress
                          </SelectItem>
                          <SelectItem value={ProjectStatusEnum.IN_REVIEW}>
                            In Review
                          </SelectItem>
                          <SelectItem value={ProjectStatusEnum.DONE}>
                            Done
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <Button
                disabled={isPending}
                className="flex place-self-end h-[40px] text-white font-semibold"
                type="submit">
                {isPending && <Loader className="animate-spin mr-2" />}
                Update
              </Button>
            </form>
          </Form>
        )}
      </div>
    </div>
  );
}
