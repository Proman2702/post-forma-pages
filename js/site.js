import { readFavorites, saveFavorites } from "./storage.js";

const menu = document.getElementById("primary-nav");
const menuButton = document.querySelector(".site-header__menu-toggle");

function setMenu(open) {
    menu.classList.toggle("site-header__nav--open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.textContent = open ? "Закрыть" : "Меню";
}

menuButton.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") === "false"));
menu.addEventListener("click", event => {
    if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        menuButton.focus();
    }
});

const themeKey = "post-forma:theme";
const themeButton = document.getElementById("theme-toggle");
const themeColor = document.querySelector('meta[name="theme-color"]');

function setTheme(theme) {
    const dark = theme === "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    themeButton.setAttribute("aria-pressed", String(dark));
    themeColor.content = dark ? "#161a18" : "#242725";
}

function restoreTheme() {
    try { setTheme(localStorage.getItem(themeKey)); } catch { setTheme("light"); }
}
restoreTheme();
themeButton.hidden = false;
themeButton.addEventListener("click", () => {
    const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    setTheme(theme);
    try { localStorage.setItem(themeKey, theme); } catch { /* Выбор действует на открытой странице. */ }
});

export function showStatus(text) {
    document.getElementById("app-status").textContent = text;
}

export function refreshFavorites() {
    const ids = readFavorites();
    for (const button of document.querySelectorAll("[data-favorite]")) {
        const saved = ids.includes(button.dataset.favorite);
        button.setAttribute("aria-pressed", String(saved));
        const label = button.querySelector(".favorite__label");
        if (label) label.textContent = saved ? "В избранном" : "В избранное";
    }
}

refreshFavorites();
window.addEventListener("pageshow", event => {
    if (event.persisted) {
        restoreTheme();
        refreshFavorites();
    }
});
// Обработчик на контейнере ловит клики и по кнопкам в заново отрисованных карточках.
document.getElementById("content").addEventListener("click", event => {
    const button = event.target.closest("[data-favorite]");
    if (!button) return;
    const id = button.dataset.favorite;
    const ids = readFavorites();
    const saved = ids.includes(id);
    try {
        saveFavorites(saved ? ids.filter(item => item !== id) : [...ids, id]);
    } catch {
        const status = document.getElementById("app-status");
        status.classList.remove("u-sr-only");
        showStatus("Не удалось обновить избранное. Проверьте настройки хранения данных в браузере.");
        return;
    }
    refreshFavorites();
    showStatus(saved ? "Работа удалена из избранного." : "Работа добавлена в избранное.");
    document.dispatchEvent(new Event("favoriteschange"));
});
