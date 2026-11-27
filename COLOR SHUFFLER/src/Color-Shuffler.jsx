/**
 * Color Shuffler Ultra v3.0 Master Edition
 * @description O mais avançado sistema de harmonias cromáticas, gradientes angulares
 *              contínuos (0°-360°), coloração de grafos (Anti-Clumping) e morfologia
 *              vetorial para o Adobe Illustrator.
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
    // POLYFILLS ES3 DEFENSIVOS
    // =========================================================
    if (!String.prototype.trim) {
        String.prototype.trim = function () {
            return this.replace(/^\s+|\s+$/g, '');
        };
    }
    if (!Object.keys) {
        Object.keys = function (obj) {
            var keys = [];
            for (var k in obj) {
                if (obj.hasOwnProperty(k)) keys.push(k);
            }
            return keys;
        };
    }
    if (!Array.prototype.indexOf) {
        Array.prototype.indexOf = function (searchElement) {
            for (var i = 0; i < this.length; i++) {
                if (this[i] === searchElement) return i;
            }
            return -1;
        };
    }

    // =========================================================
    // CONFIGURAÇÕES GLOBAIS & PALETAS MESTRAS
    // =========================================================
    var CFG = {
        scriptName: 'Color Shuffler Ultra',
        version: '3.0.1',
        edition: 'Master Edition',
        paletas: {
            'Frescatto Gastronomia': [
                [11, 37, 69], [232, 93, 63], [0, 168, 181], [248, 249, 250], [228, 206, 172]
            ],
            'Vibrante Moderno': [
                [255, 107, 107], [78, 205, 196], [255, 230, 109], [29, 30, 44], [255, 159, 64]
            ],
            'Pastel Suave': [
                [184, 216, 216], [245, 213, 224], [246, 234, 194], [197, 224, 200], [216, 207, 234]
            ],
            'Nordic / Frio': [
                [43, 65, 98], [76, 114, 176], [125, 160, 202], [202, 221, 236], [241, 246, 249]
            ],
            'Terroso / Orgânico': [
                [110, 68, 43], [180, 118, 71], [222, 172, 118], [140, 150, 110], [80, 90, 60]
            ],
            'Cyberpunk / Neon': [
                [255, 0, 128], [0, 255, 200], [120, 0, 255], [255, 240, 0], [20, 20, 30]
            ],
            'Monocromático Escuro': [
                [24, 24, 27], [63, 63, 70], [113, 113, 122], [161, 161, 170], [228, 228, 231]
            ],
            'Sunset Gold / Pôr do Sol': [
                [243, 156, 18], [231, 76, 60], [142, 68, 173], [44, 62, 80], [241, 196, 15]
            ],
            'Forest Zen / Botânica': [
                [39, 174, 96], [46, 204, 113], [22, 160, 133], [52, 73, 94], [243, 241, 239]
            ]
        }
    };

    // =========================================================
    // PRÉ-VALIDAÇÕES & DETECÇÃO DE DOCUMENTO
    // =========================================================
    if (!/illustrator/i.test(app.name)) {
        alert('Execute este script dentro do Adobe Illustrator.');
        return;
    }
    if (app.documents.length === 0) {
        alert('Abra um documento antes de rodar o "' + CFG.scriptName + '".');
        return;
    }

    var doc = app.activeDocument;
    var targets = coletarAlvos(doc.selection);

    if (targets.length === 0) {
        var autoCollect = confirm(
            'Nenhum objeto selecionado manualmente.\n\n' +
            'Deseja coletar e colorir todos os vetores visíveis da prancheta/documento ativo?',
            true,
            CFG.scriptName + ' ' + CFG.edition
        );
        if (autoCollect) {
            targets = coletarAlvos(doc.pageItems);
        }
        if (targets.length === 0) {
            alert(
                'Nenhum vetor editável encontrado no documento.',
                CFG.scriptName
            );
            return;
        }
    }

    // =========================================================
    // SNAPSHOT DE SEGURANÇA E RESTAURAÇÃO (ECC WORKFLOWS)
    // =========================================================
    var snapshot = tirarSnapshot(targets);

    // =========================================================
    // EXECUÇÃO DO DIÁLOGO MESTRE
    // =========================================================
    var dialogResult = mostrarDialogo(doc, targets, snapshot);

    if (!dialogResult) {
        // Usuário cancelou: restaura 100% o estado original (cores, traços, transformações)
        restaurarSnapshot(snapshot);
        app.redraw();
        return;
    }

    // Usuário confirmou
    app.redraw();
    alert(
        '✓ Processamento Concluído com Sucesso!\n\n' +
        'Objetos processados: ' + dialogResult.coloredCount + ' de ' + targets.length + '\n' +
        'Origem Cromática: ' + dialogResult.origemName + '\n' +
        'Arranjo Espacial: ' + dialogResult.arranjoName + '\n' +
        'Morfologia Ativa: ' + (dialogResult.morphInfo || 'Nenhuma') + '\n\n' +
        'Dica: Pressione Ctrl+Z a qualquer momento para desfazer tudo em 1 passo.',
        CFG.scriptName + ' ' + CFG.edition
    );

    // =========================================================
    // FUNÇÕES DE COLETA DE ALVOS
    // =========================================================
    function coletarAlvos(selection) {
        var items = [];
        for (var i = 0; i < selection.length; i++) {
            var item = selection[i];
            coletarRecursivo(item, items);
        }
        return items;
    }

    function coletarRecursivo(item, list) {
        if (!item) return;
        if (item.locked || item.hidden) return;
        if (item.layer && (item.layer.locked || !item.layer.visible)) return;

        var type = item.typename;
        if (type === 'PathItem') {
            list.push(item);
        } else if (type === 'CompoundPathItem') {
            list.push(item);
        } else if (type === 'GroupItem') {
            for (var j = 0; j < item.pageItems.length; j++) {
                coletarRecursivo(item.pageItems[j], list);
            }
        }
    }

    // =========================================================
    // GESTÃO DE CORES E SNAPSHOT
    // =========================================================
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
            if (tn === 'GrayColor') {
                var g = new GrayColor();
                g.gray = col.gray;
                return g;
            }
            if (tn === 'SpotColor') {
                var s = new SpotColor();
                s.spot = col.spot; s.tint = col.tint;
                return s;
            }
        } catch (e) {}
        return col;
    }

    function tirarSnapshot(items) {
        var snap = [];
        for (var i = 0; i < items.length; i++) {
            var it = items[i];
            try {
                snap.push({
                    item: it,
                    filled: it.filled,
                    fillColor: it.filled ? cloneColor(it.fillColor) : null,
                    stroked: it.stroked,
                    strokeColor: it.stroked ? cloneColor(it.strokeColor) : null,
                    strokeWidth: it.stroked ? it.strokeWidth : 1,
                    opacity: it.opacity !== undefined ? it.opacity : 100,
                    appliedRotation: 0,
                    appliedScale: 1.0
                });
            } catch (e) {}
        }
        return snap;
    }

    function restaurarItemSnapshot(s) {
        var it = s.item;
        if (s.appliedRotation !== 0) {
            it.rotate(-s.appliedRotation);
            s.appliedRotation = 0;
        }
        if (s.appliedScale !== 1.0 && s.appliedScale > 0) {
            var revertRatio = (1.0 / s.appliedScale) * 100;
            it.resize(revertRatio, revertRatio);
            s.appliedScale = 1.0;
        }
        if (it.opacity !== undefined) {
            it.opacity = s.opacity;
        }
        it.filled = !!s.filled;
        if (s.filled && s.fillColor) {
            it.fillColor = cloneColor(s.fillColor);
        }
        it.stroked = !!s.stroked;
        if (s.stroked && s.strokeColor) {
            it.strokeColor = cloneColor(s.strokeColor);
            it.strokeWidth = s.strokeWidth;
        }
    }

    function restaurarSnapshot(snap) {
        for (var i = 0; i < snap.length; i++) {
            try { restaurarItemSnapshot(snap[i]); } catch (e) {}
        }
    }

    // =========================================================
    // LEITURA & EXPORTAÇÃO DE AMOSTRAS (SWATCHES)
    // =========================================================
    function obterGruposDeAmostras(doc) {
        var grupos = {};
        for (var i = 0; i < doc.swatchGroups.length; i++) {
            var sg = doc.swatchGroups[i];
            var swatches = sg.getAllSwatches();
            if (swatches.length > 0) {
                var nome = sg.name === '' ? 'Padrão do Documento' : sg.name;
                grupos[nome] = swatches;
            }
        }
        var allSwatches = [];
        try {
            for (var j = 0; j < doc.swatches.length; j++) {
                var sw2 = doc.swatches[j];
                var sName = sw2.name;
                if (sName === '[Nenhum]' || sName === '[Registro]' || sName === '[None]') continue;
                allSwatches.push(sw2);
            }
        } catch (e2) {}

        if (allSwatches.length > 0) {
            grupos['★ Todas as Amostras (' + allSwatches.length + ')'] = allSwatches;
        }
        return grupos;
    }

    function swatchToColor(swatch) {
        if (!swatch) return null;
        try { return swatch.color; } catch (e) { return null; }
    }

    function rgbArrayToColor(doc, rgb) {
        if (rgb && rgb[3]) {
            return cloneColor(rgb[3]);
        }
        if (doc.documentColorSpace === DocumentColorSpace.RGB) {
            var c = new RGBColor();
            c.red = rgb[0]; c.green = rgb[1]; c.blue = rgb[2];
            return c;
        }
        var r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
        var k = 1 - Math.max(r, Math.max(g, b));
        var denom = (1 - k) || 1;
        var cmyk = new CMYKColor();
        cmyk.cyan    = (k < 1) ? Math.round(((1 - r - k) / denom) * 100) : 0;
        cmyk.magenta = (k < 1) ? Math.round(((1 - g - k) / denom) * 100) : 0;
        cmyk.yellow  = (k < 1) ? Math.round(((1 - b - k) / denom) * 100) : 0;
        cmyk.black   = Math.round(k * 100);
        return cmyk;
    }

    function colorToRgbArray(col) {
        if (!col) return [128, 128, 128];
        try {
            if (col.typename === 'RGBColor') {
                return [Math.round(col.red), Math.round(col.green), Math.round(col.blue)];
            }
            if (col.typename === 'CMYKColor') {
                var c = col.cyan / 100, m = col.magenta / 100, y = col.yellow / 100, k = col.black / 100;
                return [
                    Math.round(255 * (1 - c) * (1 - k)),
                    Math.round(255 * (1 - m) * (1 - k)),
                    Math.round(255 * (1 - y) * (1 - k))
                ];
            }
            if (col.typename === 'GrayColor') {
                var gv = Math.round(255 * (1 - (col.gray || 0) / 100));
                return [gv, gv, gv];
            }
            if (col.typename === 'SpotColor' && col.spot && col.spot.color) {
                var baseRgb = colorToRgbArray(col.spot.color);
                var tint = (col.tint !== undefined ? col.tint : 100) / 100;
                return [
                    Math.round(255 - (255 - baseRgb[0]) * tint),
                    Math.round(255 - (255 - baseRgb[1]) * tint),
                    Math.round(255 - (255 - baseRgb[2]) * tint),
                    cloneColor(col)
                ];
            }
        } catch (e) {}
        return [128, 128, 128];
    }

    function buscarOuCriarGrupoAmostras(doc, nomeGrupo) {
        for (var g = 0; g < doc.swatchGroups.length; g++) {
            if (doc.swatchGroups[g].name === nomeGrupo) return doc.swatchGroups[g];
        }
        var novo = doc.swatchGroups.add();
        novo.name = nomeGrupo;
        return novo;
    }

    function exportarParaSwatches(doc, nomeGrupo, coresRgbList) {
        if (!doc || !coresRgbList || coresRgbList.length === 0) return false;
        try {
            var targetGroup = buscarOuCriarGrupoAmostras(doc, nomeGrupo);
            for (var i = 0; i < coresRgbList.length; i++) {
                var sw = doc.swatches.add();
                sw.name = nomeGrupo + ' ' + (i + 1);
                sw.color = rgbArrayToColor(doc, coresRgbList[i]);
                try { targetGroup.addSwatch(sw); } catch (eGrp) {}
            }
            return true;
        } catch (errSw) {
            return false;
        }
    }

    // =========================================================
    // MOTOR DE CONVERSÃO & TEORIA CROMÁTICA (HSB / RGB)
    // =========================================================
    function rgbToHsb(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        var max = Math.max(r, Math.max(g, b));
        var min = Math.min(r, Math.min(g, b));
        var delta = max - min;
        var h = 0, s = 0, v = max;

        if (max !== 0) s = delta / max;
        if (delta !== 0) {
            if (max === r) h = (g - b) / delta + (g < b ? 6 : 0);
            else if (max === g) h = (b - r) / delta + 2;
            else h = (r - g) / delta + 4;
            h /= 6;
        }
        return [h, s, v];
    }

    function hsbToRgb(h, s, v) {
        h = ((h % 1) + 1) % 1; // Garante intervalo [0, 1)
        var r = 0, g = 0, b = 0;
        var i = Math.floor(h * 6);
        var f = h * 6 - i;
        var p = v * (1 - s);
        var q = v * (1 - f * s);
        var t = v * (1 - (1 - f) * s);
        switch (i % 6) {
            case 0: r = v; g = t; b = p; break;
            case 1: r = q; g = v; b = p; break;
            case 2: r = p; g = v; b = t; break;
            case 3: r = p; g = q; b = v; break;
            case 4: r = t; g = p; b = v; break;
            case 5: r = v; g = p; b = q; break;
        }
        return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
    }

    function escurecerCor(rgb, factor) {
        var hsb = rgbToHsb(rgb[0], rgb[1], rgb[2]);
        var newB = Math.max(0, hsb[2] * (1 - factor));
        var newS = Math.min(1.0, hsb[1] * 1.15); // Aumenta levemente a saturação na sombra
        return hsbToRgb(hsb[0], newS, newB);
    }

    function extrairHexCodes(str) {
        var hexRegex = /#?([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})\b/g;
        var matches = [];
        var m;
        while ((m = hexRegex.exec(str)) !== null) {
            var raw = m[1];
            if (raw.length === 3) {
                raw = raw[0] + raw[0] + raw[1] + raw[1] + raw[2] + raw[2];
            }
            var r = parseInt(raw.substring(0, 2), 16);
            var g = parseInt(raw.substring(2, 4), 16);
            var b = parseInt(raw.substring(4, 6), 16);
            matches.push([r, g, b]);
        }
        return matches;
    }

    // =========================================================
    // GERADORES DE HARMONIAS CROMÁTICAS
    // =========================================================
    function gerarRampaMonocromatica(baseRgb, steps, curve) {
        var hsb = rgbToHsb(baseRgb[0], baseRgb[1], baseRgb[2]);
        var tones = [];
        var minBright = 0.16;
        var maxBright = 0.96;

        for (var i = 0; i < steps; i++) {
            var t = i / (steps - 1 || 1); // 0.0 a 1.0 (da sombra para a luz)

            if (curve === 'highkey') {
                t = Math.pow(t, 0.6); // Favorece luzes
            } else if (curve === 'lowkey') {
                t = Math.pow(t, 1.6); // Favorece sombras
            }

            var bright = minBright + t * (maxBright - minBright);
            var sat = hsb[1];
            if (bright > 0.85) sat = sat * (1 - (bright - 0.85) * 2);
            else if (bright < 0.3) sat = sat * (0.6 + bright);
            sat = Math.max(0.1, Math.min(1.0, sat));

            tones.push(hsbToRgb(hsb[0], sat, bright));
        }
        return tones;
    }

    function gerarHarmoniaCromatica(tipo, baseRgb) {
        var hsb = rgbToHsb(baseRgb[0], baseRgb[1], baseRgb[2]);
        var h = hsb[0], s = hsb[1], b = hsb[2];
        var list = [];

        if (tipo === 'analogous') {
            // Análogas: H +/- 25 graus
            var d = 25 / 360;
            var offsets = [-2 * d, -d, 0, d, 2 * d];
            for (var i = 0; i < offsets.length; i++) {
                list.push(hsbToRgb(h + offsets[i], s, b));
            }
        } else if (tipo === 'complementary') {
            // Complementar: H + 180 graus (5 variações ricas)
            var compH = h + 0.5;
            list.push(hsbToRgb(h, Math.min(1, s * 1.1), Math.max(0.25, b * 0.65))); // Base Sombra
            list.push(hsbToRgb(h, s, b));                                         // Base
            list.push(hsbToRgb(h, Math.max(0.15, s * 0.5), Math.min(0.98, b * 1.25))); // Base Luz
            list.push(hsbToRgb(compH, s, b));                                     // Oposta
            list.push(hsbToRgb(compH, Math.min(1, s * 1.2), Math.min(0.95, b * 1.15))); // Oposta Vívida
        } else if (tipo === 'split') {
            // Complementares Divididas: H + 150° e H + 210°
            var s1 = h + (150 / 360);
            var s2 = h + (210 / 360);
            list.push(hsbToRgb(h, s, b));
            list.push(hsbToRgb(h, Math.max(0.2, s * 0.55), Math.min(0.96, b * 1.2)));
            list.push(hsbToRgb(s1, s, b));
            list.push(hsbToRgb(s2, s, b));
            list.push(hsbToRgb(s1, Math.min(1, s * 1.1), Math.max(0.3, b * 0.7)));
        } else if (tipo === 'triadic') {
            // Tríade: 120°
            var t1 = h + (120 / 360);
            var t2 = h + (240 / 360);
            list.push(hsbToRgb(h, s, b));
            list.push(hsbToRgb(t1, s, b));
            list.push(hsbToRgb(t2, s, b));
            list.push(hsbToRgb(h, Math.max(0.2, s * 0.5), Math.min(0.98, b * 1.25)));
            list.push(hsbToRgb(t1, Math.min(1, s * 1.1), Math.max(0.3, b * 0.65)));
        } else if (tipo === 'tetradic') {
            // Tétrada: 90°
            list.push(hsbToRgb(h, s, b));
            list.push(hsbToRgb(h + 0.25, s, b));
            list.push(hsbToRgb(h + 0.5, s, b));
            list.push(hsbToRgb(h + 0.75, s, b));
            list.push(hsbToRgb(h, Math.max(0.2, s * 0.5), Math.min(0.98, b * 1.25)));
        }
        return list;
    }

    // =========================================================
    // MATEMÁTICA DE DISTRIBUIÇÃO PONDERADA & ARRANJO ESPACIAL
    // =========================================================
    function calcularAlocacoesPonderadas(totalObjects, weights) {
        var sumWeight = 0;
        for (var i = 0; i < weights.length; i++) {
            sumWeight += weights[i];
        }
        if (sumWeight <= 0) sumWeight = 1;

        var allocations = [];
        var allocatedTotal = 0;
        var remainders = [];

        for (var j = 0; j < weights.length; j++) {
            var exactQuota = totalObjects * (weights[j] / sumWeight);
            var intPart = Math.floor(exactQuota);
            allocations.push(intPart);
            allocatedTotal += intPart;
            remainders.push({ index: j, remainder: exactQuota - intPart });
        }

        remainders.sort(function (a, b) {
            return b.remainder - a.remainder;
        });

        var diff = totalObjects - allocatedTotal;
        for (var k = 0; k < diff; k++) {
            var targetIdx = remainders[k % remainders.length].index;
            allocations[targetIdx]++;
        }
        return allocations;
    }

    function shuffleArray(arr) {
        for (var i = arr.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var temp = arr[i];
            arr[i] = arr[j];
            arr[j] = temp;
        }
        return arr;
    }

    // Projeção Contínua em Ângulo Livre (0° a 360°)
    function calcularProjecaoAngular(cx, cy, anguloGraus) {
        var rad = anguloGraus * (Math.PI / 180);
        // Convenção padrão de tela: 0° = Esq->Dir (+cx), 90° = Cima->Baixo (-cy)
        return cx * Math.cos(rad) - cy * Math.sin(rad);
    }

    function aplicarAntiClumping(indices, items, colorPool) {
        var assigned = [];
        for (var i = 0; i < indices.length; i++) {
            var it = items[indices[i]];
            var cx = it.left + it.width / 2;
            var cy = it.top - it.height / 2;
            var myColor = colorPool[i % colorPool.length];

            for (var j = Math.max(0, i - 12); j < i; j++) {
                var prevIt = items[indices[j]];
                var px = prevIt.left + prevIt.width / 2;
                var py = prevIt.top - prevIt.height / 2;
                var d2 = Math.pow(cx - px, 2) + Math.pow(cy - py, 2);

                if (d2 < 30000 && assigned[j] === myColor) {
                    for (var swap = i + 1; swap < Math.min(colorPool.length, i + 35); swap++) {
                        if (colorPool[swap] !== myColor) {
                            var tmp = colorPool[i % colorPool.length];
                            colorPool[i % colorPool.length] = colorPool[swap];
                            colorPool[swap] = tmp;
                            myColor = colorPool[i % colorPool.length];
                            break;
                        }
                    }
                }
            }
            assigned[i] = myColor;
        }
    }

    // =========================================================
    // INTERFACE SCRIPTUI MASTER EDITION
    // =========================================================
    function mostrarDialogo(doc, items, snap) {
        var swatchGroups = obterGruposDeAmostras(doc);
        var swatchGroupNames = Object.keys(swatchGroups);
        var paletaNames = Object.keys(CFG.paletas);

        // Histórico de Sementes
        var seedHistory = [];
        var historyIndex = -1;

        // Base cromática inicial extraída do primeiro objeto
        var initialBaseRgb = [11, 37, 69]; // Frescatto default
        try {
            if (items[0] && items[0].filled && items[0].fillColor) {
                initialBaseRgb = colorToRgbArray(items[0].fillColor);
            }
        } catch (eInit) {}

        // Cria janela de diálogo
        var win = new Window('dialog', CFG.scriptName + ' ' + CFG.edition + ' v' + CFG.version);
        win.orientation = 'column';
        win.alignChildren = ['fill', 'top'];
        win.spacing = 9;
        win.margins = 14;

        // Cabeçalho de Status
        var grpStatus = win.add('panel', undefined, 'Alvos Detectados');
        grpStatus.alignChildren = ['left', 'center'];
        grpStatus.margins = [10, 8, 10, 8];
        var lblStatus = grpStatus.add('statictext', undefined, '✓ ' + items.length + ' vetores prontos | Modo de Cor: ' + (doc.documentColorSpace === DocumentColorSpace.RGB ? 'RGB' : 'CMYK'));
        // ScriptUI: foregroundColor exige Brush (newPen não pinta texto)
        lblStatus.graphics.foregroundColor = win.graphics.newBrush(win.graphics.BrushType.SOLID_COLOR, [0.1, 0.65, 0.35, 1]);

        // ==========================================
        // PAINEL 1: ORIGEM & HARMONIAS CROMÁTICAS
        // ==========================================
        var pnlOrigem = win.add('panel', undefined, '1. Origem das Cores & Harmonias');
        pnlOrigem.orientation = 'column';
        pnlOrigem.alignChildren = ['fill', 'top'];
        pnlOrigem.spacing = 8;
        pnlOrigem.margins = [10, 10, 10, 10];

        var grpRadioOrigem = pnlOrigem.add('group');
        grpRadioOrigem.orientation = 'row';
        var radPaletas   = grpRadioOrigem.add('radiobutton', undefined, 'Paletas Prontas');
        var radSwatches  = grpRadioOrigem.add('radiobutton', undefined, 'Amostras do Doc');
        var radHarmonias = grpRadioOrigem.add('radiobutton', undefined, 'Harmonias');
        var radMono      = grpRadioOrigem.add('radiobutton', undefined, 'Monocromático');
        radPaletas.value = true;

        // Subgrupo 1A: Paletas Prontas e Swatches
        var grpSelect = pnlOrigem.add('group');
        grpSelect.orientation = 'row';
        grpSelect.alignChildren = ['left', 'center'];
        var lblCombo = grpSelect.add('statictext', undefined, 'Paleta Pronta:');
        lblCombo.preferredSize.width = 95;
        var ddlOrigem = grpSelect.add('dropdownlist', undefined, paletaNames);
        ddlOrigem.selection = 0;
        ddlOrigem.preferredSize.width = 230;

        var btnHexImport = grpSelect.add('button', undefined, '# Importar HEX...');
        btnHexImport.preferredSize.width = 115;

        // Subgrupo 1B: Harmonias Cromáticas
        var grpHarmonyOpts = pnlOrigem.add('group');
        grpHarmonyOpts.orientation = 'row';
        grpHarmonyOpts.alignChildren = ['left', 'center'];
        grpHarmonyOpts.visible = false;

        grpHarmonyOpts.add('statictext', undefined, 'Roda de Cores:');
        var ddlHarmonyType = grpHarmonyOpts.add('dropdownlist', undefined, [
            'Análogas (Vizinhos no Círculo)',
            'Complementares (Contraste Oposto 180°)',
            'Complementares Divididas (Split 150°/210°)',
            'Tríade Harmônica (Equidistante 120°)',
            'Tétrada / Quadrado (4 Cores 90°)'
        ]);
        ddlHarmonyType.selection = 0;
        ddlHarmonyType.preferredSize.width = 230;

        var btnPickBaseHarm = grpHarmonyOpts.add('button', undefined, '🎨 Cor Base...');
        btnPickBaseHarm.preferredSize.width = 100;

        // Subgrupo 1C: Monocromático (Luz & Sombra)
        var grpMonoOpts = pnlOrigem.add('group');
        grpMonoOpts.orientation = 'row';
        grpMonoOpts.alignChildren = ['left', 'center'];
        grpMonoOpts.visible = false;

        grpMonoOpts.add('statictext', undefined, 'Degraus:');
        var ddlSteps = grpMonoOpts.add('dropdownlist', undefined, ['3 Tons', '5 Tons', '7 Tons', '9 Tons', '12 Tons']);
        ddlSteps.selection = 1; // 5 Tons

        grpMonoOpts.add('statictext', undefined, 'Curva:');
        var ddlCurve = grpMonoOpts.add('dropdownlist', undefined, ['Equilibrada', 'Luz (High-Key)', 'Sombra (Low-Key)']);
        ddlCurve.selection = 0;

        var btnPickBaseMono = grpMonoOpts.add('button', undefined, '🎨 Cor Base...');
        btnPickBaseMono.preferredSize.width = 100;

        // Botão Exportar Paleta para Amostras do Illustrator
        var grpExportSwatch = pnlOrigem.add('group');
        grpExportSwatch.orientation = 'row';
        grpExportSwatch.alignChildren = ['left', 'center'];
        var btnExportSwatches = grpExportSwatch.add('button', undefined, '💾 Salvar Paleta Ativa no Painel Amostras (Swatches)');
        btnExportSwatches.preferredSize.height = 24;

        // ==========================================
        // PAINEL 2: MODO DE DISTRIBUIÇÃO & ESPACIAL
        // ==========================================
        var pnlModo = win.add('panel', undefined, '2. Distribuição & Arranjo Espacial');
        pnlModo.orientation = 'column';
        pnlModo.alignChildren = ['fill', 'top'];
        pnlModo.spacing = 8;
        pnlModo.margins = [10, 10, 10, 10];

        // Cotas
        var grpRadioModo = pnlModo.add('group');
        grpRadioModo.orientation = 'row';
        var radIgual     = grpRadioModo.add('radiobutton', undefined, 'Dividir Igualmente (1/K)');
        var radPonderado = grpRadioModo.add('radiobutton', undefined, 'Ponderado (%)');
        var radParcial   = grpRadioModo.add('radiobutton', undefined, 'Cobertura Parcial');
        radIgual.value = true;

        // Linha Parcial
        var grpParcial = pnlModo.add('group');
        grpParcial.orientation = 'row';
        grpParcial.alignChildren = ['left', 'center'];
        grpParcial.visible = false;
        grpParcial.add('statictext', undefined, '% a colorir:');
        var sldParcial = grpParcial.add('slider', undefined, 60, 10, 100);
        sldParcial.preferredSize.width = 180;
        var lblParcial = grpParcial.add('statictext', undefined, '60%');
        lblParcial.preferredSize.width = 45;

        sldParcial.onChanging = function () { lblParcial.text = Math.round(sldParcial.value) + '%'; };
        sldParcial.onChange = function () {
            lblParcial.text = Math.round(sldParcial.value) + '%';
            dispararLivePreview();
        };

        // Linha Ponderada
        var grpPonderado = pnlModo.add('group');
        grpPonderado.orientation = 'row';
        grpPonderado.alignChildren = ['left', 'center'];
        grpPonderado.visible = false;
        grpPonderado.add('statictext', undefined, 'Pesos das cores:');
        var txtPesos = grpPonderado.add('edittext', undefined, '40, 30, 20, 10');
        txtPesos.preferredSize.width = 160;
        txtPesos.onChange = function () { dispararLivePreview(); };

        // Arranjo Espacial (Gradientes e Anti-Clumping)
        var grpArranjo = pnlModo.add('group');
        grpArranjo.orientation = 'row';
        grpArranjo.alignChildren = ['left', 'center'];
        var lblArr = grpArranjo.add('statictext', undefined, 'Arranjo Espacial:');
        lblArr.preferredSize.width = 95;
        var ddlArranjo = grpArranjo.add('dropdownlist', undefined, [
            'Aleatório (Shuffle Puro)',
            'Anti-Clumping (Sem Cores Vizinhas Repetidas)',
            'Gradiente Linear Contínuo (Ângulo Livre)',
            'Gradiente Radial (Centro → Bordas)',
            'Gradiente Radial Invertido (Bordas → Centro)'
        ]);
        ddlArranjo.selection = 0;
        ddlArranjo.preferredSize.width = 280;

        // Controles de Ângulo Livre (quando Gradiente Linear selecionado)
        var grpAngulo = pnlModo.add('group');
        grpAngulo.orientation = 'row';
        grpAngulo.alignChildren = ['left', 'center'];
        grpAngulo.visible = false;

        grpAngulo.add('statictext', undefined, 'Ângulo:');
        var sldAngulo = grpAngulo.add('slider', undefined, 90, 0, 360);
        sldAngulo.preferredSize.width = 160;
        var lblAngulo = grpAngulo.add('statictext', undefined, '90° (Cima → Baixo)');
        lblAngulo.preferredSize.width = 135;

        // Botões rápidos de ângulo
        var btnA0   = grpAngulo.add('button', undefined, '0°');
        var btnA90  = grpAngulo.add('button', undefined, '90°');
        var btnA45  = grpAngulo.add('button', undefined, '45°');
        var btnA180 = grpAngulo.add('button', undefined, '180°');
        btnA0.preferredSize.width = 30;
        btnA90.preferredSize.width = 32;
        btnA45.preferredSize.width = 32;
        btnA180.preferredSize.width = 38;

        function atualizarTextoAngulo(ang) {
            ang = Math.round(ang);
            var desc = '';
            if (ang >= 350 || ang <= 10) desc = ' (Esq → Dir)';
            else if (ang >= 80 && ang <= 100) desc = ' (Cima → Baixo)';
            else if (ang >= 170 && ang <= 190) desc = ' (Dir → Esq)';
            else if (ang >= 260 && ang <= 280) desc = ' (Baixo → Cima)';
            else if (ang >= 35 && ang <= 55) desc = ' (Diagonal ↘)';
            lblAngulo.text = ang + '°' + desc;
        }

        sldAngulo.onChanging = function () { atualizarTextoAngulo(sldAngulo.value); };
        sldAngulo.onChange   = function () {
            atualizarTextoAngulo(sldAngulo.value);
            dispararLivePreview();
        };

        btnA0.onClick   = function () { sldAngulo.value = 0; atualizarTextoAngulo(0); dispararLivePreview(); };
        btnA90.onClick  = function () { sldAngulo.value = 90; atualizarTextoAngulo(90); dispararLivePreview(); };
        btnA45.onClick  = function () { sldAngulo.value = 45; atualizarTextoAngulo(45); dispararLivePreview(); };
        btnA180.onClick = function () { sldAngulo.value = 180; atualizarTextoAngulo(180); dispararLivePreview(); };

        // Dispersão Orgânica (Jitter Slider)
        var grpJitter = pnlModo.add('group');
        grpJitter.orientation = 'row';
        grpJitter.alignChildren = ['left', 'center'];
        grpJitter.add('statictext', undefined, 'Dispersão Orgânica:');
        var sldJitter = grpJitter.add('slider', undefined, 0, 0, 100);
        sldJitter.preferredSize.width = 160;
        var lblJitter = grpJitter.add('statictext', undefined, '0% (Matemática Pura)');
        lblJitter.preferredSize.width = 145;

        sldJitter.onChanging = function () {
            var jv = Math.round(sldJitter.value);
            lblJitter.text = jv + '%' + (jv === 0 ? ' (Pura)' : (jv < 35 ? ' (Natural)' : ' (Disperso)'));
        };
        sldJitter.onChange = function () {
            var jv2 = Math.round(sldJitter.value);
            lblJitter.text = jv2 + '%' + (jv2 === 0 ? ' (Pura)' : (jv2 < 35 ? ' (Natural)' : ' (Disperso)'));
            dispararLivePreview();
        };

        // ==========================================
        // PAINEL 3: MORFOLOGIA & PROFUNDIDADE 3D
        // ==========================================
        var pnlMorph = win.add('panel', undefined, '3. Morfologia & Profundidade Vetorial');
        pnlMorph.orientation = 'column';
        pnlMorph.alignChildren = ['fill', 'top'];
        pnlMorph.spacing = 6;
        pnlMorph.margins = [10, 10, 10, 10];

        // Linha 3A: Rotação e Escala
        var grpMorph1 = pnlMorph.add('group');
        grpMorph1.orientation = 'row';
        grpMorph1.alignChildren = ['left', 'center'];

        var chkRot = grpMorph1.add('checkbox', undefined, 'Jitter Rotação:');
        var sldRot = grpMorph1.add('slider', undefined, 15, 5, 180);
        sldRot.preferredSize.width = 90;
        var lblRot = grpMorph1.add('statictext', undefined, '±15°');
        lblRot.preferredSize.width = 40;

        var chkScale = grpMorph1.add('checkbox', undefined, 'Jitter Escala:');
        var sldScale = grpMorph1.add('slider', undefined, 15, 5, 50);
        sldScale.preferredSize.width = 90;
        var lblScale = grpMorph1.add('statictext', undefined, '±15%');
        lblScale.preferredSize.width = 40;

        sldRot.onChanging = function () { lblRot.text = '±' + Math.round(sldRot.value) + '°'; };
        sldRot.onChange = function () { lblRot.text = '±' + Math.round(sldRot.value) + '°'; dispararLivePreview(); };
        sldScale.onChanging = function () { lblScale.text = '±' + Math.round(sldScale.value) + '%'; };
        sldScale.onChange = function () { lblScale.text = '±' + Math.round(sldScale.value) + '%'; dispararLivePreview(); };

        chkRot.onClick   = function () { dispararLivePreview(); };
        chkScale.onClick = function () { dispararLivePreview(); };

        // Linha 3B: Opacidade e Smart Stroke
        var grpMorph2 = pnlMorph.add('group');
        grpMorph2.orientation = 'row';
        grpMorph2.alignChildren = ['left', 'center'];

        var chkOpacity = grpMorph2.add('checkbox', undefined, 'Profundidade 3D (Opacidade):');
        var sldOpacity = grpMorph2.add('slider', undefined, 60, 20, 100);
        sldOpacity.preferredSize.width = 80;
        var lblOpacity = grpMorph2.add('statictext', undefined, 'Mín 60%');
        lblOpacity.preferredSize.width = 50;

        var chkSmartStroke = grpMorph2.add('checkbox', undefined, 'Contorno Inteligente (Auto-Shade 30%)');

        sldOpacity.onChanging = function () { lblOpacity.text = 'Mín ' + Math.round(sldOpacity.value) + '%'; };
        sldOpacity.onChange = function () { lblOpacity.text = 'Mín ' + Math.round(sldOpacity.value) + '%'; dispararLivePreview(); };
        chkOpacity.onClick = function () { dispararLivePreview(); };
        chkSmartStroke.onClick = function () { dispararLivePreview(); };

        // ==========================================
        // PAINEL 4: OPÇÕES DE APLICAÇÃO
        // ==========================================
        var pnlAlvo = win.add('panel', undefined, '4. Destino de Pintura');
        pnlAlvo.orientation = 'row';
        pnlAlvo.alignChildren = ['left', 'center'];
        pnlAlvo.margins = [10, 8, 10, 8];
        var chkFill   = pnlAlvo.add('checkbox', undefined, 'Preenchimento (Fill)');
        var chkStroke = pnlAlvo.add('checkbox', undefined, 'Contorno (Stroke)');
        chkFill.value = true;
        chkStroke.value = false;

        chkFill.onClick   = function () { dispararLivePreview(); };
        chkStroke.onClick = function () { dispararLivePreview(); };

        // ==========================================
        // BARRA DE HISTÓRICO & SEMENTES
        // ==========================================
        var grpSeedNav = win.add('group');
        grpSeedNav.orientation = 'row';
        grpSeedNav.alignChildren = ['fill', 'center'];

        var chkLivePreview = grpSeedNav.add('checkbox', undefined, 'Live Preview em Tempo Real');
        chkLivePreview.value = true;

        var btnPrev = grpSeedNav.add('button', undefined, '← Anterior');
        btnPrev.preferredSize.width = 85;
        btnPrev.enabled = false;

        var lblSeedCount = grpSeedNav.add('statictext', undefined, 'Variação: 1');
        lblSeedCount.preferredSize.width = 85;

        var btnNext = grpSeedNav.add('button', undefined, 'Próximo →');
        btnNext.preferredSize.width = 85;
        btnNext.enabled = false;

        // BARRA INFERIOR DE AÇÕES
        var grpButtons = win.add('group');
        grpButtons.orientation = 'row';
        grpButtons.alignChildren = ['fill', 'center'];

        var btnShuffle = grpButtons.add('button', undefined, '🎲 Novo Sorteio (Shuffle)');
        btnShuffle.preferredSize.height = 34;

        var btnCancel = grpButtons.add('button', undefined, 'Cancelar', { name: 'cancel' });
        btnCancel.preferredSize.height = 34;

        var btnOk = grpButtons.add('button', undefined, '✓ Aplicar Cores', { name: 'ok' });
        btnOk.preferredSize.height = 34;

        // ==========================================
        // LÓGICA DE CORES ATIVAS (RGB / CMYK / SPOT)
        // ==========================================
        var customHexPalette = null;

        function extrairCoresDeGrupoSwatches(sNome) {
            var swList = swatchGroups[sNome] || [];
            var list = [];
            for (var j = 0; j < swList.length; j++) {
                var col = swatchToColor(swList[j]);
                if (col) {
                    var rgbEntry = colorToRgbArray(col);
                    if (!rgbEntry[3]) rgbEntry[3] = cloneColor(col);
                    list.push(rgbEntry);
                }
            }
            return list.length > 0 ? list : CFG.paletas['Frescatto Gastronomia'];
        }

        function obterListaCoresRgb() {
            if (customHexPalette && customHexPalette.length > 0) return customHexPalette;
            if (radPaletas.value) {
                var pNome = ddlOrigem.selection ? ddlOrigem.selection.text : paletaNames[0];
                return CFG.paletas[pNome] || CFG.paletas['Frescatto Gastronomia'];
            }
            if (radSwatches.value) {
                var sNome = ddlOrigem.selection ? ddlOrigem.selection.text : swatchGroupNames[0];
                return extrairCoresDeGrupoSwatches(sNome);
            }
            if (radHarmonias.value) {
                var harmTypes = ['analogous', 'complementary', 'split', 'triadic', 'tetradic'];
                var hIdx = ddlHarmonyType.selection ? ddlHarmonyType.selection.index : 0;
                return gerarHarmoniaCromatica(harmTypes[hIdx] || 'analogous', initialBaseRgb);
            }
            var stepMap = [3, 5, 7, 9, 12];
            var cMap = ['balanced', 'highkey', 'lowkey'];
            var st = stepMap[ddlSteps.selection ? ddlSteps.selection.index : 1] || 5;
            var cur = cMap[ddlCurve.selection ? ddlCurve.selection.index : 0] || 'balanced';
            return gerarRampaMonocromatica(initialBaseRgb, st, cur);
        }

        // ==========================================
        // MOTOR DE EXECUÇÃO / SHUFFLE MASTER
        // ==========================================
        var lastExecutionResult = null;

        function obterPesosDistribuicao(count) {
            var pesos = [];
            var rawPesos = radPonderado.value ? txtPesos.text.split(/[;\s]+/) : [];
            if (radPonderado.value && rawPesos.length === 1 && txtPesos.text.indexOf(',') >= 0) {
                rawPesos = txtPesos.text.split(/[,;\s]+/);
            }
            for (var p = 0; p < count; p++) {
                var val = radPonderado.value ? parseFloat(String(rawPesos[p] || '').replace(/,/g, '.')) : 1;
                pesos.push((isNaN(val) || val <= 0) ? 1 : val);
            }
            return pesos;
        }

        function construirPoolCores(rawRgbList, quotas) {
            var colorPoolRgb = [];
            for (var c = 0; c < quotas.length; c++) {
                var q = quotas[c];
                var targetRgb = rawRgbList[c % rawRgbList.length];
                for (var n = 0; n < q; n++) colorPoolRgb.push(targetRgb);
            }
            return colorPoolRgb;
        }

        function ordenarIndicesLinear(ang, jitterPercent) {
            var total = items.length;
            var projList = [];
            var minP = Infinity, maxP = -Infinity;
            for (var pi = 0; pi < total; pi++) {
                var itP = items[pi];
                var pr = calcularProjecaoAngular(itP.left + itP.width / 2, itP.top - itP.height / 2, ang);
                projList.push({ idx: pi, proj: pr });
                if (pr < minP) minP = pr;
                if (pr > maxP) maxP = pr;
            }
            var rangeP = (maxP - minP) || 1;
            for (var pj = 0; pj < total; pj++) {
                projList[pj].score = projList[pj].proj + (Math.random() - 0.5) * rangeP * (jitterPercent / 100);
            }
            projList.sort(function (a, b) { return a.score - b.score; });
            var out = [];
            for (var pk = 0; pk < total; pk++) out.push(projList[pk].idx);
            return out;
        }

        function ordenarIndicesRadial(invertido, jitterPercent) {
            var total = items.length;
            var sumX = 0, sumY = 0;
            for (var s = 0; s < total; s++) {
                sumX += items[s].left + items[s].width / 2;
                sumY += items[s].top - items[s].height / 2;
            }
            var cX = sumX / total, cY = sumY / total;
            var distList = [];
            var maxD = 0;
            for (var di = 0; di < total; di++) {
                var itD = items[di];
                var dx = (itD.left + itD.width / 2) - cX;
                var dy = (itD.top - itD.height / 2) - cY;
                var dist = Math.sqrt(dx * dx + dy * dy);
                distList.push({ idx: di, dist: dist });
                if (dist > maxD) maxD = dist;
            }
            var rangeD = maxD || 1;
            for (var dj = 0; dj < total; dj++) {
                distList[dj].score = distList[dj].dist + (Math.random() - 0.5) * rangeD * (jitterPercent / 100);
            }
            distList.sort(function (a, b) { return invertido ? (b.score - a.score) : (a.score - b.score); });
            var out = [];
            for (var dk = 0; dk < total; dk++) out.push(distList[dk].idx);
            return out;
        }

        function ordenarIndicesPorArranjo(arranjoIdx, colorPoolRgb) {
            var indices = [];
            for (var idx = 0; idx < items.length; idx++) indices.push(idx);

            if (arranjoIdx === 0) {
                shuffleArray(colorPoolRgb);
                return shuffleArray(indices);
            }
            if (arranjoIdx === 1) {
                shuffleArray(colorPoolRgb);
                shuffleArray(indices);
                aplicarAntiClumping(indices, items, colorPoolRgb);
                return indices;
            }
            if (arranjoIdx === 2) {
                return ordenarIndicesLinear(sldAngulo.value, sldJitter.value);
            }
            return ordenarIndicesRadial(arranjoIdx === 4, sldJitter.value);
        }

        function resumirMorfologia(morphConfig) {
            var morphSummary = [];
            if (morphConfig.doRot) morphSummary.push('Rot ±' + Math.round(morphConfig.maxRot) + '°');
            if (morphConfig.doScale) morphSummary.push('Scale ±' + Math.round(morphConfig.maxScale * 100) + '%');
            if (morphConfig.doOpacity) morphSummary.push('Opac Mín ' + Math.round(morphConfig.minOpacity) + '%');
            if (morphConfig.doSmartStroke) morphSummary.push('Smart-Stroke');
            return morphSummary.join(', ');
        }

        function obterNomeOrigemAtiva() {
            if (radPaletas.value) return 'Paleta Pronta';
            if (radSwatches.value) return 'Amostras Doc';
            if (radHarmonias.value) return 'Harmonia Roda de Cores';
            return 'Monocromático';
        }

        function executarPintura(salvarNoHistorico) {
            var rawRgbList = obterListaCoresRgb();
            if (rawRgbList.length === 0) return null;

            var total = items.length;
            var numToColor = radParcial.value ? Math.max(1, Math.round(total * (sldParcial.value / 100))) : total;
            var quotas = calcularAlocacoesPonderadas(numToColor, obterPesosDistribuicao(rawRgbList.length));
            var colorPoolRgb = construirPoolCores(rawRgbList, quotas);
            var arranjoIdx = ddlArranjo.selection ? ddlArranjo.selection.index : 0;
            var indices = ordenarIndicesPorArranjo(arranjoIdx, colorPoolRgb);

            var morphConfig = {
                doRot: chkRot.value,
                maxRot: sldRot.value,
                doScale: chkScale.value,
                maxScale: sldScale.value / 100,
                doOpacity: chkOpacity.value,
                minOpacity: sldOpacity.value,
                doSmartStroke: chkSmartStroke.value
            };

            if (salvarNoHistorico) {
                if (historyIndex < seedHistory.length - 1) {
                    seedHistory = seedHistory.slice(0, historyIndex + 1);
                }
                seedHistory.push({
                    colorPoolRgb: colorPoolRgb.slice(0),
                    indices: indices.slice(0),
                    numToColor: numToColor,
                    morphConfig: morphConfig,
                    applyFill: chkFill.value,
                    applyStroke: chkStroke.value
                });
                historyIndex = seedHistory.length - 1;
                atualizarBotoesHistorico();
            }

            aplicarRenderizacao(indices, colorPoolRgb, numToColor, morphConfig, chkFill.value, chkStroke.value);

            lastExecutionResult = {
                coloredCount: numToColor,
                totalCount: total,
                origemName: obterNomeOrigemAtiva(),
                arranjoName: ddlArranjo.selection ? ddlArranjo.selection.text : 'Aleatório',
                morphInfo: resumirMorfologia(morphConfig),
                applyFill: chkFill.value,
                applyStroke: chkStroke.value
            };
            return lastExecutionResult;
        }

        function aplicarCorETraçoItem(targetItem, snItem, rgb, morph, doFill, doStroke) {
            var docColor = rgbArrayToColor(doc, rgb);
            if (doFill) {
                targetItem.filled = true;
                targetItem.fillColor = docColor;
            }
            if (morph.doSmartStroke) {
                targetItem.stroked = true;
                targetItem.strokeColor = rgbArrayToColor(doc, escurecerCor(rgb, 0.30));
                if (!snItem.stroked || snItem.strokeWidth < 1) targetItem.strokeWidth = 1.5;
            } else if (doStroke) {
                targetItem.stroked = true;
                targetItem.strokeColor = docColor;
            }
        }

        function aplicarMorfologiaItem(targetItem, snItem, morph) {
            targetItem.opacity = morph.doOpacity
                ? Math.round(morph.minOpacity + Math.random() * (100 - morph.minOpacity))
                : snItem.opacity;

            if (morph.doRot) {
                var targetRot = (Math.random() * 2 - 1) * morph.maxRot;
                targetItem.rotate(targetRot - snItem.appliedRotation);
                snItem.appliedRotation = targetRot;
            } else if (snItem.appliedRotation !== 0) {
                targetItem.rotate(-snItem.appliedRotation);
                snItem.appliedRotation = 0;
            }

            if (morph.doScale) {
                var targetScale = 1.0 + (Math.random() * 2 - 1) * morph.maxScale;
                var ratio = (targetScale / snItem.appliedScale) * 100;
                targetItem.resize(ratio, ratio);
                snItem.appliedScale = targetScale;
            } else if (snItem.appliedScale !== 1.0) {
                var revRatio = (1.0 / snItem.appliedScale) * 100;
                targetItem.resize(revRatio, revRatio);
                snItem.appliedScale = 1.0;
            }
        }

        function aplicarRenderizacao(indices, colorPoolRgb, numToColor, morph, doFill, doStroke) {
            for (var s = 0; s < snap.length; s++) {
                var sn = snap[s];
                if (!doFill) sn.item.filled = sn.filled;
                if (!doStroke && !morph.doSmartStroke) sn.item.stroked = sn.stroked;
            }

            for (var k = 0; k < numToColor; k++) {
                var itemIdx = indices[k];
                var targetItem = items[itemIdx];
                var snItem = snap[itemIdx];
                var rgb = colorPoolRgb[k % colorPoolRgb.length];
                try {
                    aplicarCorETraçoItem(targetItem, snItem, rgb, morph, doFill, doStroke);
                    aplicarMorfologiaItem(targetItem, snItem, morph);
                } catch (errItem) {}
            }

            if (chkLivePreview.value) {
                app.redraw();
            }
        }

        function dispararLivePreview() {
            if (chkLivePreview.value) {
                executarPintura(true);
            }
        }

        function atualizarBotoesHistorico() {
            btnPrev.enabled = (historyIndex > 0);
            btnNext.enabled = (historyIndex < seedHistory.length - 1);
            lblSeedCount.text = 'Var. ' + (historyIndex + 1) + ' / ' + seedHistory.length;
        }

        // ==========================================
        // MODAL DE IMPORTAÇÃO DE HEX RÁPIDO
        // ==========================================
        function abrirModalHex() {
            var hexWin = new Window('dialog', 'Importador Rápido de HEX (Coolors / Web)');
            hexWin.orientation = 'column';
            hexWin.alignChildren = ['fill', 'top'];
            hexWin.spacing = 8;
            hexWin.margins = 12;

            hexWin.add('statictext', undefined, 'Cole abaixo seus códigos HEX (ex: #0B2545, #E85D3F, #00A8B5 ou link Coolors):');
            var txtHexArea = hexWin.add('edittext', undefined, '#0B2545, #E85D3F, #00A8B5, #F8F9FA, #E4CEAC', { multiline: true });
            txtHexArea.preferredSize.width = 380;
            txtHexArea.preferredSize.height = 80;

            var grpHexBtns = hexWin.add('group');
            grpHexBtns.orientation = 'row';
            var btnHexCancel = grpHexBtns.add('button', undefined, 'Cancelar');
            var btnHexApply  = grpHexBtns.add('button', undefined, 'Carregar Paleta');

            btnHexCancel.onClick = function () { hexWin.close(0); };
            btnHexApply.onClick  = function () {
                var codes = extrairHexCodes(txtHexArea.text);
                if (codes.length === 0) {
                    alert('Nenhum código hexadecimal válido encontrado.');
                    return;
                }
                customHexPalette = codes;
                var customName = '★ Custom HEX (' + codes.length + ' cores)';
                ddlOrigem.removeAll();
                ddlOrigem.add('item', customName);
                ddlOrigem.selection = 0;
                radPaletas.value = true;
                grpSelect.visible = true;
                grpHarmonyOpts.visible = false;
                grpMonoOpts.visible = false;
                hexWin.close(1);
                dispararLivePreview();
            };

            hexWin.show();
        }

        // ==========================================
        // VINCULAÇÃO DE EVENTOS DE INTERFACE
        // ==========================================
        function popularDropdownLista(ddl, items, emptyText) {
            ddl.removeAll();
            if (!items || items.length === 0) {
                ddl.add('item', emptyText || 'Nenhum item');
            } else {
                for (var i = 0; i < items.length; i++) ddl.add('item', items[i]);
            }
            ddl.selection = 0;
        }

        function selecionarAbaOrigem(modo) {
            customHexPalette = null;
            radPaletas.value   = (modo === 'paletas');
            radSwatches.value  = (modo === 'swatches');
            radHarmonias.value = (modo === 'harmonias');
            radMono.value      = (modo === 'mono');

            grpSelect.visible      = (modo === 'paletas' || modo === 'swatches');
            grpHarmonyOpts.visible = (modo === 'harmonias');
            grpMonoOpts.visible    = (modo === 'mono');

            if (modo === 'paletas') {
                lblCombo.text = 'Paleta Pronta:';
                popularDropdownLista(ddlOrigem, paletaNames, 'Nenhuma paleta');
            } else if (modo === 'swatches') {
                lblCombo.text = 'Grupo Amostras:';
                popularDropdownLista(ddlOrigem, swatchGroupNames, 'Nenhum grupo encontrado');
            }
            dispararLivePreview();
        }

        radPaletas.onClick   = function () { selecionarAbaOrigem('paletas'); };
        radSwatches.onClick  = function () { selecionarAbaOrigem('swatches'); };
        radHarmonias.onClick = function () { selecionarAbaOrigem('harmonias'); };
        radMono.onClick      = function () { selecionarAbaOrigem('mono'); };

        btnHexImport.onClick = function () {
            abrirModalHex();
        };

        btnPickBaseHarm.onClick = function () {
            var c = new RGBColor();
            c.red = initialBaseRgb[0]; c.green = initialBaseRgb[1]; c.blue = initialBaseRgb[2];
            if (app.showColorPicker(c)) {
                initialBaseRgb = [c.red, c.green, c.blue];
                dispararLivePreview();
            }
        };

        btnPickBaseMono.onClick = function () {
            var c2 = new RGBColor();
            c2.red = initialBaseRgb[0]; c2.green = initialBaseRgb[1]; c2.blue = initialBaseRgb[2];
            if (app.showColorPicker(c2)) {
                initialBaseRgb = [c2.red, c2.green, c2.blue];
                dispararLivePreview();
            }
        };

        btnExportSwatches.onClick = function () {
            var coresRgb = obterListaCoresRgb();
            var nomeG = 'Color Shuffler - ' + (radPaletas.value ? (ddlOrigem.selection ? ddlOrigem.selection.text : 'Paleta') : (radHarmonias.value ? 'Harmonia' : 'Monocromático'));
            var ok = exportarParaSwatches(doc, nomeG, coresRgb);
            if (ok) {
                alert('✓ Amostras salvas com sucesso no painel do Illustrator!\nGrupo: ' + nomeG + ' (' + coresRgb.length + ' cores)');
            } else {
                alert('Não foi possível exportar as amostras para o painel.');
            }
        };

        ddlOrigem.onChange      = function () { dispararLivePreview(); };
        ddlHarmonyType.onChange = function () { dispararLivePreview(); };
        ddlSteps.onChange       = function () { dispararLivePreview(); };
        ddlCurve.onChange       = function () { dispararLivePreview(); };

        radIgual.onClick = function () {
            grpParcial.visible = false;
            grpPonderado.visible = false;
            dispararLivePreview();
        };
        radPonderado.onClick = function () {
            grpParcial.visible = false;
            grpPonderado.visible = true;
            dispararLivePreview();
        };
        radParcial.onClick = function () {
            grpParcial.visible = true;
            grpPonderado.visible = false;
            dispararLivePreview();
        };

        ddlArranjo.onChange = function () {
            var aIdx = ddlArranjo.selection ? ddlArranjo.selection.index : 0;
            // 2: Gradiente Linear Contínuo
            grpAngulo.visible = (aIdx === 2);
            win.layout.layout(true);
            dispararLivePreview();
        };

        btnShuffle.onClick = function () {
            executarPintura(true);
        };

        btnPrev.onClick = function () {
            if (historyIndex > 0) {
                historyIndex--;
                var entry = seedHistory[historyIndex];
                aplicarRenderizacao(entry.indices, entry.colorPoolRgb, entry.numToColor, entry.morphConfig, entry.applyFill, entry.applyStroke);
                atualizarBotoesHistorico();
            }
        };

        btnNext.onClick = function () {
            if (historyIndex < seedHistory.length - 1) {
                historyIndex++;
                var entry2 = seedHistory[historyIndex];
                aplicarRenderizacao(entry2.indices, entry2.colorPoolRgb, entry2.numToColor, entry2.morphConfig, entry2.applyFill, entry2.applyStroke);
                atualizarBotoesHistorico();
            }
        };

        chkLivePreview.onClick = function () {
            if (chkLivePreview.value) {
                dispararLivePreview();
            } else {
                restaurarSnapshot(snap);
                app.redraw();
            }
        };

        // Disparo inicial ao abrir
        win.onShow = function () {
            executarPintura(true);
        };

        btnOk.onClick = function () {
            if (!lastExecutionResult) {
                lastExecutionResult = executarPintura(false);
            }
            win.close(1);
        };

        btnCancel.onClick = function () {
            win.close(0);
        };

        var res = win.show();
        return (res === 1) ? lastExecutionResult : null;
    }

})();
