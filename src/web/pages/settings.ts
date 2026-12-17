import {
    COLOR_KEYS,
    COLOR_LABELS,
    FONT_SCALES,
    FONTS,
    isFontKey,
    THEME_PRESETS,
} from "../../models/settings.js";
import type { FontScaleKey, Settings, ThemeColors } from "../../models/settings.js";
import type { TaskList } from "../../models/task.js";
import { playSuccessSound } from "../celebration.js";
import { createButton, getElement } from "../dom.js";
import { createExport, getDefaultSettings, parseImport } from "../storage.js";
import { lists, replaceLists, saveLists, saveSettings, settings } from "../state.js";
import { applyTheme, MIN_CONTRAST } from "../theme.js";
import type { ContrastCheck } from "../theme.js";

const presetButtons = getElement<HTMLDivElement>("preset-buttons");
const colorGrid = getElement<HTMLDivElement>("color-grid");
const contrastList = getElement<HTMLUListElement>("contrast-list");
const fontSelect = getElement<HTMLSelectElement>("font-select");
const fontScaleButtons = getElement<HTMLDivElement>("font-scale-buttons");
const soundToggle = getElement<HTMLInputElement>("sound-toggle");
const exportButton = getElement<HTMLButtonElement>("export-button");
const importButton = getElement<HTMLButtonElement>("import-button");
const importInput = getElement<HTMLInputElement>("import-input");
const importConfirm = getElement<HTMLDivElement>("import-confirm");
const dataMessage = getElement<HTMLParagraphElement>("data-message");
const resetArea = getElement<HTMLDivElement>("reset-area");
const finishedLastToggle = getElement<HTMLInputElement>("finished-last-toggle");

const colorInputs = new Map<keyof ThemeColors, HTMLInputElement>();
let confirmingReset = false;
let settingsBeforeReset: Settings | undefined;

// ---------- Theme ----------

function renderChecks(checks: ContrastCheck[]): void {
    contrastList.replaceChildren();
    for (const check of checks) {
        const item = document.createElement("li");
        item.className = check.ok ? "ok" : "warn";
        item.textContent = check.ok
            ? `${check.label}: ${check.ratio.toFixed(1)}:1 ✓`
            : `${check.label}: ${check.ratio.toFixed(1)}:1 ⚠ hard to read (aim for ${MIN_CONTRAST}:1). Try a lighter or darker color.`;
        contrastList.append(item);
    }
}

function applyAndShow(): void {
    renderChecks(applyTheme(settings));
}

function syncControls(): void {
    for (const key of COLOR_KEYS) {
        const colorInput = colorInputs.get(key);
        if (colorInput) {
            colorInput.value = settings.colors[key];
        }
    }
    fontSelect.value = settings.font;
    soundToggle.checked = settings.soundEnabled;
    finishedLastToggle.checked = settings.finishedLast;
    renderFontScaleButtons();
    applyAndShow();
}

for (const key of COLOR_KEYS) {
    const label = document.createElement("label");
    label.className = "color-field";

    const colorInput = document.createElement("input");
    colorInput.type = "color";
    colorInput.value = settings.colors[key];
    colorInput.addEventListener("input", () => {
        settings.colors[key] = colorInput.value;
        applyAndShow(); // live preview while dragging in the picker
    });
    colorInput.addEventListener("change", saveSettings);

    const text = document.createElement("span");
    text.textContent = COLOR_LABELS[key];

    label.append(colorInput, text);
    colorGrid.append(label);
    colorInputs.set(key, colorInput);
}

let colorsBeforeTheme: ThemeColors | undefined;

function sameColors(a: ThemeColors, b: ThemeColors): boolean {
    return COLOR_KEYS.every((key) => a[key] === b[key]);
}

function renderPresetButtons(): void {
    presetButtons.replaceChildren();

    for (const preset of Object.values(THEME_PRESETS)) {
        presetButtons.append(
            createButton(
                preset.label,
                `Use the ${preset.label} theme`,
                () => {
                    // Keep the colors from before the first theme click,
                    // but only if choosing the theme actually changes something
                    if (!colorsBeforeTheme && !sameColors(settings.colors, preset.colors)) {
                        colorsBeforeTheme = structuredClone(settings.colors);
                    }
                    settings.colors = { ...preset.colors };
                    syncControls();
                    saveSettings();
                    renderPresetButtons();
                },
                "secondary",
            ),
        );
    }

    if (colorsBeforeTheme) {
        presetButtons.append(
            createButton(
                "↩ Undo theme",
                "Get back the colors you had before choosing a theme",
                () => {
                    if (!colorsBeforeTheme) {
                        return;
                    }
                    settings.colors = colorsBeforeTheme;
                    colorsBeforeTheme = undefined;
                    syncControls();
                    saveSettings();
                    renderPresetButtons();
                },
                "secondary",
            ),
        );
    }
}

for (const [key, font] of Object.entries(FONTS)) {
    const option = document.createElement("option");
    option.value = key;
    option.textContent = font.label;
    fontSelect.append(option);
}

