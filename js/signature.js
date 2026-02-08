/**
 * Signature module for Contego Huisinspectie
 * Handles digital signature pads
 */

var signaturePads = {};

/**
 * Initialize a signature pad
 */
function initSignaturePad(canvasId) {
    var canvas = document.getElementById(canvasId);
    if (!canvas) return null;

    // Set canvas resolution
    function resizeCanvas() {
        var container = canvas.parentElement;
        var ratio = Math.max(window.devicePixelRatio || 1, 1);
        canvas.width = container.offsetWidth * ratio;
        canvas.height = 150 * ratio;
        canvas.style.width = container.offsetWidth + 'px';
        canvas.style.height = '150px';
        canvas.getContext('2d').scale(ratio, ratio);

        // Restore the pad if already initialized
        if (signaturePads[canvasId]) {
            signaturePads[canvasId].clear();
        }
    }

    resizeCanvas();

    var pad = new SignaturePad(canvas, {
        backgroundColor: 'rgba(255, 255, 255, 0)',
        penColor: '#333333',
        minWidth: 1,
        maxWidth: 2.5,
    });

    signaturePads[canvasId] = pad;

    // Handle resize
    var resizeTimeout;
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(function () {
            var data = pad.toData();
            resizeCanvas();
            if (data && data.length > 0) {
                pad.fromData(data);
            }
        }, 200);
    });

    return pad;
}

/**
 * Clear a signature pad
 */
function clearSignature(type) {
    var canvasId = 'signature-' + type;
    if (signaturePads[canvasId]) {
        signaturePads[canvasId].clear();
    }
}

/**
 * Get signature as data URL
 */
function getSignatureDataUrl(type) {
    var canvasId = 'signature-' + type;
    var pad = signaturePads[canvasId];
    if (!pad || pad.isEmpty()) {
        return null;
    }
    return pad.toDataURL('image/png');
}

/**
 * Check if a signature pad has content
 */
function hasSignature(type) {
    var canvasId = 'signature-' + type;
    var pad = signaturePads[canvasId];
    return pad && !pad.isEmpty();
}

/**
 * Initialize all signature pads on page load
 */
function initAllSignaturePads() {
    initSignaturePad('signature-bewindvoerder');
    initSignaturePad('signature-derde');
}
