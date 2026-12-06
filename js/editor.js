import { artUrl, showMissing } from "./cards.js";
import { prepareImage } from "./image.js";
import { readWorks, saveWorks } from "./storage.js";

const id = new URLSearchParams(location.search).get("id");
const work = id && (await readWorks()).find(item => item.id === id);

if (id && !work) showMissing("Работа для редактирования не найдена");
else connectEditor();

function connectEditor() {
    const form = document.getElementById("art-editor");
    const input = document.getElementById("work-image");
    const choose = document.getElementById("choose-image");
    const preview = document.getElementById("image-preview");
    const previewFrame = document.getElementById("upload-preview");
    const fileName = document.getElementById("image-name");
    const submit = document.getElementById("save-work");
    const saveError = document.getElementById("save-error");
    const field = name => form.elements.namedItem(name);
    const maxYear = new Date().getFullYear();
    field("year").max = maxYear;
    let previewUrl = "";

    if (work) {
        document.title = "Редактировать работу — POST.FORMA";
        document.getElementById("editor-title").textContent = "Редактировать работу";
        const back = document.getElementById("editor-back");
        back.textContent = "К работе";
        back.href = artUrl(work);
        form.querySelector(".form-actions a").href = artUrl(work);
        for (const name of ["title", "category", "year", "description"]) field(name).value = work[name];
        field("author").value = work.authorName;
        preview.src = work.image;
        previewFrame.hidden = false;
        choose.textContent = "Заменить изображение";
        fileName.textContent = "Сохранённое изображение";
        submit.textContent = "Сохранить изменения";
    }

    function showError(control, name, message) {
        const box = document.getElementById(`${name}-error`);
        box.textContent = message;
        box.hidden = !message;
        if (message) control.setAttribute("aria-invalid", "true");
        else control.removeAttribute("aria-invalid");
    }

    function checkFile(file) {
        if (!file) return work ? "" : "Выберите изображение для работы.";
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return "Выберите файл JPG, PNG или WebP.";
        if (file.size > 12 * 1024 * 1024) return "Файл больше 12 МБ. Выберите изображение меньшего размера.";
        return "";
    }

    choose.addEventListener("click", () => input.click());
    input.addEventListener("change", () => {
        const file = input.files[0];
        const error = checkFile(file);
        showError(choose, "image", error);
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = file && !error ? URL.createObjectURL(file) : "";
        const image = previewUrl || work?.image;
        if (image) preview.src = image;
        else preview.removeAttribute("src");
        previewFrame.hidden = !image;
        fileName.textContent = previewUrl ? file.name : work ? "Сохранённое изображение" : "Файл не выбран";
        choose.textContent = image ? "Заменить изображение" : "Выбрать изображение";
    });
    preview.addEventListener("error", () => {
        previewFrame.hidden = true;
        showError(choose, "image", "Изображение не открылось. Выберите другой файл.");
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();
        saveError.hidden = true;
        const file = input.files[0];
        showError(choose, "image", checkFile(file));
        const messages = {
            title: "Введите название до 100 символов.",
            author: "Введите имя автора до 80 символов.",
            category: "Выберите направление.",
            year: `Укажите год от 1900 до ${maxYear}.`,
            description: "Введите описание до 1500 символов.",
        };
        for (const name of Object.keys(messages)) {
            const control = field(name);
            showError(control, name, control.validity.valid && control.value.trim() ? "" : messages[name]);
        }
        const firstError = form.querySelector('[aria-invalid="true"]');
        if (firstError) {
            firstError.focus();
            return;
        }

        submit.disabled = true;
        choose.disabled = true;
        try {
            let picture;
            try {
                // При редактировании без замены файла сохраняются прежнее изображение и его размеры.
                picture = file ? await prepareImage(file) : { image: work.image, width: work.width, height: work.height };
            } catch {
                showError(choose, "image", "Изображение не открылось. Выберите другой файл.");
                return;
            }
            const record = {
                id: work?.id || `user-${crypto.randomUUID()}`,
                title: field("title").value.trim(), authorName: field("author").value.trim().replace(/\s+/g, " "),
                category: field("category").value, year: Number(field("year").value),
                description: field("description").value.trim(), ...picture,
            };
            const records = await readWorks();
            const updated = work ? records.map(item => item.id === id ? record : item) : [...records, record];
            if (work && !records.some(item => item.id === id)) {
                location.assign("my-works.html");
                return;
            }
            saveWorks(updated);
            location.assign(artUrl(record));
        } catch {
            saveError.textContent = "Не удалось сохранить работу. Проверьте, достаточно ли места в хранилище браузера.";
            saveError.hidden = false;
        } finally {
            submit.disabled = false;
            choose.disabled = false;
        }
    });
}
