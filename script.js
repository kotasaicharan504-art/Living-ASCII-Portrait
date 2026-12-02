
const photoInput = document.getElementById("photoInput");
const photoPreview = document.getElementById("photoPreview");
const previewContainer = document.getElementById("previewContainer");
const fileName = document.getElementById("fileName");
const startButton = document.getElementById("startButton");
const statusMessage = document.getElementById("statusMessage");

const asciiCanvas = document.getElementById("asciiCanvas");
const asciiContext = asciiCanvas.getContext("2d");
const asciiSection = document.querySelector(".ascii-section");

let uploadedPhoto = null;

const characters = "@#W$9876543210?!abc;:+=-,._ ";

// 1. Upload and preview photo
photoInput.addEventListener("change", function () {
    const file = this.files[0];

    if (!file) return;

    if (!["image/jpeg", "image/png"].includes(file.type)) {
        alert("Please upload a JPG or PNG image.");
        this.value = "";
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        alert("Image size must be below 10 MB.");
        this.value = "";
        return;
    }

    if (uploadedPhoto) {
        URL.revokeObjectURL(uploadedPhoto);
    }

    uploadedPhoto = URL.createObjectURL(file);

    photoPreview.onload = function () {
        previewContainer.style.display = "block";
        startButton.disabled = false;
        statusMessage.textContent = "Your photo is ready!";
    };

    photoPreview.onerror = function () {
        statusMessage.textContent = "Unable to preview this image.";
    };

    photoPreview.src = uploadedPhoto;
    fileName.textContent = file.name;
});

// 2. Start ASCII experience
startButton.addEventListener("click", function () {
    if (!uploadedPhoto) {
        statusMessage.textContent = "Please upload a photo first.";
        return;
    }

    startButton.disabled = true;
    statusMessage.textContent = "Loading your portrait...";

    const image = new Image();

    image.onload = function () {
        try {
            generateAscii(image);
        } catch (error) {
            console.error("ASCII generation error:", error);
            statusMessage.textContent =
                "Something went wrong. Please try another image.";
            startButton.disabled = false;
        }
    };

    image.onerror = function () {
        statusMessage.textContent = "Unable to load image. Try again.";
        startButton.disabled = false;
    };

    image.src = uploadedPhoto;
});

// 3. Generate ASCII portrait
function generateAscii(image) {
    statusMessage.textContent = "Creating your ASCII portrait...";

    const columns = 180;
    const fontSize = 8;
    const characterWidth = fontSize * 0.62;
    const characterHeight = fontSize * 1.2;

    const rows = Math.max(
        1,
        Math.floor((image.height / image.width) * columns * 0.5)
    );

    // Temporary canvas for image processing
    const tempCanvas = document.createElement("canvas");
    const tempContext = tempCanvas.getContext("2d", {
        willReadFrequently: true
    });

    tempCanvas.width = columns;
    tempCanvas.height = rows;

    tempContext.drawImage(image, 0, 0, columns, rows);

    const imageData = tempContext.getImageData(
        0, 0, columns, rows
    );

    const pixels = imageData.data;

    // Final canvas dimensions
    asciiCanvas.width = Math.ceil(columns * characterWidth);
    asciiCanvas.height = Math.ceil(rows * characterHeight);

    asciiCanvas.classList.remove("zoom-active");

    asciiContext.fillStyle = "#080812";
    asciiContext.fillRect(
        0, 0, asciiCanvas.width, asciiCanvas.height
    );

    asciiContext.font = `${fontSize}px monospace`;
    asciiContext.textBaseline = "top";

    // Convert pixels into characters
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < columns; x++) {
            const index = (y * columns + x) * 4;

            const red = pixels[index];
            const green = pixels[index + 1];
            const blue = pixels[index + 2];

            const brightness =
                0.299 * red +
                0.587 * green +
                0.114 * blue;

            const charIndex = Math.floor(
                (brightness / 255) * (characters.length - 1)
            );

            const character = characters[charIndex];

            const shade = Math.floor(brightness);

            const r = Math.min(255, 150 + shade * 0.35);
            const g = Math.min(255, 125 + shade * 0.40);
            const b = Math.min(255, 180 + shade * 0.29);

            asciiContext.fillStyle = `rgb(${r}, ${g}, ${b})`;

            asciiContext.fillText(
                character,
                x * characterWidth,
                y * characterHeight
            );
        }
    }

    // 4. Show ASCII artwork
    asciiSection.style.display = "block";

    asciiSection.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

    // 5. Save artwork before reveal animation
    const finalArtwork = document.createElement("canvas");

    finalArtwork.width = asciiCanvas.width;
    finalArtwork.height = asciiCanvas.height;

    const finalContext = finalArtwork.getContext("2d");
    finalContext.drawImage(asciiCanvas, 0, 0);

    // 6. Reveal animation
    asciiContext.clearRect(
        0, 0, asciiCanvas.width, asciiCanvas.height
    );

    statusMessage.textContent = "Revealing your digital portrait...";

    const startTime = performance.now();
    const duration = 3000;

    function animateReveal(currentTime) {
        const progress = Math.min(
            (currentTime - startTime) / duration,
            1
        );

        const eased = 1 - Math.pow(1 - progress, 3);

        const revealWidth = Math.floor(
            asciiCanvas.width * eased
        );

        asciiContext.clearRect(
            0, 0, asciiCanvas.width, asciiCanvas.height
        );

        if (revealWidth > 0) {
            asciiContext.drawImage(
                finalArtwork,
                0, 0, revealWidth, asciiCanvas.height,
                0, 0, revealWidth, asciiCanvas.height
            );
        }

        if (progress < 1) {
            requestAnimationFrame(animateReveal);
        } else {
            // 7. Cinematic zoom
            statusMessage.textContent =
                "Your ASCII portrait is ready!";

            setTimeout(() => {
                asciiCanvas.classList.add("zoom-active");

                setTimeout(() => {
                    asciiCanvas.classList.remove("zoom-active");
                    startButton.disabled = false;
                }, 2500);

            }, 300);
        }
    }

    requestAnimationFrame(animateReveal);
}

