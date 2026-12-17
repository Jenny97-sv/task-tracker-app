import type {
    AddTaskResult,
    Priority,
    RenameTaskResult,
    Status,
    Task,
    UpdateTaskResult,
} from "../models/task.js";

export interface TaskChanges {
    title: string;
    description: string;
    priority: Priority;
    estimatedMinutes: number;
    spentMinutes: number;
}

function isSameTitle(a: string, b: string): boolean {
    return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function getNextId(tasks: Task[]): number {
    return tasks.length === 0 ? 1 : Math.max(...tasks.map((task) => task.id)) + 1;
}

// Minutes are always a whole number of zero or more
export function normalizeMinutes(value: number): number {
    if (!Number.isFinite(value) || value <= 0) {
        return 0;
    }
    return Math.min(Math.round(value), 999_999);
}

export function getRemainingMinutes(task: Task): number {
    return Math.max(0, task.estimatedMinutes - task.spentMinutes);
}

// Only meaningful when there is an estimate
export function getExceededMinutes(task: Task): number {
    return task.estimatedMinutes > 0 ? Math.max(0, task.spentMinutes - task.estimatedMinutes) : 0;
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

    const task: Task = {
        id: getNextId(tasks),
        title: cleanTitle,
        status: "todo",
        priority: "medium",
        description: "",
        estimatedMinutes: 0,
        spentMinutes: 0,
    };
    tasks.push(task);
    return { status: "added", task };
}

export function updateTask(tasks: Task[], id: number, changes: TaskChanges): UpdateTaskResult {
    const task = tasks.find((t) => t.id === id);
    if (!task) {
        return "not-found";
    }

    const cleanTitle = changes.title.trim();
    if (cleanTitle.length === 0) {
        return "empty";
    }
    if (tasks.some((t) => t.id !== id && isSameTitle(t.title, cleanTitle))) {
        return "duplicate";
    }

    task.title = cleanTitle;
    task.description = changes.description.trim();
    task.priority = changes.priority;
    task.estimatedMinutes = normalizeMinutes(changes.estimatedMinutes);
    task.spentMinutes = normalizeMinutes(changes.spentMinutes);
    return "updated";
}

// No longer used by the page, since editing now goes through updateTask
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

export function isFinished(task: Task): boolean {
    return task.status === "done" || task.status === "scrapped";
}

// Returns a new array for display. The stored order is never changed.
// Sorting is stable, so tasks keep their relative order within each group.
export function sortForDisplay(tasks: Task[], finishedLast: boolean): Task[] {
    if (!finishedLast) {
        return [...tasks];
    }
    return tasks.toSorted((a, b) => Number(isFinished(a)) - Number(isFinished(b)));
}