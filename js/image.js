export async function prepareImage(file) {
    const url = URL.createObjectURL(file);
    try {
        const photo = new Image();
        photo.src = url;
        await photo.decode();

        // Уменьшаем копию для хранения в браузере.
        const size = Math.min(1, 1200 / Math.max(photo.naturalWidth, photo.naturalHeight));
        const width = Math.max(1, Math.round(photo.naturalWidth * size));
        const height = Math.max(1, Math.round(photo.naturalHeight * size));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(photo, 0, 0, width, height);
        return { image: canvas.toDataURL("image/webp", 0.8), width, height };
    } finally {
        // Временная ссылка нужна только для чтения исходного файла.
        URL.revokeObjectURL(url);
    }
}
