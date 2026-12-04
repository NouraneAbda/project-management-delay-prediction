// Writes the fields the delay model needs to ml/data/tasks.json.
// No titles or descriptions are exported, and user ids are hashed.
import "dotenv/config";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { config } from "../config/app.config";
import { toHistoryTask } from "../ml/features";
import TaskModel from "../models/task.model";

const run = async () => {
  await mongoose.connect(config.MONGO_URI);
  const tasks = (await TaskModel.find().lean()).map(toHistoryTask).map((t) => ({
    ...t,
    assignee: t.assignee
      ? crypto.createHash("sha256").update(t.assignee).digest("hex").slice(0, 12)
      : null,
  }));
  const file = path.resolve(__dirname, "../../../ml/data/tasks.json");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(tasks, null, 2));
  console.log(`Exported ${tasks.length} tasks to ${file}`);
  await mongoose.disconnect();
};

run().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