// 8. Mouse interaction
let mouseX = 0;
let mouseY = 0;

asciiSection.addEventListener("mousemove", function (event) {
    const rect = asciiCanvas.getBoundingClientRect();

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    mouseX = (event.clientX - centerX) / rect.width;
    mouseY = (event.clientY - centerY) / rect.height;

    const moveX = mouseX * 8;
    const moveY = mouseY * 8;

    asciiCanvas.style.translate = `${moveX}px ${moveY}px`;
});

asciiSection.addEventListener("mouseleave", function () {
    asciiCanvas.style.translate = "0px 0px";
});

// PHASE 6 - Download, Share and Reset

const downloadButton = document.getElementById("downloadButton");
const shareButton = document.getElementById("shareButton");
const resetButton = document.getElementById("resetButton");

// Download ASCII portrait
downloadButton.addEventListener("click", function () {
    if (!asciiCanvas.width || !asciiCanvas.height) {
        statusMessage.textContent = "Generate a portrait first!";
        return;
    }

    const link = document.createElement("a");

    link.download = "my-ascii-portrait.png";
    link.href = asciiCanvas.toDataURL("image/png");

    link.click();

    statusMessage.textContent = "Portrait downloaded successfully!";
});

// Share ASCII portrait
shareButton.addEventListener("click", async function () {
    if (!asciiCanvas.width || !asciiCanvas.height) {
        statusMessage.textContent = "Generate a portrait first!";
        return;
    }

    try {
        const blob = await new Promise(resolve =>
            asciiCanvas.toBlob(resolve, "image/png")
        );

        if (!blob) {
            throw new Error("Could not create image file");
        }

        const file = new File(
            [blob],
            "my-ascii-portrait.png",
            { type: "image/png" }
        );

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
                files: [file],
                title: "My ASCII Portrait",
                text: "Check out my living ASCII portrait!"
            });
        } else {
            await navigator.clipboard.writeText(
                "I created a Living ASCII Portrait!"
            );

            statusMessage.textContent =
                "Sharing is unavailable here. Share text copied!";
        }
    } catch (error) {
        console.error(error);

        if (error.name !== "AbortError") {
            statusMessage.textContent =
                "Unable to share. Try downloading instead.";
        }
    }
});

// Reset and create another portrait
resetButton.addEventListener("click", function () {
    if (uploadedPhoto) {
        URL.revokeObjectURL(uploadedPhoto);
    }

    uploadedPhoto = null;

    photoInput.value = "";
    photoPreview.removeAttribute("src");

    previewContainer.style.display = "none";
    asciiSection.style.display = "none";

    asciiContext.clearRect(
        0, 0, asciiCanvas.width, asciiCanvas.height
    );

    asciiCanvas.classList.remove("zoom-active");
    asciiCanvas.style.translate = "0px 0px";

    startButton.disabled = true;

    statusMessage.textContent =
        "Upload a new photo to begin!";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
});
