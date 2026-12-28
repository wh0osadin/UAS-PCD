
const upload = document.getElementById("upload");

const originalCanvas = document.getElementById("original");
const brightnessCanvas = document.getElementById("brightnessCanvas");
const contrastCanvas = document.getElementById("contrastCanvas");
const gammaCanvas = document.getElementById("gammaCanvas");
const histogramCanvas = document.getElementById("histogramCanvas");

let originalImageData = null;
let imageLoaded = false;

function clamp(value) {
    return Math.max(0, Math.min(255, value));
}

// UPLOAD GAMBAR

upload.addEventListener("change", function(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("Pilih file gambar yang valid.");
        return;
    }

    const image = new Image();
    const url = URL.createObjectURL(file);

    image.onload = function() {
        const maxSize = 800;
        const scale = Math.min(
            1,
            maxSize / Math.max(image.width, image.height)
        );

        const width = Math.round(image.width * scale);
        const height = Math.round(image.height * scale);

        originalCanvas.width = width;
        originalCanvas.height = height;

        const ctx = originalCanvas.getContext("2d");
        ctx.drawImage(image, 0, 0, width, height);

        originalImageData = ctx.getImageData(0, 0, width, height);
        imageLoaded = true;

        document.getElementById("status").textContent =
            "Gambar berhasil diunggah!";

        processAll();
        URL.revokeObjectURL(url);
    };

    image.onerror = function() {
        alert("Gambar gagal dibuka.");
        URL.revokeObjectURL(url);
    };

    image.src = url;
});

function showImage(canvas, imageData) {
    canvas.width = imageData.width;
    canvas.height = imageData.height;
    canvas.getContext("2d").putImageData(imageData, 0, 0);
}

function copyOriginal() {
    return new ImageData(
        new Uint8ClampedArray(originalImageData.data),
        originalImageData.width,
        originalImageData.height
    );
}

// 1. BRIGHTNESS ADJUSTMENT

function applyBrightness(value) {
    const result = copyOriginal();

    for (let i = 0; i < result.data.length; i += 4) {
        for (let c = 0; c < 3; c++) {
            result.data[i + c] =
                clamp(result.data[i + c] + value);
        }
    }

    return result;
}

// 2. CONTRAST ADJUSTMENT

function applyContrast(value) {
    const result = copyOriginal();

    const factor =
        (259 * (value + 255)) / (255 * (259 - value));

    for (let i = 0; i < result.data.length; i += 4) {
        for (let c = 0; c < 3; c++) {
            result.data[i + c] =
                clamp(factor * (result.data[i + c] - 128) + 128);
        }
    }

    return result;
}

// 3. GAMMA CORRECTION

function applyGamma(gamma) {
    const result = copyOriginal();

    for (let i = 0; i < result.data.length; i += 4) {
        for (let c = 0; c < 3; c++) {
            const normalized = result.data[i + c] / 255;

            result.data[i + c] =
                clamp(255 * Math.pow(normalized, gamma));
        }
    }

    return result;
}

// 4. HISTOGRAM EQUALIZATION

function applyHistogramEqualization() {
    const width = originalImageData.width;
    const height = originalImageData.height;
    const source = originalImageData.data;

    const result = copyOriginal();
    const histogram = new Array(256).fill(0);
    const grayValues = [];

    const totalPixels = width * height;

    for (let i = 0; i < source.length; i += 4) {
        const gray = Math.round(
            0.299 * source[i] +
            0.587 * source[i + 1] +
            0.114 * source[i + 2]
        );

        grayValues.push(gray);
        histogram[gray]++;
    }

    const cdf = [];
    let cumulative = 0;

    for (let i = 0; i < 256; i++) {
        cumulative += histogram[i];
        cdf[i] = cumulative;
    }

    let cdfMin = 0;

    for (let i = 0; i < 256; i++) {
        if (cdf[i] > 0) {
            cdfMin = cdf[i];
            break;
        }
    }

    const mapping = [];

    for (let i = 0; i < 256; i++) {
        mapping[i] = totalPixels === cdfMin
            ? i
            : Math.round(
                ((cdf[i] - cdfMin) /
                (totalPixels - cdfMin)) * 255
            );
    }

    let pixel = 0;

    for (let i = 0; i < result.data.length; i += 4) {
        const newGray = mapping[grayValues[pixel]];

        result.data[i] = newGray;
        result.data[i + 1] = newGray;
        result.data[i + 2] = newGray;

        pixel++;
    }

    return result;
}

// MENAMPILKAN SEMUA HASIL

function processAll() {
    if (!imageLoaded) return;

    const brightness = Number(
        document.getElementById("brightness").value
    );

    const contrast = Number(
        document.getElementById("contrast").value
    );

    const gamma = Number(
        document.getElementById("gamma").value
    );

    document.getElementById("brightnessValue").textContent =
        brightness;

    document.getElementById("contrastValue").textContent =
        contrast;

    document.getElementById("gammaValue").textContent =
        gamma.toFixed(1);

    showImage(brightnessCanvas, applyBrightness(brightness));
    showImage(contrastCanvas, applyContrast(contrast));
    showImage(gammaCanvas, applyGamma(gamma));
    showImage(histogramCanvas, applyHistogramEqualization());
}

// RESET

function resetControls() {
    document.getElementById("brightness").value = 0;
    document.getElementById("contrast").value = 0;
    document.getElementById("gamma").value = 1;

    processAll();
}

// DOWNLOAD

function downloadResults() {
    if (!imageLoaded) {
        alert("Upload gambar terlebih dahulu!");
        return;
    }

    const canvases = [
        originalCanvas,
        brightnessCanvas,
        contrastCanvas,
        gammaCanvas,
        histogramCanvas
    ];

    const names = [
        "gambar_asli",
        "brightness",
        "contrast",
        "gamma",
        "histogram_equalization"
    ];

    canvases.forEach((canvas, index) => {
        const link = document.createElement("a");
        link.download = names[index] + ".png";
        link.href = canvas.toDataURL("image/png");
        link.click();
    });
}

// EVENT SLIDER DAN BUTTON

document.getElementById("brightness")
    .addEventListener("input", processAll);

document.getElementById("contrast")
    .addEventListener("input", processAll);

document.getElementById("gamma")
    .addEventListener("input", processAll);

document.getElementById("resetBtn")
    .addEventListener("click", resetControls);

document.getElementById("downloadBtn")
    .addEventListener("click", downloadResults);
