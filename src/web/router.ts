import { findList } from "../services/taskListService.js";
import { lists } from "./state.js";

export type Route =
    | { page: "home" }
    | { page: "workspace" }
    | { page: "settings" }
    | { page: "list"; id: number };

export function parseRoute(): Route {
    const hash = window.location.hash;

    if (hash === "#settings") {
        return { page: "settings" };
    }
    if (hash === "#workspace") {
        return { page: "workspace" };
    }

    const match = /^#list-(\d+)$/.exec(hash);
    if (match) {
        const id = Number(match[1]);
        if (findList(lists, id)) {
            return { page: "list", id };
        }
    }

    return { page: "home" };
}

export function navigateToList(id: number): void {
    window.location.hash = `list-${id}`;
}

export function navigateHome(): void {
    window.location.hash = "lists";
}