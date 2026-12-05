import { categories, demoAuthors, demoWorks, featuredIds, popularIds, curatorChoiceId } from "./catalog.js";
import { favoritesKey, readFavoriteIds, saveFavoriteIds, readLocalWorks } from "./storage.js";
import { renderEditor, closeEditor, localWorkActions, connectDeleteDialog } from "./editor.js";
import { escapeHtml, artUrl, imageUrl } from "./markup.js";
import { connectTheme } from "./theme.js";

const main = document.querySelector("#content");
const primaryNav = document.querySelector("#primary-nav");
const menuToggle = document.querySelector(".site-header__menu-toggle");
const galleryFilters = { search: "", category: "all", sort: "exhibition" };
const russianNames = new Intl.Collator("ru", { sensitivity: "base" });
const russianCount = new Intl.PluralRules("ru");
const appStatus = document.querySelector("#app-status");
let favoriteIds = readFavoriteIds();
let uploadedWorks = [];
let statusTimer;

function showStatus(message, visible = false) {
    clearTimeout(statusTimer);
    appStatus.classList.toggle("u-sr-only", !visible);
    appStatus.textContent = message;
    if (visible) statusTimer = setTimeout(() => showStatus(""), 6000);
}

function getWorks() {
    return [...demoWorks, ...uploadedWorks];
}

function getAuthors() {
    const localAuthors = new Map();
    for (const work of uploadedWorks) {
        if (!localAuthors.has(work.authorId)) localAuthors.set(work.authorId, authorFor(work));
    }
    return [...demoAuthors, ...localAuthors.values()];
}

function authorFor(work) {
    if (work.local) {
        return {
            id: work.authorId,
            name: work.authorName,
            specialty: "Автор добавленных работ",
            bio: "Произведения этого автора добавлены в выставку в вашем браузере.",
        };
    }
    return demoAuthors.find((author) => author.id === work.authorId);
}

function cacheLocalWork(record) {
    const existing = uploadedWorks.find((work) => work.id === record.id);
    if (existing) forgetLocalWork(existing.id);
    uploadedWorks.push({
        ...record,
        local: true,
        authorId: `local-${searchKey(record.authorName)}`,
        source: URL.createObjectURL(record.image),
    });
}

function forgetLocalWork(id) {
    const work = uploadedWorks.find((item) => item.id === id);
    if (work) URL.revokeObjectURL(work.source);
    uploadedWorks = uploadedWorks.filter((item) => item.id !== id);
}

function onWorkDeleted(id) {
    forgetLocalWork(id);
    const next = readFavoriteIds();
    next.delete(id);
    favoriteIds = next;
    try {
        saveFavoriteIds(next);
    } catch {
        // Запись уже удалена из каталога, поэтому закладка на неё не отображается.
    }
}

function authorUrl(author) {
    return `#/authors/${encodeURIComponent(author.id)}`;
}

function artImage(work, lazy = true) {
    const width = work.width || (work.id === "shore" ? 1536 : 1200);
    const height = work.height || (work.id === "shore" ? 1024 : 900);
    const source = lazy && !work.local ? `assets/thumbs/${work.id}.webp` : imageUrl(work);
    return `<img src="${escapeHtml(source)}" alt="${escapeHtml(work.alt || work.title)}"
        width="${width}" height="${height}" ${lazy ? 'loading="lazy"' : 'fetchpriority="high"'}>`;
}

