export function getElement<T extends HTMLElement = HTMLElement>(id:string): T {
    const element = document.getElementById(id);
    if (!element) {
        throw new Error(`Missing element: #${id}`);
    }
    return element as T;
}

export function createButton(
    label:string,
    ariaLabel: string,
    onClick: () => void,
    className = "",
): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.setAttribute("aria-label", ariaLabel);
    if (className) {
        button.className = className;
    }
    button.addEventListener("click", onClick);
    return button;
}

export function createIconButton(
    label:string,
    ariaLabel:string,
    onClick: () => void,
): HTMLButtonElement {
    return createButton(label, ariaLabel, onClick, "icon-button");
}