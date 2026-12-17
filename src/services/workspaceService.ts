import { PRIORITIES, STATUSES } from "../models/task.js";
import type { Priority, Status, Task, TaskList } from "../models/task.js";
import { getRemainingMinutes } from "./taskService.js";

// Task ids only count within one list, so a task is always paired with its list
export interface WorkspaceItem {
    list: TaskList;
    task: Task;
}

export const SORT_KEYS = ["default", "title", "priority", "status", "remaining"] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export const SORT_LABELS: Record<SortKey, string> = {
    default: "Default",
    title: "Title (A–Z)",
    priority: "Priority (high first)",
    status: "Status",
    remaining: "Most time remaining",
};

export function isSortKey(value: unknown): value is SortKey {
    return typeof value === "string" && (SORT_KEYS as readonly string[]).includes(value);
}

export interface WorkspaceFilters {
    search: string;
    listId: number | "all";
    status: Status | "all";
    priority: Priority | "all";
    sort: SortKey;
}

export function createDefaultFilters(): WorkspaceFilters {
    return { search: "", listId: "all", status: "all", priority: "all", sort: "default" };
}

export interface WorkspaceStats {
    total: number;
    todo: number;
    doing: number;
    done: number;
    scrapped: number;
    completionPercent: number;
}

export function collectItems(lists: TaskList[]): WorkspaceItem[] {
    return lists.flatMap((list) => list.tasks.map((task) => ({ list, task })));
}

export function getStats(items: WorkspaceItem[]): WorkspaceStats {
    const count = (status: Status): number =>
        items.filter((item) => item.task.status === status).length;

    const total = items.length;
    const done = count("done");
    const scrapped = count("scrapped");
    const counted = total - scrapped; // scrapped tasks don't count towards progress

    return {
        total,
        todo: count("todo"),
        doing: count("doing"),
        done,
        scrapped,
        completionPercent: counted === 0 ? 0 : Math.round((done / counted) * 100),
    };
}

function sortItems(items: WorkspaceItem[], sort: SortKey): WorkspaceItem[] {
    switch (sort) {
        case "title":
            return items.toSorted((a, b) =>
                a.task.title.localeCompare(b.task.title, undefined, { sensitivity: "base" }),
            );
        case "priority":
            return items.toSorted(
                (a, b) => PRIORITIES.indexOf(b.task.priority) - PRIORITIES.indexOf(a.task.priority),
            );
        case "status":
            return items.toSorted(
                (a, b) => STATUSES.indexOf(a.task.status) - STATUSES.indexOf(b.task.status),
            );
        case "remaining":
            return items.toSorted(
                (a, b) => getRemainingMinutes(b.task) - getRemainingMinutes(a.task),
            );
        case "default":
            return [...items];
    }
}

export function filterAndSort(items: WorkspaceItem[], filters: WorkspaceFilters): WorkspaceItem[] {
    const search = filters.search.trim().toLowerCase();

    const matching = items.filter(
        ({ list, task }) =>
            (search === "" || task.title.toLowerCase().includes(search)) &&
            (filters.listId === "all" || list.id === filters.listId) &&
            (filters.status === "all" || task.status === filters.status) &&
            (filters.priority === "all" || task.priority === filters.priority),
    );

    return sortItems(matching, filters.sort);
}