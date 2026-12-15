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

export interface Task {
    readonly id: number;
    title: string;
    status: Status;
}

export type AddTaskResult =
    | { status: "added"; task: Task }
    | { status: "duplicate" }
    | { status: "empty" };

export type RenameTaskResult = "renamed" | "empty" | "duplicate" | "not-found";

export interface TaskList {
    readonly id: number;
    name: string;
    tasks: Task[];
}

export type CreateListResult = 
| {status: "created"; list: TaskList}
| {status: "duplicate"}
| {status: "empty"};

export type RenameListResult = "renamed" | "empty" | "duplicate" | "not-found";