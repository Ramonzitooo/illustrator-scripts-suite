/**
 * BentoGrid Generator v4.5 Gold Standard Edition
 * @description O gerador mais avançado de layouts Bento do Adobe Illustrator.
 *              Suporte a unidades reais (px, pt, mm), auto-encaixe na prancheta ou seleção,
 *              estilo moderno de cards (bordas sutis Apple/Linear), leitura de amostras do doc (RGB, CMYK, SpotColor/Pantone),
 *              placeholders de UI, Live Preview na prancheta e exportação de tokens CSS/Tailwind copiáveis.
 * @author Ramon Cavalcanti & Antigravity Suite
 * @version 4.5.1 (Gold Standard Edition)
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
    if (!Object.keys) {
        Object.keys = function (obj) {
            var keys = [];
            for (var k in obj) {
                if (obj.hasOwnProperty(k)) keys.push(k);
            }
            return keys;
        };
    }
    if (!String.prototype.trim) {
        String.prototype.trim = function () {
            return this.replace(/^\s+|\s+$/g, '');
        };
    }

    // =========================================================
    // CONFIGURAÇÃO CENTRAL & PRESETS
    // =========================================================
    var CFG = {
        scriptName: 'BentoGrid Generator',
        version: '4.5.1',
        edition: 'Gold Standard Edition',
        aiVers: parseFloat(app.version),
        previewLayerName: '_BENTO_PREVIEW_TEMP',

        presetLayouts: {
            'Personalizado': null,
            'Hero 3×3 (Destaque 2×2 + 5 cards)': {
                cols: 3, rows: 3,
                cells: [{ w: 2, h: 2 }, { w: 1, h: 1 }, { w: 1, h: 1 }, { w: 1, h: 1 }, { w: 1, h: 1 }, { w: 1, h: 1 }]
            },
            'Apple Showcase 4×3 (Duplo + Verticais)': {
                cols: 4, rows: 3,
                cells: [{ w: 2, h: 2 }, { w: 2, h: 1 }, { w: 2, h: 1 }, { w: 1, h: 1 }, { w: 1, h: 1 }, { w: 2, h: 1 }]
            },
            'Linear Dashboard 4×2 (Equilibrado)': {
                cols: 4, rows: 2,
                cells: [{ w: 2, h: 2 }, { w: 1, h: 2 }, { w: 1, h: 1 }, { w: 1, h: 1 }]
            },
            'Raycast Modular 3×2 (Compacto)': {
                cols: 3, rows: 2,
                cells: [{ w: 2, h: 1 }, { w: 1, h: 2 }, { w: 1, h: 1 }, { w: 1, h: 1 }]
            },
            'Instagram Carrossel 2×2 (Square)': {
                cols: 2, rows: 2,
                cells: [{ w: 1, h: 1 }, { w: 1, h: 1 }, { w: 1, h: 1 }, { w: 1, h: 1 }]
            }
        },

        presetPaletas: {
            'Moderno Dark (Linear/Apple UI)': [
                [24, 24, 27], [39, 39, 42], [63, 63, 70], [30, 30, 35], [45, 45, 52]
            ],
            'Moderno (Teal/Mint)': [
                [143, 224, 204], [50, 180, 160], [100, 200, 180], [200, 240, 230], [80, 160, 140]
            ],
            'Vibrante (Rosa/Laranja)': [
                [255, 107, 107], [255, 159, 64], [255, 193, 7], [255, 130, 100], [230, 80, 90]
            ],
            'Sereno (Azul/Roxo)': [
                [63, 81, 181], [103, 58, 183], [156, 39, 176], [100, 150, 200], [130, 100, 200]
            ],
            'Neutro Clean (Cinzas Claros)': [
                [245, 245, 247], [235, 235, 238], [225, 225, 230], [215, 215, 220], [205, 205, 210]
            ],
            'Frescatto Gastronomia': [
                [11, 37, 69], [232, 93, 63], [0, 168, 181], [248, 249, 250], [228, 206, 172]
            ]
        },

        maxCols: 8,
        maxRows: 8,
        maxCellSize: 4,
        maxCelulas: 16
    };

    // =========================================================
    // VALIDAÇÕES
    // =========================================================
    if (!/illustrator/i.test(app.name)) {
        alert('Execute este script dentro do Adobe Illustrator.');
        return;
    }
    if (app.documents.length === 0) {
        alert('Abra um documento antes de rodar "' + CFG.scriptName + '".');
        return;
    }

    var doc = app.activeDocument;
    var unitInfo = detectarUnidade(doc.rulerUnits);

    // =========================================================
    // EXECUÇÃO DO DIÁLOGO
    // =========================================================
    var opcoes = mostrarDialogo(doc, unitInfo);
    if (!opcoes) return; // Usuário cancelou

    var interactionLevel = app.userInteractionLevel;
    app.userInteractionLevel = UserInteractionLevel.DONTDISPLAYALERTS;

    try {
        var resultado = gerarBentoGrid(doc, opcoes, false);
        app.redraw();
        alert(
            '✓ Grade Bento criada com sucesso!\n\n' +
            'Células geradas: ' + resultado.criadas + ' de ' + opcoes.celulas.length + '\n' +
            'Grid: ' + opcoes.colunasBase + '×' + opcoes.linhasBase + '\n' +
            'Dimensões: ' + opcoes.largura + ' × ' + opcoes.altura + ' ' + opcoes.unit.abbr + '\n' +
            'Camada: "BentoGrid"' + (opcoes.fitToSelection ? ' (Encaixado na Seleção)' : ''),
            CFG.scriptName + ' ' + CFG.edition
        );
    } catch (e) {
        alert('✗ Erro ao criar grade:\n\n' + e.message + '\n\nLinha: ' + e.line, CFG.scriptName);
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

    function convertToPoints(value, unitObj) {
        return value * unitObj.toPt;
    }

    function pointsToUser(pt, unitObj) {
        return pt / unitObj.toPt;
    }

    // =========================================================
    // LEITURA DE AMOSTRAS DO DOCUMENTO (RGB, CMYK & SPOTCOLOR)
    // =========================================================
    function cmykToRgbArray(c, m, y, k) {
        return [
            Math.round(255 * (1 - c) * (1 - k)),
            Math.round(255 * (1 - m) * (1 - k)),
            Math.round(255 * (1 - y) * (1 - k))
        ];
    }

    function swatchColorToRgbEntry(col) {
        if (!col) return null;
        var rgb = null;
        if (col.typename === 'RGBColor') {
            rgb = [col.red, col.green, col.blue];
        } else if (col.typename === 'CMYKColor') {
            rgb = cmykToRgbArray(col.cyan / 100, col.magenta / 100, col.yellow / 100, col.black / 100);
        } else if (col.typename === 'GrayColor') {
            var gV = Math.round(255 * (1 - col.gray / 100));
            rgb = [gV, gV, gV];
        } else if (col.typename === 'SpotColor' && col.spot && col.spot.color) {
            var tint = (col.tint !== undefined ? col.tint : 100) / 100;
            var base = swatchColorToRgbEntry(col.spot.color);
            if (base) {
                rgb = [
                    Math.round(base[0] * tint + 255 * (1 - tint)),
                    Math.round(base[1] * tint + 255 * (1 - tint)),
                    Math.round(base[2] * tint + 255 * (1 - tint))
                ];
            }
        }
        if (rgb) rgb.nativeColor = col;
        return rgb;
    }

    function obterPaletasDisponiveis(doc) {
        var paletas = {};
        for (var k in CFG.presetPaletas) {
            if (CFG.presetPaletas.hasOwnProperty(k)) {
                paletas[k] = CFG.presetPaletas[k];
            }
        }
        try {
            for (var g = 0; g < doc.swatchGroups.length; g++) {
                var sg = doc.swatchGroups[g];
                var swList = sg.getAllSwatches();
                if (swList.length < 2) continue;
                var rgbList = [];
                for (var s = 0; s < swList.length; s++) {
                    var entry = swatchColorToRgbEntry(swList[s].color);
                    if (entry) rgbList.push(entry);
                }
                if (rgbList.length >= 2) {
                    var gName = '★ ' + (sg.name === '' ? 'Amostras do Doc' : sg.name);
                    paletas[gName] = rgbList;
                }
            }
        } catch (eSw) {}
        return paletas;
    }

    // =========================================================
    // LÓGICA DE EMPACOTAMENTO DE GRID
    // =========================================================
    function criarMapa(cols, rows) {
        var map = [];
        for (var r = 0; r < rows; r++) {
            map[r] = [];
            for (var c = 0; c < cols; c++) map[r][c] = false;
        }
        return map;
    }

    function cabeNaPosicao(map, r, c, w, h, cols, rows) {
        if (r + h > rows || c + w > cols) return false;
        for (var dr = 0; dr < h; dr++) {
            for (var dc = 0; dc < w; dc++) {
                if (map[r + dr][c + dc]) return false;
            }
        }
        return true;
    }

    function encaixarCelula(map, cell, cols, rows) {
        for (var r = 0; r < rows; r++) {
            for (var c = 0; c < cols; c++) {
                if (!map[r][c] && cabeNaPosicao(map, r, c, cell.w, cell.h, cols, rows)) {
                    return { r: r, c: c };
                }
            }
        }
        return null;
    }

    function marcarOcupado(map, pos, cell) {
        for (var dr = 0; dr < cell.h; dr++) {
            for (var dc = 0; dc < cell.w; dc++) {
                map[pos.r + dr][pos.c + dc] = true;
            }
        }
    }

    function calcularLayout(cells, cols, rows) {
        var map = criarMapa(cols, rows);
        var layout = [];
        for (var i = 0; i < cells.length; i++) {
            var pos = encaixarCelula(map, cells[i], cols, rows);
            if (pos) {
                marcarOcupado(map, pos, cells[i]);
                layout.push({ pos: pos, cell: cells[i], idx: i });
            }
        }
        return { layout: layout, map: map };
    }

    function calcularCapacidade(cells, cols, rows) {
        var result = calcularLayout(cells, cols, rows);
        var ocupados = 0;
        for (var i = 0; i < result.layout.length; i++) {
            ocupados += result.layout[i].cell.w * result.layout[i].cell.h;
        }
        var total = cols * rows;
        return {
            total: total,
            ocupados: ocupados,
            livres: total - ocupados,
            celulasColocadas: result.layout.length,
            celulasTotal: cells.length
        };
    }

    function calcularDimensoesPossiveis(cells, cols, rows) {
        var map = calcularLayout(cells, cols, rows).map;
        var possiveis = {};

        for (var r = 0; r < rows; r++) {
            for (var c = 0; c < cols; c++) {
                if (map[r][c]) continue;
                var maxW = Math.min(CFG.maxCellSize, cols - c);
                var maxH = Math.min(CFG.maxCellSize, rows - r);
                for (var w = 1; w <= maxW; w++) {
                    for (var h = 1; h <= maxH; h++) {
                        if (cabeNaPosicao(map, r, c, w, h, cols, rows)) {
                            possiveis[w + 'x' + h] = { w: w, h: h };
                        }
                    }
                }
            }
        }

        var arr = [];
        for (var k in possiveis) arr.push(possiveis[k]);
        arr.sort(function (a, b) {
            return (a.w * a.h - b.w * b.h) || (a.w - b.w) || (a.h - b.h);
        });
        return arr;
    }

    // =========================================================
    // GERAÇÃO NO CANVAS DO ILLUSTRATOR (DOM)
    // =========================================================
    function pegarOuCriarCamada(doc, nome, limparSeExistir) {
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
        return layer;
    }

    function criarCor(doc, r, g, b) {
        if (doc.documentColorSpace === DocumentColorSpace.RGB) {
            var c = new RGBColor();
            c.red = r; c.green = g; c.blue = b;
            return c;
        } else {
            var cmyk = new CMYKColor();
            var rN = r / 255, gN = g / 255, bN = b / 255;
            var k = 1 - Math.max(rN, Math.max(gN, bN));
            cmyk.cyan = (k < 1) ? Math.round(((1 - rN - k) / (1 - k)) * 100) : 0;
            cmyk.magenta = (k < 1) ? Math.round(((1 - gN - k) / (1 - k)) * 100) : 0;
            cmyk.yellow = (k < 1) ? Math.round(((1 - bN - k) / (1 - k)) * 100) : 0;
            cmyk.black = Math.round(k * 100);
            return cmyk;
        }
    }

    function criarRetanguloArredondado(parent, x, y, w, h, radius) {
        radius = Math.min(radius, Math.min(w, h) / 2);
        if (radius <= 0.5) return parent.pathItems.rectangle(y, x, w, h);
        return parent.pathItems.roundedRectangle(y, x, w, h, radius, radius);
    }

    function desenharPlaceholderCard(doc, cardGroup, item, px, py, pw, ph, cor) {
        try {
            var tf = cardGroup.textFrames.add();
            tf.contents = 'Card ' + (item.idx + 1);
            tf.left = px + 16;
            tf.top = py - 18;
            tf.textRange.characterAttributes.size = Math.min(18, Math.max(9, ph * 0.12));

            var lum = 0.299 * cor[0] + 0.587 * cor[1] + 0.114 * cor[2];
            var textRgb = lum > 140 ? [20, 20, 25] : [245, 245, 250];
            tf.textRange.characterAttributes.fillColor = criarCor(doc, textRgb[0], textRgb[1], textRgb[2]);

            var badgeW = Math.min(pw * 0.4, 45);
            var badgeRect = cardGroup.pathItems.roundedRectangle(py - 14, px + pw - badgeW - 14, badgeW, 8, 4, 4);
            badgeRect.filled = true;
            badgeRect.fillColor = criarCor(doc, textRgb[0], textRgb[1], textRgb[2]);
            badgeRect.opacity = 25;
        } catch (ePlaceholders) {}
    }

    function obterOrigemGrid(doc, opt, totalW, totalH) {
        if (opt.fitToSelection && opt.selBounds) {
            return { x: opt.selBounds[0], y: opt.selBounds[1] };
        }
        var art = doc.artboards[doc.artboards.getActiveArtboardIndex()];
        var artRect = art.artboardRect;
        return {
            x: artRect[0] + ((artRect[2] - artRect[0]) - totalW) / 2,
            y: artRect[1] - ((artRect[1] - artRect[3]) - totalH) / 2
        };
    }

    function gerarBentoGrid(doc, opt, isPreview) {
        var targetLayerName = isPreview ? CFG.previewLayerName : 'BentoGrid';
        var layer = pegarOuCriarCamada(doc, targetLayerName, isPreview);
        if (isPreview) layer.printable = false;

        var totalW = convertToPoints(opt.largura, opt.unit);
        var totalH = convertToPoints(opt.altura, opt.unit);
        var gap = convertToPoints(opt.gap, opt.unit);
        var radius = convertToPoints(opt.radius, opt.unit);
        var cellUnitW = (totalW - (gap * (opt.colunasBase - 1))) / opt.colunasBase;
        var cellUnitH = (totalH - (gap * (opt.linhasBase - 1))) / opt.linhasBase;
        var origem = obterOrigemGrid(doc, opt, totalW, totalH);

        var container = isPreview ? layer : layer.groupItems.add();
        if (!isPreview) container.name = 'BentoGrid_' + opt.colunasBase + 'x' + opt.linhasBase;

        var result = calcularLayout(opt.celulas, opt.colunasBase, opt.linhasBase);
        for (var i = 0; i < result.layout.length; i++) {
            var item = result.layout[i];
            var px = origem.x + item.pos.c * (cellUnitW + gap);
            var py = origem.y - item.pos.r * (cellUnitH + gap);
            var pw = item.cell.w * cellUnitW + (item.cell.w - 1) * gap;
            var ph = item.cell.h * cellUnitH + (item.cell.h - 1) * gap;

            var cardGroup = container.groupItems.add();
            cardGroup.name = 'Card_' + (item.idx + 1) + '_' + item.cell.w + 'x' + item.cell.h;

            var rect = criarRetanguloArredondado(cardGroup, px, py, pw, ph, radius);
            var cor = opt.paleta[item.idx % opt.paleta.length];
            rect.filled = true;
            rect.fillColor = (cor && cor.nativeColor) ? cor.nativeColor : criarCor(doc, cor[0], cor[1], cor[2]);
            rect.stroked = !!opt.cardBorder;
            if (opt.cardBorder) {
                rect.strokeWidth = 1;
                rect.strokeColor = criarCor(doc, Math.min(255, cor[0] + 35), Math.min(255, cor[1] + 35), Math.min(255, cor[2] + 35));
            }
            if (opt.addPlaceholders && !isPreview) {
                desenharPlaceholderCard(doc, cardGroup, item, px, py, pw, ph, cor);
            }
        }
        return { criadas: result.layout.length };
    }

    // =========================================================
    // INTERFACE SCRIPTUI MASTER EDITION
    // =========================================================
    function mostrarDialogo(doc, unitInfo) {
        var paletasDisponiveis = obterPaletasDisponiveis(doc);
        var paletaNames = Object.keys(paletasDisponiveis);

        var art = doc.artboards[doc.artboards.getActiveArtboardIndex()];
        var artRect = art.artboardRect;
        var artWPt = artRect[2] - artRect[0];
        var artHPt = artRect[1] - artRect[3];

        // Detecção de seleção ativa para "Encaixar na Seleção"
        var sel = doc.selection;
        var selBounds = null;
        if (sel && sel.length > 0) {
            var sLeft = Infinity, sTop = -Infinity, sRight = -Infinity, sBottom = Infinity;
            for (var s = 0; s < sel.length; s++) {
                var b = sel[s].geometricBounds;
                if (b) {
                    if (b[0] < sLeft) sLeft = b[0];
                    if (b[1] > sTop) sTop = b[1];
                    if (b[2] > sRight) sRight = b[2];
                    if (b[3] < sBottom) sBottom = b[3];
                }
            }
            if (sLeft !== Infinity && sRight > sLeft && sTop > sBottom) {
                selBounds = [sLeft, sTop, sRight, sBottom];
            }
        }

        var defaultW = Math.round(pointsToUser(artWPt * 0.85, unitInfo));
        var defaultH = Math.round(pointsToUser(artHPt * 0.85, unitInfo));
        var defaultGap = unitInfo.abbr === 'px' ? 20 : (unitInfo.abbr === 'mm' ? 6 : 14);
        var defaultRad = unitInfo.abbr === 'px' ? 16 : (unitInfo.abbr === 'mm' ? 4 : 12);

        var state = {
            cols: 3,
            rows: 3,
            largura: defaultW,
            altura: defaultH,
            gap: defaultGap,
            radius: defaultRad,
            fitToSelection: false,
            cells: [
                { w: 2, h: 2 },
                { w: 1, h: 1 },
                { w: 1, h: 1 },
                { w: 1, h: 1 },
                { w: 1, h: 1 },
                { w: 1, h: 1 }
            ],
            paletaNome: paletaNames[0],
            cardBorder: true,
            addPlaceholders: true,
            liveArtboardPreview: true
        };

        var w = new Window('dialog', CFG.scriptName + ' ' + CFG.edition + ' v' + CFG.version);
        w.orientation = 'row';
        w.alignChildren = ['fill', 'top'];
        w.spacing = 14;
        w.margins = 14;

        // ================= COLUNA ESQUERDA =================
        var colEsq = w.add('group');
        colEsq.orientation = 'column';
        colEsq.alignChildren = ['fill', 'top'];
        colEsq.spacing = 8;

        var pnlCanvas = colEsq.add('panel', undefined, 'Prévia Visual Interativa');
        pnlCanvas.margins = 10;

        var pvW = 270;
        var pvH = 200;
        var previewCanvas = pnlCanvas.add('customControl', undefined);
        previewCanvas.preferredSize = [pvW, pvH];

        var statusBox = colEsq.add('panel', undefined, 'Capacidade & Ocupação');
        statusBox.orientation = 'column';
        statusBox.alignChildren = ['left', 'top'];
        statusBox.margins = 8;
        statusBox.spacing = 2;

        var lblCapacidade = statusBox.add('statictext', undefined, '');
        var lblCelulas = statusBox.add('statictext', undefined, '');
        var lblAviso = statusBox.add('statictext', undefined, '');
        // ScriptUI: foregroundColor exige Brush (newPen não pinta texto)
        lblAviso.graphics.foregroundColor = w.graphics.newBrush(w.graphics.BrushType.SOLID_COLOR, [0.8, 0.2, 0.2, 1]);

        var gAuto = colEsq.add('group');
        gAuto.alignment = ['fill', 'top'];
        var btnAutoFill = gAuto.add('button', undefined, 'Preencher Livres (1×1)');
        var btnClear = gAuto.add('button', undefined, 'Limpar Células');
        var btnExportCSS = gAuto.add('button', undefined, 'CSS / Tailwind');

        // ================= COLUNA DIREITA =================
        var colDir = w.add('group');
        colDir.orientation = 'column';
        colDir.alignChildren = ['fill', 'top'];
        colDir.spacing = 8;

        // Painel Grid Base
        var pGrid = colDir.add('panel', undefined, '1. Grid & Dimensões (' + unitInfo.abbr + ')');
        pGrid.orientation = 'column';
        pGrid.alignChildren = ['fill', 'top'];
        pGrid.margins = 10;
        pGrid.spacing = 6;

        var gPresetRow = pGrid.add('group');
        gPresetRow.add('statictext', undefined, 'Preset:');
        var ddPresetLayout = gPresetRow.add('dropdownlist', undefined, Object.keys(CFG.presetLayouts));
        ddPresetLayout.selection = 1;
        ddPresetLayout.preferredSize.width = 240;

        var gGridBase = pGrid.add('group');
        gGridBase.orientation = 'row';
        gGridBase.alignChildren = ['left', 'center'];
        gGridBase.add('statictext', undefined, 'Colunas × Linhas:');
        var edtCols = gGridBase.add('edittext', undefined, String(state.cols));
        edtCols.characters = 3;
        gGridBase.add('statictext', undefined, '×');
        var edtRows = gGridBase.add('edittext', undefined, String(state.rows));
        edtRows.characters = 3;

        var btnFitArtboard = gGridBase.add('button', undefined, '🎯 Prancheta');
        btnFitArtboard.helpTip = 'Ajusta dimensões à prancheta ativa e centraliza o grid.';

        var btnFitSelection = gGridBase.add('button', undefined, '📐 Seleção');
        btnFitSelection.enabled = (selBounds !== null);
        btnFitSelection.helpTip = selBounds ? 'Ajusta largura/altura e ancora a origem no topo/esquerda da seleção ativa.' : 'Nenhum objeto selecionado no documento ativo.';

        var gDim = pGrid.add('group');
        gDim.add('statictext', undefined, 'Largura:');
        var edtLarg = gDim.add('edittext', undefined, String(state.largura));
        edtLarg.characters = 6;
        gDim.add('statictext', undefined, 'Altura:');
        var edtAlt = gDim.add('edittext', undefined, String(state.altura));
        edtAlt.characters = 6;
        gDim.add('statictext', undefined, unitInfo.abbr);

        var gStyle = pGrid.add('group');
        gStyle.add('statictext', undefined, 'Espaçamento (Gap):');
        var edtGap = gStyle.add('edittext', undefined, String(state.gap));
        edtGap.characters = 4;
        gStyle.add('statictext', undefined, 'Raio Cantos:');
        var edtRad = gStyle.add('edittext', undefined, String(state.radius));
        edtRad.characters = 4;

        // Painel Células
        var pCells = colDir.add('panel', undefined, '2. Células');
        pCells.orientation = 'column';
        pCells.alignChildren = ['fill', 'top'];
        pCells.margins = 10;
        pCells.spacing = 6;

        var gAddCell = pCells.add('group');
        gAddCell.add('statictext', undefined, 'Nova célula:');
        var ddAddSize = gAddCell.add('dropdownlist', undefined, ['1×1']);
        ddAddSize.selection = 0;
        var btnAddCell = gAddCell.add('button', undefined, '+ Adicionar');

        var cellsGroup = pCells.add('group');
        cellsGroup.orientation = 'column';
        cellsGroup.alignChildren = ['fill', 'top'];
        cellsGroup.spacing = 3;

        // Painel Paleta & Estilos
        var pPaleta = colDir.add('panel', undefined, '3. Paleta & Estilo dos Cards');
        pPaleta.orientation = 'column';
        pPaleta.alignChildren = ['fill', 'top'];
        pPaleta.margins = 10;
        pPaleta.spacing = 6;

        var gPalRow = pPaleta.add('group');
        gPalRow.add('statictext', undefined, 'Cores:');
        var ddPaleta = gPalRow.add('dropdownlist', undefined, paletaNames);
        ddPaleta.selection = 0;
        ddPaleta.preferredSize.width = 240;

        var gCardStyle = pPaleta.add('group');
        gCardStyle.orientation = 'row';
        var chkCardBorder = gCardStyle.add('checkbox', undefined, 'Borda sutil (1px UI)');
        chkCardBorder.value = state.cardBorder;
        var chkPlaceholders = gCardStyle.add('checkbox', undefined, 'Placeholders de UI (Título/Badge)');
        chkPlaceholders.value = state.addPlaceholders;

        // Botões de Ação
        var gBottom = colDir.add('group');
        gBottom.orientation = 'row';
        gBottom.alignChildren = ['fill', 'center'];

        var chkArtboardPreview = gBottom.add('checkbox', undefined, 'Live Preview na Prancheta');
        chkArtboardPreview.value = true;

        var spacer = gBottom.add('group');
        spacer.alignment = ['fill', 'fill'];

        var btnCancel = gBottom.add('button', undefined, 'Cancelar', { name: 'cancel' });
        btnCancel.preferredSize.height = 32;

        var btnOk = gBottom.add('button', undefined, '✓ Criar Bento Grid', { name: 'ok' });
        btnOk.preferredSize.height = 32;

        // ================= FUNÇÕES DE ATUALIZAÇÃO =================
        function parseBoundedNum(txt, minVal, maxVal, fallback, isInt) {
            var n = parseFloat(String(txt || '').replace(/,/g, '.'));
            if (isNaN(n) || n < minVal || (maxVal !== null && n > maxVal)) return fallback;
            return isInt ? Math.floor(n) : n;
        }

        function lerInputs() {
            state.cols = parseBoundedNum(edtCols.text, 1, CFG.maxCols, state.cols, true);
            state.rows = parseBoundedNum(edtRows.text, 1, CFG.maxRows, state.rows, true);
            state.largura = parseBoundedNum(edtLarg.text, 0.001, null, state.largura, false);
            state.altura = parseBoundedNum(edtAlt.text, 0.001, null, state.altura, false);
            state.gap = parseBoundedNum(edtGap.text, 0, null, state.gap, false);
            state.radius = parseBoundedNum(edtRad.text, 0, null, state.radius, false);
            state.cardBorder = chkCardBorder.value;
            state.addPlaceholders = chkPlaceholders.value;
            state.liveArtboardPreview = chkArtboardPreview.value;
        }

        function purgarCelulasInvalidas() {
            var validas = [];
            for (var i = 0; i < state.cells.length; i++) {
                var c = state.cells[i];
                if (c.w <= state.cols && c.h <= state.rows) {
                    validas.push(c);
                }
            }
            state.cells = validas;
        }

        function atualizarDimensoesPossiveis() {
            var possiveis = calcularDimensoesPossiveis(state.cells, state.cols, state.rows);
            ddAddSize.removeAll();
            if (possiveis.length === 0) {
                ddAddSize.add('item', '(Cheio)');
                btnAddCell.enabled = false;
            } else {
                for (var i = 0; i < possiveis.length; i++) {
                    ddAddSize.add('item', possiveis[i].w + '×' + possiveis[i].h);
                }
                btnAddCell.enabled = true;
            }
            ddAddSize.selection = 0;
        }

        function atualizarStatus() {
            var cap = calcularCapacidade(state.cells, state.cols, state.rows);
            lblCapacidade.text = 'Slots ocupados: ' + cap.ocupados + ' de ' + cap.total + ' (' + cap.livres + ' livres)';
            lblCelulas.text = 'Cards posicionados: ' + cap.celulasColocadas + ' de ' + cap.celulasTotal;
            if (cap.celulasColocadas < cap.celulasTotal) {
                lblAviso.text = 'Aviso: ' + (cap.celulasTotal - cap.celulasColocadas) + ' card(s) não couberam!';
            } else {
                lblAviso.text = '';
            }
        }

        // Renderiza todas as células (até 16 cards) em grade compacta de 2 colunas com remoção direta
        function renderCelulas() {
            while (cellsGroup.children.length > 0) {
                cellsGroup.remove(cellsGroup.children[0]);
            }

            var totalCells = state.cells.length;
            if (totalCells === 0) {
                var emptyLbl = cellsGroup.add('statictext', undefined, '(Nenhum card no grid)');
                // ScriptUI: foregroundColor exige Brush (newPen não pinta texto)
                emptyLbl.graphics.foregroundColor = w.graphics.newBrush(w.graphics.BrushType.SOLID_COLOR, [0.55, 0.55, 0.6, 1]);
                cellsGroup.layout.layout(true);
                return;
            }

            var rowGroup = null;
            for (var i = 0; i < totalCells; i++) {
                if (i % 2 === 0) {
                    rowGroup = cellsGroup.add('group');
                    rowGroup.orientation = 'row';
                    rowGroup.alignChildren = ['left', 'center'];
                    rowGroup.spacing = 10;
                }

                (function (idx) {
                    var cell = state.cells[idx];
                    var itemBox = rowGroup.add('group');
                    itemBox.orientation = 'row';
                    itemBox.alignChildren = ['left', 'center'];
                    itemBox.spacing = 3;

                    var lbl = itemBox.add('statictext', undefined, '#' + (idx + 1) + ': ' + cell.w + '×' + cell.h);
                    lbl.preferredSize.width = 62;

                    var btnRemover = itemBox.add('button', undefined, '×');
                    btnRemover.preferredSize = [20, 18];
                    btnRemover.helpTip = 'Remover card #' + (idx + 1);
                    btnRemover.onClick = function () {
                        state.cells.splice(idx, 1);
                        atualizarTudo();
                    };
                })(i);
            }

            cellsGroup.layout.layout(true);
        }

        function renderPreviewScriptUI() {
            previewCanvas.onDraw = function () {
                var g = this.graphics;
                var cw = this.size[0];
                var ch = this.size[1];

                g.newPath();
                g.rectPath(0, 0, cw, ch);
                g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [0.12, 0.12, 0.14, 1]));

                var cols = state.cols;
                var rows = state.rows;
                var marginPx = 10;
                var availW = cw - (marginPx * 2);
                var availH = ch - (marginPx * 2);

                var ratioGrid = (state.largura || 1) / (state.altura || 1);
                var ratioCanvas = availW / availH;

                var gridDrawW, gridDrawH;
                if (ratioGrid > ratioCanvas) {
                    gridDrawW = availW;
                    gridDrawH = availW / ratioGrid;
                } else {
                    gridDrawH = availH;
                    gridDrawW = availH * ratioGrid;
                }

                var offX = marginPx + (availW - gridDrawW) / 2;
                var offY = marginPx + (availH - gridDrawH) / 2;

                var gapPx = Math.max(1, 4 * (gridDrawW / 250));
                var uW = (gridDrawW - (gapPx * (cols - 1))) / cols;
                var uH = (gridDrawH - (gapPx * (rows - 1))) / rows;

                // Fundo dos slots vazios
                for (var r = 0; r < rows; r++) {
                    for (var c = 0; c < cols; c++) {
                        var sx = offX + c * (uW + gapPx);
                        var sy = offY + r * (uH + gapPx);
                        g.newPath();
                        g.rectPath(sx, sy, uW, uH);
                        g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [0.18, 0.18, 0.22, 1]));
                    }
                }

                var paleta = paletasDisponiveis[state.paletaNome] || CFG.presetPaletas['Moderno Dark (Linear/Apple UI)'];
                var map = criarMapa(cols, rows);

                for (var i = 0; i < state.cells.length; i++) {
                    var cell = state.cells[i];
                    var pos = encaixarCelula(map, cell, cols, rows);
                    if (!pos) continue;
                    marcarOcupado(map, pos, cell);

                    var px = offX + pos.c * (uW + gapPx);
                    var py = offY + pos.r * (uH + gapPx);
                    var pw = cell.w * uW + (cell.w - 1) * gapPx;
                    var ph = cell.h * uH + (cell.h - 1) * gapPx;

                    var cor = paleta[i % paleta.length];
                    g.newPath();
                    g.rectPath(px, py, pw, ph);
                    g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, [cor[0] / 255, cor[1] / 255, cor[2] / 255, 1]));

                    // Borda preview
                    g.newPath();
                    g.rectPath(px, py, pw, ph);
                    g.strokePath(g.newPen(g.PenType.SOLID_COLOR, [0.8, 0.8, 0.8, 0.4], 1));
                }
            };

            try { previewCanvas.notify('onDraw'); } catch (eDraw) {}
        }

        function removerPreviewPrancheta() {
            try {
                var l = doc.layers.getByName(CFG.previewLayerName);
                if (l) l.remove();
            } catch (eRem) {}
        }

        function dispararLivePreviewPrancheta() {
            if (!state.liveArtboardPreview) {
                removerPreviewPrancheta();
                app.redraw();
                return;
            }
            var paleta = paletasDisponiveis[state.paletaNome] || CFG.presetPaletas['Moderno Dark (Linear/Apple UI)'];
            var optPreview = {
                colunasBase: state.cols,
                linhasBase: state.rows,
                largura: state.largura,
                altura: state.altura,
                gap: state.gap,
                radius: state.radius,
                celulas: state.cells,
                paleta: paleta,
                unit: unitInfo,
                cardBorder: state.cardBorder,
                addPlaceholders: state.addPlaceholders,
                fitToSelection: state.fitToSelection,
                selBounds: selBounds
            };
            try {
                gerarBentoGrid(doc, optPreview, true);
                app.redraw();
            } catch (ePrev) {}
        }

        function atualizarTudo() {
            lerInputs();
            purgarCelulasInvalidas();
            renderCelulas();
            atualizarDimensoesPossiveis();
            atualizarStatus();
            renderPreviewScriptUI();
            dispararLivePreviewPrancheta();
        }

        // ================= HANDLERS =================
        edtCols.onChange = atualizarTudo;
        edtRows.onChange = atualizarTudo;
        edtLarg.onChange = atualizarTudo;
        edtAlt.onChange  = atualizarTudo;
        edtGap.onChange  = atualizarTudo;
        edtRad.onChange  = atualizarTudo;

        chkCardBorder.onClick = atualizarTudo;
        chkPlaceholders.onClick = atualizarTudo;

        chkArtboardPreview.onClick = function () {
            state.liveArtboardPreview = chkArtboardPreview.value;
            if (state.liveArtboardPreview) {
                dispararLivePreviewPrancheta();
            } else {
                removerPreviewPrancheta();
                app.redraw();
            }
        };

        btnFitArtboard.onClick = function () {
            state.fitToSelection = false;
            var marginPct = 0.88;
            state.largura = Math.round(pointsToUser(artWPt * marginPct, unitInfo));
            state.altura  = Math.round(pointsToUser(artHPt * marginPct, unitInfo));
            edtLarg.text = String(state.largura);
            edtAlt.text  = String(state.altura);
            atualizarTudo();
        };

        btnFitSelection.onClick = function () {
            if (!selBounds) return;
            state.fitToSelection = true;
            var selW = selBounds[2] - selBounds[0];
            var selH = selBounds[1] - selBounds[3];
            state.largura = Math.round(pointsToUser(selW, unitInfo) * 100) / 100;
            state.altura  = Math.round(pointsToUser(selH, unitInfo) * 100) / 100;
            edtLarg.text = String(state.largura);
            edtAlt.text  = String(state.altura);
            atualizarTudo();
        };

        ddPresetLayout.onChange = function () {
            if (!ddPresetLayout.selection || ddPresetLayout.selection.index === 0) return;
            var pData = CFG.presetLayouts[ddPresetLayout.selection.text];
            if (!pData) return;

            state.cols = pData.cols;
            state.rows = pData.rows;
            state.cells = [];
            for (var i = 0; i < pData.cells.length; i++) {
                state.cells.push({ w: pData.cells[i].w, h: pData.cells[i].h });
            }
            edtCols.text = String(state.cols);
            edtRows.text = String(state.rows);
            atualizarTudo();
        };

        ddPaleta.onChange = function () {
            state.paletaNome = ddPaleta.selection.text;
            atualizarTudo();
        };

        btnAddCell.onClick = function () {
            if (!ddAddSize.selection) return;
            if (state.cells.length >= CFG.maxCelulas) {
                alert('Limite de ' + CFG.maxCelulas + ' cards atingido.');
                return;
            }
            var parts = ddAddSize.selection.text.split('×');
            if (parts.length !== 2) return;
            var cw = parseInt(parts[0], 10);
            var ch = parseInt(parts[1], 10);
            if (!isNaN(cw) && !isNaN(ch)) {
                state.cells.push({ w: cw, h: ch });
                atualizarTudo();
            }
        };

        btnAutoFill.onClick = function () {
            lerInputs();
            var cap = calcularCapacidade(state.cells, state.cols, state.rows);
            while (cap.livres > 0 && state.cells.length < CFG.maxCelulas) {
                state.cells.push({ w: 1, h: 1 });
                cap = calcularCapacidade(state.cells, state.cols, state.rows);
            }
            atualizarTudo();
        };

        btnClear.onClick = function () {
            state.cells = [];
            atualizarTudo();
        };

        // Exportação de Tokens CSS Grid e Tailwind com coordenadas exatas de coluna/linha inicial
        btnExportCSS.onClick = function () {
            lerInputs();
            var layoutResult = calcularLayout(state.cells, state.cols, state.rows);
            var layout = layoutResult.layout;

            var gapPx = Math.round(convertToPoints(state.gap, unitInfo));
            var radPx = Math.round(convertToPoints(state.radius, unitInfo));
            var largPx = Math.round(convertToPoints(state.largura, unitInfo));
            var altPx = Math.round(convertToPoints(state.altura, unitInfo));

            var css = '/* =========================================================\n' +
                      '   Bento Grid Tokens — ' + state.cols + '×' + state.rows + ' (' + state.largura + '×' + state.altura + ' ' + unitInfo.abbr + ' → ' + largPx + '×' + altPx + 'px)\n' +
                      '   ========================================================= */\n\n' +
                      '/* CSS Grid Container */\n' +
                      '.bento-grid {\n' +
                      '  display: grid;\n' +
                      '  grid-template-columns: repeat(' + state.cols + ', minmax(0, 1fr));\n' +
                      '  grid-template-rows: repeat(' + state.rows + ', minmax(0, 1fr));\n' +
                      '  gap: ' + gapPx + 'px; /* ' + state.gap + unitInfo.abbr + ' */\n' +
                      '  border-radius: ' + radPx + 'px; /* ' + state.radius + unitInfo.abbr + ' */\n' +
                      '  width: 100%;\n' +
                      '  max-width: ' + largPx + 'px;\n' +
                      '  height: ' + altPx + 'px;\n' +
                      '}\n\n' +
                      '/* Tailwind Container Classes */\n' +
                      '/* grid grid-cols-' + state.cols + ' grid-rows-' + state.rows + ' gap-[' + gapPx + 'px] rounded-[' + radPx + 'px] max-w-[' + largPx + 'px] h-[' + altPx + 'px] */\n\n' +
                      '/* Células / Cards (Posicionamento Exato) */\n';

            for (var i = 0; i < layout.length; i++) {
                var item = layout[i];
                var colStart = item.pos.c + 1;
                var rowStart = item.pos.r + 1;
                var spanW = item.cell.w;
                var spanH = item.cell.h;
                var cardNum = item.idx + 1;

                css += '.card-' + cardNum + ' {\n' +
                       '  grid-column: ' + colStart + ' / span ' + spanW + ';\n' +
                       '  grid-row: ' + rowStart + ' / span ' + spanH + ';\n' +
                       '} /* Tailwind: col-start-' + colStart + ' col-span-' + spanW + ' row-start-' + rowStart + ' row-span-' + spanH + ' */\n';
            }

            var dlgCSS = new Window('dialog', 'Exportar Tokens CSS Grid & Tailwind');
            dlgCSS.orientation = 'column';
            dlgCSS.alignChildren = ['fill', 'top'];
            dlgCSS.spacing = 10;
            dlgCSS.margins = 14;

            var txtTokens = dlgCSS.add('edittext', undefined, css, { multiline: true, scrolling: true });
            txtTokens.preferredSize = [460, 260];
            txtTokens.active = true;

            var gBtnCSS = dlgCSS.add('group');
            gBtnCSS.alignment = ['center', 'center'];
            var btnCloseCSS = gBtnCSS.add('button', undefined, 'Fechar', { name: 'ok' });
            btnCloseCSS.preferredSize = [120, 30];

            dlgCSS.center();
            dlgCSS.show();
        };

        w.onShow = function () {
            atualizarTudo();
        };

        // Limpeza garantida da camada de preview ao fechar a janela
        w.onClose = function () {
            removerPreviewPrancheta();
            app.redraw();
        };

        var finalResult = null;
        btnOk.onClick = function () {
            lerInputs();
            if (state.cells.length === 0) {
                alert('Adicione pelo menos 1 card no grid.');
                return;
            }
            var paleta = paletasDisponiveis[state.paletaNome] || CFG.presetPaletas['Moderno Dark (Linear/Apple UI)'];
            var layoutResult = calcularLayout(state.cells, state.cols, state.rows);
            var cellsValidas = [];
            for (var i = 0; i < layoutResult.layout.length; i++) {
                cellsValidas.push(layoutResult.layout[i].cell);
            }

            finalResult = {
                colunasBase: state.cols,
                linhasBase: state.rows,
                largura: state.largura,
                altura: state.altura,
                gap: state.gap,
                radius: state.radius,
                celulas: cellsValidas,
                paleta: paleta,
                unit: unitInfo,
                cardBorder: state.cardBorder,
                addPlaceholders: state.addPlaceholders,
                fitToSelection: state.fitToSelection,
                selBounds: selBounds
            };

            removerPreviewPrancheta();
            w.close(1);
        };

        btnCancel.onClick = function () {
            removerPreviewPrancheta();
            app.redraw();
            w.close(0);
        };

        if (w.show() !== 1) {
            removerPreviewPrancheta();
            app.redraw();
            return null;
        }

        return finalResult;
    }

})();
