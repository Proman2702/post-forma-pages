import { featuredIds } from "./catalog.js";
import { artworkGrid, authorFor, searchKey, works, worksCount } from "./cards.js";

const search = document.getElementById("gallery-search");
const category = document.getElementById("gallery-category");
const sort = document.getElementById("gallery-sort");
const results = document.getElementById("gallery-results");
const count = document.getElementById("gallery-count");

const query = new URLSearchParams(location.search);
search.value = query.get("q") || "";
category.value = query.get("category") || "all";
if (!category.value) category.value = "all";
sort.value = query.get("sort") || "exhibition";
if (!sort.value) sort.value = "exhibition";

function rank(work) {
    const position = featuredIds.indexOf(work.id);
    return position < 0 ? featuredIds.length : position;
}

function showResults() {
    const words = searchKey(search.value).trim().split(/\s+/).filter(Boolean);
    const matches = works.filter(work => {
        const text = searchKey(`${work.title} ${authorFor(work).name}`);
        return (category.value === "all" || category.value === work.category)
            && words.every(word => text.includes(word));
    });
    matches.sort((a, b) => {
        const byName = a.title.localeCompare(b.title, "ru", { sensitivity: "base" });
        if (sort.value === "title") return byName;
        if (sort.value === "oldest") return a.year - b.year || byName;
        if (sort.value === "newest") return b.year - a.year || byName;
        return rank(a) - rank(b) || b.year - a.year || byName;
    });
    count.textContent = worksCount(matches.length);
    results.innerHTML = matches.length ? artworkGrid(matches, "Найденные произведения") : `
        <div class="empty-state">
            <h2>Работы не найдены</h2><p>Измените запрос или выберите другое направление.</p>
            <button type="button" class="button button--outline" id="reset-filters">Сбросить фильтры</button>
        </div>`;
}

// Адрес хранит выбранные фильтры, поэтому ссылку можно открыть с теми же настройками.
function updateFilters() {
    const params = new URLSearchParams();
    if (search.value) params.set("q", search.value);
    if (category.value !== "all") params.set("category", category.value);
    if (sort.value !== "exhibition") params.set("sort", sort.value);
    history.replaceState(null, "", params.size ? `?${params}` : "gallery.html");
    showResults();
}

search.addEventListener("input", updateFilters);
category.addEventListener("change", updateFilters);
sort.addEventListener("change", updateFilters);
results.addEventListener("click", event => {
    if (event.target.id !== "reset-filters") return;
    search.value = "";
    category.value = "all";
    updateFilters();
    search.focus();
});
showResults();
