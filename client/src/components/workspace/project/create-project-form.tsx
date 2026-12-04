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
import { Textarea } from "@/components/ui/textarea";
import EmojiPickerComponent from "@/components/emoji-picker";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import useWorkspaceId from "@/hooks/use-workspace-id";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createProjectMutationFn,
  getProjectsInWorkspaceQueryFn,
} from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { CalendarIcon, Loader } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { ProjectStatusEnum, Permissions } from "@/constant";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { useAuthContext } from "@/context/auth-provider";

const formSchema = z.object({
  name: z.string().trim().min(1, {
    message: "Project title is required",
  }),
  description: z.string().trim(),
  dueDate: z.date({
    required_error: "A date of birth is required.",
  }),
  segmentationclient: z.string().trim().min(1, {
    message: "Project Segmentation Client is required",
  }),
  startDate: z.date({
    required_error: "A date of birth is required.",
  }),
  objectives: z.string().trim().min(1, {
    message: "Project Objectives Client is required",
  }),
  methodology: z.string().trim().min(1, {
    message: "Project Methodology is required",
  }),
  budget: z.coerce.number().min(0, {
    message: "Project Budget must be a positive number",
  }),
  status: z.string().default("NOT_SET"),
  phase1: z.string().trim().min(1, {
    message: "Phase 1 is required",
  }),
  phase2: z.string().trim().min(1, {
    message: "Phase 2 is required",
  }),
  phase3: z.string().trim().min(1, {
    message: "Phase 3 is required",
  }),
  phase4: z.string().trim().min(1, {
    message: "Phase 4 is required",
  }),
});

export default function CreateProjectForm({
  onClose,
}: {
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const workspaceId = useWorkspaceId();
  const { hasPermission } = useAuthContext();
  const [emoji, setEmoji] = useState("📊");
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      segmentationclient: "",
      objectives: "",
      methodology: "",
      budget: 0,
      status: "NOT_SET",
      phase1: "",
      phase2: "",
      phase3: "",
      phase4: "",
    },
  });

  // Get existing projects to check if workspace already has a project
  const { data: projectsData } = useQuery({
    queryKey: ["allprojects", workspaceId],
    queryFn: () =>
      getProjectsInWorkspaceQueryFn({
        workspaceId: workspaceId || "",
        pageSize: 1,
        pageNumber: 1,
      }),
    enabled: !!workspaceId,
  });

  const { mutate, isPending } = useMutation({
    mutationFn: createProjectMutationFn,
  });

  // Check if user has permission to create projects
  const canCreateProject = hasPermission(Permissions.CREATE_PROJECT);

  // Check if workspace already has a project
  const hasExistingProject =
    projectsData?.projects && projectsData.projects.length > 0;

  // Show error and close form if restrictions are not met
  useEffect(() => {
    if (!canCreateProject) {
      toast({
        title: "Error",
        description: "You don't have permission to create projects",
        variant: "destructive",
      });
      onClose();
      return;
    }

    if (hasExistingProject) {
      toast({
        title: "Error",
        description: "Only one project per workspace is allowed",
        variant: "destructive",
      });
      onClose();
      return;
    }
  }, [canCreateProject, hasExistingProject, onClose]);

  // If restrictions are not met, don't render the form
  if (!canCreateProject || hasExistingProject) {
    return null;
  }

  const handleEmojiSelection = (selectedEmoji: string) => {
    setEmoji(selectedEmoji);
    setIsEmojiPickerOpen(false);
  };

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    if (isPending) return;
    if (!workspaceId) {
      toast({
        title: "Error",
        description: "Workspace ID is required",
        variant: "destructive",
      });
      return;
    }

    const payload = {
      workspaceId,
      data: {
        emoji,
        ...values,
        dueDate: values.dueDate.toISOString(),
        startDate: values.startDate.toISOString(),
      },
    };

    mutate(payload, {
      onSuccess: (data) => {
        const project = data.project;
        queryClient.invalidateQueries({
          queryKey: ["allprojects", workspaceId],
        });

        toast({
          title: "Success",
          description: "Project created successfully",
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
          <h1 className="text-xl tracking-[-0.16px] dark:text-[#fcfdffef] font-semibold mb-1 text-center sm:text-left">
            Create Project
          </h1>
          <p className="text-muted-foreground text-sm leading-tight">
            Organize and manage tasks, resources, and team collaboration
          </p>
        </div>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-[#f1f7feb5]">
                Select Emoji
              </label>
              <div className="relative">
                <Dialog
                  open={isEmojiPickerOpen}
                  onOpenChange={setIsEmojiPickerOpen}>
                  <DialogTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="font-normal size-[60px] !p-2 !shadow-none mt-2 items-center rounded-full hover:bg-accent">
                      <span className="text-4xl">{emoji}</span>
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px] z-[100]">
                    <div className="w-full h-[400px]">
                      <EmojiPickerComponent
                        onSelectEmoji={handleEmojiSelection}
                      />
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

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
                        onChange={(e) => field.onChange(Number(e.target.value))}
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
                            date < new Date(new Date().setHours(0, 0, 0, 0)) ||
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
              disabled={isPending || !canCreateProject || hasExistingProject}
              className="flex place-self-end h-[40px] text-white font-semibold"
              type="submit">
              {isPending && <Loader className="animate-spin mr-2" />}
              Create
            </Button>
          </form>
        </Form>
      </div>
    </div>
  );
}
