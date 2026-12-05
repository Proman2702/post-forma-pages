import { categories } from "./catalog.js";
import { saveLocalWork, deleteLocalWork } from "./storage.js";
import { escapeHtml, artUrl, imageUrl } from "./markup.js";

const maxImageSize = 12 * 1024 * 1024;
const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];

let releasePreview;

export function closeEditor() {
    releasePreview?.();
    releasePreview = undefined;
}

export function renderEditor(main, work, onSaved, showStatus) {
    const editing = Boolean(work);
    const title = editing ? "Редактировать работу" : "Добавить работу";
    const maxYear = new Date().getFullYear();
    const cancelUrl = editing ? artUrl(work) : "#/gallery/mine";
    main.innerHTML = `
        <section class="container page">
            <a class="back-link" href="${cancelUrl}">${editing ? "К работе" : "К моим работам"}</a>
            <div class="page__head">
                <h1>${title}</h1>
                <p>Работа сохранится в этом браузере. Все поля обязательны.</p>
            </div>
            <form id="art-editor" class="editor" novalidate>
                <div class="editor__media">
                    <h2>Изображение</h2>
                    <div class="editor__file-control">
                        <input type="file" id="work-image" accept="image/jpeg,image/png,image/webp" hidden>
                        <button class="button button--outline" id="choose-image" type="button" aria-describedby="image-help image-error">
                            ${editing ? "Заменить изображение" : "Выбрать изображение"}
                        </button>
                        <span id="image-name" class="editor__image-name" role="status">${editing ? "Сохранённое изображение" : "Файл не выбран"}</span>
                    </div>
                    <p class="field__help" id="image-help">JPG, PNG или WebP, до 12 МБ.</p>
                    <p class="field__error" id="image-error" role="alert" hidden></p>
                    <div class="editor__preview" id="upload-preview" ${editing ? "" : "hidden"}>
                        <img id="image-preview" alt="Предпросмотр изображения" ${editing ? `src="${escapeHtml(imageUrl(work))}"` : ""}>
                    </div>
                </div>
                <div class="editor__fields">
                    <div class="field">
                        <label for="work-title">Название</label>
                        <input id="work-title" name="title" type="text" maxlength="100" required
                            value="${escapeHtml(work?.title)}" aria-describedby="title-error">
                        <p class="field__error" id="title-error" hidden></p>
                    </div>
                    <div class="field">
                        <label for="work-author">Имя автора</label>
                        <input id="work-author" name="author" type="text" maxlength="80" required
                            value="${escapeHtml(work?.authorName)}" aria-describedby="author-error">
                        <p class="field__error" id="author-error" hidden></p>
                    </div>
                    <div class="editor__short-fields">
                        <div class="field">
                            <label for="work-category">Направление</label>
                            <select id="work-category" name="category" required aria-describedby="category-error">
                                <option value="">Выберите направление</option>
                                ${Object.entries(categories).map(([key, name]) =>
                                    `<option value="${key}" ${key === work?.category ? "selected" : ""}>${name}</option>`
                                ).join("")}
                            </select>
                            <p class="field__error" id="category-error" hidden></p>
                        </div>
                        <div class="field">
                            <label for="work-year">Год</label>
                            <input id="work-year" name="year" type="number" inputmode="numeric" min="1900" max="${maxYear}"
                                step="1" required value="${work?.year ?? ""}" aria-describedby="year-error">
                            <p class="field__error" id="year-error" hidden></p>
                        </div>
                    </div>
                    <div class="field">
                        <label for="work-description">Описание</label>
                        <textarea id="work-description" name="description" rows="5" maxlength="1500" required
                            aria-describedby="description-help description-error">${escapeHtml(work?.description)}</textarea>
                        <p class="field__help" id="description-help">До 1500 символов.</p>
                        <p class="field__error" id="description-error" hidden></p>
                    </div>
                    <div class="form-actions">
                        <button class="button button--accent" id="save-work" type="submit">${editing ? "Сохранить изменения" : "Сохранить работу"}</button>
                        <a class="button button--outline" href="${cancelUrl}">Отмена</a>
                    </div>
                    <p class="field__error" id="save-error" role="alert" hidden></p>
                </div>
            </form>
        </section>`;
    connectEditor(work, maxYear, onSaved, showStatus);
    return title;
}

function showFieldError(control, message, text) {
    message.textContent = text;
    message.hidden = !text;
    if (text) control.setAttribute("aria-invalid", "true");
    else control.removeAttribute("aria-invalid");
}

