import { categories, demoAuthors, demoWorks } from "./catalog.js";
import { readWorks, readFavorites } from "./storage.js";

const russianCount = new Intl.PluralRules("ru");

export const works = [...demoWorks, ...(await readWorks()).map(work => ({
    ...work, local: true, authorId: `local-${searchKey(work.authorName)}`,
}))];

// Для поиска приводим буквы к нижнему регистру и считаем «е» и «ё» одинаковыми.
export function searchKey(value) {
    return value.normalize("NFC").toLocaleLowerCase("ru").replaceAll("ё", "е");
}

export function authorFor(work) {
    if (work.local) return {
        id: work.authorId,
        name: work.authorName,
        specialty: "Автор добавленных работ",
        bio: "Произведения этого автора добавлены в выставку в вашем браузере.",
    };
    return demoAuthors.find(author => author.id === work.authorId);
}

export function allAuthors() {
    const authors = [...demoAuthors];
    for (const work of works) {
        if (work.local && !authors.some(author => author.id === work.authorId)) {
            authors.push(authorFor(work));
        }
    }
    return authors;
}

// Пользовательский текст вставляется как текст, даже внутри HTML-шаблона.
function escapeHtml(value) {
    const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(value ?? "").replace(/[&<>"']/g, character => escapes[character]);
}

export function artUrl(work) {
    return `artwork.html?id=${encodeURIComponent(work.id)}`;
}

export function authorUrl(author) {
    return `author.html?id=${encodeURIComponent(author.id)}`;
}

export function artImage(work, lazy = true) {
    const width = work.width || (work.id === "shore" ? 1536 : 1200);
    const height = work.height || (work.id === "shore" ? 1024 : 900);
    const folder = lazy ? "thumbs" : "art";
    const source = work.local ? work.image : `assets/${folder}/${work.id}.webp`;
    return `<img src="${escapeHtml(source)}" alt="${escapeHtml(work.alt || work.title)}"
        width="${width}" height="${height}" ${lazy ? 'loading="lazy"' : 'fetchpriority="high"'}>`;
}

export function favoriteButton(work, showText = false) {
    const saved = readFavorites().includes(work.id);
    return `
        <button type="button" class="${showText ? "button button--outline favorite favorite--detail" : "favorite"}"
            data-favorite="${escapeHtml(work.id)}" aria-pressed="${saved}"
            aria-label="Избранное: «${escapeHtml(work.title)}»">
            <span class="favorite__icon" aria-hidden="true"></span>
            ${showText ? `<span class="favorite__label">${saved ? "В избранном" : "В избранное"}</span>` : ""}
        </button>`;
}

function artworkCard(work) {
    const author = authorFor(work);
    return `
        <article class="art-card">
            <a class="art-card__link" href="${artUrl(work)}" aria-label="Открыть произведение «${escapeHtml(work.title)}»">
                <span class="image-link art-card__image">${artImage(work)}</span>
                <h3>${escapeHtml(work.title)}</h3>
            </a>
            <div class="art-card__caption">
                <div class="art-card__meta">
                    <a class="author-link" href="${authorUrl(author)}">${escapeHtml(author.name)}</a>
                    <p class="art-card__context">
                        <span>${work.year}</span>
                        <a class="category-tag" href="gallery.html?category=${work.category}">${categories[work.category]}</a>
                    </p>
                </div>
                ${favoriteButton(work)}
            </div>
        </article>`;
}

export function artworkGrid(works, heading = "") {
    const title = heading ? `<h2 class="u-sr-only">${heading}</h2>` : "";
    return `${title}<div class="art-grid">${works.map(artworkCard).join("")}</div>`;
}

export function worksCount(count) {
    const forms = { one: "работа", few: "работы", many: "работ", other: "работы" };
    return `${count} ${forms[russianCount.select(count)]}`;
}

export function authorsCount(count) {
    const forms = { one: "автор", few: "автора", many: "авторов", other: "автора" };
    return `${count} ${forms[russianCount.select(count)]}`;
}

export function authorRow(author, allWorks) {
    const works = allWorks.filter((work) => work.authorId === author.id);
    const cover = works.find((work) => work.id === author.cover) || works[0];
    const source = cover.local ? cover.image : `assets/thumbs/authors/${cover.id}.webp`;
    return `
        <article class="author-row">
            <a href="${authorUrl(author)}" class="author-row__link">
                <span class="image-link author-row__thumbnail">
                    <img src="${escapeHtml(source)}" width="136" height="102" alt="" loading="lazy">
                </span>
                <h3 class="author-row__name">${escapeHtml(author.name)}</h3>
                <span class="author-row__medium">${escapeHtml(author.specialty)}</span>
                <span class="author-row__count">${worksCount(works.length)}</span>
            </a>
        </article>`;
}

export function showMissing(message) {
    const template = document.getElementById("missing-record");
    const content = template.content.cloneNode(true);
    content.querySelector("h1").textContent = message;
    document.getElementById("content").replaceChildren(content);
    document.title = `${message} — POST.FORMA`;
}
