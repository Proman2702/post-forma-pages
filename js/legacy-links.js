// Старые закладки открывают новые HTML-страницы. Новые ссылки сразу ведут на файлы.
if (location.hash.startsWith("#/")) {
    const [page, id] = location.hash.slice(2).split("/");
    const pages = { home: "index.html", gallery: "gallery.html", authors: "authors.html", favorites: "favorites.html",
        upload: "editor.html", about: "about.html" };
    let target;
    if (page === "gallery" && id === "mine") target = "my-works.html";
    else if (page === "gallery" && id) target = `gallery.html?category=${id}`;
    else if (page === "authors" && id) target = `author.html?id=${id}`;
    else if (page === "art" && id) target = `artwork.html?id=${id}`;
    else if (page === "edit" && id) target = `editor.html?id=${id}`;
    else if (Object.hasOwn(pages, page)) target = pages[page];
    else target = "404.html";
    location.replace(target);
}
