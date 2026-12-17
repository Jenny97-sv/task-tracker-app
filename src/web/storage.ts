import { COLOR_KEYS, createDefaultSettings, isFontKey, isFontScaleKey } from "../models/settings.js";
import type { Settings, ThemeColors } from "../models/settings.js";

import { isListView, isPriority, isStatus } from "../models/task.js";
import type { Status, Task, TaskList } from "../models/task.js";
import { normalizeMinutes } from "../services/taskService.js";

const LISTS_KEY = "task-tracker.lists";
const SETTINGS_KEY = "task-tracker.settings";
const OLD_TASKS_KEY = "task-tracker.tasks"; // the single-list version of the app
const OLD_SOUND_KEY = "task-tracker.sound"; // before settings existed

// ---------- Validation of saved data ----------

// Accepts old saved data too: missing fields get defaults, and "done: true"
// from the first version becomes a status.
function toTask(item: unknown): Task | undefined {
    if (typeof item !== "object" || item === null) {
        return undefined;
    }
    const raw = item as Record<string, unknown>;
    if (typeof raw.id !== "number" || typeof raw.title !== "string") {
        return undefined;
    }

    const status: Status = isStatus(raw.status)
        ? raw.status
        : raw.done === true
          ? "done"
          : "todo";

    return {
        id: raw.id,
        title: raw.title,
        status,
        priority: isPriority(raw.priority) ? raw.priority : "medium",
        description: typeof raw.description === "string" ? raw.description : "",
        estimatedMinutes: normalizeMinutes(Number(raw.estimatedMinutes)),
        spentMinutes: normalizeMinutes(Number(raw.spentMinutes)),
    };
}

function toTasks(items: unknown[]): Task[] {
    return items.map(toTask).filter((task): task is Task => task !== undefined);
}

function toList(item: unknown): TaskList | undefined {
    if (typeof item !== "object" || item === null) {
        return undefined;
    }
    const raw = item as Record<string, unknown>;
    if (typeof raw.id !== "number" || typeof raw.name !== "string" || !Array.isArray(raw.tasks)) {
        return undefined;
    }
    return { 
        id: raw.id, 
        name: raw.name, 
        tasks: toTasks(raw.tasks), 
        view: isListView(raw.view) ? raw.view : "list" 
    };
}

function toLists(value: unknown): TaskList[] | undefined {
    if (!Array.isArray(value)) {
        return undefined;
    }
    return value.map(toList).filter((list): list is TaskList => list !== undefined);
}

function isHexColor(value: unknown): value is string {
    return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

// ---------- Lists ----------

export function loadLists(): TaskList[] {
    try {
        const saved = localStorage.getItem(LISTS_KEY);
        if (saved) {
            return toLists(JSON.parse(saved)) ?? [];
        }

        // First run of this version: move tasks from the single-list app into "My tasks".
        const old = localStorage.getItem(OLD_TASKS_KEY);
        const oldParsed: unknown = old ? JSON.parse(old) : [];
        const oldTasks = Array.isArray(oldParsed) ? toTasks(oldParsed) : [];
        return oldTasks.length > 0 ? [{ id: 1, name: "My tasks", tasks: oldTasks, view: "list" }] : [];
    } catch {
        return [];
    }
}

export function saveListsToStorage(lists: TaskList[]): void {
    try {
        localStorage.setItem(LISTS_KEY, JSON.stringify(lists));
    } catch {
        // Storage can be unavailable (private mode, full disk). The app still works.
    }
}

// ---------- Settings ----------

export function getDefaultSettings(): Settings {
    return createDefaultSettings(window.matchMedia("(prefers-color-scheme: dark)").matches);
}

export function loadSettings(): Settings {
    const defaults = getDefaultSettings();
    try {
        const saved = localStorage.getItem(SETTINGS_KEY);
        if (!saved) {
            defaults.soundEnabled = localStorage.getItem(OLD_SOUND_KEY) !== "off";
            return defaults;
        }

        const raw: unknown = JSON.parse(saved);
        if (typeof raw !== "object" || raw === null) {
            return defaults;
        }
        const data = raw as Record<string, unknown>;
        const savedColors =
            typeof data.colors === "object" && data.colors !== null
                ? (data.colors as Record<string, unknown>)
                : {};

        const colors: ThemeColors = { ...defaults.colors };
        for (const key of COLOR_KEYS) {
            const value = savedColors[key];
            if (isHexColor(value)) {
                colors[key] = value;
            }
        }

        return {
            soundEnabled:
                typeof data.soundEnabled === "boolean" ? data.soundEnabled : defaults.soundEnabled,
            finishedLast: 
                typeof data.finishedLast === "boolean" ? data.finishedLast : defaults.finishedLast,
            font: isFontKey(data.font) ? data.font : defaults.font,
            fontScale: isFontScaleKey(data.fontScale) ? data.fontScale : defaults.fontScale,
            colors,
        };
    } catch {
        return defaults;
    }
}

export function saveSettingsToStorage(settings: Settings): void {
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
        // Ignore: settings just won't be remembered.
    }
}

// ---------- Export and import ----------

export function createExport(lists: TaskList[]): string {
    return JSON.stringify(
        { app: "task-tracker", version: 1, exportedAt: new Date().toISOString(), lists },
        null,
        2,
    );
}

export function parseImport(text: string): TaskList[] | undefined {
    try {
        const parsed: unknown = JSON.parse(text);
        if (Array.isArray(parsed)) {
            return toLists(parsed);
        }
        if (typeof parsed === "object" && parsed !== null && "lists" in parsed) {
            return toLists((parsed as { lists: unknown }).lists);
        }
        return undefined;
    } catch {
        return undefined;
    }
}