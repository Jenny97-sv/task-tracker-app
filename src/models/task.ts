export const STATUSES = ["todo", "doing", "done", "scrapped"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
    todo: "To do",
    doing: "In progress",
    done: "Done",
    scrapped: "Scrapped",
};

export function isStatus(value: unknown): value is Status {
    return typeof value === "string" && (STATUSES as readonly string[]).includes(value);
}

export const PRIORITIES = ["low", "medium", "high"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const PRIORITY_LABELS: Record<Priority, string> = {
    low: "Low",
    medium: "Medium",
    high: "High",
};

export function isPriority(value: unknown): value is Priority {
    return typeof value === "string" && (PRIORITIES as readonly string[]).includes(value);
}

export interface Task {
    readonly id: number;
    title: string;
    status: Status;
    priority: Priority;
    description: string;
    estimatedMinutes: number;
    spentMinutes: number;
}

export type AddTaskResult =
    | { status: "added"; task: Task }
    | { status: "duplicate" }
    | { status: "empty" };

export type RenameTaskResult = "renamed" | "empty" | "duplicate" | "not-found";
export type UpdateTaskResult = "updated" | "empty" | "duplicate" | "not-found";

export const LIST_VIEWS = ["list", "board"] as const;
export type ListView = (typeof LIST_VIEWS)[number];

export const VIEW_LABELS: Record<ListView, string> = {
    list: "List",
    board: "Board",
};

export function isListView(value: unknown): value is ListView {
    return typeof value === "string" && (LIST_VIEWS as readonly string[]).includes(value);
}

export interface TaskList {
    readonly id: number;
    name: string;
    tasks: Task[];
    view: ListView;
}

export type CreateListResult =
    | { status: "created"; list: TaskList }
    | { status: "duplicate" }
    | { status: "empty" };

export type RenameListResult = "renamed" | "empty" | "duplicate" | "not-found";