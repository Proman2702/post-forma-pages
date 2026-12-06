import { prepareImage } from "./image.js";

// Этот модуль нужен только для переноса работ из прежней версии сайта.
function readOldWorks() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open("post-forma");
        // Отменяем создание старой базы, если в этом браузере её ещё нет.
        request.onupgradeneeded = () => {
            request.transaction.abort();
        };
        request.onerror = () => {
            if (request.error.name === "AbortError") resolve([]);
            else reject(request.error);
        };
        request.onsuccess = () => {
            const database = request.result;
            if (!database.objectStoreNames.contains("works")) {
                database.close();
                resolve([]);
                return;
            }
            const rows = database.transaction("works").objectStore("works").getAll();
            database.close();
            rows.onsuccess = () => resolve(rows.result);
            rows.onerror = () => reject(rows.error);
        };
    });
}

export async function importOldWorks() {
    const oldWorks = await readOldWorks();
    const works = [];
    for (const work of oldWorks) {
        works.push({ ...work, ...(await prepareImage(work.image)) });
    }
    return works;
}
