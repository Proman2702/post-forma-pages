import { demoWorks, featuredIds, curatorChoiceId } from "./catalog.js";
import { allAuthors, artworkGrid, authorsCount, works, worksCount } from "./cards.js";

// Статическое содержимое главной обновляется, когда есть работы из браузера.
const local = works.filter(work => work.local);
if (local.length) {
    document.getElementById("home-count").innerHTML = `${worksCount(works.length)} <span aria-hidden="true">/</span> ${authorsCount(allAuthors().length)}`;
    for (const link of document.querySelectorAll(".direction-grid a")) {
        const category = new URL(link.href).searchParams.get("category");
        link.querySelector(".direction-grid__count").textContent = worksCount(works.filter(work => work.category === category).length);
    }
    const recent = demoWorks.filter(work => !featuredIds.includes(work.id) && work.id !== curatorChoiceId)
        .sort((a, b) => b.year - a.year);
    const latest = [...local].reverse().concat(recent).slice(0, 4);
    document.querySelector('[aria-labelledby="latest-title"] .art-grid').outerHTML = artworkGrid(latest);
}
