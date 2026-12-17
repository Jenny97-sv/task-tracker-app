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

export function createActions(...buttons: HTMLButtonElement[]): HTMLDivElement {
    const actions = document.createElement("div");
    actions.className = "actions";
    actions.append(...buttons);
    return actions;
}

export function createField(
    labelText: string,
    control: HTMLElement,
    className = "",
): HTMLLabelElement {
    const label = document.createElement("label");
    label.className = className ? `field ${className}` : "field";

    const text = document.createElement("span");
    text.textContent = labelText;

    label.append(text, control);
    return label;
}