import { artworkGrid, works } from "./cards.js";
import { readFavorites } from "./storage.js";

const favorites = document.getElementById("favorite-results");
const empty = document.getElementById("saved-empty").innerHTML;

if (favorites) {
    function showFavorites() {
        const selected = readFavorites().map(id => works.find(work => work.id === id)).filter(Boolean);
        favorites.innerHTML = selected.length ? artworkGrid(selected, "Сохранённые произведения") : empty;
    }
    showFavorites();
    document.addEventListener("favoriteschange", showFavorites);
    // При возврате из кэша страницы заново читаем избранное из хранилища.
    window.addEventListener("pageshow", event => { if (event.persisted) showFavorites(); });
} else {
    const mine = works.filter(work => work.local).reverse();
    document.getElementById("my-add").hidden = !mine.length;
    document.getElementById("my-results").innerHTML = mine.length ? artworkGrid(mine, "Добавленные произведения") : empty;
}
