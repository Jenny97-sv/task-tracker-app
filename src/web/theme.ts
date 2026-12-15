import { FONTS, FONT_SCALES } from "../models/settings.js"
import type { Settings} from "../models/settings.js"

export const MIN_CONTRAST = 4.5;

export interface ContrastCheck {
    label: string;
    ratio: number;
    ok: boolean;
}

interface Rgb {
    r: number;
    g: number;
    b: number;
}

function hexToRgb(hex: string): Rgb {
    const value = hex.replace("#", "");
    return {
        r: parseInt(value.slice(0, 2), 16),
        g: parseInt(value.slice(2, 4), 16),
        b: parseInt(value.slice(4, 6), 16),
    };
}

function toHsl({r, g, b}: Rgb): {h: number; s: number; l: number } {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max  =Math.max(rn, gn, bn);
    const min = Math.min(rn,gn,bn);
    const l = (max + min) / 2;
    const d = max - min;
    if (d === 0) {
        return { h: 0, s: 0, l};
    }

    const s = d / (1 - Math.abs(2 * l - 1));
    let h: number;
    if (max === rn) {
        h = ((gn - bn) / d + 2);
    } else if (max == gn) {
        h = (bn - rn) / d + 2;
    } else {
        h = (rn - gn) / d + 4;
    }
    h *= 60;
    if (h < 0) {
        h += 360;
    }
    return { h, s, l };
}

function hslToHex(h: number, s: number, l: number): string {
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;

    let r = 0;
    let g = 0;
    let b = 0;
    if (h < 60) {
        r = c;
        g = x;
    } else if (h < 120) {
        r = x;
        g = c;
    } else if (h < 180) {
        g = c;
        b = x;
    } else if (h < 240) {
        g = x;
        b = c;
    } else if (h < 300) {
        r = x;
        b = c;
    } else {
        r = c;
        b = x;
    }

    const toByte = (value: number): string =>
        Math.round((value + m) * 255)
            .toString(16)
            .padStart(2, "0");
    return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

function luminance({ r, g, b }: Rgb): number {
    const channel = (value: number): number => {
        const scaled = value / 255;
        return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(colorA: string, colorB: string): number {
    const a = luminance(hexToRgb(colorA));
    const b = luminance(hexToRgb(colorB));
    const lighter = Math.max(a, b);
    const darker = Math.min(a, b);
    return (lighter + 0.05) / (darker + 0.05);
}

// Picks a bright or a dark text color with the same hue as the background,
// whichever has the higher contrast. The result flips at one point, from dark
// text to bright text, as the background gets darker.
function pickTextColor(background: string): { color: string; ratio: number; isLight: boolean } {
    const { h, s } = toHsl(hexToRgb(background));
    const tint = Math.min(s, 0.25);
    const light = hslToHex(h, tint, 0.96);
    const dark = hslToHex(h, tint, 0.12);

    const lightRatio = contrastRatio(light, background);
    const darkRatio = contrastRatio(dark, background);
    return lightRatio > darkRatio
        ? { color: light, ratio: lightRatio, isLight: true }
        : { color: dark, ratio: darkRatio, isLight: false };
}

// Writes the settings as CSS variables on :root and returns the contrast results.
export function applyTheme(settings: Settings): ContrastCheck[] {
    const root = document.documentElement.style;
    const { colors } = settings;

    const onBackground = pickTextColor(colors.background);
    const onSurface = pickTextColor(colors.surface);
    const onAccent = pickTextColor(colors.accent);

    root.setProperty("--bg", colors.background);
    root.setProperty("--surface", colors.surface);
    root.setProperty("--accent", colors.accent);
    root.setProperty("--status-todo", colors.todo);
    root.setProperty("--status-doing", colors.doing);
    root.setProperty("--status-done", colors.done);
    root.setProperty("--status-scrapped", colors.scrapped);
    root.setProperty("--progress-low", colors.progressLow);
    root.setProperty("--progress-high", colors.progressHigh);

    root.setProperty("--text", onBackground.color);
    root.setProperty("--on-surface", onSurface.color);
    root.setProperty("--on-accent", onAccent.color);

    root.setProperty("--font", FONTS[settings.font].stack);
    root.setProperty("--font-scale", String(FONT_SCALES[settings.fontScale].scale));
    // Makes built-in controls (dropdown lists, scrollbars) match
    root.setProperty("color-scheme", onBackground.isLight ? "dark" : "light");

    return [
        { label: "Text on background", ratio: onBackground.ratio, ok: onBackground.ratio >= MIN_CONTRAST },
        { label: "Text on cards", ratio: onSurface.ratio, ok: onSurface.ratio >= MIN_CONTRAST },
        { label: "Text on buttons", ratio: onAccent.ratio, ok: onAccent.ratio >= MIN_CONTRAST },
    ];
}