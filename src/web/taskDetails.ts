import { PRIORITY_LABELS, STATUS_LABELS } from "../models/task.js";
import type {Task} from "../models/task.js";
import {getExceededMinutes, getRemainingMinutes } from "../services/taskService.js";

export type DetailsVariant = "row" | "card";

function createBadge(className: string, text: string): HTMLSpanElement {
    const badge = document.createElement("span");
    badge.className = `badge ${className}`;
    badge.textContent = text;
    return badge;
}

function createTimeLine(task: Task): HTMLDivElement | undefined {
    if (task.estimatedMinutes === 0 && task.spentMinutes === 0) {
        return undefined;
    }

    const line = document.createElement("div");
    line.className = "task-time";

    const parts = [
        task.estimatedMinutes > 0 ? `Estimated: ${task.estimatedMinutes} min` : "Estimated: not set",
        `Spent: ${task.spentMinutes} min`,
    ];

    if (task.estimatedMinutes > 0) {
        parts.push(`Remaining: ${getRemainingMinutes(task)} min`);
    }

    for (const text of parts) {
        const span = document.createElement("span");
        span.textContent = text;
        line.append(span);
    }

    const exceeded = getExceededMinutes(task);
    if (exceeded > 0) {
        const span = document.createElement("span");
        span.className = "time-exceeded";
        span.textContent = `⚠ Exceeded: ${exceeded} min`;
        line.append(span);
    }

    return line;
}

export function buildTaskDetails(task: Task, variant: DetailsVariant): HTMLDivElement {
    const details = document.createElement("div");
    details.className = "task-details";

    if (task.description.length > 0) {
        const description = document.createElement("p");
        description.className = "task-description";
        description.textContent = task.description;
        details.append(description);
    } else if (variant === "card") {
        const description = document.createElement("p");
        description.className = "task-description empty";
        description.textContent = "No description provided";
        details.append(description);
    }

    const badges = document.createElement("div");
    badges.className = "task-badges";
    badges.append(
        createBadge(`badge-priority-${task.priority}`, `${PRIORITY_LABELS[task.priority]} priority`),
    );
    if (variant === "card") {
        badges.append(createBadge(`badge-status-${task.status}`, STATUS_LABELS[task.status]));
    }
    details.append(badges);

    const time = createTimeLine(task);
    if (time) {
        details.append(time);
    }

    return details;
}