import type { Task } from "./models/task.js";
import { addTask, copyTasks } from "./services/taskService.js";

const tasks: Task[] = [];
for (const title of ["Learn TypeScript", "Practice CSS", "Learn Git", "Update portfolio"]) {
    addTask(tasks, title);
}

// First three
console.log("First three:", tasks.slice(0, 3).map((task) => task.title));

// First and last
const firstTask = tasks.at(0);
const lastTask = tasks.at(-1);
if (firstTask && lastTask) {
    console.log(`First: ${firstTask.title}, Last: ${lastTask.title}`);
}

// Reverse order without changing the original
console.log("\nReversed:");
for (let i = tasks.length - 1; i >= 0; i--) {
    console.log(`${i + 1}. ${tasks[i]?.title}`);
}

// Skip empty titles
const withEmptyTitles = copyTasks(tasks);
withEmptyTitles[0]!.title = "";
console.log("\nSkipping empty titles:");
for (const [position, task] of withEmptyTitles.entries()) {
    if (task.title.length === 0) continue;
    console.log(`${position + 1}. ${task.title}`);
}