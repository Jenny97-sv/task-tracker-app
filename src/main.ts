import type {Task} from "./models/task.js";
import {
    addTask,
    copyTasks,
    findTaskByTitle,
    removeTaskByTitle
} from "./services/taskService.js";
import { formatAddResult, printTasks } from "./ui/taskPrinter.js";

const tasks: Task[] = [];

const initialTitles = [
    "Learn TypeScript",
    "Practice CSS",
    "Learn Git",
    "Update portfolio",
    "Read documentation"
];
for (const title of initialTitles) {
    addTask(tasks, title);
}

// Add tasks
for (const title of ["Learn React", "Learn Git", "   "]) {
    console.log(formatAddResult(addTask(tasks, title)));
}
console.log();

// Remove tasks
for (const title of ["Practice CSS", "Learn Python"]) {
    const removed = removeTaskByTitle(tasks, title);
    console.log(removed ? `Task removed: ${removed.title}` : `Task not found!`);
}
console.log();

// Search tasks
for (const title of ["Learn Git", "Learn Python"]) {
    const found = findTaskByTitle(tasks, title);
    console.log(`Search: ${title}`);
    console.log(`Result: ${found ? "Task found!" : "Task not found!"}`);
}
console.log();

printTasks(tasks);

const backupTasks = copyTasks(tasks);
addTask(backupTasks, "Learn Python");
console.log("\nOriginal tasks:");
console.log(tasks.map((task) => task.title));
console.log("\nBackup tasks:");
console.log(backupTasks.map((task) => task.title));