function renderFontScaleButtons(): void {
    fontScaleButtons.replaceChildren();

    const keys = Object.keys(FONT_SCALES) as FontScaleKey[];
    for (const key of keys) {
        const option = FONT_SCALES[key];
        const button = createButton(
            option.label,
            `Text size: ${option.label}`,
            () => {
                settings.fontScale = key;
                applyAndShow();
                saveSettings();
                renderFontScaleButtons();
            },
            "secondary",
        )
        button.setAttribute("aria-pressed", String(settings.fontScale === key));
        fontScaleButtons.append(button);
    };
}

fontSelect.addEventListener("change", () => {
    const value = fontSelect.value;
    if (!isFontKey(value)) {
        return;
    }
    settings.font = value;
    applyAndShow();
    saveSettings();
});

soundToggle.addEventListener("change", () => {
    settings.soundEnabled = soundToggle.checked;
    saveSettings();
    if (settings.soundEnabled) {
        playSuccessSound(); // a preview, and it unlocks audio on phones
    }
});

finishedLastToggle.addEventListener("change", () => {
    settings.finishedLast = finishedLastToggle.checked;
    saveSettings();
});

// ---------- Data: export and import ----------

exportButton.addEventListener("click", () => {
    const blob = new Blob([createExport(lists)], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `task-tracker-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);

    dataMessage.textContent = `Exported ${lists.length} ${lists.length === 1 ? "list" : "lists"}.`;
});

function showImportConfirm(imported: TaskList[]): void {
    importConfirm.replaceChildren();

    const row = document.createElement("div");
    row.className = "confirm-row";

    const text = document.createElement("span");
    text.textContent = `Replace your ${lists.length} current ${lists.length === 1 ? "list" : "lists"} with the ${imported.length} from the file?`;

    row.append(
        text,
        createButton(
            "Replace",
            "Confirm import",
            () => {
                replaceLists(imported);
                saveLists();
                importConfirm.replaceChildren();
                dataMessage.textContent = `Imported ${imported.length} ${imported.length === 1 ? "list" : "lists"}.`;
            },
            "danger",
        ),
        createButton(
            "Cancel",
            "Cancel import",
            () => {
                importConfirm.replaceChildren();
                dataMessage.textContent = "";
            },
            "secondary",
        ),
    );
    importConfirm.append(row);
}

importButton.addEventListener("click", () => importInput.click());

importInput.addEventListener("change", async () => {
    const file = importInput.files?.[0];
    importInput.value = "";
    if (!file) {
        return;
    }

    const imported = parseImport(await file.text());
    if (!imported) {
        dataMessage.textContent = "That file doesn't look like a Task Tracker export.";
        return;
    }
    dataMessage.textContent = "";
    showImportConfirm(imported);
});

// ---------- Reset ----------

function renderResetArea(): void {
    resetArea.replaceChildren();

    if (!confirmingReset) {
        const row = document.createElement("div");
        row.className = "button-row";

        row.append(
            createButton(
                "Reset settings",
                "Reset all settings to the defaults",
                () => {
                    confirmingReset = true;
                    renderResetArea();
                },
                "secondary",
            ),
        );

        if (settingsBeforeReset) {
            row.append(
                createButton(
                    "Undo reset",
                    "Get back the settings you had before the reset",
                    () => {
                        if (!settingsBeforeReset) {
                            return;
                        }
                        Object.assign(settings, settingsBeforeReset);
                        settingsBeforeReset = undefined;
                        colorsBeforeTheme = undefined;
                        syncControls();
                        saveSettings();
                        renderPresetButtons();
                        renderResetArea();
                        dataMessage.textContent = "Your settings are back.";
                    },
                    "secondary",
                ),
            );
        }

        resetArea.append(row);
        return;
    }

    const row = document.createElement("div");
    row.className = "confirm-row";

    const text = document.createElement("span");
    text.textContent = "Reset colors, font, text size and sound to the defaults? Your lists are not affected.";

    row.append(
        text,
        createButton(
            "Reset",
            "Confirm reset",
            () => {
                settingsBeforeReset = structuredClone(settings); // the backup
                Object.assign(settings, getDefaultSettings());
                colorsBeforeTheme = undefined;
                confirmingReset = false;
                syncControls();
                saveSettings();
                renderPresetButtons();
                renderResetArea();
                dataMessage.textContent = "Settings reset.";
            },
            "danger",
        ),
        createButton(
            "Cancel",
            "Cancel reset",
            () => {
                confirmingReset = false;
                renderResetArea();
            },
            "secondary",
        ),
    );
    resetArea.append(row);
}

export function enterSettings(): void {
    confirmingReset = false;
    settingsBeforeReset = undefined;
    colorsBeforeTheme = undefined;
    dataMessage.textContent = "";
    importConfirm.replaceChildren();
    syncControls();
    renderPresetButtons();
    renderResetArea();
}