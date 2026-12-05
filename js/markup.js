// Текст пользователя выводится как текст, даже когда карточка собрана из HTML.
export function escapeHtml(value) {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(value ?? "").replace(/[&<>"']/g, (character) => entities[character]);
}

export function artUrl(work) {
    return `#/art/${encodeURIComponent(work.id)}`;
}

export function imageUrl(work) {
    return work.local ? work.source : `assets/art/${work.id}.webp`;
}
