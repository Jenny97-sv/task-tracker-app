import {
    isPriority,
    isStatus,
    PRIORITIES,
    PRIORITY_LABELS,
    STATUS_LABELS,
    STATUSES,
} from "../../models/task.js";
import {
    collectItems,
    createDefaultFilters,
    filterAndSort,
    getStats,
    isSortKey,
    SORT_KEYS,
    SORT_LABELS,
} from "../../services/workspaceService.js";
import { getElement } from "../dom.js";
import { lists } from "../state.js";
import { buildTaskDetails } from "../taskDetails.js";

const statCards = getElement<HTMLDivElement>("stat-cards");
const progressCard = getElement<HTMLDivElement>("progress-card");
const overallPercent = getElement<HTMLSpanElement>("overall-percent");
const overallBar = getElement<HTMLDivElement>("overall-bar");
const searchInput = getElement<HTMLInputElement>("search-input");
const listFilter = getElement<HTMLSelectElement>("list-filter");
const statusFilter = getElement<HTMLSelectElement>("status-filter");
const priorityFilter = getElement<HTMLSelectElement>("priority-filter");
const sortSelect = getElement<HTMLSelectElement>("sort-select");
const taskCount = getElement<HTMLParagraphElement>("task-count");
const emptyState = getElement<HTMLParagraphElement>("empty-state");
const workspaceList = getElement<HTMLUListElement>("workspace-list");

// The filters are kept while you move between pages, and reset on a reload
const filters = createDefaultFilters();

interface SelectOption {
    value: string;
    label: string;
}

function fillSelect(select: HTMLSelectElement, options: SelectOption[], selected: string): void {
    select.replaceChildren();
    for (const { value, label } of options) {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        option.selected = value === selected;
        select.append(option);
    }
}

function formatTaskCount(count: number): string {
    return `${count} ${count === 1 ? "task" : "tasks"}`;
}

// ---------- Rendering ----------

function renderStats(): void {
    const stats = getStats(collectItems(lists));
    const cards: [string, number][] = [
        ["Total tasks", stats.total],
        ["To do", stats.todo],
        ["In progress", stats.doing],
        ["Completed", stats.done],
        ["Scrapped", stats.scrapped],
    ];

    statCards.replaceChildren();
    for (const [label, value] of cards) {
        const card = document.createElement("div");
        card.className = "stat-card";

        const labelElement = document.createElement("div");
        labelElement.className = "stat-label";
        labelElement.textContent = label;

        const valueElement = document.createElement("div");
        valueElement.className = "stat-value";
        valueElement.textContent = String(value);

        card.append(labelElement, valueElement);
        statCards.append(card);
    }

    progressCard.style.setProperty("--progress", `${stats.completionPercent}%`);
    overallPercent.textContent = `${stats.completionPercent}%`;
    overallBar.setAttribute("aria-valuenow", String(stats.completionPercent));
}

function renderResults(): void {
    const allItems = collectItems(lists);
    const items = filterAndSort(allItems, filters);

    workspaceList.replaceChildren();
    for (const { list, task } of items) {
        const item = document.createElement("li");
        item.className = `status-${task.status}`;

        const title = document.createElement("span");
        title.className = "title";
        title.textContent = task.title;

        const link = document.createElement("a");
        link.className = "list-link";
        link.href = `#list-${list.id}`;
        link.textContent = `List: ${list.name}`;

        item.append(title, link, buildTaskDetails(task, "card"));
        workspaceList.append(item);
    }

    taskCount.textContent = formatTaskCount(items.length);
    emptyState.hidden = items.length > 0;
    emptyState.textContent =
        allItems.length === 0 ? "No tasks available." : "No tasks match your filters.";
}

// ---------- Setup that only happens once ----------

fillSelect(
    statusFilter,
    [
        { value: "all", label: "All statuses" },
        ...STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status] })),
    ],
    filters.status,
);

fillSelect(
    priorityFilter,
    [
        { value: "all", label: "All priorities" },
        ...PRIORITIES.map((priority) => ({ value: priority, label: PRIORITY_LABELS[priority] })),
    ],
    filters.priority,
);

fillSelect(
    sortSelect,
    SORT_KEYS.map((key) => ({ value: key, label: SORT_LABELS[key] })),
    filters.sort,
);

searchInput.addEventListener("input", () => {
    filters.search = searchInput.value;
    renderResults();
});

listFilter.addEventListener("change", () => {
    filters.listId = listFilter.value === "all" ? "all" : Number(listFilter.value);
    renderResults();
});

statusFilter.addEventListener("change", () => {
    const value = statusFilter.value;
    filters.status = isStatus(value) ? value : "all";
    renderResults();
});

priorityFilter.addEventListener("change", () => {
    const value = priorityFilter.value;
    filters.priority = isPriority(value) ? value : "all";
    renderResults();
});

sortSelect.addEventListener("change", () => {
    const value = sortSelect.value;
    filters.sort = isSortKey(value) ? value : "default";
    renderResults();
});

// ---------- Every time the page is shown ----------

export function enterWorkspace(): void {
    document.body.classList.add("wide-layout");

    // The list in the filter may have been deleted since the last visit
    if (filters.listId !== "all" && !lists.some((list) => list.id === filters.listId)) {
        filters.listId = "all";
    }

    fillSelect(
        listFilter,
        [
            { value: "all", label: "All lists" },
            ...lists.map((list) => ({ value: String(list.id), label: list.name })),
        ],
        String(filters.listId),
    );

    searchInput.value = filters.search;
    renderStats();
    renderResults();
}