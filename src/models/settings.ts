export const FONTS = {
    sans: {
        label: "Clean sans-serif",
        stack: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    },
    serif: {
        label: "Serif",
        stack: 'Georgia, "Times New Roman", serif',
    },
    mono: {
        label: "Monospace",
        stack: 'ui-monospace, "Cascadia Code", Consolas, monospace',
    },
    rounded: {
        label: "Rounded",
        stack: 'ui-rounded, "Trebuchet MS", "Segoe UI", system-ui, sans-serif',
    },
} as const;

export type FontKey = keyof typeof FONTS;

export function isFontKey(value:unknown): value is FontKey {
    return typeof value === "string" && Object.hasOwn(FONTS, value);
}

export const FONT_SCALES = {
    small: { label: "Small", scale: 0.875 },
    default: { label: "Default", scale: 1 },
    large: { label: "Large", scale: 1.25 },
    xlarge: { label: "Extra large", scale: 1.5 },
} as const;

export type FontScaleKey = keyof typeof FONT_SCALES;

export function isFontScaleKey(value: unknown): value is FontScaleKey {
    return typeof value === "string" && Object.hasOwn(FONT_SCALES, value);
}

export interface ThemeColors {
    background: string;
    surface: string;
    accent: string;
    todo: string;
    doing: string;
    done: string;
    scrapped: string;
    progressLow: string;
    progressHigh: string;
}

export const COLOR_LABELS: Record<keyof ThemeColors, string> = {
    background: "Background",
    surface: "Cards",
    accent: "Buttons and highlights",
    todo: "To do",
    doing: "In progress",
    done: "Done",
    scrapped: "Scrapped",
    progressLow: "Progress: low",
    progressHigh: "Progress: high",
}

export const COLOR_KEYS = Object.keys(COLOR_LABELS) as (keyof ThemeColors)[];

export interface Settings {
    soundEnabled: boolean;
    finishedLast: boolean;
    font: FontKey;
    fontScale: FontScaleKey;
    colors: ThemeColors;
}

export type PresetKey = "light" | "dark" | "forest";

export const THEME_PRESETS: Record<PresetKey, {label: string; colors: ThemeColors}> = {
    light: {
        label: "Light",
        colors: {
            background: "#f4f5f7",
            surface: "#ffffff",
            accent: "#2f6fed",
            todo: "#c4cdd5",
            doing: "#f0b429",
            done: "#2f9e44",
            scrapped: "#e03131",
            progressLow: "#e03131",
            progressHigh: "#2f9e44",
        },
    },
    dark: {
     label: "Dark",
        colors: {
            background: "#14181f",
            surface: "#1f2530",
            accent: "#6ea0ff",
            todo: "#4a5568",
            doing: "#f0b429",
            done: "#51cf66",
            scrapped: "#ff6b6b",
            progressLow: "#ff6b6b",
            progressHigh: "#51cf66",
        },
    },
    forest: {
        label: "Forest",
        colors: {
            background: "#e8f0e6",
            surface: "#f8fbf6",
            accent: "#2f7d4f",
            todo: "#a9b9a5",
            doing: "#d9a21b",
            done: "#2f9e44",
            scrapped: "#b5483a",
            progressLow: "#c0563f",
            progressHigh: "#3d8f4f",
        },
    },
};

export function createDefaultSettings(preferDark: boolean): Settings {
    return {
        soundEnabled: true,
        finishedLast: true,
        font: "sans",
        fontScale: "default",
        // colors: { ...THEME_PRESETS[preferDark ? "dark" : "light"].colors },
        colors: { ...THEME_PRESETS.forest.colors },
    };
}