function connectEditor(work, maxYear, onSaved, showStatus) {
    const form = document.querySelector("#art-editor");
    const input = document.querySelector("#work-image");
    const choose = document.querySelector("#choose-image");
    const imageError = document.querySelector("#image-error");
    const preview = document.querySelector("#image-preview");
    const previewFrame = document.querySelector("#upload-preview");
    const fileName = document.querySelector("#image-name");
    const submit = document.querySelector("#save-work");
    const saveError = document.querySelector("#save-error");
    let image = work?.image;
    let width = work?.width;
    let height = work?.height;
    let previewUrl = "";
    let imageProblem = "";
    let imageVersion = 0;
    let readingImage = false;

    releasePreview = () => {
        imageVersion++;
        if (previewUrl) URL.revokeObjectURL(previewUrl);
    };

    choose.addEventListener("click", () => input.click());
    input.addEventListener("change", async () => {
        const file = input.files[0];
        if (!file) return;
        const version = ++imageVersion;
        input.value = "";
        imageProblem = "";
        readingImage = false;
        if (!allowedImageTypes.includes(file.type)) imageProblem = "Выберите файл JPG, PNG или WebP.";
        else if (file.size > maxImageSize) imageProblem = "Файл больше 12 МБ. Выберите изображение меньшего размера.";
        showFieldError(choose, imageError, imageProblem);
        if (imageProblem) return;

        readingImage = true;
        const source = URL.createObjectURL(file);
        const testImage = new Image();
        testImage.src = source;
        try {
            await testImage.decode();
        } catch {
            URL.revokeObjectURL(source);
            if (version !== imageVersion) return;
            readingImage = false;
            imageProblem = "Изображение не открылось. Выберите другой файл.";
            showFieldError(choose, imageError, imageProblem);
            return;
        }
        if (version !== imageVersion) {
            URL.revokeObjectURL(source);
            return;
        }

        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = source;
        image = file;
        width = testImage.naturalWidth;
        height = testImage.naturalHeight;
        readingImage = false;
        preview.src = source;
        previewFrame.hidden = false;
        fileName.textContent = file.name;
        choose.textContent = "Заменить изображение";
        showFieldError(choose, imageError, "");
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (submit.disabled) return;
        const data = new FormData(form);
        const title = data.get("title").trim();
        const authorName = data.get("author").trim().replace(/\s+/g, " ");
        const category = data.get("category");
        const year = Number(data.get("year"));
        const description = data.get("description").trim();

        const errors = {
            title: title && title.length <= 100 ? "" : "Введите название до 100 символов.",
            author: authorName && authorName.length <= 80 ? "" : "Введите имя автора до 80 символов.",
            category: Object.hasOwn(categories, category) ? "" : "Выберите направление.",
            year: Number.isInteger(year) && year >= 1900 && year <= maxYear ? "" : `Укажите год от 1900 до ${maxYear}.`,
            description: description && description.length <= 1500 ? "" : "Введите описание до 1500 символов.",
        };
        let firstError;
        const fileMessage = imageProblem || (readingImage ? "Дождитесь загрузки предпросмотра."
            : image ? "" : "Выберите изображение для работы.");
        showFieldError(choose, imageError, fileMessage);
        if (fileMessage) firstError = choose;
        for (const [name, text] of Object.entries(errors)) {
            const control = form.elements.namedItem(name);
            showFieldError(control, document.querySelector(`#${name}-error`), text);
            if (text && !firstError) firstError = control;
        }
        if (firstError) {
            firstError.focus();
            return;
        }

        const record = {
            id: work?.id || `user-${crypto.randomUUID()}`,
            title, authorName, category, year, description, image, width, height,
        };
        submit.disabled = true;
        choose.disabled = true;
        saveError.hidden = true;
        try {
            await saveLocalWork(record, Boolean(work));
            onSaved(record);
            if (form.isConnected) location.hash = artUrl(record);
            showStatus(work ? "Изменения сохранены." : "Работа добавлена в галерею.", true);
        } catch {
            saveError.textContent = "Не удалось сохранить работу. Проверьте доступ к хранилищу браузера и попробуйте снова.";
            saveError.hidden = false;
        } finally {
            submit.disabled = false;
            choose.disabled = false;
        }
    });
}

export function localWorkActions(work) {
    return `
        <div class="artwork__actions artwork__actions--owned">
            <a class="button button--outline" href="#/edit/${encodeURIComponent(work.id)}">Редактировать</a>
            <button type="button" class="button button--outline button--danger" id="open-delete">Удалить</button>
        </div>
        <dialog class="delete-dialog" id="delete-dialog" aria-labelledby="delete-title" aria-describedby="delete-description">
            <h2 id="delete-title">Удалить работу?</h2>
            <p id="delete-description">«${escapeHtml(work.title)}» исчезнет из галереи и избранного в этом браузере.</p>
            <p id="delete-error" class="field__error" role="alert" hidden></p>
            <form method="dialog" class="form-actions">
                <button class="button button--outline" id="cancel-delete" autofocus>Отмена</button>
                <button class="button button--accent" id="confirm-delete" type="button">Удалить работу</button>
            </form>
        </dialog>`;
}

export function connectDeleteDialog(work, onDeleted, showStatus) {
    const dialog = document.querySelector("#delete-dialog");
    const open = document.querySelector("#open-delete");
    const cancel = document.querySelector("#cancel-delete");
    const confirm = document.querySelector("#confirm-delete");
    const error = document.querySelector("#delete-error");
    open.addEventListener("click", () => {
        error.hidden = true;
        dialog.showModal();
    });
    dialog.addEventListener("cancel", (event) => {
        if (confirm.disabled) event.preventDefault();
    });
    confirm.addEventListener("click", async () => {
        confirm.disabled = true;
        cancel.disabled = true;
        error.hidden = true;
        try {
            await deleteLocalWork(work.id);
        } catch {
            error.textContent = "Не удалось удалить работу. Попробуйте ещё раз.";
            error.hidden = false;
            confirm.disabled = false;
            cancel.disabled = false;
            return;
        }
        onDeleted(work.id);
        dialog.close();
        if (dialog.isConnected) location.hash = "#/gallery/mine";
        showStatus("Работа удалена.", true);
    });
}
