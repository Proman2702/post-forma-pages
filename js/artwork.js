import { categories } from "./catalog.js";
import { artImage, artworkGrid, authorFor, authorUrl, favoriteButton, showMissing, works } from "./cards.js";
import { readFavorites, readWorks, saveFavorites, saveWorks } from "./storage.js";

const id = new URLSearchParams(location.search).get("id");
const work = works.find(item => item.id === id);
if (work) showArtwork();
else showMissing("Произведение не найдено");

function showArtwork() {
    const author = authorFor(work);
    document.title = `${work.title} — POST.FORMA`;
    document.getElementById("artwork-title").textContent = work.title;
    const authorLink = document.getElementById("artwork-author");
    authorLink.textContent = author.name;
    authorLink.href = authorUrl(author);
    document.getElementById("artwork-image").innerHTML = artImage(work, false);
    const [year, category] = document.querySelectorAll(".artwork__data dd");
    year.textContent = work.year;
    category.textContent = categories[work.category];
    document.querySelector(".artwork__description").textContent = work.description;
    document.getElementById("artwork-favorite").innerHTML = favoriteButton(work, true);

    const related = works.filter(item => item.id !== id && item.authorId === author.id).slice(0, 3);
    if (related.length) {
        document.getElementById("related-results").innerHTML = artworkGrid(related);
        document.getElementById("artwork-related").hidden = false;
    }
    if (work.local) connectDelete();
    document.getElementById("artwork-detail").hidden = false;
}

// Удаление убирает запись из локального каталога и её идентификатор из избранного.
function connectDelete() {
    const back = document.getElementById("artwork-back");
    back.href = "my-works.html";
    back.textContent = "К моим работам";
    document.getElementById("artwork-edit").href = `editor.html?id=${encodeURIComponent(id)}`;
    document.getElementById("artwork-owned").hidden = false;
    const dialog = document.getElementById("delete-dialog");
    const error = document.getElementById("delete-error");
    const confirm = document.getElementById("confirm-delete");
    document.getElementById("delete-description").textContent = `«${work.title}» исчезнет из галереи и избранного в этом браузере.`;
    document.getElementById("open-delete").addEventListener("click", () => dialog.showModal());
    confirm.addEventListener("click", async () => {
        confirm.disabled = true;
        try {
            const records = await readWorks();
            saveWorks(records.filter(item => item.id !== id));
            saveFavorites(readFavorites().filter(item => item !== id));
            location.assign("my-works.html");
        } catch {
            error.textContent = "Не удалось удалить работу. Попробуйте ещё раз.";
            error.hidden = false;
            confirm.disabled = false;
        }
    });
}
