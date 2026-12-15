import { getElement } from "./dom.js";
import { enterHome } from "./pages/home.js";
import { enterList } from "./pages/list.js";
import { enterSettings } from "./pages/settings.js";
import { parseRoute } from "./router.js";
import { settings } from "./state.js";
import { applyTheme } from "./theme.js";

const homeView = getElement("home-view");
const listView = getElement("list-view");
const settingsView = getElement("settings-view");
const navLists = getElement("nav-lists");
const navSettings = getElement("nav-settings");

function setCurrent(link: HTMLElement, active: boolean): void {
    if (active) {
        link.setAttribute("aria-current", "page");
    } else {
        link.removeAttribute("aria-current");
    }
}

function showRoute(): void {
    const route = parseRoute();

    homeView.hidden = route.page !== "home";
    listView.hidden = route.page !== "list";
    settingsView.hidden = route.page !== "settings";
    setCurrent(navLists, route.page !== "settings");
    setCurrent(navSettings, route.page === "settings");

    switch (route.page) {
        case "home":
            enterHome();
            break;
        case "list":
            enterList(route.id);
            break;
        case "settings":
            enterSettings();
            break;
    }
}

applyTheme(settings);
window.addEventListener("hashchange", showRoute);
showRoute();