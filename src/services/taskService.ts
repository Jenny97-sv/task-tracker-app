import type { AddTaskResult, RenameTaskResult, Status, Task } from "../models/task.js";

function isSameTitle(a: string, b: string): boolean {
    return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function getNextId(tasks: Task[]): number {
    return tasks.length === 0 ? 1 : Math.max(...tasks.map((task) => task.id)) + 1;
}

export function findTaskByTitle(tasks: Task[], title: string): Task | undefined {
    return tasks.find((task) => isSameTitle(task.title, title));
}

export function addTask(tasks: Task[], title: string): AddTaskResult {
    const cleanTitle = title.trim();

    if (cleanTitle.length === 0) {
        return { status: "empty" };
    }
    if (findTaskByTitle(tasks, cleanTitle)) {
        return { status: "duplicate" };
    }

    const task: Task = { id: getNextId(tasks), title: cleanTitle, status: "todo" };
    tasks.push(task);
    return { status: "added", task };
}

export function renameTask(tasks: Task[], id: number, newTitle: string): RenameTaskResult {
    const task = tasks.find((t) => t.id === id);
    if (!task) {
        return "not-found";
    }

    const cleanTitle = newTitle.trim();
    if (cleanTitle.length === 0) {
        return "empty";
    }
    if (tasks.some((t) => t.id !== id && isSameTitle(t.title, cleanTitle))) {
        return "duplicate";
    }

    task.title = cleanTitle;
    return "renamed";
}

export function setTaskStatus(tasks: Task[], id: number, status: Status): Task | undefined {
    const task = tasks.find((t) => t.id === id);
    if (task) {
        task.status = status;
    }
    return task;
}

export function removeTaskByTitle(tasks: Task[], title: string): Task | undefined {
    const index = tasks.findIndex((task) => isSameTitle(task.title, title));
    if (index === -1) {
        return undefined;
    }
    return tasks.splice(index, 1)[0];
}

export function removeTaskById(tasks: Task[], id: number): boolean {
    const index = tasks.findIndex((t) => t.id === id);
    if (index === -1) {
        return false;
    }
    tasks.splice(index, 1);
    return true;
}

export function copyTasks(tasks: Task[]): Task[] {
    return tasks.map((task) => ({ ...task }));
}