// Избранное состоит из коротких идентификаторов, поэтому помещается в localStorage.
export const favoritesKey = "post-forma:favorites";

export function readFavoriteIds() {
    try {
        const ids = JSON.parse(localStorage.getItem(favoritesKey) || "[]");
        return new Set(Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : []);
    } catch {
        return new Set();
    }
}

export function saveFavoriteIds(ids) {
    localStorage.setItem(favoritesKey, JSON.stringify([...ids]));
}

// IndexedDB хранит файл изображения вместе с остальными полями работы.
let databaseRequest;

function openGalleryDatabase() {
    if (!databaseRequest) {
        databaseRequest = new Promise((resolve, reject) => {
            const request = indexedDB.open("post-forma", 1);
            request.onupgradeneeded = () => {
                request.result.createObjectStore("works", { keyPath: "id" });
            };
            request.onsuccess = () => {
                const database = request.result;
                database.onversionchange = () => {
                    database.close();
                    databaseRequest = undefined;
                };
                resolve(database);
            };
            request.onerror = () => reject(request.error);
        }).catch((error) => {
            databaseRequest = undefined;
            throw error;
        });
    }
    return databaseRequest;
}

async function useWorkStore(mode, operation) {
    const database = await openGalleryDatabase();
    return new Promise((resolve, reject) => {
        const transaction = database.transaction("works", mode);
        const request = operation(transaction.objectStore("works"), transaction);
        // Запись считается сохранённой только после завершения транзакции.
        transaction.oncomplete = () => resolve(request.result);
        transaction.onabort = () => reject(transaction.error || new Error("Запись недоступна"));
    });
}

export function readLocalWorks() {
    return useWorkStore("readonly", (store) => store.getAll());
}

export function saveLocalWork(work, editing) {
    if (!editing) return useWorkStore("readwrite", (store) => store.add(work));
    return useWorkStore("readwrite", (store, transaction) => {
        const existing = store.getKey(work.id);
        existing.onsuccess = () => {
            // Если работа уже удалена в другой вкладке, правка не создаст её снова.
            if (existing.result === undefined) transaction.abort();
            else store.put(work);
        };
        return existing;
    });
}

export function deleteLocalWork(id) {
    return useWorkStore("readwrite", (store) => store.delete(id));
}
