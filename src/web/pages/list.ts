import { isStatus, STATUS_LABELS, STATUSES } from "../../models/task.js";
import type { Task, TaskList } from "../../models/task.js";
import { findList, renameList } from "../../services/taskListService.js";
import {
    addTask,
    removeTaskById,
    renameTask,
    setTaskStatus,
} from "../../services/taskService.js";
import {
    formatAddResult,
    formatRenameListResult,
    formatRenameResult,
} from "../../ui/taskPrinter.js";
import { celebrate } from "../celebration.js";
import { createIconButton, getElement } from "../dom.js";
import { navigateHome } from "../router.js";
import { lists, saveLists } from "../state.js";

const backButton = getElement<HTMLButtonElement>("back-button");
const listHeader = getElement<HTMLDivElement>("list-header");
const form = getElement<HTMLFormElement>("add-form");
const input = getElement<HTMLInputElement>("task-input");
const message = getElement<HTMLParagraphElement>("message");
const taskListElement = getElement<HTMLUListElement>("task-list");
const summary = getElement<HTMLParagraphElement>("summary");

let currentListId: number | undefined;
let editingTaskId: number | undefined;
let renamingTitle = false;

function getCurrentList(): TaskList | undefined {
    return currentListId === undefined ? undefined : findList(lists, currentListId);
}

export function enterList(id: number): void {
    currentListId = id;
    editingTaskId = undefined;
    renamingTitle = false;
    message.textContent = "";
    render();
}

function update(): void {
    saveLists();
    render();
}

// ---------- Renaming the list ----------

function startTitleEdit(): void {
    renamingTitle = true;
    message.textContent = "";
    render();
}

function cancelTitleEdit(): void {
    renamingTitle = false;
    message.textContent = "";
    render();
}

function saveTitle(taskList: TaskList, newName: string): void {
    const result = renameList(lists, taskList.id, newName);
    if (result === "renamed") {
        renamingTitle = false;
        message.textContent = "";
        update();
    } else {
        message.textContent = formatRenameListResult(result); // stay in edit mode
    }
}

// ---------- Editing tasks ----------

function startEdit(id: number): void {
    editingTaskId = id;
    message.textContent = "";
    render();
}

function cancelEdit(): void {
    editingTaskId = undefined;
    message.textContent = "";
    render();
}

function saveEdit(taskList: TaskList, id: number, newTitle: string): void {
    const result = renameTask(taskList.tasks, id, newTitle);
    if (result === "renamed") {
        editingTaskId = undefined;
        message.textContent = "";
        update();
    } else {
        message.textContent = formatRenameResult(result); // stay in edit mode
    }
}

// ---------- Rendering ----------

function createStatusSelect(taskList: TaskList, task: Task): HTMLSelectElement {
    const select = document.createElement("select");
    select.setAttribute("aria-label", `Status for ${task.title}`);

    for (const status of STATUSES) {
        const option = document.createElement("option");
        option.value = status;
        option.textContent = STATUS_LABELS[status];
        option.selected = status === task.status;
        select.append(option);
    }

    select.addEventListener("change", () => {
        const newStatus = select.value;
        if (!isStatus(newStatus)) {
            return;
        }
        const wasDone = task.status === "done";
        setTaskStatus(taskList.tasks, task.id, newStatus);
        if (newStatus === "done" && !wasDone) {
            message.textContent = celebrate(); // also read out by screen readers
        }
        update();
    });

    return select;
}

function renderHeader(taskList: TaskList): HTMLInputElement | undefined {
    listHeader.replaceChildren();

    if (renamingTitle) {
        const nameInput = document.createElement("input");
        nameInput.type = "text";
        nameInput.value = taskList.name;
        nameInput.setAttribute("aria-label", "List name");
        nameInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                saveTitle(taskList, nameInput.value);
            } else if (event.key === "Escape") {
                cancelTitleEdit();
            }
        });

        listHeader.append(
            nameInput,
            createIconButton("✓", "Save list name", () => saveTitle(taskList, nameInput.value)),
            createIconButton("↩", "Cancel renaming", cancelTitleEdit),
        );
        return nameInput;
    }

    const title = document.createElement("h1");
    title.textContent = taskList.name;
    title.addEventListener("dblclick", startTitleEdit);

    listHeader.append(title, createIconButton("✎", `Rename ${taskList.name}`, startTitleEdit));
    return undefined;
}

function render(): void {
    const taskList = getCurrentList();
    if (!taskList) {
        navigateHome();
        return;
    }

    const headerInput = renderHeader(taskList);
    let rowInput: HTMLInputElement | undefined;
    taskListElement.replaceChildren();

    for (const task of taskList.tasks) {
        const item = document.createElement("li");
        item.className = `status-${task.status}`;

        if (task.id === editingTaskId) {
            const editInput = document.createElement("input");
            editInput.type = "text";
            editInput.value = task.title;
            editInput.setAttribute("aria-label", "Edit task title");
            editInput.addEventListener("keydown", (event) => {
                if (event.key === "Enter") {
                    saveEdit(taskList, task.id, editInput.value);
                } else if (event.key === "Escape") {
                    cancelEdit();
                }
            });

            item.append(
                editInput,
                createIconButton("✓", "Save title", () =>
                    saveEdit(taskList, task.id, editInput.value),
                ),
                createIconButton("↩", "Cancel editing", cancelEdit),
            );
            rowInput = editInput;
        } else {
            const title = document.createElement("span");
            title.className = "title";
            title.textContent = task.title;
            title.addEventListener("dblclick", () => startEdit(task.id));

            item.append(
                title,
                createStatusSelect(taskList, task),
                createIconButton("✎", `Edit ${task.title}`, () => startEdit(task.id)),
                createIconButton("🗑", `Remove ${task.title}`, () => {
                    removeTaskById(taskList.tasks, task.id);
                    update();
                }),
            );
        }

        taskListElement.append(item);
    }

    const toFocus = headerInput ?? rowInput;
    toFocus?.focus();
    toFocus?.select();

    summary.textContent =
        taskList.tasks.length === 0
            ? "No tasks available."
            : STATUSES.map((status) => {
                  const count = taskList.tasks.filter((task) => task.status === status).length;
                  return `${count} ${STATUS_LABELS[status].toLowerCase()}`;
              }).join(" · ");
}

// ---------- Events ----------

form.addEventListener("submit", (event) => {
    event.preventDefault();

    const taskList = getCurrentList();
    if (!taskList) {
        return;
    }

    const result = addTask(taskList.tasks, input.value);
    message.textContent = formatAddResult(result);

    if (result.status === "added") {
        input.value = "";
    }
    update();
    input.focus();
});

backButton.addEventListener("click", navigateHome);