import type { Settings } from "../models/settings.js"
import type { TaskList } from "../models/task.js"
import {
    loadLists,
    loadSettings,
    saveListsToStorage,
    saveSettingsToStorage,
} from "./storage.js"

export const lists: TaskList[] = loadLists();
export const settings: Settings = loadSettings();

export function saveLists(): void {
    saveListsToStorage(lists);
}
export function saveSettings(): void {
    saveSettingsToStorage(settings);
}
export function replaceLists(newLists: TaskList[]): void {
    lists.splice(0, lists.length, ...newLists);
} 