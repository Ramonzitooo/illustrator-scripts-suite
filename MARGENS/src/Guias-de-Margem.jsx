/**
 * Guias de Margem Pro
 * @description Cria linhas-guia de margem, sangria (bleed), marcas de corte (crop marks)
 *              e páginas espelhadas (spreads/facing pages) na(s) prancheta(s) do Illustrator,
 *              com Live Preview em tempo real e presets clássicos (Van de Graaf, Áureo, Editorial).
 * @version 3.1.0 (Master Edition)
 * @target illustrator
 * @compatibility CC 2019 - CC 2026, Win/Mac
 */

#target illustrator
#targetengine "main"

(function () {
    'use strict';

    // =========================================================
    // CONFIGURAÇÃO
    // =========================================================
    var CFG = {
        scriptName: 'Guias de Margem Pro',
        version: '3.1.0',
        edition: 'Master Edition',
        layerName: 'Guias de Margem',
        previewLayerName: '_GUIAS_PREVIEW_TEMP',
        aiVers: parseFloat(app.version)
    };

    // =========================================================
    // VALIDAÇÕES DE PRÉ-CONDIÇÃO
    // =========================================================
    if (!/illustrator/i.test(app.name)) {
        alert('Execute este script dentro do Adobe Illustrator.');
        return;
    }
    if (CFG.aiVers < 23) {
        alert('"' + CFG.scriptName + '" requer Adobe Illustrator CC 2019 (v23) ou superior.\nVersão detectada: ' + app.version);
        return;
    }
    if (app.documents.length === 0) {
        alert('Abra um documento antes de rodar "' + CFG.scriptName + '".');
        return;
    }

    var doc = app.activeDocument;

    if (doc.artboards.length === 0) {
        alert('O documento precisa ter pelo menos uma prancheta.');
        return;
    }

    // =========================================================
    // FLUXO PRINCIPAL
    // =========================================================
    var unitInfo = detectarUnidade(doc.rulerUnits);
    var opt = mostrarDialogo(doc, unitInfo, doc.artboards.length);
    if (!opt) return; // Usuário cancelou

    var interactionLevel = app.userInteractionLevel;
    app.userInteractionLevel = UserInteractionLevel.DONTDISPLAYALERTS;

    try {
        var total = criarGuiasDeMargem(doc, opt, false);
        app.redraw();
        var msgSangria = opt.incluirSangria ? ('\nSangria: ' + opt.sangria + ' ' + unitInfo.abbr) : '';
        var msgCorte = opt.incluirMarcasCorte ? '\nMarcas de corte: Sim' : '';
        alert(
            '✓ ' + total + ' guia(s) e elementos criados com sucesso!\n\n' +
            'Camada: "' + CFG.layerName + '"\n' +
            'Prancheta(s): ' + (opt.allArtboards ? 'Todas (' + doc.artboards.length + ')' : 'Ativa') + '\n' +
            'Unidade: ' + unitInfo.name +
            msgSangria +
            msgCorte,
            CFG.scriptName + ' ' + CFG.edition
        );
    } catch (e) {
        alert('Erro ao criar guias em ' + CFG.scriptName + ':\n' + e.message + '\n(linha ' + e.line + ')');
    } finally {
        app.userInteractionLevel = interactionLevel;
    }

    // =========================================================
    // DETECÇÃO DE UNIDADE
    // =========================================================
    function detectarUnidade(rulerUnits) {
        switch (rulerUnits) {
            case RulerUnits.Millimeters: return { name: 'Milímetros',  abbr: 'mm', toPt: 2.83464567 };
            case RulerUnits.Centimeters: return { name: 'Centímetros',  abbr: 'cm', toPt: 28.3464567 };
            case RulerUnits.Inches:      return { name: 'Polegadas',    abbr: 'in', toPt: 72 };
            case RulerUnits.Pixels:      return { name: 'Pixels',       abbr: 'px', toPt: 1 };
            case RulerUnits.Picas:       return { name: 'Picas',        abbr: 'pc', toPt: 12 };
            case RulerUnits.Points:      return { name: 'Pontos',       abbr: 'pt', toPt: 1 };
            default:                     return { name: 'Pontos',       abbr: 'pt', toPt: 1 };
        }
    }

    function detectarSangria(doc, unitInfo) {
        var bPt = 0;
        try {
            if (typeof doc.documentBleedTopOffset !== 'undefined') {
                bPt = doc.documentBleedTopOffset;
            }
        } catch (e) {}
        var val = bPt / unitInfo.toPt;
        return Math.round(val * 100) / 100;
    }

    // =========================================================
    // DIÁLOGO SCRIPTUI MASTER EDITION COM LIVE PREVIEW
    // =========================================================
    function mostrarDialogo(doc, unitInfo, totalArtboards) {
        var detectedBleed = detectarSangria(doc, unitInfo);

        var w = new Window('dialog', CFG.scriptName + ' ' + CFG.edition + ' v' + CFG.version);
        w.orientation = 'column';
        w.alignChildren = 'fill';
        w.spacing = 10;
        w.margins = 14;

        // Cabeçalho de Status
        var pInfo = w.add('panel', undefined, 'Status do Documento');
        pInfo.margins = [10, 8, 10, 8];
        pInfo.alignChildren = 'left';
        var lblStatus = pInfo.add('statictext', undefined, '✓ Unidade: ' + unitInfo.name + ' (' + unitInfo.abbr + ') | ' + totalArtboards + ' prancheta(s) detectada(s)');
        // ScriptUI: foregroundColor exige Brush (newPen não pinta texto)
        lblStatus.graphics.foregroundColor = w.graphics.newBrush(w.graphics.BrushType.SOLID_COLOR, [0.1, 0.65, 0.35, 1]);

        // Painel Presets Rápidos
        var pPresets = w.add('panel', undefined, '1. Presets de Diagramação & Proporção');
        pPresets.margins = [10, 10, 10, 10];
        pPresets.alignChildren = 'left';
        var gPresetRow = pPresets.add('group');
        gPresetRow.add('statictext', undefined, 'Modelo Clássico:');
        var ddPresets = gPresetRow.add('dropdownlist', undefined, [
            'Personalizado',
            'Padrão Gráfico (Margem 5mm / Sangria 3mm)',
            'Cânone Editorial Van de Graaf (2:3:4:6)',
            'Margens Áureas (Golden Ratio φ = 1.618)',
            'Editorial Revista / Catálogo A4',
            'Cartão de Visita / Embalagem (3mm / 2mm)',
            'Social Media & Web (Margem 8%)'
        ]);
        ddPresets.selection = 0;
        ddPresets.preferredSize.width = 280;

        // Painel Margens
        var pMargem = w.add('panel', undefined, '2. Configuração das Margens (' + unitInfo.abbr + ')');
        pMargem.orientation = 'column';
        pMargem.alignChildren = 'fill';
        pMargem.spacing = 8;
        pMargem.margins = [10, 10, 10, 10];

        var grpCheckRow = pMargem.add('group');
        grpCheckRow.orientation = 'row';
        var chkUniforme = grpCheckRow.add('checkbox', undefined, 'Mesma margem para todos os lados');
        chkUniforme.value = true;

        var chkFacing = grpCheckRow.add('checkbox', undefined, '📖 Páginas Espelhadas (Spreads)');
        chkFacing.value = false;

        var gUniforme = pMargem.add('group');
        gUniforme.alignChildren = 'left';
        gUniforme.add('statictext', undefined, 'Margem uniforme:');
        var edtUniforme = gUniforme.add('edittext', undefined, '10');
        edtUniforme.characters = 8;
        gUniforme.add('statictext', undefined, unitInfo.abbr);

        // Margens individuais
        var pIndiv = pMargem.add('group');
        pIndiv.orientation = 'row';
        pIndiv.alignChildren = 'center';
        pIndiv.spacing = 10;
        pIndiv.visible = false;

        var edtTop    = criarCampoMargem(pIndiv, 'Superior', '10');
        var edtRight  = criarCampoMargem(pIndiv, 'Direita / Ext',  '10');
        var edtBottom = criarCampoMargem(pIndiv, 'Inferior', '10');
        var edtLeft   = criarCampoMargem(pIndiv, 'Esquerda / Int', '10');

        // Painel Sangria & Pré-Impressão
        var pBleed = w.add('panel', undefined, '3. Sangria & Finalização Gráfica');
        pBleed.orientation = 'row';
        pBleed.alignChildren = 'center';
        pBleed.margins = [10, 10, 10, 10];
        pBleed.spacing = 12;

        var chkBleed = pBleed.add('checkbox', undefined, 'Guias de Sangria:');
        var defaultBleedVal = detectedBleed > 0 ? detectedBleed : Math.round((3 * 2.83464567 / unitInfo.toPt) * 10) / 10;
        var edtBleed = pBleed.add('edittext', undefined, String(defaultBleedVal));
        edtBleed.characters = 5;
        pBleed.add('statictext', undefined, unitInfo.abbr);
        chkBleed.value = detectedBleed > 0;
        edtBleed.enabled = chkBleed.value;

        var chkCropMarks = pBleed.add('checkbox', undefined, '✂ Desenhar Marcas de Corte (Crop Marks)');
        chkCropMarks.value = false;

        // Escopo e Camada
        var pScope = w.add('panel', undefined, '4. Escopo & Camada');
        pScope.orientation = 'row';
        pScope.alignChildren = ['left', 'center'];
        pScope.margins = [10, 8, 10, 8];
        var rbAtiva = pScope.add('radiobutton', undefined, 'Prancheta ativa');
        var rbTodas = pScope.add('radiobutton', undefined, 'Todas as pranchetas (' + totalArtboards + ')');
        rbAtiva.value = true;

        var chkSubstituir = pScope.add('checkbox', undefined, 'Substituir existentes');
        chkSubstituir.value = true;

        var chkTravar = pScope.add('checkbox', undefined, 'Travar ao finalizar');
        chkTravar.value = true;

        // Ações e Live Preview
        var gAction = w.add('group');
        gAction.orientation = 'row';
        gAction.alignChildren = ['fill', 'center'];

        var chkLivePreview = gAction.add('checkbox', undefined, 'Live Preview em tempo real');
        chkLivePreview.value = true;

        var spacer = gAction.add('group');
        spacer.alignment = ['fill', 'fill'];

        var btnCancel = gAction.add('button', undefined, 'Cancelar', { name: 'cancel' });
        btnCancel.preferredSize.height = 32;

        var btnOk = gAction.add('button', undefined, '✓ Criar Guias', { name: 'ok' });
        btnOk.preferredSize.height = 32;

        function atualizarVisibilidadeMargens() {
            gUniforme.visible = chkUniforme.value;
            pIndiv.visible = !chkUniforme.value;
            w.layout.layout(true);
            dispararPreview();
        }

        chkUniforme.onClick = atualizarVisibilidadeMargens;
        chkFacing.onClick = function () {
            if (chkFacing.value && chkUniforme.value) {
                chkUniforme.value = false;
                atualizarVisibilidadeMargens();
            } else {
                dispararPreview();
            }
        };

        chkBleed.onClick = function () {
            edtBleed.enabled = chkBleed.value;
            dispararPreview();
        };

        chkCropMarks.onClick = dispararPreview;
        rbAtiva.onClick = dispararPreview;
        rbTodas.onClick = dispararPreview;

        // Listener de Presets
        ddPresets.onChange = function () {
            var idx = ddPresets.selection ? ddPresets.selection.index : 0;
            if (idx === 0) return;

            var ab = doc.artboards[doc.artboards.getActiveArtboardIndex()];
            var rect = ab.artboardRect;
            var abW = (rect[2] - rect[0]) / unitInfo.toPt;
            var abH = (rect[1] - rect[3]) / unitInfo.toPt;

            if (idx === 1) { // Padrão Gráfico 5mm / 3mm
                var m5 = Math.round((5 * 2.83464567 / unitInfo.toPt) * 10) / 10;
                var b3 = Math.round((3 * 2.83464567 / unitInfo.toPt) * 10) / 10;
                chkUniforme.value = true;
                edtUniforme.text = String(m5);
                chkBleed.value = true;
                edtBleed.enabled = true;
                edtBleed.text = String(b3);
                chkCropMarks.value = true;
            } else if (idx === 2) { // Van de Graaf (2:3:4:6)
                chkUniforme.value = false;
                chkFacing.value = true;
                edtTop.text    = String(Math.round(abH * 0.10 * 10) / 10);
                edtRight.text  = String(Math.round(abW * 0.12 * 10) / 10);
                edtBottom.text = String(Math.round(abH * 0.16 * 10) / 10);
                edtLeft.text   = String(Math.round(abW * 0.08 * 10) / 10);
            } else if (idx === 3) { // Áureo φ
                chkUniforme.value = false;
                var tVal = Math.round(abH * 0.08 * 10) / 10;
                edtTop.text    = String(tVal);
                edtRight.text  = String(Math.round(abW * 0.08 * 10) / 10);
                edtBottom.text = String(Math.round(tVal * 1.618 * 10) / 10);
                edtLeft.text   = String(Math.round(abW * 0.08 * 10) / 10);
            } else if (idx === 4) { // Revista A4
                chkUniforme.value = false;
                chkFacing.value = true;
                var mm2pt = 2.83464567 / unitInfo.toPt;
                edtTop.text    = String(Math.round(15 * mm2pt * 10) / 10);
                edtBottom.text = String(Math.round(22 * mm2pt * 10) / 10);
                edtLeft.text   = String(Math.round(12 * mm2pt * 10) / 10); // interna
                edtRight.text  = String(Math.round(18 * mm2pt * 10) / 10); // externa
                chkBleed.value = true;
                edtBleed.text  = String(Math.round(3 * mm2pt * 10) / 10);
            } else if (idx === 5) { // Cartão de Visita 3mm / 2mm
                var mm2ptC = 2.83464567 / unitInfo.toPt;
                chkUniforme.value = true;
                edtUniforme.text = String(Math.round(3 * mm2ptC * 10) / 10);
                chkBleed.value = true;
                edtBleed.text = String(Math.round(2 * mm2ptC * 10) / 10);
                chkCropMarks.value = true;
            } else if (idx === 6) { // Web 8%
                chkUniforme.value = true;
                var uVal = Math.round(Math.min(abW, abH) * 0.08 * 10) / 10;
                edtUniforme.text = String(uVal);
                chkBleed.value = false;
            }
            atualizarVisibilidadeMargens();
        };

        function parseNumeroNaoNegativo(valStr) {
            var v = parseFloat(String(valStr || '').replace(/,/g, '.'));
            return (isNaN(v) || v < 0) ? -1 : v;
        }

        function coletarOpcoes() {
            var margens;
            if (chkUniforme.value) {
                var v = parseNumeroNaoNegativo(edtUniforme.text);
                if (v < 0) return null;
                margens = { top: v, right: v, bottom: v, left: v };
            } else {
                var mT = parseNumeroNaoNegativo(edtTop.text);
                var mR = parseNumeroNaoNegativo(edtRight.text);
                var mB = parseNumeroNaoNegativo(edtBottom.text);
                var mL = parseNumeroNaoNegativo(edtLeft.text);
                if (mT < 0 || mR < 0 || mB < 0 || mL < 0) return null;
                margens = { top: mT, right: mR, bottom: mB, left: mL };
            }

            var sangriaVal = chkBleed.value ? Math.max(0, parseNumeroNaoNegativo(edtBleed.text)) : 0;

            return {
                margens: margens,
                unit: unitInfo,
                incluirSangria: chkBleed.value,
                sangria: sangriaVal,
                incluirMarcasCorte: chkCropMarks.value,
                facingPages: chkFacing.value,
                allArtboards: rbTodas.value,
                substituir: chkSubstituir.value,
                travar: chkTravar.value
            };
        }

        function removerPreviewLayer() {
            try {
                var prevLayer = doc.layers.getByName(CFG.previewLayerName);
                if (prevLayer) prevLayer.remove();
            } catch (e) {}
        }

        function dispararPreview() {
            if (!chkLivePreview.value) {
                removerPreviewLayer();
                app.redraw();
                return;
            }
            var opts = coletarOpcoes();
            if (!opts) return;

            try {
                criarGuiasDeMargem(doc, opts, true);
                app.redraw();
            } catch (eP) {}
        }

        edtUniforme.onChange = dispararPreview;
        edtTop.onChange      = dispararPreview;
        edtRight.onChange    = dispararPreview;
        edtBottom.onChange   = dispararPreview;
        edtLeft.onChange     = dispararPreview;
        edtBleed.onChange    = dispararPreview;

        chkLivePreview.onClick = function () {
            if (chkLivePreview.value) {
                dispararPreview();
            } else {
                removerPreviewLayer();
                app.redraw();
            }
        };

        w.onShow = function () {
            dispararPreview();
        };

        var result = null;
        btnOk.onClick = function () {
            result = coletarOpcoes();
            if (!result) {
                alert('Valores de margem ou sangria inválidos.');
                return;
            }
            if (result.incluirSangria && !(result.sangria > 0)) {
                alert('Informe um valor de sangria maior que zero\nou desmarque "Guias de Sangria".');
                edtBleed.active = true;
                return;
            }
            removerPreviewLayer();
            w.close(1);
        };

        btnCancel.onClick = function () {
            removerPreviewLayer();
            app.redraw();
            w.close(0);
        };

        w.onClose = function () {
            removerPreviewLayer();
            app.redraw();
        };

        if (w.show() !== 1) return null;
        return result;
    }

    function criarCampoMargem(parent, label, defVal) {
        var g = parent.add('group');
        g.orientation = 'column';
        g.alignChildren = 'center';
        g.add('statictext', undefined, label);
        var e = g.add('edittext', undefined, defVal);
        e.characters = 6;
        return e;
    }

    // =========================================================
    // CRIAÇÃO DAS GUIAS E MARCAS DE CORTE
    // =========================================================
    function obterAlvosPranchetas(doc, allArtboards) {
        var alvos = [];
        if (allArtboards) {
            for (var i = 0; i < doc.artboards.length; i++) {
                alvos.push({ ab: doc.artboards[i], index: i });
            }
        } else {
            var activeIdx = doc.artboards.getActiveArtboardIndex();
            alvos.push({ ab: doc.artboards[activeIdx], index: activeIdx });
        }
        return alvos;
    }

    function obterCorMarcaCorte(doc) {
        if (doc.documentColorSpace === DocumentColorSpace.RGB) {
            var rgb = new RGBColor();
            rgb.red = 0; rgb.green = 0; rgb.blue = 0;
            return rgb;
        }
        var regColor = new CMYKColor();
        regColor.cyan = 0; regColor.magenta = 0; regColor.yellow = 0; regColor.black = 100;
        return regColor;
    }

    function desenharMarcasDeCorte(guidesLayer, L, T, R, B, regColor) {
        var markLen = 6 * 2.83464567;    // 6mm
        var markOffset = 2 * 2.83464567; // 2mm de recuo da linha de corte

        // Canto Superior Esquerdo
        criarMarcaCorte(guidesLayer, L, T + markOffset, L, T + markOffset + markLen, regColor);
        criarMarcaCorte(guidesLayer, L - markOffset, T, L - markOffset - markLen, T, regColor);

        // Canto Superior Direito
        criarMarcaCorte(guidesLayer, R, T + markOffset, R, T + markOffset + markLen, regColor);
        criarMarcaCorte(guidesLayer, R + markOffset, T, R + markOffset + markLen, T, regColor);

        // Canto Inferior Esquerdo
        criarMarcaCorte(guidesLayer, L, B - markOffset, L, B - markOffset - markLen, regColor);
        criarMarcaCorte(guidesLayer, L - markOffset, B, L - markOffset - markLen, B, regColor);

        // Canto Inferior Direito
        criarMarcaCorte(guidesLayer, R, B - markOffset, R, B - markOffset - markLen, regColor);
        criarMarcaCorte(guidesLayer, R + markOffset, B, R + markOffset + markLen, B, regColor);
        return 8;
    }

    function criarGuiasDeMargem(doc, opt, isPreview) {
        var targetLayerName = isPreview ? CFG.previewLayerName : CFG.layerName;
        var limparExistentes = isPreview ? true : !!opt.substituir;
        var guidesLayer = pegarOuCriarCamada(doc, targetLayerName, limparExistentes, isPreview);

        var alvos = obterAlvosPranchetas(doc, opt.allArtboards);
        var cropColor = opt.incluirMarcasCorte ? obterCorMarcaCorte(doc) : null;
        var total = 0;

        for (var a = 0; a < alvos.length; a++) {
            var target = alvos[a];
            var rect = target.ab.artboardRect;
            var L = rect[0], T = rect[1], R = rect[2], B = rect[3];

            var isVerso = opt.facingPages && (target.index % 2 === 0);
            var mLeftVal  = isVerso ? opt.margens.right : opt.margens.left;
            var mRightVal = isVerso ? opt.margens.left  : opt.margens.right;

            var yTop   = T - (opt.margens.top    * opt.unit.toPt);
            var yBot   = B + (opt.margens.bottom * opt.unit.toPt);
            var xLeft  = L + (mLeftVal           * opt.unit.toPt);
            var xRight = R - (mRightVal          * opt.unit.toPt);

            criarLinhaGuia(guidesLayer, L, yTop, R, yTop);
            criarLinhaGuia(guidesLayer, L, yBot, R, yBot);
            criarLinhaGuia(guidesLayer, xLeft, T, xLeft, B);
            criarLinhaGuia(guidesLayer, xRight, T, xRight, B);
            total += 4;

            if (opt.incluirSangria && opt.sangria > 0) {
                var bPt = opt.sangria * opt.unit.toPt;
                criarLinhaGuia(guidesLayer, L - bPt, T + bPt, R + bPt, T + bPt);
                criarLinhaGuia(guidesLayer, L - bPt, B - bPt, R + bPt, B - bPt);
                criarLinhaGuia(guidesLayer, L - bPt, T + bPt, L - bPt, B - bPt);
                criarLinhaGuia(guidesLayer, R + bPt, T + bPt, R + bPt, B - bPt);
                total += 4;
            }

            if (opt.incluirMarcasCorte) {
                total += desenharMarcasDeCorte(guidesLayer, L, T, R, B, cropColor);
            }
        }

        if (opt.travar && !isPreview) {
            guidesLayer.locked = true;
        }

        return total;
    }

    function pegarOuCriarCamada(doc, nome, limparSeExistir, isPreview) {
        var layer = null;
        try { layer = doc.layers.getByName(nome); } catch (e) { layer = null; }

        if (layer) {
            layer.locked = false;
            layer.visible = true;
            if (limparSeExistir) {
                for (var j = layer.pageItems.length - 1; j >= 0; j--) {
                    layer.pageItems[j].remove();
                }
            }
        } else {
            layer = doc.layers.add();
            layer.name = nome;
        }
        if (isPreview) {
            layer.printable = false;
        }
        return layer;
    }

    function criarLinhaGuia(layer, x1, y1, x2, y2) {
        var path = layer.pathItems.add();
        path.setEntirePath([[x1, y1], [x2, y2]]);
        path.guides = true;
        return path;
    }

    function criarMarcaCorte(layer, x1, y1, x2, y2, color) {
        var path = layer.pathItems.add();
        path.setEntirePath([[x1, y1], [x2, y2]]);
        path.filled = false;
        path.stroked = true;
        path.strokeWidth = 0.5; // Fio fino gráfico
        path.strokeColor = color;
        return path;
    }

})();
