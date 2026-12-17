import type { TaskList } from "../../models/task.js";
import {
    createList,
    deleteList,
    getProgress,
    renameList,
} from "../../services/taskListService.js";
import { formatCreateListResult, formatRenameListResult } from "../../ui/taskPrinter.js";
import { createActions, createButton, createIconButton, getElement } from "../dom.js";
import { navigateToList } from "../router.js";
import { lists, saveLists } from "../state.js";

const listForm = getElement<HTMLFormElement>("list-form");
const listInput = getElement<HTMLInputElement>("list-input");
const homeMessage = getElement<HTMLParagraphElement>("home-message");
const listCards = getElement<HTMLUListElement>("list-cards");
const homeSummary = getElement<HTMLParagraphElement>("home-summary");

let renamingListId: number | undefined;
let confirmingDeleteId: number | undefined;

export function enterHome(): void {
    renamingListId = undefined;
    confirmingDeleteId = undefined;
    homeMessage.textContent = "";
    render();
}

function update(): void {
    saveLists();
    render();
}

function saveRename(id: number, newName: string): void {
    const result = renameList(lists, id, newName);
    if (result === "renamed") {
        renamingListId = undefined;
        homeMessage.textContent = "";
        update();
    } else {
        homeMessage.textContent = formatRenameListResult(result); // stay in edit mode
    }
}

function buildRenameCard(taskList: TaskList, card: HTMLLIElement): HTMLInputElement {
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.value = taskList.name;
    nameInput.setAttribute("aria-label", "Edit list name");
    nameInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            saveRename(taskList.id, nameInput.value);
        } else if (event.key === "Escape") {
            renamingListId = undefined;
            homeMessage.textContent = "";
            render();
        }
    });

    card.append(
        nameInput,
        createActions(
            createIconButton("✓", "Save list name", () =>
                saveRename(taskList.id, nameInput.value),
            ),
            createIconButton("↩", "Cancel renaming", () => {
                renamingListId = undefined;
                homeMessage.textContent = "";
                render();
            }),
        ),
    );
    return nameInput;
}

function buildDeleteCard(taskList: TaskList, card: HTMLLIElement): void {
    const count = taskList.tasks.length;
    const question = document.createElement("span");
    question.className = "title";
    question.textContent = `Delete "${taskList.name}" and its ${count} ${count === 1 ? "task" : "tasks"}?`;

    card.append(
        question,
        createActions(
            createButton(
                "Delete",
                `Confirm deleting ${taskList.name}`,
                () => {
                    deleteList(lists, taskList.id);
                    confirmingDeleteId = undefined;
                    homeMessage.textContent = `List deleted: ${taskList.name}`;
                    update();
                },
                "danger",
            ),
            createButton(
                "Cancel",
                "Cancel deleting",
                () => {
                    confirmingDeleteId = undefined;
                    render();
                },
                "secondary",
            ),
        ),
    );
}

function buildNormalCard(taskList: TaskList, card: HTMLLIElement): void {
    const { done, total } = getProgress(taskList);
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);

    // The CSS mixes --progress-low and --progress-high using this value
    card.style.setProperty("--progress", `${percent}%`);
    card.classList.toggle("empty", total === 0);

    const openButton = document.createElement("button");
    openButton.type = "button";
    openButton.className = "card-open";
    openButton.addEventListener("click", () => navigateToList(taskList.id));

    const name = document.createElement("span");
    name.className = "card-name";
    name.textContent = taskList.name;

    const progressText = document.createElement("span");
    progressText.className = "card-progress";
    progressText.textContent = total === 0 ? "No tasks yet" : `${done} of ${total} done`;

    openButton.append(name, progressText);

    if (total > 0) {
        const bar = document.createElement("div");
        bar.className = "bar";
        bar.setAttribute("role", "progressbar");
        bar.setAttribute("aria-label", `${taskList.name} progress`);
        bar.setAttribute("aria-valuemin", "0");
        bar.setAttribute("aria-valuemax", "100");
        bar.setAttribute("aria-valuenow", String(percent));

        const fill = document.createElement("div");
        fill.className = "bar-fill";
        bar.append(fill);
        openButton.append(bar);
    }

    card.append(
        openButton,
        createActions(
            createIconButton("✎", `Rename ${taskList.name}`, () => {
                renamingListId = taskList.id;
                confirmingDeleteId = undefined;
                homeMessage.textContent = "";
                render();
            }),
            createIconButton("🗑", `Delete ${taskList.name}`, () => {
                confirmingDeleteId = taskList.id;
                renamingListId = undefined;
                homeMessage.textContent = "";
                render();
            }),
        ),
    );
}

function render(): void {
    listCards.replaceChildren();
    let inputToFocus: HTMLInputElement | undefined;

    for (const taskList of lists) {
        const card = document.createElement("li");
        card.className = "list-card";

        if (taskList.id === renamingListId) {
            inputToFocus = buildRenameCard(taskList, card);
        } else if (taskList.id === confirmingDeleteId) {
            buildDeleteCard(taskList, card);
        } else {
            buildNormalCard(taskList, card);
        }

        listCards.append(card);
    }

    inputToFocus?.focus();
    inputToFocus?.select();

    homeSummary.textContent =
        lists.length === 0
            ? "No lists yet. Create your first one above."
            : `${lists.length} ${lists.length === 1 ? "list" : "lists"}`;
}

listForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const result = createList(lists, listInput.value);
    homeMessage.textContent = formatCreateListResult(result);

    if (result.status === "created") {
        listInput.value = "";
    }
    update();
    listInput.focus();
});