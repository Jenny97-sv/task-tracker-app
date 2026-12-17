import { getElement } from "./dom.js";
import { enterHome } from "./pages/home.js";
import { enterList } from "./pages/list.js";
import { enterSettings } from "./pages/settings.js";
import { enterWorkspace } from "./pages/workspace.js";
import { parseRoute } from "./router.js";
import { settings } from "./state.js";
import { applyTheme } from "./theme.js";

const homeView = getElement("home-view");
const listView = getElement("list-view");
const workspaceView = getElement("workspace-view");
const settingsView = getElement("settings-view");
const navLists = getElement("nav-lists");
const navWorkspace = getElement("nav-workspace");
const navSettings = getElement("nav-settings");

function setCurrent(link: HTMLElement, active: boolean): void {
    if (active) {
        link.setAttribute("aria-current", "page");
    } else {
        link.removeAttribute("aria-current");
    }
}

function showRoute(): void {
    document.body.classList.remove("wide-layout"); // pages that need it add it again
    const route = parseRoute();

    homeView.hidden = route.page !== "home";
    listView.hidden = route.page !== "list";
    workspaceView.hidden = route.page !== "workspace";
    settingsView.hidden = route.page !== "settings";
    setCurrent(navLists, route.page === "home" || route.page === "list");
    setCurrent(navWorkspace, route.page === "workspace");
    setCurrent(navSettings, route.page === "settings");

    switch (route.page) {
        case "home":
            enterHome();
            break;
        case "list":
            enterList(route.id);
            break;
        case "workspace":
            enterWorkspace();
            break;
        case "settings":
            enterSettings();
            break;
    }
}

applyTheme(settings);
window.addEventListener("hashchange", showRoute);
showRoute();