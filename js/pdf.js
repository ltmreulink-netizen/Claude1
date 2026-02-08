/**
 * PDF generation module for Contego Huisinspectie
 * Generates professional PDF reports with Contego branding
 */

/* global jspdf, photoStore, valuableItems, movingItems, getSignatureDataUrl, hasSignature, resizeImage */

var CONTEGO_BLUE = [47, 82, 160];
var CONTEGO_ORANGE = [241, 135, 0];
var PAGE_WIDTH = 210;
var PAGE_HEIGHT = 297;
var MARGIN = 20;
var CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN;

/**
 * Draw the Contego logo header on a page
 */
function drawHeader(doc, pageTitle) {
    // Blue header bar
    doc.setFillColor(CONTEGO_BLUE[0], CONTEGO_BLUE[1], CONTEGO_BLUE[2]);
    doc.rect(0, 0, PAGE_WIDTH, 28, 'F');

    // Company name
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('CONTEGO', MARGIN, 13);

    // Subtitle
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(CONTEGO_ORANGE[0], CONTEGO_ORANGE[1], CONTEGO_ORANGE[2]);
    doc.text('BEWINDVOERING & MENTORSCHAP', MARGIN, 20);

    // Orange accent line
    doc.setFillColor(CONTEGO_ORANGE[0], CONTEGO_ORANGE[1], CONTEGO_ORANGE[2]);
    doc.rect(0, 28, PAGE_WIDTH, 2, 'F');

    // Page title
    if (pageTitle) {
        doc.setTextColor(CONTEGO_BLUE[0], CONTEGO_BLUE[1], CONTEGO_BLUE[2]);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text(pageTitle, MARGIN, 42);
    }

    return 48; // Y position after header
}

/**
 * Draw a section heading
 */
function drawSectionHeading(doc, y, title) {
    if (y > PAGE_HEIGHT - 40) {
        doc.addPage();
        y = drawHeader(doc, null);
    }

    doc.setFillColor(CONTEGO_BLUE[0], CONTEGO_BLUE[1], CONTEGO_BLUE[2]);
    doc.rect(MARGIN, y, CONTENT_WIDTH, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(title, MARGIN + 3, y + 5.5);
    doc.setTextColor(51, 51, 51);

    return y + 12;
}

/**
 * Draw a label-value pair
 */
function drawField(doc, y, label, value) {
    if (y > PAGE_HEIGHT - 25) {
        doc.addPage();
        y = drawHeader(doc, null);
    }

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(100, 100, 100);
    doc.text(label + ':', MARGIN, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 51, 51);
    var textValue = value || '-';
    var lines = doc.splitTextToSize(textValue, CONTENT_WIDTH - 55);
    doc.text(lines, MARGIN + 55, y);

    return y + Math.max(6, lines.length * 5) + 1;
}

/**
 * Draw footer on each page
 */
function drawFooter(doc, pageNum, totalPages) {
    doc.setFontSize(7);
    doc.setTextColor(150, 150, 150);
    doc.setFont('helvetica', 'normal');
    doc.text(
        'Contego Bewindvoering & Mentorschap - Huisinspectie Rapport',
        MARGIN,
        PAGE_HEIGHT - 8
    );
    doc.text(
        'Pagina ' + pageNum + ' van ' + totalPages,
        PAGE_WIDTH - MARGIN,
        PAGE_HEIGHT - 8,
        { align: 'right' }
    );

    // Bottom orange line
    doc.setFillColor(CONTEGO_ORANGE[0], CONTEGO_ORANGE[1], CONTEGO_ORANGE[2]);
    doc.rect(0, PAGE_HEIGHT - 4, PAGE_WIDTH, 4, 'F');
}

/**
 * Add footers to all pages
 */
function addFooters(doc) {
    var totalPages = doc.internal.getNumberOfPages();
    for (var i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        drawFooter(doc, i, totalPages);
    }
}

/**
 * Add images to PDF at specified position
 */
function addImageToPdf(doc, dataUrl, x, y, maxW, maxH) {
    return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () {
            var ratio = Math.min(maxW / img.width, maxH / img.height);
            var w = img.width * ratio;
            var h = img.height * ratio;
            try {
                doc.addImage(dataUrl, 'JPEG', x, y, w, h);
            } catch (e) {
                // If JPEG fails, try PNG
                try {
                    doc.addImage(dataUrl, 'PNG', x, y, w, h);
                } catch (e2) {
                    console.warn('Could not add image to PDF:', e2);
                }
            }
            resolve({ w: w, h: h });
        };
        img.onerror = function () {
            resolve({ w: 0, h: 0 });
        };
        img.src = dataUrl;
    });
}

/**
 * Generate the complete PDF report
 */
