/**
 * BLOCK TEXT.jsx — Alinhador de Blocos de Texto & Tipografia Editorial
 * @description Escala múltiplos text frames para a mesma largura, alinha verticalmente,
 *              suporta auto-encaixe em caixa delimitadora (Fit to Bounding Box),
 *              conversão em curvas (Create Outlines), alternância de cores e Live Preview.
 * @author Ramon Cavalcanti & Antigravity Suite
 * @version 3.0.1 (Master Edition)
 * @target illustrator
 * @compatibility CC 2019 - CC 2026, Win/Mac
 */

#target illustrator
#targetengine "main"

(function () {
    'use strict';

    // =========================================================
    // POLYFILLS ES3
    // =========================================================
    if (!String.prototype.trim) {
        String.prototype.trim = function () {
            return this.replace(/^\s+|\s+$/g, '');
        };
    }

    // =========================================================
    // CONFIGURAÇÃO
    // =========================================================
    var CFG = {
        scriptName: 'BLOCK TEXT',
        version: '3.0.1',
        edition: 'Master Edition',
        aiVers: parseFloat(app.version),
        isMac: /mac/i.test($.os),
        prefsPrefix: 'BLOCKTEXT_v3_',
        tolerance: 0.001,
        unitFactors: { pt: 1, px: 1, mm: 2.83464567, cm: 28.3464567, 'in': 72, pc: 12 },
        defaults: {
            width: 300,
            widthUnit: 'pt',
            spacing: 5,
            spacingUnit: 'pt',
            groupResult: true,
            preserveOrigin: true,
            createOutlines: false,
            applyColors: false,
            paletaNome: 'Monocromático Escuro'
        },
        paletas: {
            'Monocromático Escuro': [
                [24, 24, 27], [63, 63, 70], [113, 113, 122], [161, 161, 170]
            ],
            'Frescatto Gastronomia': [
                [11, 37, 69], [232, 93, 63], [0, 168, 181], [228, 206, 172]
            ],
            'Vibrante Moderno': [
                [255, 107, 107], [78, 205, 196], [255, 230, 109], [29, 30, 44]
            ],
            'Editorial Suíço': [
                [20, 20, 20], [220, 38, 38], [20, 20, 20], [100, 100, 100]
            ]
        }
    };

    // =========================================================
    // VALIDAÇÕES DE PRÉ-CONDIÇÃO
    // =========================================================
    if (!/illustrator/i.test(app.name)) {
        alert('Execute este script dentro do Adobe Illustrator.');
        return;
    }
    if (app.documents.length === 0) {
        alert('Abra um documento antes de rodar "' + CFG.scriptName + '".');
        return;
    }
    if (CFG.aiVers < 16) {
        alert('Este script requer Illustrator CS6 ou superior.\nVersão detectada: ' + CFG.aiVers);
        return;
    }

    var doc = app.activeDocument;
    var rawSelection = doc.selection;

    // Coleta text frames e eventual caixa guia (retângulo delimitador)
    var textFrames = [];
    var targetBox = null;

    for (var s = 0; s < rawSelection.length; s++) {
        var item = rawSelection[s];
        if (item.typename === 'TextFrame') {
            textFrames.push(item);
        } else if (!targetBox && (item.typename === 'PathItem' || item.typename === 'CompoundPathItem')) {
            targetBox = item;
        }
    }

    if (textFrames.length < 2) {
        alert(
            'Selecione pelo menos 2 text frames para blocar a tipografia.\n' +
            'Frames detectados na seleção: ' + textFrames.length + '\n\n' +
            'Dica: Você também pode selecionar um retângulo guia junto com os textos para encaixe automático!',
            CFG.scriptName + ' ' + CFG.edition
        );
        return;
    }

    // =========================================================
    // FLUXO PRINCIPAL COM SNAPSHOT DE SEGURANÇA (ECC)
    // =========================================================
    var dialogResult = mostrarDialogo(textFrames, targetBox);
    if (!dialogResult) return; // Usuário cancelou

    salvarPreferencias(dialogResult.opcoes);

    var stats = dialogResult.stats;
    app.redraw();
    alert(
        '✓ ' + CFG.scriptName + ' ' + CFG.edition + ' concluído!\n\n' +
        'Frames processados: ' + stats.processed + '\n' +
        'Largura final:      ' + round(stats.finalWidth, 2) + ' ' + dialogResult.opcoes.widthUnit + '\n' +
        'Altura total:       ' + round(stats.totalHeight, 2) + ' ' + dialogResult.opcoes.widthUnit + '\n' +
        'Curvas (Outlines):  ' + (dialogResult.opcoes.createOutlines ? 'Sim (Vetores puros)' : 'Não (Texto editável)') + '\n' +
        'Agrupado:           ' + (dialogResult.opcoes.groupResult ? 'Sim' : 'Não'),
        CFG.scriptName
    );

    // =========================================================
    // FUNÇÕES PRINCIPAIS
    // =========================================================

    function filtrarEOrdenar(frames) {
        var valid = [];
        for (var i = 0; i < frames.length; i++) {
            var tf = frames[i];
            if (tf.layer.locked || !tf.layer.visible || tf.locked || tf.hidden) continue;
            var b = tf.geometricBounds;
            if ((b[2] - b[0]) <= CFG.tolerance) continue;
            valid.push(tf);
        }
        // Ordenar de cima para baixo (Y maior = mais alto no Illustrator)
        valid.sort(function (a, b) {
            return b.geometricBounds[1] - a.geometricBounds[1];
        });
        return valid;
    }

    function cloneColor(col) {
        if (!col) return null;
        try {
            var tn = col.typename;
            if (tn === 'RGBColor') {
                var r = new RGBColor();
                r.red = col.red; r.green = col.green; r.blue = col.blue;
                return r;
            }
            if (tn === 'CMYKColor') {
                var c = new CMYKColor();
                c.cyan = col.cyan; c.magenta = col.magenta; c.yellow = col.yellow; c.black = col.black;
                return c;
            }
            if (tn === 'SpotColor') {
                var s = new SpotColor();
                s.spot = col.spot; s.tint = col.tint;
                return s;
            }
            if (tn === 'GrayColor') {
                var g = new GrayColor();
                g.gray = col.gray;
                return g;
            }
        } catch (e) {}
        return col;
    }

    function restaurarItemSnapshot(s) {
        var f = s.frame;
        var current = f.geometricBounds;
        var currentWidth = current[2] - current[0];
        if (currentWidth > 0 && s.originalWidth > 0) {
            var scaleBack = (s.originalWidth / currentWidth) * 100;
            if (Math.abs(scaleBack - 100) > CFG.tolerance) {
                f.resize(scaleBack, scaleBack, true, true, true, true, scaleBack, Transformation.TOPLEFT);
            }
        }
        var nb = f.geometricBounds;
        var dx = s.originalX - nb[0];
        var dy = s.originalY - nb[1];
        if (Math.abs(dx) > CFG.tolerance || Math.abs(dy) > CFG.tolerance) {
            f.translate(dx, dy);
        }
        if (s.originalColor && f.textRange && f.textRange.characterAttributes) {
            f.textRange.characterAttributes.fillColor = cloneColor(s.originalColor);
        }
    }

    function tirarSnapshot(frames) {
        var snap = [];
        for (var i = 0; i < frames.length; i++) {
            var f = frames[i];
            var b = f.geometricBounds;
            var firstColor = null;
            try {
                if (f.textRange && f.textRange.characterAttributes) {
                    firstColor = cloneColor(f.textRange.characterAttributes.fillColor);
                }
            } catch (eCol) {}

            snap.push({
                frame: f,
                originalX: b[0],
                originalY: b[1],
                originalWidth: b[2] - b[0],
                originalColor: firstColor
            });
        }
        return snap;
    }

    function restaurarSnapshot(snap) {
        for (var i = 0; i < snap.length; i++) {
            try { restaurarItemSnapshot(snap[i]); } catch (e) {}
        }
    }

    function rgbToColor(rgb) {
        if (doc.documentColorSpace === DocumentColorSpace.RGB) {
            var r = new RGBColor();
            r.red = rgb[0]; r.green = rgb[1]; r.blue = rgb[2];
            return r;
        } else {
            var cmyk = new CMYKColor();
            var rNorm = rgb[0] / 255;
            var gNorm = rgb[1] / 255;
            var bNorm = rgb[2] / 255;
            var k = 1 - Math.max(rNorm, Math.max(gNorm, bNorm));
            var cy = (k < 1) ? ((1 - rNorm - k) / (1 - k)) * 100 : 0;
            var m = (k < 1) ? ((1 - gNorm - k) / (1 - k)) * 100 : 0;
            var y = (k < 1) ? ((1 - bNorm - k) / (1 - k)) * 100 : 0;
            cmyk.cyan = Math.round(cy);
            cmyk.magenta = Math.round(m);
            cmyk.yellow = Math.round(y);
            cmyk.black = Math.round(k * 100);
            return cmyk;
        }
    }

    function obterAmostrasValidasDoc() {
        var valid = [];
        try {
            for (var s = 0; s < doc.swatches.length; s++) {
                var sw = doc.swatches[s];
                var nm = sw.name;
                if (nm !== '[Nenhum]' && nm !== '[Registro]' && nm !== 'None' && nm !== 'Registration') {
                    valid.push(sw);
                }
            }
        } catch (e) {}
        return valid;
    }

    function obterCorLinha(index, paletaNome, validSwatches) {
        if (paletaNome === 'Amostras do Documento (Swatches)' && validSwatches && validSwatches.length > 0) {
            return cloneColor(validSwatches[index % validSwatches.length].color);
        }
        var paletaCores = CFG.paletas[paletaNome] || CFG.paletas['Monocromático Escuro'];
        return rgbToColor(paletaCores[index % paletaCores.length]);
    }

    function escalarFramesAlvo(validFrames, targetWidthPt) {
        var scaledFrames = [];
        var skipped = 0;
        var maxWidthPt = 0;

        for (var j = 0; j < validFrames.length; j++) {
            var tf = validFrames[j];
            var b = tf.geometricBounds;
            var currentWidth = b[2] - b[0];
            if (currentWidth <= CFG.tolerance) { skipped++; continue; }

            var scale = (targetWidthPt / currentWidth) * 100;
            try {
                tf.resize(scale, scale, true, true, true, true, scale, Transformation.TOPLEFT);
            } catch (e) { skipped++; continue; }

            var nb = tf.geometricBounds;
            var nw = nb[2] - nb[0];
            if (nw > maxWidthPt) maxWidthPt = nw;
            scaledFrames.push(tf);
        }
        return { scaledFrames: scaledFrames, skipped: skipped, maxWidthPt: maxWidthPt };
    }

    function aplicarEscalaEPosicao(validFrames, opt, customTargetBox) {
        var targetWidthPt = convertToPoints(opt.width, opt.widthUnit);
        var spacingPt = convertToPoints(opt.spacing, opt.spacingUnit);

        var anchorBounds = (opt.fitToBox && customTargetBox) ? customTargetBox.geometricBounds : validFrames[0].geometricBounds;
        var startX = opt.preserveOrigin ? anchorBounds[0] : 0;
        var startY = opt.preserveOrigin ? anchorBounds[1] : 0;

        var esc = escalarFramesAlvo(validFrames, targetWidthPt);
        if (esc.scaledFrames.length === 0) {
            throw new Error('Nenhum frame válido para processar.');
        }

        var currentY = startY;
        var docSwatches = opt.applyColors ? obterAmostrasValidasDoc() : null;

        for (var k = 0; k < esc.scaledFrames.length; k++) {
            var f = esc.scaledFrames[k];
            var fb = f.geometricBounds;
            f.translate(startX - fb[0], currentY - fb[1]);
            currentY = currentY - (fb[1] - fb[3]) - spacingPt;

            if (opt.applyColors && f.textRange && f.textRange.characterAttributes) {
                try {
                    f.textRange.characterAttributes.fillColor = obterCorLinha(k, opt.paletaNome, docSwatches);
                } catch (eColorLine) {}
            }
        }

        var totalHeightPt = startY - (currentY + spacingPt);

        return {
            processed: esc.scaledFrames.length,
            skipped: esc.skipped,
            finalWidth: pointsToUserUnit(esc.maxWidthPt, opt.widthUnit),
            totalHeight: pointsToUserUnit(totalHeightPt, opt.widthUnit),
            scaledFrames: esc.scaledFrames
        };
    }

    function converterParaCurvas(frames) {
        var outlinedItems = [];
        for (var i = 0; i < frames.length; i++) {
            var f = frames[i];
            try {
                var outGroup = f.createOutline();
                outlinedItems.push(outGroup);
            } catch (eOut) {
                outlinedItems.push(f);
            }
        }
        return outlinedItems;
    }

    function agruparFrames(frames) {
        var hostLayer = frames[0].layer;
        var group = hostLayer.groupItems.add();
        group.name = 'Bloco_Texto';
        for (var i = frames.length - 1; i >= 0; i--) {
            try { frames[i].moveToBeginning(group); } catch (e) {}
        }
        return group;
    }

    // =========================================================
    // UI SCRIPTUI MASTER EDITION COM LIVE PREVIEW
    // =========================================================

    function mostrarDialogo(allFrames, detectedBox) {
        carregarPreferencias();

        var preparedFrames = null;
        var snapshot = null;
        var lastStats = null;

        // Auto-cálculo da caixa guia se existir
        var boxWidthUser = 0;
        var boxHeightUser = 0;
        var calculatedAutoSpacing = CFG.defaults.spacing;

        if (detectedBox) {
            var bb = detectedBox.geometricBounds;
            var bwPt = bb[2] - bb[0];
            var bhPt = bb[1] - bb[3];
            var docUnit = detectarUnidadeDocumento();
            boxWidthUser = round(pointsToUserUnit(bwPt, docUnit), 2);
            boxHeightUser = round(pointsToUserUnit(bhPt, docUnit), 2);

            // Pré-cálculo do espaçamento perfeito para preencher a altura da caixa guia
            var tempFrames = filtrarEOrdenar(allFrames);
            var sumHeightsPt = 0;
            for (var t = 0; t < tempFrames.length; t++) {
                var tfB = tempFrames[t].geometricBounds;
                var tfW = tfB[2] - tfB[0];
                var tfH = tfB[1] - tfB[3];
                if (tfW > 0) {
                    sumHeightsPt += tfH * (bwPt / tfW);
                }
            }
            if (tempFrames.length > 1) {
                var availSpacingPt = (bhPt - sumHeightsPt) / (tempFrames.length - 1);
                if (availSpacingPt >= 0) {
                    calculatedAutoSpacing = round(pointsToUserUnit(availSpacingPt, docUnit), 2);
                }
            }
        }

        var w = new Window('dialog', CFG.scriptName + ' ' + CFG.edition + ' v' + CFG.version);
        w.orientation = 'column';
        w.alignChildren = 'fill';
        w.spacing = 10;
        w.margins = 14;

        // Cabeçalho de Status
        var grpInfo = w.add('panel', undefined, 'Seleção Detectada');
        grpInfo.alignChildren = ['left', 'center'];
        grpInfo.margins = [10, 8, 10, 8];
        var infoText = '✓ ' + allFrames.length + ' linhas de texto';
        if (detectedBox) {
            infoText += ' + Caixa Guia (' + boxWidthUser + ' × ' + boxHeightUser + ' ' + detectarUnidadeDocumento() + ')';
        }
        var lblInfo = grpInfo.add('statictext', undefined, infoText);
        // ScriptUI: foregroundColor exige Brush (newPen não pinta texto)
        lblInfo.graphics.foregroundColor = w.graphics.newBrush(w.graphics.BrushType.SOLID_COLOR, [0.1, 0.65, 0.35, 1]);

        // Painel: Dimensões e Alinhamento
        var pnlDim = w.add('panel', undefined, '1. Largura & Espaçamento');
        pnlDim.orientation = 'column';
        pnlDim.alignChildren = 'fill';
        pnlDim.spacing = 8;
        pnlDim.margins = [10, 10, 10, 10];

        // Opção de Encaixar na Caixa Guia
        var chkFitBox = null;
        if (detectedBox) {
            var grpFitBox = pnlDim.add('group');
            grpFitBox.orientation = 'row';
            grpFitBox.alignChildren = ['left', 'center'];
            chkFitBox = grpFitBox.add('checkbox', undefined, '🎯 Encaixar Perfeitamente na Caixa Guia Selecionada');
            chkFitBox.value = false;
        }

        var grpWidth = pnlDim.add('group');
        grpWidth.orientation = 'row';
        grpWidth.alignChildren = ['left', 'center'];
        var lblW = grpWidth.add('statictext', undefined, 'Largura do bloco:');
        lblW.preferredSize.width = 150;
        var edtWidth = grpWidth.add('edittext', undefined, String(detectedBox ? boxWidthUser : CFG.defaults.width));
        edtWidth.characters = 8;
        edtWidth.justify = 'right';
        var ddWidthUnit = grpWidth.add('dropdownlist', undefined, ['pt', 'mm', 'cm', 'px', 'in', 'pc']);
        ddWidthUnit.selection = indexOfUnit(CFG.defaults.widthUnit);

        var grpSpacing = pnlDim.add('group');
        grpSpacing.orientation = 'row';
        grpSpacing.alignChildren = ['left', 'center'];
        var lblS = grpSpacing.add('statictext', undefined, 'Espaçamento entre linhas:');
        lblS.preferredSize.width = 150;
        var edtSpacing = grpSpacing.add('edittext', undefined, String(CFG.defaults.spacing));
        edtSpacing.characters = 8;
        edtSpacing.justify = 'right';
        var ddSpacingUnit = grpSpacing.add('dropdownlist', undefined, ['pt', 'mm', 'cm', 'px', 'in', 'pc']);
        ddSpacingUnit.selection = indexOfUnit(CFG.defaults.spacingUnit);

        // Painel: Cores e Estilização
        var pnlStyle = w.add('panel', undefined, '2. Estilo & Harmonização');
        pnlStyle.orientation = 'column';
        pnlStyle.alignChildren = ['left', 'top'];
        pnlStyle.spacing = 8;
        pnlStyle.margins = [10, 10, 10, 10];

        var grpColorLine = pnlStyle.add('group');
        grpColorLine.orientation = 'row';
        grpColorLine.alignChildren = ['left', 'center'];
        var chkColors = grpColorLine.add('checkbox', undefined, 'Colorir linhas com paleta harmônica:');
        chkColors.value = CFG.defaults.applyColors;

        var paletaNames = [];
        for (var pk in CFG.paletas) {
            if (CFG.paletas.hasOwnProperty(pk)) paletaNames.push(pk);
        }
        paletaNames.push('Amostras do Documento (Swatches)');
        var ddPaletas = grpColorLine.add('dropdownlist', undefined, paletaNames);
        ddPaletas.selection = 0;
        for (var pi = 0; pi < paletaNames.length; pi++) {
            if (paletaNames[pi] === CFG.defaults.paletaNome) {
                ddPaletas.selection = pi;
                break;
            }
        }
        ddPaletas.enabled = chkColors.value;

        chkColors.onClick = function () {
            ddPaletas.enabled = chkColors.value;
            dispararPreview();
        };
        ddPaletas.onChange = function () {
            dispararPreview();
        };

        // Painel: Opções de Saída e Produção
        var pnlOpts = w.add('panel', undefined, '3. Opções de Saída');
        pnlOpts.orientation = 'column';
        pnlOpts.alignChildren = ['left', 'top'];
        pnlOpts.spacing = 6;
        pnlOpts.margins = [10, 10, 10, 10];

        var chkPreserve = pnlOpts.add('checkbox', undefined, 'Manter posição de âncora do primeiro elemento');
        chkPreserve.value = CFG.defaults.preserveOrigin;

        var chkGroup = pnlOpts.add('checkbox', undefined, 'Agrupar resultado final');
        chkGroup.value = CFG.defaults.groupResult;

        var chkOutlines = pnlOpts.add('checkbox', undefined, '🔤 Converter texto para curvas (Create Outlines)');
        chkOutlines.value = CFG.defaults.createOutlines;

        // Barra de Ação & Live Preview
        var grpAction = w.add('group');
        grpAction.orientation = 'row';
        grpAction.alignChildren = ['fill', 'center'];

        var chkLivePreview = grpAction.add('checkbox', undefined, 'Live Preview em tempo real');
        chkLivePreview.value = true;

        var spacer = grpAction.add('group');
        spacer.alignment = ['fill', 'fill'];

        var btnCancel = grpAction.add('button', undefined, 'Cancelar', { name: 'cancel' });
        btnCancel.preferredSize.height = 32;

        var btnOk = grpAction.add('button', undefined, '✓ Blocar Texto', { name: 'ok' });
        btnOk.preferredSize.height = 32;

        var result = null;

        function parseDecimal(val) {
            return parseFloat(String(val || '').replace(/,/g, '.'));
        }

        function coletarOpcoes(showAlerts) {
            var widthVal = parseDecimal(edtWidth.text);
            var spacingVal = parseDecimal(edtSpacing.text);

            if (isNaN(widthVal) || widthVal <= 0) {
                if (showAlerts) {
                    alert('Digite uma largura válida (maior que zero).');
                    edtWidth.active = true;
                }
                return null;
            }
            if (isNaN(spacingVal) || spacingVal < 0) {
                if (showAlerts) {
                    alert('Digite um espaçamento válido (zero ou maior).');
                    edtSpacing.active = true;
                }
                return null;
            }

            return {
                width: widthVal,
                widthUnit: ddWidthUnit.selection.text,
                spacing: spacingVal,
                spacingUnit: ddSpacingUnit.selection.text,
                fitToBox: chkFitBox ? chkFitBox.value : false,
                applyColors: chkColors.value,
                paletaNome: ddPaletas.selection ? ddPaletas.selection.text : paletaNames[0],
                groupResult: chkGroup.value,
                preserveOrigin: chkPreserve.value,
                createOutlines: chkOutlines.value
            };
        }

        function dispararPreview() {
            if (!chkLivePreview.value) return;
            var opt = coletarOpcoes(false);
            if (!opt) return;

            try {
                if (!preparedFrames) {
                    preparedFrames = filtrarEOrdenar(allFrames);
                    if (preparedFrames.length === 0) {
                        throw new Error('Nenhum frame válido na seleção.');
                    }
                    snapshot = tirarSnapshot(preparedFrames);
                } else {
                    restaurarSnapshot(snapshot);
                }

                lastStats = aplicarEscalaEPosicao(preparedFrames, opt, detectedBox);
                app.redraw();
            } catch (ePrev) {}
        }

        // Handlers de interação
        edtWidth.onChange   = dispararPreview;
        edtSpacing.onChange = dispararPreview;
        ddWidthUnit.onChange = dispararPreview;
        ddSpacingUnit.onChange = dispararPreview;
        chkPreserve.onClick = dispararPreview;

        if (chkFitBox) {
            chkFitBox.onClick = function () {
                if (chkFitBox.value) {
                    edtWidth.text = String(boxWidthUser);
                    edtSpacing.text = String(calculatedAutoSpacing);
                    ddWidthUnit.selection = indexOfUnit(detectarUnidadeDocumento());
                    ddSpacingUnit.selection = indexOfUnit(detectarUnidadeDocumento());
                }
                dispararPreview();
            };
        }

        chkLivePreview.onClick = function () {
            if (chkLivePreview.value) {
                dispararPreview();
            } else if (snapshot) {
                restaurarSnapshot(snapshot);
                app.redraw();
            }
        };

        // Disparo inicial ao abrir
        w.onShow = function () {
            dispararPreview();
        };

        btnOk.onClick = function () {
            var opt = coletarOpcoes(true);
            if (!opt) return;

            try {
                if (!snapshot) {
                    preparedFrames = filtrarEOrdenar(allFrames);
                    snapshot = tirarSnapshot(preparedFrames);
                } else {
                    restaurarSnapshot(snapshot);
                }

                lastStats = aplicarEscalaEPosicao(preparedFrames, opt, detectedBox);

                var finalItems = lastStats.scaledFrames;
                if (opt.createOutlines) {
                    finalItems = converterParaCurvas(lastStats.scaledFrames);
                }

                if (opt.groupResult && finalItems.length > 1) {
                    agruparFrames(finalItems);
                }

                app.redraw();
            } catch (eFinal) {
                alert('Erro ao executar: ' + eFinal.message);
                return;
            }

            result = { opcoes: opt, stats: lastStats };
            w.close(1);
        };

        btnCancel.onClick = function () {
            if (snapshot) {
                try {
                    restaurarSnapshot(snapshot);
                    app.redraw();
                } catch (eCancel) {}
            }
            w.close(0);
        };

        w.onClose = function () {
            if (!result && snapshot) {
                try {
                    restaurarSnapshot(snapshot);
                    app.redraw();
                } catch (eClose) {}
            }
        };

        if (w.show() !== 1) return null;
        return result;
    }

    // =========================================================
    // PREFERÊNCIAS PERSISTENTES
    // =========================================================

    function getPref(key, defaultVal) {
        try {
            var v = app.preferences.getStringPreference(CFG.prefsPrefix + key);
            return (v && v.length > 0) ? v : defaultVal;
        } catch (e) { return defaultVal; }
    }

    function setPref(key, value) {
        try {
            app.preferences.setStringPreference(CFG.prefsPrefix + key, String(value));
        } catch (e) {}
    }

    function carregarPreferencias() {
        var d = CFG.defaults;
        var docU = detectarUnidadeDocumento();
        d.widthUnit = getPref('widthUnit', docU);
        d.spacingUnit = getPref('spacingUnit', docU);

        var w = parseFloat(String(getPref('width', d.width)).replace(/,/g, '.'));
        if (!isNaN(w) && w > 0) d.width = w;
        var s = parseFloat(String(getPref('spacing', d.spacing)).replace(/,/g, '.'));
        if (!isNaN(s) && s >= 0) d.spacing = s;
        d.groupResult = getPref('groupResult', d.groupResult ? '1' : '0') === '1';
        d.preserveOrigin = getPref('preserveOrigin', d.preserveOrigin ? '1' : '0') === '1';
        d.createOutlines = getPref('createOutlines', d.createOutlines ? '1' : '0') === '1';
        d.applyColors = getPref('applyColors', d.applyColors ? '1' : '0') === '1';
        d.paletaNome = getPref('paletaNome', d.paletaNome);
    }

    function salvarPreferencias(opt) {
        setPref('width', opt.width);
        setPref('widthUnit', opt.widthUnit);
        setPref('spacing', opt.spacing);
        setPref('spacingUnit', opt.spacingUnit);
        setPref('groupResult', opt.groupResult ? '1' : '0');
        setPref('preserveOrigin', opt.preserveOrigin ? '1' : '0');
        setPref('createOutlines', opt.createOutlines ? '1' : '0');
        setPref('applyColors', opt.applyColors ? '1' : '0');
        setPref('paletaNome', opt.paletaNome);
    }

    // =========================================================
    // UTILITÁRIOS DE UNIDADE E MATEMÁTICA
    // =========================================================

    function getUnitFactor(unit) {
        var key = String(unit || 'pt').toLowerCase();
        return CFG.unitFactors[key] || 1;
    }

    function convertToPoints(value, unit) {
        return value * getUnitFactor(unit);
    }

    function pointsToUserUnit(pt, unit) {
        return pt / getUnitFactor(unit);
    }

    function indexOfUnit(unit) {
        var units = ['pt', 'mm', 'cm', 'px', 'in', 'pc'];
        for (var i = 0; i < units.length; i++) {
            if (units[i] === unit) return i;
        }
        return 0;
    }

    function detectarUnidadeDocumento() {
        try {
            var u = doc.rulerUnits;
            if (u === RulerUnits.Millimeters) return 'mm';
            if (u === RulerUnits.Centimeters) return 'cm';
            if (u === RulerUnits.Points)      return 'pt';
            if (u === RulerUnits.Pixels)      return 'px';
            if (u === RulerUnits.Inches)      return 'in';
            if (u === RulerUnits.Picas)       return 'pc';
        } catch (e) {}
        return 'pt';
    }

    function round(num, decimals) {
        var mult = Math.pow(10, decimals || 0);
        return Math.round(num * mult) / mult;
    }

})();