function favoriteButton(work, showText = false) {
    const saved = favoriteIds.has(work.id);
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
                        <a class="category-tag" href="#/gallery/${work.category}">${categories[work.category]}</a>
                    </p>
                </div>
                ${favoriteButton(work)}
            </div>
        </article>`;
}

function artworkGrid(works, heading = "") {
    const title = heading ? `<h2 class="u-sr-only">${heading}</h2>` : "";
    return `${title}<div class="art-grid">${works.map(artworkCard).join("")}</div>`;
}

function worksCount(count) {
    const forms = { one: "работа", few: "работы", many: "работ", other: "работы" };
    return `${count} ${forms[russianCount.select(count)]}`;
}

function authorsCount(count) {
    const forms = { one: "автор", few: "автора", many: "авторов", other: "автора" };
    return `${count} ${forms[russianCount.select(count)]}`;
}

function authorRow(author) {
    const works = getWorks().filter((work) => work.authorId === author.id);
    const cover = works.find((work) => work.id === author.cover) || works[0];
    const source = cover.local ? imageUrl(cover) : `assets/thumbs/authors/${cover.id}.webp`;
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

function renderHome() {
    const works = getWorks();
    const featured = featuredIds.map((id) => demoWorks.find((work) => work.id === id));
    const choice = demoWorks.find((work) => work.id === curatorChoiceId);
    const recentDemo = demoWorks
        .filter((work) => !featuredIds.includes(work.id) && work.id !== choice.id)
        .sort((first, second) => second.year - first.year);
    const latest = [...uploadedWorks].reverse().concat(recentDemo).slice(0, 4);
    main.innerHTML = `
        <div class="container page page--home home">
            <section class="home__intro" aria-labelledby="home-title">
                <div>
                    <h1 id="home-title">Цифровое искусство</h1>
                    <p>Виртуальная выставка работ от фотомонтажа до генеративной графики.</p>
                </div>
                <div class="home__intro-entry">
                    <p>${worksCount(works.length)} <span aria-hidden="true">/</span> ${authorsCount(getAuthors().length)}</p>
                    <a class="button button--accent" href="#/gallery">Открыть коллекцию</a>
                </div>
            </section>

            <section class="home__section home__section--featured" aria-labelledby="featured-title">
                <div class="section-head"><h2 id="featured-title">Подборка выставки</h2></div>
                <div class="art-grid art-grid--featured">${featured.map(artworkCard).join("")}</div>
            </section>

            <section class="home__section" aria-labelledby="direction-title">
                <div class="section-head"><h2 id="direction-title">Направления</h2></div>
                <ul class="direction-grid">
                    ${Object.entries(categories).map(([key, name]) => `
                        <li>
                            <a href="#/gallery/${key}">
                                <span class="direction-grid__name">${name}</span>
                                <span class="direction-grid__count">${worksCount(works.filter((work) => work.category === key).length)}</span>
                            </a>
                        </li>`).join("")}
                </ul>
            </section>

            <section class="home__section home__section--authors" aria-labelledby="home-authors-title">
                <div class="section-head">
                    <h2 id="home-authors-title">Авторы</h2>
                    <a class="text-link" href="#/authors">Все авторы</a>
                </div>
                <div class="author-list">
                    ${popularIds.map((id) => authorRow(demoAuthors.find((author) => author.id === id))).join("")}
                </div>
            </section>

            <section class="home__section" aria-labelledby="latest-title">
                <div class="section-head"><h2 id="latest-title">Новые поступления</h2></div>
                ${artworkGrid(latest)}
            </section>

            <section class="home__section" aria-labelledby="curator-title">
                <div class="section-head"><h2 id="curator-title">Кураторский выбор</h2></div>
                <article class="curator-note">
                    <a class="image-link curator-note__image" href="${artUrl(choice)}" aria-label="Открыть произведение «${escapeHtml(choice.title)}»">
                        ${artImage(choice)}
                    </a>
                    <div class="curator-note__copy">
                        <h3>${escapeHtml(choice.title)}</h3>
                        <p>${escapeHtml(authorFor(choice).name)}, ${choice.year}</p>
                        <p>${escapeHtml(choice.description)}</p>
                    </div>
                    <a class="text-link" href="${artUrl(choice)}">Открыть работу</a>
                </article>
            </section>
        </div>`;
    return "Цифровое искусство";
}

function searchKey(value) {
    return String(value).normalize("NFC").toLocaleLowerCase("ru").replaceAll("ё", "е");
}

function categoryOptions() {
    const options = [["all", "Все направления"], ...Object.entries(categories)];
    return options.map(([key, name]) =>
        `<option value="${key}">${name}</option>`
    ).join("");
}

function renderGallery() {
    main.innerHTML = `
        <section class="container page page--collection gallery">
            <div class="page__head collection-head">
                <h1>Коллекция</h1>
                <p>Виртуальная выставка цифрового искусства.</p>
            </div>
            <div class="gallery__controls">
                <div class="field field--search">
                    <label for="gallery-search">Поиск</label>
                    <input type="search" id="gallery-search" maxlength="160" placeholder="Название или автор"
                        value="${escapeHtml(galleryFilters.search)}">
                </div>
                <div class="field field--direction">
                    <label for="gallery-category">Направление</label>
                    <select id="gallery-category">${categoryOptions()}</select>
                </div>
                <div class="field">
                    <label for="gallery-sort">Сортировка</label>
                    <select id="gallery-sort">
                        <option value="exhibition">Порядок выставки</option>
                        <option value="newest">Сначала новые</option>
                        <option value="oldest">Сначала ранние</option>
                        <option value="title">По названию</option>
                    </select>
                </div>
                <div class="gallery__tools">
                    <p id="gallery-count" class="results-count" role="status"></p>
                    <a class="text-link" href="#/gallery/mine">Мои работы</a>
                </div>
            </div>
            <div id="gallery-results"></div>
        </section>`;
    document.querySelector("#gallery-search").addEventListener("input", (event) => {
        galleryFilters.search = event.target.value;
        applyGalleryFilters();
    });
    const sort = document.querySelector("#gallery-sort");
    sort.value = galleryFilters.sort;
    sort.addEventListener("change", (event) => {
        galleryFilters.sort = event.target.value;
        applyGalleryFilters();
    });
    const category = document.querySelector("#gallery-category");
    category.value = galleryFilters.category;
    category.addEventListener("change", (event) => {
        galleryFilters.category = event.target.value;
        applyGalleryFilters();
    });
    updateGallery();
    return "Коллекция";
}

function emptyState(title, message, action) {
    return `<div class="empty-state"><h2>${title}</h2><p>${message}</p>${action}</div>`;
}

function applyGalleryFilters() {
    // После изменения фильтров ссылка направления не должна сбрасывать поиск при возврате.
    if (location.hash.startsWith("#/gallery/")) history.replaceState(null, "", "#/gallery");
    updateGallery();
}

function updateGallery() {
    const words = searchKey(galleryFilters.search).trim().split(/\s+/).filter(Boolean);
    const works = getWorks().filter((work) => {
        const byCategory = galleryFilters.category === "all" || work.category === galleryFilters.category;
        const searchText = searchKey(`${work.title} ${authorFor(work).name}`);
        return byCategory && words.every((word) => searchText.includes(word));
    });
    works.sort((first, second) => {
        const byTitle = russianNames.compare(first.title, second.title);
        if (galleryFilters.sort === "exhibition") {
            const firstIndex = featuredIds.indexOf(first.id);
            const secondIndex = featuredIds.indexOf(second.id);
            const firstRank = firstIndex < 0 ? featuredIds.length : firstIndex;
            const secondRank = secondIndex < 0 ? featuredIds.length : secondIndex;
            return firstRank - secondRank || second.year - first.year || byTitle;
        }
        if (galleryFilters.sort === "title") return byTitle;
        if (galleryFilters.sort === "oldest") return first.year - second.year || byTitle;
        return second.year - first.year || byTitle;
    });
    document.querySelector("#gallery-count").textContent = worksCount(works.length);
    const results = document.querySelector("#gallery-results");
    results.innerHTML = works.length ? artworkGrid(works, "Найденные произведения") : emptyState(
        "Работы не найдены",
        "Измените запрос или выберите другое направление.",
        '<button type="button" class="button button--outline" id="reset-filters">Сбросить фильтры</button>'
    );
    results.querySelector("#reset-filters")?.addEventListener("click", () => {
        galleryFilters.search = "";
        galleryFilters.category = "all";
        const search = document.querySelector("#gallery-search");
        search.value = "";
        document.querySelector("#gallery-category").value = "all";
        applyGalleryFilters();
        search.focus();
    });
}

function renderFavorites() {
    main.innerHTML = `
        <section class="container page">
            <div class="page__head">
                <h1>Избранное</h1>
                <p>Работы, которые вы сохранили в этом браузере.</p>
            </div>
            <div id="favorite-results"></div>
        </section>`;
    updateFavorites();
    return "Избранное";
}

function updateFavorites() {
    const results = document.querySelector("#favorite-results");
    const works = [...favoriteIds].map((id) => getWorks().find((work) => work.id === id)).filter(Boolean);
    results.innerHTML = works.length ? artworkGrid(works, "Сохранённые произведения") : emptyState(
        "Здесь пока нет работ",
        "Нажмите на закладку рядом с понравившимся произведением, чтобы сохранить его.",
        '<a class="button button--accent" href="#/gallery">Открыть коллекцию</a>'
    );
}

function refreshFavoriteButtons() {
    main.querySelectorAll("[data-favorite]").forEach((button) => {
        const saved = favoriteIds.has(button.dataset.favorite);
        const label = button.querySelector(".favorite__label");
        button.setAttribute("aria-pressed", String(saved));
        if (label) label.textContent = saved ? "В избранном" : "В избранное";
    });
}

function toggleFavorite(button) {
    const work = getWorks().find((item) => item.id === button.dataset.favorite);
    if (!work) return;
    const next = readFavoriteIds();
    const wasSaved = next.delete(work.id);
    if (!wasSaved) next.add(work.id);
    try {
        saveFavoriteIds(next);
    } catch {
        showStatus("Не удалось обновить избранное. Проверьте настройки хранения данных в браузере.", true);
        return;
    }
    favoriteIds = next;
    showStatus(wasSaved ? "Работа удалена из избранного." : "Работа добавлена в избранное.");
    const results = document.querySelector("#favorite-results");
    if (results) {
        const position = [...results.querySelectorAll("[data-favorite]")].indexOf(button);
        updateFavorites();
        const remaining = results.querySelectorAll("[data-favorite]");
        const focusTarget = remaining[Math.min(position, remaining.length - 1)] || results.querySelector("a");
        focusTarget?.focus({ preventScroll: true });
    } else {
        refreshFavoriteButtons();
    }
}

function renderAuthors() {
    const authors = [...getAuthors()].sort((first, second) => russianNames.compare(first.name, second.name));
    main.innerHTML = `
        <section class="container page">
            <div class="page__head page__head--split">
                <h1>Авторы</h1>
                <span class="results-count">${authorsCount(authors.length)}</span>
            </div>
            <h2 class="u-sr-only">Список авторов</h2>
            <div class="author-list">${authors.map(authorRow).join("")}</div>
        </section>`;
    return "Авторы";
}

function renderMyWorks() {
    main.innerHTML = `
        <section class="container page">
            <a class="back-link" href="#/gallery">К коллекции</a>
            <div class="page__head page__head--split">
                <div>
                    <h1>Мои работы</h1>
                    <p>Здесь собраны произведения, которые вы добавили в этом браузере.</p>
                </div>
                ${uploadedWorks.length ? '<a class="button button--accent" href="#/upload">Добавить работу</a>' : ""}
            </div>
            ${uploadedWorks.length ? artworkGrid([...uploadedWorks].reverse(), "Добавленные произведения") : emptyState(
                "Ваш каталог пока пуст",
                "Загрузите изображение и заполните карточку произведения.",
                '<a class="button button--accent" href="#/upload">Добавить работу</a>'
            )}
        </section>`;
    return "Мои работы";
}

function renderAuthor(id) {
    const author = getAuthors().find((item) => item.id === id);
    if (!author) return renderNotFound("Автор не найден");
    const works = getWorks().filter((work) => work.authorId === id);
    main.innerHTML = `
        <section class="container page">
            <a class="back-link" href="#/authors">Все авторы</a>
            <div class="page__head page__head--author">
                <h1>${escapeHtml(author.name)}</h1>
                <p class="page__specialty">${escapeHtml(author.specialty)}</p>
                <p>${escapeHtml(author.bio)}</p>
            </div>
            <section class="artwork-related" aria-labelledby="author-works">
                <div class="section-head">
                    <h2 id="author-works">Произведения</h2>
                    <span class="results-count">${worksCount(works.length)}</span>
                </div>
                ${artworkGrid(works)}
            </section>
        </section>`;
    return author.name;
}

function renderArtwork(id) {
    const work = getWorks().find((item) => item.id === id);
    if (!work) return renderNotFound("Произведение не найдено");
    const author = authorFor(work);
    const related = getWorks().filter((item) => item.authorId === author.id && item.id !== id).slice(0, 3);
    main.innerHTML = `
        <section class="container page">
            <a class="back-link" href="${work.local ? "#/gallery/mine" : "#/gallery"}">${work.local ? "К моим работам" : "К коллекции"}</a>
            <div class="page__head page__head--artwork">
                <h1>${escapeHtml(work.title)}</h1>
                <p><a class="author-link" href="${authorUrl(author)}">${escapeHtml(author.name)}</a></p>
            </div>
            <div class="artwork">
                <figure class="artwork__image">${artImage(work, false)}</figure>
                <div class="detail-info">
                    <dl class="artwork__data">
                        <div><dt>Год</dt><dd>${work.year}</dd></div>
                        <div><dt>Направление</dt><dd>${categories[work.category]}</dd></div>
                    </dl>
                    <p class="artwork__description">${escapeHtml(work.description)}</p>
                    <div class="artwork__actions">${favoriteButton(work, true)}</div>
                    ${work.local ? localWorkActions(work) : ""}
                </div>
            </div>
            ${related.length ? `
                <section class="artwork-related" aria-labelledby="related-title">
                    <div class="section-head"><h2 id="related-title">Другие работы автора</h2></div>
                    ${artworkGrid(related)}
                </section>` : ""}
        </section>`;
    if (work.local) connectDeleteDialog(work, onWorkDeleted, showStatus);
    return work.title;
}

function renderAbout() {
    main.innerHTML = `
        <section class="container page">
            <div class="page__head">
                <h1>О выставке</h1>
                <p>POST.FORMA — виртуальная выставка цифрового искусства. В коллекции соседствуют фотомонтаж, 3D-графика, коллаж, глитч-арт и генеративные работы.</p>
            </div>
            <div class="about">
                <div class="about__copy">
                    <section>
                        <h2>Тема выставки</h2>
                        <p>В выставке собраны работы, которые меняют знакомые объекты и пространства. Камень становится геометрической фигурой, помеха — частью композиции, а линии на экране напоминают карту несуществующей местности.</p>
                    </section>
                    <section>
                        <h2>Коллекция</h2>
                        <p>Демонстрационные авторы и их биографии вымышлены. Изображения созданы для проекта с помощью генерации изображений и алгоритмической графики.</p>
                        <a class="text-link" href="#/gallery">Открыть коллекцию</a>
                    </section>
                    <section>
                        <h2>Ваши работы</h2>
                        <p>Добавленное произведение и избранные работы сохраняются в этом браузере. Если открыть сайт на другом устройстве, там будет своя подборка.</p>
                    </section>
                    <section>
                        <h2>Контакты</h2>
                        <a class="text-link" href="https://vk.com/proman2702">vk.com/proman2702</a>
                    </section>
                </div>
                <figure class="about__image"><img src="assets/art/rooms.webp" width="1448" height="1086" alt="Холодный свет на ступенях пустой бетонной лестницы"></figure>
            </div>
        </section>`;
    return "О выставке";
}

function renderNotFound(message = "Страница не найдена") {
    main.innerHTML = `
        <section class="container page">
            <div class="page__head"><h1>${message}</h1><p>Проверьте ссылку или вернитесь к каталогу выставки.</p></div>
            <a class="button button--accent" href="#/gallery">Открыть коллекцию</a>
        </section>`;
    return message;
}

function setMenu(open) {
    primaryNav.classList.toggle("site-header__nav--open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.textContent = open ? "Закрыть" : "Меню";
}

function renderRoute(moveFocus = false) {
    closeEditor();
    const hash = location.hash.startsWith("#/") ? location.hash.slice(2) : "home";
    const [page, encodedId] = hash.split("/");
    let activePage = page;
    let title;
    try {
        const id = decodeURIComponent(encodedId || "");
        switch (page) {
            case "home": title = renderHome(); break;
            case "gallery":
                if (Object.hasOwn(categories, id)) {
                    galleryFilters.category = id;
                    galleryFilters.search = "";
                }
                title = id === "mine" ? renderMyWorks() : renderGallery();
                break;
            case "authors": title = id ? renderAuthor(id) : renderAuthors(); break;
            case "art": title = renderArtwork(id); activePage = "gallery"; break;
            case "favorites": title = renderFavorites(); break;
            case "upload": title = renderEditor(main, null, cacheLocalWork, showStatus); break;
            case "edit": {
                const work = uploadedWorks.find((item) => item.id === id);
                title = work ? renderEditor(main, work, cacheLocalWork, showStatus) : renderNotFound("Работа для редактирования не найдена");
                break;
            }
            case "about": title = renderAbout(); break;
            default: title = renderNotFound();
        }
    } catch (error) {
        if (!(error instanceof URIError)) throw error;
        title = renderNotFound();
    }

    document.title = `${title} — POST.FORMA`;
    primaryNav.querySelectorAll("a").forEach((link) => {
        if (link.getAttribute("href") === `#/${activePage}`) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
    });
    setMenu(false);
    if (moveFocus) {
        window.scrollTo(0, 0);
        main.focus({ preventScroll: true });
    }
}

menuToggle.addEventListener("click", () => setMenu(menuToggle.getAttribute("aria-expanded") !== "true"));
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        menuToggle.focus();
    }
});
document.querySelector(".site-header__skip-link").addEventListener("click", (event) => {
    event.preventDefault();
    main.focus();
    main.scrollIntoView();
});
window.addEventListener("hashchange", () => renderRoute(true));
window.addEventListener("storage", (event) => {
    if (event.key !== favoritesKey && event.key !== null) return;
    favoriteIds = readFavoriteIds();
    if (document.querySelector("#favorite-results")) updateFavorites();
    else refreshFavoriteButtons();
});
main.addEventListener("click", (event) => {
    const button = event.target.closest("[data-favorite]");
    if (button) toggleFavorite(button);
});
primaryNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
});

async function startExhibition() {
    try {
        const records = await readLocalWorks();
        records.forEach(cacheLocalWork);
    } catch {
        showStatus("Не удалось открыть хранилище добавленных работ. Демонстрационный каталог доступен.", true);
    }
    renderRoute();
}

connectTheme();
startExhibition();
