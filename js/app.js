/**
 * Main application controller for Contego Huisinspectie
 */

// Stores for dynamic items
var valuableItems = [];
var movingItems = [];
var valuableItemCounter = 0;
var movingItemCounter = 0;

/**
 * Navigate between sections
 */
function navigateSection(sectionId) {
    // Hide all sections
    var sections = document.querySelectorAll('.form-section');
    sections.forEach(function (s) {
        s.classList.remove('active');
    });

    // Show target section
    var target = document.getElementById(sectionId);
    if (target) {
        target.classList.add('active');
    }

    // Update progress bar
    var steps = document.querySelectorAll('.progress-step');
    var found = false;
    steps.forEach(function (step) {
        if (step.dataset.section === sectionId) {
            step.classList.add('active');
            found = true;
        } else if (!found) {
            step.classList.remove('active');
            step.classList.add('completed');
        } else {
            step.classList.remove('active');
            step.classList.remove('completed');
        }
    });

    // Initialize signature pads if needed
    if (sectionId === 'ondertekening') {
        setTimeout(function () {
            initAllSignaturePads();
        }, 100);
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Toggle verhuis details visibility
 */
function toggleVerhuisDetails() {
    var checked = document.getElementById('verhuizen-toggle').checked;
    var details = document.getElementById('verhuis-details');
    details.style.display = checked ? 'block' : 'none';
}

/**
 * Toggle alarm details visibility
 */
function toggleAlarmDetails() {
    var checked = document.getElementById('alarm-aanwezig').checked;
    var details = document.getElementById('alarm-details');
    details.style.display = checked ? 'block' : 'none';
}

/**
 * Toggle derde partij section
 */
function toggleDerdePartij() {
    var checked = document.getElementById('derde-partij-toggle').checked;
    var details = document.getElementById('derde-partij-details');
    details.style.display = checked ? 'block' : 'none';

    if (checked) {
        setTimeout(function () {
            initSignaturePad('signature-derde');
        }, 100);
    }
}

/**
 * Add a valuable item entry
 */
function addValuableItem() {
    valuableItemCounter++;
    var itemId = 'valuable-' + valuableItemCounter;

    var item = {
        id: itemId,
        beschrijving: '',
        merk: '',
        waarde: '',
        opmerkingen: '',
        photos: [],
    };
    valuableItems.push(item);

    var container = document.getElementById('valuable-items-list');
    var div = document.createElement('div');
    div.className = 'valuable-item';
    div.id = itemId;
    div.innerHTML =
        '<div class="valuable-item-header">' +
        '  <h4>Item ' + valuableItemCounter + '</h4>' +
        '  <button class="btn btn-danger btn-sm" onclick="removeValuableItem(\'' + itemId + '\')">Verwijderen</button>' +
        '</div>' +
        '<div class="photo-container" id="photos-' + itemId + '"></div>' +
        '<div class="photo-actions photo-actions-small">' +
        '  <label class="btn btn-secondary btn-sm btn-camera">' +
        '    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>' +
        '    Foto' +
        '    <input type="file" accept="image/*" capture="environment" class="hidden-input" onchange="addItemPhoto(event, \'' + itemId + '\', \'valuable\')">' +
        '  </label>' +
        '  <label class="btn btn-secondary btn-sm">' +
        '    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>' +
        '    Galerij' +
        '    <input type="file" accept="image/*" multiple class="hidden-input" onchange="addItemPhoto(event, \'' + itemId + '\', \'valuable\')">' +
        '  </label>' +
        '</div>' +
        '<div class="form-group">' +
        '  <label>Beschrijving</label>' +
        '  <input type="text" placeholder="Wat is het item?" onchange="updateItemField(\'' + itemId + '\', \'beschrijving\', this.value, \'valuable\')">' +
        '</div>' +
        '<div class="form-group">' +
        '  <label>Merk / Type</label>' +
        '  <input type="text" placeholder="Bijv. Samsung TV 55 inch" onchange="updateItemField(\'' + itemId + '\', \'merk\', this.value, \'valuable\')">' +
        '</div>' +
        '<div class="form-group">' +
        '  <label>Geschatte waarde</label>' +
        '  <input type="text" placeholder="Bijv. \u20AC 500" onchange="updateItemField(\'' + itemId + '\', \'waarde\', this.value, \'valuable\')">' +
        '</div>' +
        '<div class="form-group">' +
        '  <label>Bijzonderheden</label>' +
        '  <textarea rows="2" placeholder="Eventuele bijzonderheden..." onchange="updateItemField(\'' + itemId + '\', \'opmerkingen\', this.value, \'valuable\')"></textarea>' +
        '</div>';

    container.appendChild(div);
}

/**
 * Remove a valuable item
 */
function removeValuableItem(itemId) {
    valuableItems = valuableItems.filter(function (item) {
        return item.id !== itemId;
    });
    var el = document.getElementById(itemId);
    if (el) el.remove();
}

/**
 * Add a moving item entry
 */
function addMovingItem() {
    movingItemCounter++;
    var itemId = 'moving-' + movingItemCounter;

    var item = {
        id: itemId,
        beschrijving: '',
        opmerkingen: '',
        photos: [],
    };
    movingItems.push(item);

    var container = document.getElementById('moving-items-list');
    var div = document.createElement('div');
    div.className = 'moving-item';
    div.id = itemId;
    div.innerHTML =
        '<div class="moving-item-header">' +
        '  <h4>Verhuisitem ' + movingItemCounter + '</h4>' +
        '  <button class="btn btn-danger btn-sm" onclick="removeMovingItem(\'' + itemId + '\')">Verwijderen</button>' +
        '</div>' +
        '<div class="photo-container" id="photos-' + itemId + '"></div>' +
        '<div class="photo-actions photo-actions-small">' +
        '  <label class="btn btn-secondary btn-sm btn-camera">' +
        '    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>' +
        '    Foto' +
        '    <input type="file" accept="image/*" capture="environment" class="hidden-input" onchange="addItemPhoto(event, \'' + itemId + '\', \'moving\')">' +
        '  </label>' +
        '  <label class="btn btn-secondary btn-sm">' +
        '    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>' +
        '    Galerij' +
        '    <input type="file" accept="image/*" multiple class="hidden-input" onchange="addItemPhoto(event, \'' + itemId + '\', \'moving\')">' +
        '  </label>' +
        '</div>' +
        '<div class="form-group">' +
        '  <label>Beschrijving</label>' +
        '  <input type="text" placeholder="Wat moet verhuisd worden?" onchange="updateItemField(\'' + itemId + '\', \'beschrijving\', this.value, \'moving\')">' +
        '</div>' +
        '<div class="form-group">' +
        '  <label>Opmerkingen</label>' +
        '  <textarea rows="2" placeholder="Bijzonderheden..." onchange="updateItemField(\'' + itemId + '\', \'opmerkingen\', this.value, \'moving\')"></textarea>' +
        '</div>';

    container.appendChild(div);
}

/**
 * Remove a moving item
 */
function removeMovingItem(itemId) {
    movingItems = movingItems.filter(function (item) {
        return item.id !== itemId;
    });
    var el = document.getElementById(itemId);
    if (el) el.remove();
}

/**
 * Add photo to an item (valuable or moving)
 */
function addItemPhoto(event, itemId, type) {
    var files = event.target.files;
    if (!files.length) return;

    var itemList = type === 'valuable' ? valuableItems : movingItems;
    var item = itemList.find(function (i) {
        return i.id === itemId;
    });
    if (!item) return;

    for (var fi = 0; fi < files.length; fi++) {
        (function (file) {
            var reader = new FileReader();
            reader.onload = function (e) {
                var photoData = {
                    id: Date.now() + Math.random().toString(36).substr(2, 9),
                    dataUrl: e.target.result,
                };
                item.photos.push(photoData);
                renderItemPhotos(itemId, item.photos, type);
            };
            reader.readAsDataURL(file);
        })(files[fi]);
    }

    event.target.value = '';
}

/**
 * Render photos for an item
 */
function renderItemPhotos(itemId, photos, type) {
    var container = document.getElementById('photos-' + itemId);
    if (!container) return;

    container.innerHTML = '';
    photos.forEach(function (photo) {
        var div = document.createElement('div');
        div.className = 'item-photo';
        div.innerHTML =
            '<img src="' + photo.dataUrl + '" alt="Foto">' +
            '<button class="photo-remove" onclick="removeItemPhoto(\'' + itemId + '\', \'' + photo.id + '\', \'' + type + '\')" title="Verwijderen">&times;</button>';
        container.appendChild(div);
    });
}

/**
 * Remove a photo from an item
 */
function removeItemPhoto(itemId, photoId, type) {
    var itemList = type === 'valuable' ? valuableItems : movingItems;
    var item = itemList.find(function (i) {
        return i.id === itemId;
    });
    if (!item) return;

    item.photos = item.photos.filter(function (p) {
        return p.id !== photoId;
    });
    renderItemPhotos(itemId, item.photos, type);
}

/**
 * Update a field value for an item
 */
function updateItemField(itemId, field, value, type) {
    var itemList = type === 'valuable' ? valuableItems : movingItems;
    var item = itemList.find(function (i) {
        return i.id === itemId;
    });
    if (item) {
        item[field] = value;
    }
}

/**
 * Initialize the app
 */
function initApp() {
    // Set today's date as default
    var today = new Date().toISOString().split('T')[0];
    document.getElementById('datum').value = today;
    document.getElementById('meter-datum').value = today;

    // Add click handlers to progress steps
    var steps = document.querySelectorAll('.progress-step');
    steps.forEach(function (step) {
        step.addEventListener('click', function () {
            navigateSection(this.dataset.section);
        });
    });
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', initApp);
