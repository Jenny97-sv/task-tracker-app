import {
    isPriority,
    isStatus,
    LIST_VIEWS,
    PRIORITIES,
    PRIORITY_LABELS,
    STATUS_LABELS,
    STATUSES,
    VIEW_LABELS,
} from "../../models/task.js";
import type { Status, Task, TaskList } from "../../models/task.js";
import { findList, renameList } from "../../services/taskListService.js";
import {
    addTask,
    removeTaskById,
    setTaskStatus,
    sortForDisplay,
    updateTask,
} from "../../services/taskService.js";
import {
    formatAddResult,
    formatRenameListResult,
    formatUpdateResult,
} from "../../ui/taskPrinter.js";
import { celebrate } from "../celebration.js";
import {
    createActions,
    createButton,
    createField,
    createIconButton,
    getElement,
} from "../dom.js";
import { navigateHome } from "../router.js";
import { lists, saveLists, settings } from "../state.js";
import { buildTaskDetails } from "../taskDetails.js";

const backButton = getElement<HTMLButtonElement>("back-button");
const listHeader = getElement<HTMLDivElement>("list-header");
const viewSwitch = getElement<HTMLDivElement>("view-switch");
const form = getElement<HTMLFormElement>("add-form");
const input = getElement<HTMLInputElement>("task-input");
const message = getElement<HTMLParagraphElement>("message");
const taskListElement = getElement<HTMLUListElement>("task-list");
const board = getElement<HTMLDivElement>("board");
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

// The one place where a status changes, used by the dropdown and by drag and drop
function changeStatus(taskList: TaskList, task: Task, newStatus: Status): void {
    const wasDone = task.status === "done";
    setTaskStatus(taskList.tasks, task.id, newStatus);
    if (newStatus === "done" && !wasDone) {
        message.textContent = celebrate(); // also read out by screen readers
    }
    update();
}

// ---------- Building a task ----------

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
        if (isStatus(newStatus)) {
            changeStatus(taskList, task, newStatus);
        }
    });

    return select;
}

function createMinutesInput(value: number): HTMLInputElement {
    const minutesInput = document.createElement("input");
    minutesInput.type = "number";
    minutesInput.min = "0";
    minutesInput.step = "5";
    minutesInput.inputMode = "numeric";
    minutesInput.value = String(value);
    return minutesInput;
}

// The editor for everything about one task: title, description, priority and time
function buildTaskEditor(
    taskList: TaskList,
    task: Task,
): { editor: HTMLDivElement; titleInput: HTMLInputElement } {
    const editor = document.createElement("div");
    editor.className = "task-editor";

    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.value = task.title;

    const descriptionInput = document.createElement("textarea");
    descriptionInput.rows = 2;
    descriptionInput.value = task.description;

    const priorityInput = document.createElement("select");
    for (const priority of PRIORITIES) {
        const option = document.createElement("option");
        option.value = priority;
        option.textContent = PRIORITY_LABELS[priority];
        option.selected = priority === task.priority;
        priorityInput.append(option);
    }

    const estimatedInput = createMinutesInput(task.estimatedMinutes);
    const spentInput = createMinutesInput(task.spentMinutes);

    const error = document.createElement("p");
    error.className = "editor-error";
    error.setAttribute("role", "alert");

    const save = (): void => {
        const priority = priorityInput.value;
        const result = updateTask(taskList.tasks, task.id, {
            title: titleInput.value,
            description: descriptionInput.value,
            priority: isPriority(priority) ? priority : task.priority,
            estimatedMinutes: Number(estimatedInput.value),
            spentMinutes: Number(spentInput.value),
        });

        if (result === "updated") {
            editingTaskId = undefined;
            update();
        } else {
            error.textContent = formatUpdateResult(result); // stay in edit mode
        }
    };

    editor.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            cancelEdit();
        } else if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
            event.preventDefault();
            save();
        }
    });

    const actions = document.createElement("div");
    actions.className = "editor-actions";
    actions.append(
        createButton("Save", `Save changes to ${task.title}`, save),
        createButton("Cancel", "Cancel editing", cancelEdit, "secondary"),
    );

    editor.append(
        createField("Title", titleInput, "field-wide"),
        createField("Description", descriptionInput, "field-wide"),
        createField("Priority", priorityInput),
        createField("Estimated (min)", estimatedInput),
        createField("Spent (min)", spentInput),
        error,
        actions,
    );

    return { editor, titleInput };
}

