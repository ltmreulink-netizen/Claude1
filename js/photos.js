/**
 * Photo handling module for Contego Huisinspectie
 * Handles photo capture, display, and collage generation
 */

// Store photos per category
const photoStore = {
    inboedel: [],
    meterstanden: [],
};

/**
 * Add photos from file input
 */
function addPhotos(event, category) {
    const files = event.target.files;
    if (!files.length) return;

    for (const file of files) {
        const reader = new FileReader();
        reader.onload = function (e) {
            const photoData = {
                id: Date.now() + Math.random().toString(36).substr(2, 9),
                dataUrl: e.target.result,
                name: file.name,
            };

            if (!photoStore[category]) {
                photoStore[category] = [];
            }
            photoStore[category].push(photoData);
            renderPhotoGrid(category);

            if (category === 'inboedel') {
                generateCollage('inboedel');
            }
        };
        reader.readAsDataURL(file);
    }

    // Reset the input so the same file can be selected again
    event.target.value = '';
}

/**
 * Render the photo grid for a category
 */
function renderPhotoGrid(category) {
    const grid = document.getElementById('photo-grid-' + category);
    if (!grid) return;

    grid.innerHTML = '';

    photoStore[category].forEach(function (photo) {
        const item = document.createElement('div');
        item.className = 'photo-item';
        item.innerHTML =
            '<img src="' + photo.dataUrl + '" alt="Foto">' +
            '<button class="photo-remove" onclick="removePhoto(\'' + category + '\', \'' + photo.id + '\')" title="Verwijderen">&times;</button>';
        grid.appendChild(item);
    });
}

/**
 * Remove a photo from a category
 */
function removePhoto(category, photoId) {
    photoStore[category] = photoStore[category].filter(function (p) {
        return p.id !== photoId;
    });
    renderPhotoGrid(category);

    if (category === 'inboedel') {
        generateCollage('inboedel');
    }
}

/**
 * Generate a collage from photos in a category
 */
function generateCollage(category) {
    var photos = photoStore[category];
    var previewContainer = document.getElementById('collage-preview-' + category);
    var canvas = document.getElementById('collage-canvas-' + category);

    if (!photos || photos.length === 0) {
        if (previewContainer) previewContainer.style.display = 'none';
        return;
    }

    if (!previewContainer || !canvas) return;

    previewContainer.style.display = 'block';
    var ctx = canvas.getContext('2d');

    var count = photos.length;
    var cols = Math.ceil(Math.sqrt(count));
    var rows = Math.ceil(count / cols);

    var cellSize = 200;
    var padding = 4;
    var canvasWidth = cols * (cellSize + padding) + padding;
    var canvasHeight = rows * (cellSize + padding) + padding;

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    // White background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    var loaded = 0;
    photos.forEach(function (photo, index) {
        var img = new Image();
        img.onload = function () {
            var col = index % cols;
            var row = Math.floor(index / cols);
            var x = padding + col * (cellSize + padding);
            var y = padding + row * (cellSize + padding);

            // Draw white cell background
            ctx.fillStyle = '#f5f5f5';
            ctx.fillRect(x, y, cellSize, cellSize);

            // Calculate cover dimensions
            var scale = Math.max(cellSize / img.width, cellSize / img.height);
            var drawWidth = img.width * scale;
            var drawHeight = img.height * scale;
            var offsetX = x + (cellSize - drawWidth) / 2;
            var offsetY = y + (cellSize - drawHeight) / 2;

            ctx.save();
            ctx.beginPath();
            ctx.rect(x, y, cellSize, cellSize);
            ctx.clip();
            ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
            ctx.restore();

            loaded++;
        };
        img.src = photo.dataUrl;
    });
}

/**
 * Get collage as data URL
 */
function getCollageDataUrl(category) {
    var canvas = document.getElementById('collage-canvas-' + category);
    if (!canvas || !photoStore[category] || photoStore[category].length === 0) {
        return null;
    }
    return canvas.toDataURL('image/jpeg', 0.85);
}

/**
 * Resize an image data URL to a maximum dimension
 */
function resizeImage(dataUrl, maxDim) {
    return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () {
            var w = img.width;
            var h = img.height;
            if (w <= maxDim && h <= maxDim) {
                resolve(dataUrl);
                return;
            }
            var scale = Math.min(maxDim / w, maxDim / h);
            var newW = Math.round(w * scale);
            var newH = Math.round(h * scale);
            var canvas = document.createElement('canvas');
            canvas.width = newW;
            canvas.height = newH;
            var ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, newW, newH);
            resolve(canvas.toDataURL('image/jpeg', 0.8));
        };
        img.src = dataUrl;
    });
}
