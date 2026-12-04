import TaskModel from "../models/task.model";
import { TaskPriorityEnum } from "../enums/task.enum";

type Sample = { text: string; label: string };

// Seed examples so the model works even in a workspace with few tasks.
const SEED_DATA: Sample[] = [
  { text: "urgent production bug crash server down", label: TaskPriorityEnum.HIGH },
  { text: "security vulnerability fix asap critical", label: TaskPriorityEnum.HIGH },
  { text: "client deadline tomorrow blocker release", label: TaskPriorityEnum.HIGH },
  { text: "payment failing login broken error outage", label: TaskPriorityEnum.HIGH },
  { text: "implement new feature api endpoint", label: TaskPriorityEnum.MEDIUM },
  { text: "review pull request and write tests", label: TaskPriorityEnum.MEDIUM },
  { text: "update dashboard design integrate service", label: TaskPriorityEnum.MEDIUM },
  { text: "refactor module improve performance", label: TaskPriorityEnum.MEDIUM },
  { text: "update documentation readme typo", label: TaskPriorityEnum.LOW },
  { text: "minor ui color change cleanup", label: TaskPriorityEnum.LOW },
  { text: "nice to have idea later research", label: TaskPriorityEnum.LOW },
  { text: "rename variable small cosmetic tweak", label: TaskPriorityEnum.LOW },
];

const tokenize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);

// Multinomial Naive Bayes with Laplace smoothing.
const trainAndPredict = (samples: Sample[], input: string) => {
  const labels = Object.values(TaskPriorityEnum) as string[];
  const vocab = new Set<string>();
  const docCount: Record<string, number> = {};
  const wordCount: Record<string, Record<string, number>> = {};
  const totalWords: Record<string, number> = {};

  labels.forEach((l) => {
    docCount[l] = 0;
    wordCount[l] = {};
    totalWords[l] = 0;
  });

  for (const { text, label } of samples) {
    if (!labels.includes(label)) continue;
    docCount[label]++;
    for (const word of tokenize(text)) {
      vocab.add(word);
      wordCount[label][word] = (wordCount[label][word] || 0) + 1;
      totalWords[label]++;
    }
  }

  const totalDocs = samples.length;
  const tokens = tokenize(input);
  const logScores: Record<string, number> = {};

  for (const label of labels) {
    let score = Math.log((docCount[label] + 1) / (totalDocs + labels.length));
    for (const word of tokens) {
      const count = wordCount[label][word] || 0;
      score += Math.log((count + 1) / (totalWords[label] + vocab.size));
    }
    logScores[label] = score;
  }

  // Softmax to turn log scores into probabilities.
  const max = Math.max(...Object.values(logScores));
  const exp = labels.map((l) => Math.exp(logScores[l] - max));
  const sum = exp.reduce((a, b) => a + b, 0);
  const probabilities = labels.map((label, i) => ({
    label,
    probability: Math.round((exp[i] / sum) * 1000) / 10,
  }));
  probabilities.sort((a, b) => b.probability - a.probability);

  return { prediction: probabilities[0].label, probabilities };
};

// Leave-one-out test on the workspace's own tasks, against always guessing the
// most common priority. Priorities accepted from a suggestion inflate the score.
export const evaluatePriorityModel = (tasks: Sample[]) => {
  const recent = tasks.slice(-200);
  if (recent.length < 30) return null;
  let correct = 0;
  let baseline = 0;
  recent.forEach((sample, i) => {
    const others = recent.filter((_, j) => j !== i);
    if (trainAndPredict([...SEED_DATA, ...others], sample.text).prediction === sample.label) {
      correct++;
    }
    const counts: Record<string, number> = {};
    others.forEach((o) => (counts[o.label] = (counts[o.label] || 0) + 1));
    const common = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    if (common === sample.label) baseline++;
  });
  return {
    accuracy: Math.round((correct / recent.length) * 1000) / 10,
    baselineAccuracy: Math.round((baseline / recent.length) * 1000) / 10,
    testedOn: recent.length,
  };
};

export const predictTaskPriorityService = async (
  workspaceId: string,
  title: string,
  description = ""
) => {
  const tasks = await TaskModel.find({ workspace: workspaceId })
    .select("title description priority")
    .lean();

  const own: Sample[] = tasks.map((t) => ({
    text: `${t.title} ${t.description || ""}`,
    label: t.priority,
  }));
  const samples: Sample[] = [...SEED_DATA, ...own];

  const result = trainAndPredict(samples, `${title} ${description}`);
  return {
    ...result,
    trainedOn: samples.length,
    evaluation: evaluatePriorityModel(own),
  };
};