// The same row is used in the list view and as a card on the board
function buildTaskItem(
    taskList: TaskList,
    task: Task,
    draggable: boolean,
): { item: HTMLLIElement; editInput?: HTMLInputElement } {
    const item = document.createElement("li");
    item.className = `status-${task.status}`;

    if (task.id === editingTaskId) {
        const { editor, titleInput } = buildTaskEditor(taskList, task);
        item.append(editor);
        return { item, editInput: titleInput };
    }

    const title = document.createElement("span");
    title.className = "title";
    title.textContent = task.title;
    title.addEventListener("dblclick", () => startEdit(task.id));

    if (draggable) {
        item.draggable = true;
        item.addEventListener("dragstart", (event) => {
            if (event.dataTransfer) {
                event.dataTransfer.setData("text/plain", String(task.id));
                event.dataTransfer.effectAllowed = "move";
            }
            item.classList.add("dragging");
        });
        item.addEventListener("dragend", () => item.classList.remove("dragging"));
    }

    item.append(
        title,
        createStatusSelect(taskList, task),
        createActions(
            createIconButton("✎", `Edit ${task.title}`, () => startEdit(task.id)),
            createIconButton("🗑", `Remove ${task.title}`, () => {
                removeTaskById(taskList.tasks, task.id);
                update();
            }),
        ),
        buildTaskDetails(task, "row"),
    );
    return { item };
}

// ---------- Rendering ----------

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
            createActions(
                createIconButton("✓", "Save list name", () => saveTitle(taskList, nameInput.value)),
                createIconButton("↩", "Cancel renaming", cancelTitleEdit),
            ),
        );
        return nameInput;
    }

    const title = document.createElement("h1");
    title.textContent = taskList.name;
    title.addEventListener("dblclick", startTitleEdit);

    listHeader.append(title, createIconButton("✎", `Rename ${taskList.name}`, startTitleEdit));
    return undefined;
}

function renderViewSwitch(taskList: TaskList): void {
    viewSwitch.replaceChildren();

    for (const view of LIST_VIEWS) {
        const label = VIEW_LABELS[view];
        const button = createButton(
            label,
            `Show this list as a ${label.toLowerCase()}`,
            () => {
                taskList.view = view;
                editingTaskId = undefined;
                update();
            },
            "secondary",
        );
        button.setAttribute("aria-pressed", String(taskList.view === view));
        viewSwitch.append(button);
    }
}

function renderSummary(taskList: TaskList): void {
    summary.replaceChildren();

    if (taskList.tasks.length === 0) {
        summary.textContent = "No tasks available.";
        return;
    }

    for (const status of STATUSES) {
        const count = taskList.tasks.filter((task) => task.status === status).length;
        const item = document.createElement("span");
        item.className = "summary-item";
        item.textContent = `${count} ${STATUS_LABELS[status].toLowerCase()}`;
        summary.append(item);
    }
}

function renderListItems(taskList: TaskList): HTMLInputElement | undefined {
    taskListElement.replaceChildren();
    let rowInput: HTMLInputElement | undefined;

    for (const task of sortForDisplay(taskList.tasks, settings.finishedLast)) {
        const { item, editInput } = buildTaskItem(taskList, task, false);
        if (editInput) {
            rowInput = editInput;
        }
        taskListElement.append(item);
    }

    renderSummary(taskList);
    return rowInput;
}

function renderBoard(taskList: TaskList): HTMLInputElement | undefined {
    board.replaceChildren();
    let rowInput: HTMLInputElement | undefined;

    for (const status of STATUSES) {
        const tasksInColumn = taskList.tasks.filter((task) => task.status === status);

        const column = document.createElement("div");
        column.className = `board-column status-${status}`;

        const heading = document.createElement("h2");
        heading.className = "board-heading";
        heading.append(`${STATUS_LABELS[status]} `);

        const count = document.createElement("span");
        count.className = "board-count";
        count.textContent = String(tasksInColumn.length);
        heading.append(count);

        const cards = document.createElement("ul");
        cards.className = "card-list board-cards";

        for (const task of tasksInColumn) {
            const { item, editInput } = buildTaskItem(taskList, task, true);
            if (editInput) {
                rowInput = editInput;
            }
            cards.append(item);
        }

        // Dropping a card anywhere in the column gives it that column's status
        column.addEventListener("dragover", (event) => {
            event.preventDefault();
            column.classList.add("drag-over");
        });
        column.addEventListener("dragleave", (event) => {
            if (!column.contains(event.relatedTarget as Node | null)) {
                column.classList.remove("drag-over");
            }
        });
        column.addEventListener("drop", (event) => {
            event.preventDefault();
            column.classList.remove("drag-over");

            const id = Number(event.dataTransfer?.getData("text/plain"));
            const task = taskList.tasks.find((t) => t.id === id);
            if (task && task.status !== status) {
                changeStatus(taskList, task, status);
            }
        });

        column.append(heading, cards);
        board.append(column);
    }

    return rowInput;
}

function render(): void {
    const taskList = getCurrentList();
    if (!taskList) {
        navigateHome();
        return;
    }

    const isBoard = taskList.view === "board";
    document.body.classList.toggle("wide-layout", isBoard);
    taskListElement.hidden = isBoard;
    board.hidden = !isBoard;
    summary.hidden = isBoard;

    const headerInput = renderHeader(taskList);
    renderViewSwitch(taskList);
    const rowInput = isBoard ? renderBoard(taskList) : renderListItems(taskList);

    const toFocus = headerInput ?? rowInput;
    toFocus?.focus();
    toFocus?.select();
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