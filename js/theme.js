const themeKey = "post-forma:theme";

export function connectTheme() {
    const root = document.documentElement;
    const button = document.querySelector("#theme-toggle");
    const themeColor = document.querySelector('meta[name="theme-color"]');

    function applyTheme(dark) {
        root.dataset.theme = dark ? "dark" : "light";
        button.setAttribute("aria-pressed", String(dark));
        themeColor.content = dark ? "#161a18" : "#242725";
    }

    let savedTheme;
    try {
        savedTheme = localStorage.getItem(themeKey);
    } catch {
        // Если браузер ограничивает хранилище, тема действует до перезагрузки.
    }

    applyTheme(savedTheme === "dark");
    button.hidden = false;
    button.addEventListener("click", () => {
        const dark = root.dataset.theme !== "dark";
        applyTheme(dark);
        try {
            localStorage.setItem(themeKey, root.dataset.theme);
        } catch {
            // Переключение работает и при недоступном хранилище.
        }
    });

    window.addEventListener("storage", (event) => {
        if (event.key === themeKey || event.key === null) applyTheme(event.newValue === "dark");
    });
}
