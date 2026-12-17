import type { CreateListResult, RenameListResult, TaskList } from "../models/task.js"

export interface Progress {
    done: number;
    total: number;
}

function isSameName(a: string, b: string):boolean {
    return a.trim().toLowerCase() == b.trim().toLowerCase();
}

function getNextId(lists: TaskList[]):number {
    return lists.length === 0 ? 1 : Math.max(...lists.map((list) => list.id)) + 1;
}

export function findList(lists: TaskList[], id: number): TaskList | undefined {
    return lists.find((list) => list.id === id);
}

export function createList(lists: TaskList[], name: string): CreateListResult {
    const cleanName = name.trim();

    if (cleanName.length === 0) {
        return {status: "empty"};
    }
    if (lists.some((list) => isSameName(list.name, cleanName))) {
        return {status: "duplicate"};
    }

    const list: TaskList = { id: getNextId(lists), name: cleanName, tasks: [], view: "list"};
    lists.push(list);
    return {status: "created", list};
}

export function renameList(lists: TaskList[], id: number, newName: string): RenameListResult {
    const list = findList(lists, id);
    if (!list) {
        return "not-found";
    }

    const cleanName = newName.trim();
    if (cleanName.length === 0) {
        return "empty";
    }
    if (lists.some((other) => other.id !== id && isSameName(other.name, cleanName))) {
        return "duplicate";
    }

    list.name = cleanName;
    return "renamed";
}

export function deleteList(lists: TaskList[], id:number): boolean {
    const index = lists.findIndex((list) => list.id === id);
    if (index === -1) {
        return false;
    }
    lists.splice(index, 1);
    return true;
}

export function getProgress(list: TaskList): Progress {
    const counted = list.tasks.filter((task) => task.status !== "scrapped");
    return {
        done: counted.filter((task) => task.status === "done").length,
        total: counted.length,
    };
}