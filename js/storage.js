const worksKey = "post-forma:works";
const favoritesKey = "post-forma:favorites";

export async function readWorks() {
    try {
        const saved = localStorage.getItem(worksKey);
        if (saved !== null) return JSON.parse(saved);
        const { importOldWorks } = await import("./legacy-works.js");
        const works = await importOldWorks();
        // Другая вкладка могла закончить перенос, пока читалась старая база.
        const imported = localStorage.getItem(worksKey);
        if (imported !== null) return JSON.parse(imported);
        try { saveWorks(works); } catch { /* При нехватке места показываем прежние работы. */ }
        return works;
    } catch {
        return [];
    }
}

export function saveWorks(works) {
    localStorage.setItem(worksKey, JSON.stringify(works));
}

export function readFavorites() {
    try {
        return JSON.parse(localStorage.getItem(favoritesKey) || "[]");
    } catch {
        return [];
    }
}

export function saveFavorites(ids) {
    localStorage.setItem(favoritesKey, JSON.stringify(ids));
}
