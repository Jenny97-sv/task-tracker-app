import { STATUS_LABELS } from "../models/task.js";
import type {
    AddTaskResult,
    CreateListResult,
    RenameListResult,
    RenameTaskResult,
    Task,
    UpdateTaskResult,
} from "../models/task.js";

const WIDTH = 32;
const DOUBLE_LINE = "=".repeat(WIDTH);
const SINGLE_LINE = "-".repeat(WIDTH);

export function printTasks(tasks: Task[]): void {
    console.log(DOUBLE_LINE);
    console.log("          TASK TRACKER");
    console.log(`${DOUBLE_LINE}\n`);

    if (tasks.length === 0) {
        console.log("No tasks available.");
    } else {
        tasks.forEach((task, index) => {
            console.log(`${index + 1}. ${task.title} [${STATUS_LABELS[task.status]}]`);
        });
    }

    console.log(`\n${SINGLE_LINE}`);
    console.log(`Total tasks: ${tasks.length}`);
    console.log(DOUBLE_LINE);
}

export function formatAddResult(result: AddTaskResult): string {
    switch (result.status) {
        case "added":
            return `Task added: ${result.task.title}`;
        case "duplicate":
            return "Task already exists!";
        case "empty":
            return "Task title cannot be empty!";
    }
}

export function formatRenameResult(result: RenameTaskResult): string {
    switch (result) {
        case "renamed":
            return "Task renamed.";
        case "empty":
            return "Task title cannot be empty!";
        case "duplicate":
            return "Another task already has that title!";
        case "not-found":
            return "Task not found!";
    }
}

export function formatCreateListResult(result: CreateListResult): string {
    switch(result.status) {
        case "created":
            return `List created: ${result.list.name}`;
        case "duplicate":
            return `A list with that name already exists!`;
        case "empty":
            return `List name cannot be empty!`;
    }
}

export function formatRenameListResult(result: RenameListResult): string {
    switch (result) {
        case "renamed":
            return "List renamed.";
        case "empty":
            return "List name cannot be empty!";
        case "duplicate":
            return "Another list already has that name!";
        case "not-found":
            return "List not found!";
    }
}

export function formatUpdateResult(result: UpdateTaskResult): string {
    switch (result) {
        case "updated":
            return "Task updated.";
        case "empty":
            return "Task title cannot be empty!";
        case "duplicate":
            return "Another task already has that title!";
        case "not-found":
            return "Task not found!";
    }
}