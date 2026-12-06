import { allAuthors, artworkGrid, authorRow, authorsCount, showMissing, works, worksCount } from "./cards.js";

const authors = allAuthors().sort((a, b) => a.name.localeCompare(b.name, "ru", { sensitivity: "base" }));
// Модуль обслуживает и список авторов, и страницу автора с параметром id.
const list = document.querySelector(".author-list");
if (list) {
    document.querySelector(".results-count").textContent = authorsCount(authors.length);
    list.innerHTML = authors.map(author => authorRow(author, works)).join("");
} else {
    const id = new URLSearchParams(location.search).get("id");
    const author = authors.find(item => item.id === id);
    if (!author) {
        showMissing("Автор не найден");
    } else {
        document.title = `${author.name} — POST.FORMA`;
        document.getElementById("author-name").textContent = author.name;
        document.getElementById("author-specialty").textContent = author.specialty;
        document.getElementById("author-bio").textContent = author.bio;
        const collection = works.filter(work => work.authorId === id);
        document.querySelector(".results-count").textContent = worksCount(collection.length);
        document.getElementById("author-results").innerHTML = artworkGrid(collection);
        document.getElementById("author-detail").hidden = false;
    }
}