async function generatePDF() {
    var overlay = document.getElementById('loading-overlay');
    overlay.style.display = 'flex';

    try {
        var doc = new jspdf.jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4',
        });

        // === PAGE 1: General Information ===
        var y = drawHeader(doc, 'Huisinspectie Rapport');

        y = drawSectionHeading(doc, y, 'Algemene Informatie');
        y = drawField(doc, y, 'Datum', document.getElementById('datum').value);
        y = drawField(doc, y, 'Bewindvoerder', document.getElementById('bewindvoerder').value);
        y = drawField(doc, y, 'Cliënt', document.getElementById('client-naam').value);
        y = drawField(doc, y, 'Adres', document.getElementById('adres').value);
        y = drawField(
            doc,
            y,
            'Postcode/Plaats',
            (document.getElementById('postcode').value + ' ' + document.getElementById('plaats').value).trim()
        );
        var opmAlgemeen = document.getElementById('opmerkingen-algemeen').value;
        if (opmAlgemeen) {
            y = drawField(doc, y, 'Opmerkingen', opmAlgemeen);
        }

        y += 5;

        // === PHOTOS: Inboedel Collage ===
        if (photoStore.inboedel && photoStore.inboedel.length > 0) {
            y = drawSectionHeading(doc, y, "Foto's Inboedel (" + photoStore.inboedel.length + ' foto\'s)');

            // Add individual photos in a grid
            var photosPerRow = 3;
            var photoW = (CONTENT_WIDTH - (photosPerRow - 1) * 3) / photosPerRow;
            var photoH = photoW * 0.75;

            for (var i = 0; i < photoStore.inboedel.length; i++) {
                var col = i % photosPerRow;
                var px = MARGIN + col * (photoW + 3);

                if (col === 0 && i > 0) {
                    y += photoH + 3;
                }

                if (y + photoH > PAGE_HEIGHT - 25) {
                    doc.addPage();
                    y = drawHeader(doc, null);
                    y = drawSectionHeading(doc, y, "Foto's Inboedel (vervolg)");
                }

                var resized = await resizeImage(photoStore.inboedel[i].dataUrl, 800);
                await addImageToPdf(doc, resized, px, y, photoW, photoH);
            }
            y += photoH + 8;
        }

        // === Meterstanden photos ===
        if (photoStore.meterstanden && photoStore.meterstanden.length > 0) {
            if (y > PAGE_HEIGHT - 60) {
                doc.addPage();
                y = drawHeader(doc, null);
            }
            y = drawSectionHeading(doc, y, "Foto's Meterstanden");

            for (var mi = 0; mi < photoStore.meterstanden.length; mi++) {
                if (y + 50 > PAGE_HEIGHT - 25) {
                    doc.addPage();
                    y = drawHeader(doc, null);
                }
                var mResized = await resizeImage(photoStore.meterstanden[mi].dataUrl, 600);
                var mResult = await addImageToPdf(doc, mResized, MARGIN, y, CONTENT_WIDTH / 2, 50);
                y += mResult.h + 5;
            }
            y += 3;
        }

        // === Valuable Items ===
        if (valuableItems && valuableItems.length > 0) {
            if (y > PAGE_HEIGHT - 60) {
                doc.addPage();
                y = drawHeader(doc, null);
            }
            y = drawSectionHeading(doc, y, 'Bijzondere & Waardevolle Spullen');

            for (var vi = 0; vi < valuableItems.length; vi++) {
                var item = valuableItems[vi];

                if (y > PAGE_HEIGHT - 50) {
                    doc.addPage();
                    y = drawHeader(doc, null);
                }

                // Item number
                doc.setFillColor(CONTEGO_ORANGE[0], CONTEGO_ORANGE[1], CONTEGO_ORANGE[2]);
                doc.circle(MARGIN + 3, y + 1, 3, 'F');
                doc.setTextColor(255, 255, 255);
                doc.setFontSize(8);
                doc.setFont('helvetica', 'bold');
                doc.text(String(vi + 1), MARGIN + 3, y + 2.5, { align: 'center' });

                doc.setTextColor(51, 51, 51);
                y += 8;

                if (item.beschrijving) y = drawField(doc, y, 'Beschrijving', item.beschrijving);
                if (item.merk) y = drawField(doc, y, 'Merk/Type', item.merk);
                if (item.waarde) y = drawField(doc, y, 'Geschatte waarde', item.waarde);
                if (item.opmerkingen) y = drawField(doc, y, 'Bijzonderheden', item.opmerkingen);

                // Item photos
                if (item.photos && item.photos.length > 0) {
                    for (var vp = 0; vp < item.photos.length; vp++) {
                        if (y + 40 > PAGE_HEIGHT - 25) {
                            doc.addPage();
                            y = drawHeader(doc, null);
                        }
                        var vResized = await resizeImage(item.photos[vp].dataUrl, 600);
                        var vResult = await addImageToPdf(doc, vResized, MARGIN + 10, y, 50, 40);
                        y += vResult.h + 3;
                    }
                }

                y += 5;

                // Divider line
                doc.setDrawColor(220, 220, 220);
                doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
                y += 5;
            }
        }

        // === Moving Options ===
        var verhuizenChecked = document.getElementById('verhuizen-toggle').checked;

        if (y > PAGE_HEIGHT - 50) {
            doc.addPage();
            y = drawHeader(doc, null);
        }
        y = drawSectionHeading(doc, y, 'Verhuisopties');
        y = drawField(doc, y, 'Verhuizen', verhuizenChecked ? 'Ja' : 'Nee');

        if (verhuizenChecked) {
            var nieuwAdres = document.getElementById('nieuw-adres').value;
            var nieuwPc = document.getElementById('nieuw-postcode').value;
            var nieuwPlaats = document.getElementById('nieuw-plaats').value;
            var verhuisOpm = document.getElementById('verhuis-opmerkingen').value;

            if (nieuwAdres) y = drawField(doc, y, 'Nieuw adres', nieuwAdres);
            if (nieuwPc || nieuwPlaats) y = drawField(doc, y, 'Postcode/Plaats', (nieuwPc + ' ' + nieuwPlaats).trim());
            if (verhuisOpm) y = drawField(doc, y, 'Opmerkingen', verhuisOpm);

            // Moving items
            if (movingItems && movingItems.length > 0) {
                y += 3;
                doc.setFontSize(10);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(CONTEGO_BLUE[0], CONTEGO_BLUE[1], CONTEGO_BLUE[2]);
                doc.text('Te verhuizen spullen:', MARGIN, y);
                doc.setTextColor(51, 51, 51);
                y += 6;

                for (var mvi = 0; mvi < movingItems.length; mvi++) {
                    var mItem = movingItems[mvi];
                    if (y > PAGE_HEIGHT - 50) {
                        doc.addPage();
                        y = drawHeader(doc, null);
                    }

                    if (mItem.beschrijving) y = drawField(doc, y, 'Item ' + (mvi + 1), mItem.beschrijving);
                    if (mItem.opmerkingen) y = drawField(doc, y, 'Opmerkingen', mItem.opmerkingen);

                    if (mItem.photos && mItem.photos.length > 0) {
                        for (var mp = 0; mp < mItem.photos.length; mp++) {
                            if (y + 40 > PAGE_HEIGHT - 25) {
                                doc.addPage();
                                y = drawHeader(doc, null);
                            }
                            var mvResized = await resizeImage(mItem.photos[mp].dataUrl, 600);
                            var mvResult = await addImageToPdf(doc, mvResized, MARGIN + 10, y, 50, 40);
                            y += mvResult.h + 3;
                        }
                    }
                    y += 3;
                }
            }
        }

        // === Checklist ===
        if (y > PAGE_HEIGHT - 60) {
            doc.addPage();
            y = drawHeader(doc, null);
        }
        y = drawSectionHeading(doc, y, 'Checklist');

        // Meterstanden
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(CONTEGO_BLUE[0], CONTEGO_BLUE[1], CONTEGO_BLUE[2]);
        doc.text('Meterstanden', MARGIN, y);
        doc.setTextColor(51, 51, 51);
        y += 6;

        y = drawField(doc, y, 'Elektra (kWh)', document.getElementById('meter-elektra').value);
        y = drawField(doc, y, 'Gas (m\u00B3)', document.getElementById('meter-gas').value);
        y = drawField(doc, y, 'Water (m\u00B3)', document.getElementById('meter-water').value);
        y = drawField(doc, y, 'Datum opname', document.getElementById('meter-datum').value);
        var meterOpm = document.getElementById('meter-opmerkingen').value;
        if (meterOpm) y = drawField(doc, y, 'Opmerkingen', meterOpm);
        y += 3;

        // TV/Internet
        if (y > PAGE_HEIGHT - 40) {
            doc.addPage();
            y = drawHeader(doc, null);
        }
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(CONTEGO_BLUE[0], CONTEGO_BLUE[1], CONTEGO_BLUE[2]);
        doc.text('TV / Internet', MARGIN, y);
        doc.setTextColor(51, 51, 51);
        y += 6;

        y = drawField(doc, y, 'Provider', document.getElementById('tv-provider').value);
        y = drawField(doc, y, 'Abonnement', document.getElementById('tv-abonnement').value);
        y = drawField(doc, y, 'Opzeggen', document.getElementById('tv-opzeggen').checked ? 'Ja' : 'Nee');
        var tvOpm = document.getElementById('tv-opmerkingen').value;
        if (tvOpm) y = drawField(doc, y, 'Opmerkingen', tvOpm);
        y += 3;

        // Persoonsalarmering
        if (y > PAGE_HEIGHT - 40) {
            doc.addPage();
            y = drawHeader(doc, null);
        }
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(CONTEGO_BLUE[0], CONTEGO_BLUE[1], CONTEGO_BLUE[2]);
        doc.text('Persoonsalarmering', MARGIN, y);
        doc.setTextColor(51, 51, 51);
        y += 6;

        var alarmAanwezig = document.getElementById('alarm-aanwezig').checked;
        y = drawField(doc, y, 'Aanwezig', alarmAanwezig ? 'Ja' : 'Nee');
        if (alarmAanwezig) {
            y = drawField(doc, y, 'Locatie', document.getElementById('alarm-locatie').value);
            y = drawField(doc, y, 'Type/Aanbieder', document.getElementById('alarm-type').value);
            var alarmOpm = document.getElementById('alarm-opmerkingen').value;
            if (alarmOpm) y = drawField(doc, y, 'Opmerkingen', alarmOpm);
        }

        // === Signatures ===
        if (y > PAGE_HEIGHT - 70) {
            doc.addPage();
            y = drawHeader(doc, null);
        }
        y += 5;
        y = drawSectionHeading(doc, y, 'Ondertekening');

        // Bewindvoerder signature
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.text('Bewindvoerder:', MARGIN, y);
        doc.setFont('helvetica', 'normal');
        doc.text(document.getElementById('bewindvoerder').value || '', MARGIN + 35, y);
        y += 5;

        var sigBew = getSignatureDataUrl('bewindvoerder');
        if (sigBew) {
            await addImageToPdf(doc, sigBew, MARGIN, y, 60, 25);
            y += 28;
        } else {
            doc.setFontSize(8);
            doc.setTextColor(150, 150, 150);
            doc.text('(geen handtekening)', MARGIN, y + 5);
            doc.setTextColor(51, 51, 51);
            y += 15;
        }

        // Date line under signature
        doc.setDrawColor(180, 180, 180);
        doc.line(MARGIN, y, MARGIN + 60, y);
        y += 4;
        doc.setFontSize(7);
        doc.setTextColor(150, 150, 150);
        doc.text('Datum: ' + (document.getElementById('datum').value || ''), MARGIN, y);
        doc.setTextColor(51, 51, 51);
        y += 10;

        // Third party signature
        var derdeToggle = document.getElementById('derde-partij-toggle').checked;
        if (derdeToggle) {
            if (y > PAGE_HEIGHT - 50) {
                doc.addPage();
                y = drawHeader(doc, null);
            }

            doc.setFontSize(9);
            doc.setFont('helvetica', 'bold');
            doc.text('Derde partij:', MARGIN, y);
            doc.setFont('helvetica', 'normal');
            var derdeNaam = document.getElementById('derde-naam').value || '';
            var derdeFunctie = document.getElementById('derde-functie').value || '';
            doc.text(derdeNaam + (derdeFunctie ? ' (' + derdeFunctie + ')' : ''), MARGIN + 35, y);
            y += 5;

            var sigDerde = getSignatureDataUrl('derde');
            if (sigDerde) {
                await addImageToPdf(doc, sigDerde, MARGIN, y, 60, 25);
                y += 28;
            } else {
                doc.setFontSize(8);
                doc.setTextColor(150, 150, 150);
                doc.text('(geen handtekening)', MARGIN, y + 5);
                doc.setTextColor(51, 51, 51);
                y += 15;
            }

            doc.setDrawColor(180, 180, 180);
            doc.line(MARGIN, y, MARGIN + 60, y);
            y += 4;
            doc.setFontSize(7);
            doc.setTextColor(150, 150, 150);
            doc.text('Datum: ' + (document.getElementById('datum').value || ''), MARGIN, y);
        }

        // Add footers to all pages
        addFooters(doc);

        // Generate filename
        var clientNaam = document.getElementById('client-naam').value || 'client';
        var datum = document.getElementById('datum').value || 'datum';
        var filename =
            'Huisinspectie_' +
            clientNaam.replace(/[^a-zA-Z0-9]/g, '_') +
            '_' +
            datum +
            '.pdf';

        // Save
        doc.save(filename);
    } catch (error) {
        console.error('PDF generation error:', error);
        alert('Er is een fout opgetreden bij het genereren van de PDF: ' + error.message);
    } finally {
        overlay.style.display = 'none';
    }
}
