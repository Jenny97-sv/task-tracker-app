import { settings } from "./state.js";

const PRAISE = ["Great job!", "Nice work!", "Task complete!", "You did it!"];

// The file lives in the public/ folder
const successSound = new Audio("/little-splash-1.wav");

export function playSuccessSound(): void {
    if (!settings.soundEnabled) {
        return;
    }
    successSound.currentTime = 0;
    void successSound.play().catch(() => {
        // Blocked or missing file: the visual celebration still works.
    });
}

// Shows the animation, plays the sound and returns the praise text.
export function celebrate(): string {
    const praise = PRAISE[Math.floor(Math.random() * PRAISE.length)] ?? "Great job!";

    const overlay = document.createElement("div");
    overlay.className = "celebration";
    overlay.setAttribute("aria-hidden", "true");

    const emoji = document.createElement("div");
    emoji.className = "celebration-emoji";
    emoji.textContent = "👍";

    const text = document.createElement("div");
    text.className = "celebration-text";
    text.textContent = praise;

    overlay.append(emoji, text);
    document.body.append(overlay);
    window.setTimeout(() => overlay.remove(), 1600);

    playSuccessSound();
    return praise;
}