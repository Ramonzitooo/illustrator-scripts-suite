/**
 * Halftone Pro v2.0.1
 *
 * Gera padrões profissionais de halftone (meio-tom) vetorial a partir de:
 *   - Imagens (Raster ou Placed)
 *   - Gradientes (Lineares e Radiais)
 *   - Objetos e ilustrações vetoriais com preenchimento
 *   - Mosaicos e malhas de cores existentes
 *
 * Novidades na v2.0:
 *   [+] Janela de Pré-visualização Interativa (ScriptUI Canvas em tempo real)
 *   [+] Pré-visualização Opcional na Prancheta (Live Artboard Preview)
 *   [+] Presets Rápidos (Pop Art, Jornal Retrô, Gravura, Pixel, Anéis, Losangos)
 *   [+] Grade Hexagonal Real (Equilátera / Isométrica: dy = step * sqrt(3)/2)
 *   [+] Novas Formas: Losango (Diamond) e Anel Vazado (Ring)
 *   [+] Correção do bug crítico da máscara de corte que ocultava o resultado
 *   [+] Otimização para Compound Path (reduz peso do arquivo em até 80%)
 *   [+] UX & Acessibilidade: Sliders sincronizados, tooltips e estimador de densidade
 *
 * @author    Halftone Pro for Adobe Illustrator
 * @version   2.0.1
 * @target    illustrator
 * @compat    CS6 - CC 2026, Windows & macOS
 * @license   MIT
 */

#target illustrator
#targetengine "main"

(function () {
    'use strict';

    // =========================================================
    // CONFIGURAÇÕES GLOBAIS E PRESETS
    // =========================================================
    var CFG = {
        scriptName: 'Halftone Pro',
        version:    '2.0.1',
        aiVers:     parseFloat(app.version),
        isMac:      /mac/i.test($.os),
        maxSafeShapes: 20000,
        warnThreshold: 8000
    };

    var PRESETS = [
        {
            name: 'Personalizado',
            id: 'custom'
        },
        {
            name: '💥 Pop Art / Lichtenstein (Pontos Grandes 45°)',
            id: 'pop_art',
            shape: 'dot',
            grid: 'hex',
            spacing: 14,
            minSize: 1.5,
            maxSize: 13,
            angle: 45,
            invert: false,
            colorMode: 'source',
            compound: false
        },
        {
            name: '📰 Jornal Retrô / Newspaper (Micro-pontos 45°)',
            id: 'newspaper',
            shape: 'dot',
            grid: 'square',
            spacing: 5,
            minSize: 0.4,
            maxSize: 4.6,
            angle: 45,
            invert: false,
            colorMode: 'black',
            compound: true
        },
        {
            name: '📜 Gravura Clássica / Engraving (Linhas 30°)',
            id: 'engraving',
            shape: 'line',
            grid: 'square',
            spacing: 6,
            minSize: 0.5,
            maxSize: 5.5,
            angle: 30,
            invert: false,
            colorMode: 'black',
            compound: true
        },
        {
            name: '👾 Pixel Art / Digital (Quadrados 0°)',
            id: 'pixel',
            shape: 'square',
            grid: 'square',
            spacing: 8,
            minSize: 1,
            maxSize: 8,
            angle: 0,
            invert: false,
            colorMode: 'source',
            compound: false
        },
        {
            name: '⭕ Anéis Modernos (Círculos Vazados 45°)',
            id: 'rings',
            shape: 'ring',
            grid: 'hex',
            spacing: 12,
            minSize: 1.5,
            maxSize: 11,
            angle: 45,
            invert: false,
            colorMode: 'source',
            compound: false
        },
        {
            name: '💠 Losangos Elegantes (Diamonds 45°)',
            id: 'diamonds',
            shape: 'diamond',
            grid: 'square',
            spacing: 9,
            minSize: 0.8,
            maxSize: 8.2,
            angle: 45,
            invert: false,
            colorMode: 'source',
            compound: false
        }
    ];

    var DEFAULTS = {
        shape:        'dot',      // dot | square | line | cross | diamond | ring
        grid:         'hex',      // hex | square
        spacing:      8,          // pt
        minSize:      0.8,        // pt
        maxSize:      7.2,        // pt
        angle:        45,         // graus
        invert:       false,      // claros maiores se true
        colorMode:    'source',   // source | black | custom
        customHex:    '000000',
        compound:     false,      // agrupar em compound path quando cor solida
        clipToSource: true,       // mascarar no contorno original
        keepSource:   true        // preservar original por padrao para seguranca
    };

    // =========================================================
    // VALIDAÇÕES DE AMBIENTE E SELEÇÃO
    // =========================================================
    if (!/illustrator/i.test(app.name)) {
        alert('Execute este script dentro do Adobe Illustrator.');
        return;
    }
    if (app.documents.length === 0) {
        alert('Abra um documento com arte selecionada antes de executar o ' + CFG.scriptName + '.');
        return;
    }
    if (CFG.aiVers < 16) {
        alert(CFG.scriptName + ' requer Illustrator CS6 ou superior.');
        return;
    }

    var doc = app.activeDocument;
    var sel = doc.selection;
    if (!sel || sel.length === 0) {
        alert(
            'Selecione um objeto antes de iniciar o ' + CFG.scriptName + ':\n\n' +
            '  • Uma imagem (embutida ou linkada)\n' +
            '  • Um objeto com preenchimento em Gradiente (Linear ou Radial)\n' +
            '  • Uma forma ou ilustração vetorial com cor sólida\n' +
            '  • Um grupo de objetos ou mosaico existente'
        );
        return;
    }

    // Coleta e classifica os itens selecionados
    var sourcesData = collectSources(sel);
    if (!sourcesData || sourcesData.items.length === 0) {
        return; // cancelado ou sem itens compativeis
    }

    // =========================================================
    // EXIBIÇÃO DA INTERFACE DO USUÁRIO (ScriptUI v2.0)
    // =========================================================
    var userOptions = showHalftoneDialog(sourcesData);
    if (!userOptions) {
        // Usuario cancelou: garante que qualquer preview na prancheta seja removido
        cleanArtboardPreview();
        // Remove mosaico temporario se houver
        if (sourcesData.mosaicGroups) {
            for (var mg = 0; mg < sourcesData.mosaicGroups.length; mg++) {
                try { sourcesData.mosaicGroups[mg].remove(); } catch (eMg) {}
            }
        }
        return;
    }

    // =========================================================
    // PROCESSAMENTO FINAL
    // =========================================================
    executeHalftone(sourcesData, userOptions);

    // =========================================================
    // FUNÇÕES DE COLETA E PREPARAÇÃO
    // =========================================================
    function collectSources(selection) {
        var rasters = [];
        var vectors = [];
        var mosaicGroups = [];

        for (var i = 0; i < selection.length; i++) {
            var it = selection[i];
            if (it.typename === 'RasterItem' || it.typename === 'PlacedItem') {
                rasters.push(it);
            } else {
                walkItem(it, vectors, false);
            }
        }

        // Se houver imagens, aciona o fluxo de preparo/mosaico
        if (rasters.length > 0) {
            var proceed = confirmRasterFlow(rasters.length);
            if (!proceed) return null;

            for (var r = 0; r < rasters.length; r++) {
                var mosaic = convertRasterToMosaic(rasters[r]);
                if (mosaic === null) return null;
                if (mosaic) {
                    mosaicGroups.push(mosaic);
                    walkItem(mosaic, vectors, true);
                }
            }
        }

        if (vectors.length === 0) {
            alert('Nenhum objeto com preenchimento válido foi encontrado na seleção.');
            return null;
        }

        // Calcula bounding box geral
        var overallBounds = calculateBounds(vectors);

        var nGrad = 0, nSolid = 0;
        for (var v = 0; v < vectors.length; v++) {
            if (vectors[v].type === 'gradient') nGrad++;
            else nSolid++;
        }

        return {
            items: vectors,
            bounds: overallBounds,
            mosaicGroups: mosaicGroups,
            summary: {
                total: vectors.length,
                gradient: nGrad,
                solid: nSolid,
                hasRaster: rasters.length > 0
            }
        };
    }

    function walkItem(item, out, isFromMosaic) {
        if (!item || item.hidden || item.locked) return;
        var t = item.typename;

        if (t === 'GroupItem') {
            for (var i = 0; i < item.pageItems.length; i++) {
                walkItem(item.pageItems[i], out, isFromMosaic);
            }
            return;
        }

        if (t === 'PathItem' || t === 'CompoundPathItem') {
            var cls = classifyItem(item);
            if (cls) {
                out.push({
                    source: item,
                    type: cls,
                    bounds: item.geometricBounds,
                    fromMosaic: !!isFromMosaic
                });
            }
        }
    }

    function classifyItem(p) {
        try {
            if (!p.filled) return null;
            var fc = p.fillColor;
            if (!fc || fc.typename === 'NoColor' || fc.typename === 'PatternColor') return null;
            if (fc.typename === 'GradientColor') return 'gradient';
            return 'solid';
        } catch (e) {
            return null;
        }
    }

    function calculateBounds(vectorList) {
        var minX = Infinity, maxY = -Infinity, maxX = -Infinity, minY = Infinity;
        for (var i = 0; i < vectorList.length; i++) {
            var b = vectorList[i].bounds;
            if (b[0] < minX) minX = b[0];
            if (b[1] > maxY) maxY = b[1];
            if (b[2] > maxX) maxX = b[2];
            if (b[3] < minY) minY = b[3];
        }
        return [minX, maxY, maxX, minY];
    }

    function confirmRasterFlow(count) {
        var w = new Window('dialog', CFG.scriptName + ' - Preparar Imagem');
        w.orientation = 'column';
        w.alignChildren = ['fill', 'top'];
        w.margins = 18;
        w.spacing = 10;

        var tHeader = w.add('statictext', undefined, 'Imagem detectada na seleção (' + count + ' item(ns))');
        tHeader.graphics.font = ScriptUI.newFont(tHeader.graphics.font.name, ScriptUI.FontStyle.BOLD, 13);

        var pInfo = w.add('panel', undefined, 'Como converter pixels em pontos vetoriais:');
        pInfo.alignChildren = ['fill', 'top'];
        pInfo.margins = 12;
        pInfo.spacing = 6;

        pInfo.add('statictext', undefined,
            'O Illustrator utilizará a ferramenta "Criar Mosaico de Objetos" para extrair a luminosidade dos pixels.',
            { multiline: true });
        pInfo.add('statictext', undefined,
            'Na janela do Mosaico que abrirá em seguida:\n' +
            '  1. Ajuste o "Número de Peças" (ex: 60 a 120 conforme a resolução desejada)\n' +
            '  2. Marque a opção "Manter Proporção"\n' +
            '  3. Clique em OK para carregar no painel de Halftone',
            { multiline: true });

        var gBtn = w.add('group');
        gBtn.alignment = 'right';
        gBtn.spacing = 10;
        var btnCancel = gBtn.add('button', undefined, 'Cancelar', { name: 'cancel' });
        var btnOk = gBtn.add('button', undefined, 'Abrir Mosaico...', { name: 'ok' });

        return w.show() === 1;
    }

    function convertRasterToMosaic(rasterItem) {
        var raster = rasterItem;
        if (rasterItem.typename === 'PlacedItem') {
            try {
                rasterItem.embed();
                if (doc.selection.length > 0 && doc.selection[0].typename === 'RasterItem') {
                    raster = doc.selection[0];
                }
            } catch (eEmbed) {
                alert('Não foi possível embutir a imagem linkada automaticamente. Embuta-a antes de continuar.');
                return null;
            }
        }

        try { doc.selection = null; } catch (eSel) {}
        try { raster.selected = true; } catch (eSel2) {}

        var countBefore = doc.pageItems.length;

        var commands = [
            'AI Object Mosaic Plug-in',
            'AI Object Mosaic Plug-in2',
            'AI Object Mosaic Plug-in4',
            'AI Object Mosaic Plug-in 4',
            'Make Mosaic'
        ];

        var executed = false;
        for (var c = 0; c < commands.length; c++) {
            try {
                app.executeMenuCommand(commands[c]);
                executed = true;
                break;
            } catch (eCmd) {}
        }

        if (!executed) {
            alert('Não foi possível abrir o Mosaico de Objetos automaticamente.\n' +
                  'Dica: Use "Objeto > Criar Mosaico de Objetos" manualmente e execute o script na seleção resultante.');
            return null;
        }

        var afterSel = doc.selection;
        if (!afterSel || afterSel.length === 0) return null;

        // Se o usuario cancelou o dialogo da Adobe, o total de itens nao mudou
        if (doc.pageItems.length === countBefore && afterSel[0] === raster) {
            return null;
        }

        if (afterSel.length === 1 && afterSel[0].typename === 'GroupItem') {
            return afterSel[0];
        }

        // Empacota varios caminhos em um unico grupo
        var hostLayer = topMostLayer(afterSel[0]) || doc.activeLayer;
        var grp = hostLayer.groupItems.add();
        grp.name = 'Mosaic_Temp';
        for (var k = afterSel.length - 1; k >= 0; k--) {
            try { afterSel[k].moveToBeginning(grp); } catch (eMove) {}
        }
        return grp;
    }

    // =========================================================
    // INTERFACE PRINCIPAL (ScriptUI v2.0 - Duas Colunas + Canvas)
    // =========================================================
    function showHalftoneDialog(sourcesData) {
        var opts = cloneDefaults(DEFAULTS);
        var sum = sourcesData.summary;
        var bounds = sourcesData.bounds;
        var artW = Math.abs(bounds[2] - bounds[0]);
        var artH = Math.abs(bounds[1] - bounds[3]);

        var w = new Window('dialog', CFG.scriptName + ' v' + CFG.version + ' — Padrões de Meio-Tom');
        w.orientation = 'column';
        w.alignChildren = ['fill', 'top'];
        w.spacing = 10;
        w.margins = 14;

        // Container principal em 2 colunas
        var mainGroup = w.add('group');
        mainGroup.orientation = 'row';
        mainGroup.alignChildren = ['left', 'fill'];
        mainGroup.spacing = 14;

        // ==========================================
        // COLUNA ESQUERDA: PARÂMETROS E CONTROLES
        // ==========================================
        var colLeft = mainGroup.add('group');
        colLeft.orientation = 'column';
        colLeft.alignChildren = ['fill', 'top'];
        colLeft.preferredSize.width = 330;
        colLeft.spacing = 8;

        // --- PRESETS ---
        var pPreset = colLeft.add('panel', undefined, 'Estilos e Presets Rápidos');
        pPreset.alignChildren = ['fill', 'center'];
        pPreset.margins = 10;
        pPreset.spacing = 6;

        var presetNames = [];
        for (var p = 0; p < PRESETS.length; p++) {
            presetNames.push(PRESETS[p].name);
        }
        var ddPreset = pPreset.add('dropdownlist', undefined, presetNames);
        ddPreset.selection = 0;
        ddPreset.helpTip = 'Escolha um estilo pronto para aplicar parâmetros ideais instantaneamente.';

        // --- PAINEL: FORMA E GRADE ---
        var pShape = colLeft.add('panel', undefined, 'Forma & Distribuição');
        pShape.alignChildren = ['fill', 'top'];
        pShape.margins = 10;
        pShape.spacing = 7;

        // Dropdown Forma
        var gForma = pShape.add('group');
        var lblForma = gForma.add('statictext', undefined, 'Forma:');
        lblForma.preferredSize.width = 75;
        var ddShape = gForma.add('dropdownlist', undefined, [
            'Ponto (Círculo)',
            'Quadrado',
            'Linha (Gravura)',
            'Cruz (+)',
            'Losango (Diamond)',
            'Anel Vazado (Ring)'
        ]);
        ddShape.selection = shapeToIdx(opts.shape);
        ddShape.helpTip = 'Geometria de cada elemento individual do halftone.';

        // Grade
        var gGrid = pShape.add('group');
        var lblGrid = gGrid.add('statictext', undefined, 'Grade:');
        lblGrid.preferredSize.width = 75;
        var rbHex = gGrid.add('radiobutton', undefined, 'Hexagonal Real');
        var rbSq = gGrid.add('radiobutton', undefined, 'Quadrada');
        rbHex.value = (opts.grid === 'hex');
        rbSq.value = (opts.grid === 'square');
        rbHex.helpTip = 'Distribuição isométrica equilátera (colmeia), mais suave e natural.';
        rbSq.helpTip = 'Distribuição cartesiana tradicional em linhas e colunas retas.';

        // Ângulo com Slider + Edittext
        var gAng = pShape.add('group');
        var lblAng = gAng.add('statictext', undefined, 'Ângulo:');
        lblAng.preferredSize.width = 75;
        var sldAng = gAng.add('slider', undefined, opts.angle, -90, 90);
        sldAng.preferredSize.width = 140;
        var edAng = gAng.add('edittext', undefined, String(opts.angle));
        edAng.characters = 5;
        gAng.add('statictext', undefined, '°');
        sldAng.helpTip = edAng.helpTip = 'Rotação angular da grade do halftone (-90° a +90°).';

        // --- PAINEL: DIMENSÕES ---
        var pDim = colLeft.add('panel', undefined, 'Dimensões (Pontos - pt)');
        pDim.alignChildren = ['fill', 'top'];
        pDim.margins = 10;
        pDim.spacing = 7;

        // Espaçamento
        var gSp = pDim.add('group');
        var lblSp = gSp.add('statictext', undefined, 'Espaço:');
        lblSp.preferredSize.width = 75;
        var sldSp = gSp.add('slider', undefined, opts.spacing, 2, 40);
        sldSp.preferredSize.width = 140;
        var edSp = gSp.add('edittext', undefined, String(opts.spacing));
        edSp.characters = 5;
        gSp.add('statictext', undefined, 'pt');
        sldSp.helpTip = edSp.helpTip = 'Distância centro-a-centro entre os elementos vizinhos.';

        // Tamanho Mínimo
        var gMin = pDim.add('group');
        var lblMin = gMin.add('statictext', undefined, 'Tam. Mín:');
        lblMin.preferredSize.width = 75;
        var sldMin = gMin.add('slider', undefined, opts.minSize, 0, 20);
        sldMin.preferredSize.width = 140;
        var edMin = gMin.add('edittext', undefined, String(opts.minSize));
        edMin.characters = 5;
        gMin.add('statictext', undefined, 'pt');
        sldMin.helpTip = edMin.helpTip = 'Tamanho da forma nas áreas mais claras (ou mais escuras se invertido).';

        // Tamanho Máximo
        var gMax = pDim.add('group');
        var lblMax = gMax.add('statictext', undefined, 'Tam. Máx:');
        lblMax.preferredSize.width = 75;
        var sldMax = gMax.add('slider', undefined, opts.maxSize, 1, 40);
        sldMax.preferredSize.width = 140;
        var edMax = gMax.add('edittext', undefined, String(opts.maxSize));
        edMax.characters = 5;
        gMax.add('statictext', undefined, 'pt');
        sldMax.helpTip = edMax.helpTip = 'Tamanho da forma nas áreas de maior densidade.';

        // Inverter
        var chkInv = pDim.add('checkbox', undefined, 'Inverter luminosidade (claros maiores)');
        chkInv.value = opts.invert;
        chkInv.helpTip = 'Inverte a relação de brilho: áreas claras geram formas maiores.';

        // --- PAINEL: CORES E PERFORMANCE ---
        var pCol = colLeft.add('panel', undefined, 'Cores & Opções de Saída');
        pCol.alignChildren = ['fill', 'top'];
        pCol.margins = 10;
        pCol.spacing = 6;

        var gColMode = pCol.add('group');
        var rbSrc = gColMode.add('radiobutton', undefined, 'Cor original');
        var rbBlk = gColMode.add('radiobutton', undefined, 'Preto sólido');
        var rbHexCol = gColMode.add('radiobutton', undefined, 'Hex:');
        var edHex = gColMode.add('edittext', undefined, opts.customHex);
        edHex.characters = 6;
        rbSrc.value = true;
        edHex.enabled = false;

        rbSrc.helpTip = 'Mantém as cores amostradas da arte ou gradiente original.';
        rbBlk.helpTip = 'Aplica 100% de preto em todos os pontos gerados.';
        rbHexCol.helpTip = 'Define uma cor sólida personalizada através de código hexadecimal (ex: FF5500).';

        var chkCompound = pCol.add('checkbox', undefined, 'Combinar em Compound Path (alta performance)');
        chkCompound.value = opts.compound;
        chkCompound.enabled = !rbSrc.value;
        chkCompound.helpTip = 'Gera um único caminho composto para cores sólidas, acelerando o Illustrator em até 10x.';

        var gOutChecks = pCol.add('group');
        gOutChecks.orientation = 'row';
        var chkClip = gOutChecks.add('checkbox', undefined, 'Recortar na forma');
        chkClip.value = opts.clipToSource;
        var chkKeep = gOutChecks.add('checkbox', undefined, 'Manter originais');
        chkKeep.value = opts.keepSource;
        chkClip.helpTip = 'Cria máscara de recorte precisa no formato exato da arte original.';
        chkKeep.helpTip = 'Conserva os objetos selecionados originais intactos.';

        // ==========================================
        // COLUNA DIREITA: PREVIEW & MONITORAMENTO
        // ==========================================
        var colRight = mainGroup.add('group');
        colRight.orientation = 'column';
        colRight.alignChildren = ['center', 'top'];
        colRight.preferredSize.width = 270;
        colRight.spacing = 8;

        var pPvw = colRight.add('panel', undefined, 'Pré-visualização Interativa');
        pPvw.alignChildren = ['center', 'top'];
        pPvw.margins = 12;
        pPvw.spacing = 8;

        // ScriptUI Canvas Customizado (Group Container)
        var canvasSize = [240, 240];
        var pvwCanvas = pPvw.add('group', undefined);
        pvwCanvas.preferredSize = canvasSize;
        pvwCanvas.minimumSize = canvasSize;
        pvwCanvas.maximumSize = canvasSize;
        pvwCanvas.helpTip = 'Visualização em tempo real das configurações de forma, ângulo e escala.';

        // Monitor de Pontos e Densidade
        var pStats = pPvw.add('panel', undefined, 'Estimativa de Densidade');
        pStats.alignChildren = ['fill', 'top'];
        pStats.margins = 10;
        pStats.spacing = 4;
        pStats.preferredSize.width = 240;

        var txtCount = pStats.add('statictext', undefined, 'Pontos estimados: Calculando...');
        var txtDensity = pStats.add('statictext', undefined, 'Status: Seguro');
        txtDensity.graphics.font = ScriptUI.newFont(txtDensity.graphics.font.name, ScriptUI.FontStyle.BOLD, 11);

        // Checkbox para Preview na Prancheta
        var chkDocPreview = pPvw.add('checkbox', undefined, 'Visualizar na Prancheta (Live)');
        chkDocPreview.value = false;
        chkDocPreview.helpTip = 'Gera uma prévia temporária diretamente no documento do Illustrator.';

        // Resumo da Seleção
        var txtSelInfo = colRight.add('statictext', undefined,
            'Seleção: ' + sum.total + ' item(ns) (' +
            (sum.hasRaster ? 'Imagem' : (sum.gradient + ' gradiente, ' + sum.solid + ' sólido')) + ')',
            { multiline: true });
        txtSelInfo.graphics.font = ScriptUI.newFont(txtSelInfo.graphics.font.name, ScriptUI.FontStyle.ITALIC, 10);

        // ==========================================
        // RODAPÉ: BOTÕES DE AÇÃO E ACESSIBILIDADE
        // ==========================================
        var gBottom = w.add('group');
        gBottom.orientation = 'row';
        gBottom.alignChildren = ['fill', 'center'];
        gBottom.spacing = 10;

        var btnHelp = gBottom.add('button', undefined, 'Ajuda & Dicas');
        btnHelp.helpTip = 'Dicas de atalhos e melhores práticas de impressão e corte.';

        var gAction = gBottom.add('group');
        gAction.alignment = 'right';
        gAction.spacing = 8;
        var btnCancel = gAction.add('button', undefined, 'Cancelar', { name: 'cancel' });
        var btnOk = gAction.add('button', undefined, 'Gerar Halftone', { name: 'ok' });

        // ==========================================
        // LÓGICA DE ATUALIZAÇÃO E EVENTOS
        // ==========================================
        function getShapeKey() {
            var keys = ['dot', 'square', 'line', 'cross', 'diamond', 'ring'];
            return keys[ddShape.selection ? ddShape.selection.index : 0];
        }

        function getColorMode() {
            if (rbBlk.value) return 'black';
            if (rbHexCol.value) return 'custom';
            return 'source';
        }

        function syncUIFromValues() {
            // Sincroniza sliders e campos
            sldAng.value = opts.angle;
            edAng.text = String(opts.angle);

            sldSp.value = opts.spacing;
            edSp.text = String(opts.spacing);

            sldMin.value = opts.minSize;
            edMin.text = String(opts.minSize);

            sldMax.value = opts.maxSize;
            edMax.text = String(opts.maxSize);

            ddShape.selection = shapeToIdx(opts.shape);
            rbHex.value = (opts.grid === 'hex');
            rbSq.value = (opts.grid === 'square');
            chkInv.value = opts.invert;

            if (opts.colorMode === 'black') rbBlk.value = true;
            else if (opts.colorMode === 'custom') rbHexCol.value = true;
            else rbSrc.value = true;

            edHex.enabled = rbHexCol.value;
            chkCompound.enabled = !rbSrc.value;
            chkCompound.value = opts.compound;
        }

        function parseDecimal(valStr, fallback) {
            var v = parseFloat(String(valStr !== undefined ? valStr : '').replace(/,/g, '.'));
            return isNaN(v) ? fallback : v;
        }

        function clampMin(val, minAllowed) {
            return val < minAllowed ? minAllowed : val;
        }

        function refreshPreviewOutputs() {
            updateEstimates();
            try {
                if (typeof pvwCanvas.onDraw === 'function') pvwCanvas.onDraw();
            } catch (eDrawCall) {}
            try {
                if (pvwCanvas.notify) pvwCanvas.notify('onDraw');
            } catch (eNotify) {}

            if (chkDocPreview.value) {
                renderArtboardPreview(sourcesData, opts);
            } else {
                cleanArtboardPreview();
            }
        }

        function collectCurrentOptions() {
            var sp  = clampMin(parseDecimal(edSp.text, 0.5), 0.5);
            var mn  = clampMin(parseDecimal(edMin.text, 0), 0);
            var mx  = clampMin(parseDecimal(edMax.text, 0.1), 0.1);
            var ang = parseDecimal(edAng.text, 0);

            if (mn > mx) {
                var temp = mn; mn = mx; mx = temp;
            }

            opts.shape = getShapeKey();
            opts.grid = rbHex.value ? 'hex' : 'square';
            opts.spacing = sp;
            opts.minSize = mn;
            opts.maxSize = mx;
            opts.angle = ang;
            opts.invert = chkInv.value;
            opts.colorMode = getColorMode();
            opts.customHex = cleanHex(edHex.text);
            opts.compound = chkCompound.value && chkCompound.enabled;
            opts.clipToSource = chkClip.value;
            opts.keepSource = chkKeep.value;

            refreshPreviewOutputs();
        }

        function updateEstimates() {
            var stepX = opts.spacing;
            var stepY = (opts.grid === 'hex') ? (opts.spacing * 0.8660254) : opts.spacing;
            if (stepX <= 0) stepX = 1;
            if (stepY <= 0) stepY = 1;

            var cols = Math.ceil(artW / stepX);
            var rows = Math.ceil(artH / stepY);
            var estTotal = Math.max(1, Math.round(cols * rows));

            txtCount.text = 'Pontos estimados: ~' + estTotal;

            if (estTotal <= 3500) {
                txtDensity.text = 'Densidade: Leve e Rápida 🟢';
            } else if (estTotal <= CFG.warnThreshold) {
                txtDensity.text = 'Densidade: Moderada 🟡';
            } else if (estTotal <= CFG.maxSafeShapes) {
                txtDensity.text = 'Atenção: Alta densidade 🟠';
            } else {
                txtDensity.text = 'Cuidado: Extremamente denso 🔴';
            }
        }

        // ==========================================
        // RENDERIZADOR DO CANVAS DE PREVIEW (2D)
        // ==========================================
        pvwCanvas.onDraw = function () {
            try {
                var g = this.graphics;
                if (!g) return;
                var cw = canvasSize[0];
                var ch = canvasSize[1];

                var solidBrushType = (g.BrushType && g.BrushType.SOLID_COLOR) ? g.BrushType.SOLID_COLOR : 1;
                var solidPenType = (g.PenType && g.PenType.SOLID_COLOR) ? g.PenType.SOLID_COLOR : 1;

                // Fundo do canvas (neutro moderno)
                var bgBrush = g.newBrush(solidBrushType, [0.18, 0.18, 0.20, 1]);
                g.newPath();
                g.rectPath(0, 0, cw, ch);
                g.fillPath(bgBrush);

                // Borda do canvas
                var borderPen = g.newPen(solidPenType, [0.35, 0.35, 0.38, 1], 1);
                g.newPath();
                g.rectPath(0, 0, cw, ch);
                g.strokePath(borderPen);

                // Cor de desenho dos pontos
                var dotColor = [0.95, 0.95, 0.95, 1]; // padrao claro para contraste
                if (opts.colorMode === 'custom') {
                    var rgb = hexToRGBNorm(opts.customHex);
                    dotColor = [rgb[0], rgb[1], rgb[2], 1];
                } else if (opts.colorMode === 'black') {
                    dotColor = [0.08, 0.08, 0.08, 1];
                    // Se fundo for escuro e cor for preta, clareia o fundo do canvas para ver os pontos pretos!
                    var bgWhite = g.newBrush(solidBrushType, [0.92, 0.92, 0.94, 1]);
                    g.newPath();
                    g.rectPath(0, 0, cw, ch);
                    g.fillPath(bgWhite);
                }

                var dotBrush = g.newBrush(solidBrushType, dotColor);
                var dotPen = g.newPen(solidPenType, dotColor, Math.max(1, opts.minSize * 0.8));

            // Simula grade no canvas com escala proporcional
            var pvwStep = Math.max(7, opts.spacing * 1.5);
            var pvwRowStep = (opts.grid === 'hex') ? (pvwStep * 0.8660254) : pvwStep;
            var rad = opts.angle * Math.PI / 180;
            var cosA = Math.cos(rad);
            var sinA = Math.sin(rad);
            var center = [cw / 2, ch / 2];

            var rowIdx = 0;
            for (var py = -ch * 0.7; py <= ch * 0.7; py += pvwRowStep) {
                var rowOffset = (opts.grid === 'hex' && (rowIdx % 2 !== 0)) ? (pvwStep / 2) : 0;

                for (var px = -cw * 0.7 + rowOffset; px <= cw * 0.7; px += pvwStep) {
                    // Posicao rotacionada
                    var rx = center[0] + (px * cosA - py * sinA);
                    var ry = center[1] + (px * sinA + py * cosA);

                    if (rx < 6 || rx > cw - 6 || ry < 6 || ry > ch - 6) continue;

                    // Gradiente simulado da diagonal superior-esquerda para inferior-direita
                    var gradT = (rx + ry) / (cw + ch);
                    if (gradT < 0) gradT = 0;
                    if (gradT > 1) gradT = 1;

                    var lum = opts.invert ? gradT : (1 - gradT);
                    var pvwSize = (opts.minSize + (opts.maxSize - opts.minSize) * lum) * 1.4;
                    if (pvwSize < 0.8) continue;

                    drawPreviewShape(g, rx, ry, pvwSize, opts.shape, rad, dotBrush, dotPen);
                }
                rowIdx++;
            }
        } catch (eDraw) {}
    };

        function drawPreviewShape(g, cx, cy, size, shape, angleRad, brush, pen) {
            var s = size;
            var half = s / 2;

            if (shape === 'dot') {
                // Poligono regular de 8 lados (renderiza perfeitamente como circulo)
                var numSides = 8;
                var pts = [];
                for (var k = 0; k < numSides; k++) {
                    var a = (k * 2 * Math.PI) / numSides;
                    pts.push([cx + half * Math.cos(a), cy + half * Math.sin(a)]);
                }
                drawPolygon(g, pts, brush);
            } else if (shape === 'square' || shape === 'diamond') {
                var extraAng = (shape === 'diamond') ? (Math.PI / 4) : 0;
                var totalAng = angleRad + extraAng;
                var cosT = Math.cos(totalAng);
                var sinT = Math.sin(totalAng);
                var p1 = [cx + (-half * cosT - -half * sinT), cy + (-half * sinT + -half * cosT)];
                var p2 = [cx + ( half * cosT - -half * sinT), cy + ( half * sinT + -half * cosT)];
                var p3 = [cx + ( half * cosT -  half * sinT), cy + ( half * sinT +  half * cosT)];
                var p4 = [cx + (-half * cosT -  half * sinT), cy + (-half * sinT +  half * cosT)];
                drawPolygon(g, [p1, p2, p3, p4], brush);
            } else if (shape === 'line') {
                var lw = s * 1.3;
                var lh = Math.max(1, s * 0.28);
                var hlw = lw / 2, hlh = lh / 2;
                var cA = Math.cos(angleRad), sA = Math.sin(angleRad);
                var l1 = [cx + (-hlw * cA - -hlh * sA), cy + (-hlw * sA + -hlh * cA)];
                var l2 = [cx + ( hlw * cA - -hlh * sA), cy + ( hlw * sA + -hlh * cA)];
                var l3 = [cx + ( hlw * cA -  hlh * sA), cy + ( hlw * sA +  hlh * cA)];
                var l4 = [cx + (-hlw * cA -  hlh * sA), cy + (-hlw * sA +  hlh * cA)];
                drawPolygon(g, [l1, l2, l3, l4], brush);
            } else if (shape === 'cross') {
                var cw = s;
                var ch = Math.max(1, s * 0.25);
                var hcw = cw / 2, hch = ch / 2;
                var cA2 = Math.cos(angleRad), sA2 = Math.sin(angleRad);
                var b1 = [cx + (-hcw * cA2 - -hch * sA2), cy + (-hcw * sA2 + -hch * cA2)];
                var b2 = [cx + ( hcw * cA2 - -hch * sA2), cy + ( hcw * sA2 + -hch * cA2)];
                var b3 = [cx + ( hcw * cA2 -  hch * sA2), cy + ( hcw * sA2 +  hch * cA2)];
                var b4 = [cx + (-hcw * cA2 -  hch * sA2), cy + (-hcw * sA2 +  hch * cA2)];
                drawPolygon(g, [b1, b2, b3, b4], brush);

                var v1 = [cx + (-hch * cA2 - -hcw * sA2), cy + (-hch * sA2 + -hcw * cA2)];
                var v2 = [cx + ( hch * cA2 - -hcw * sA2), cy + ( hch * sA2 + -hcw * cA2)];
                var v3 = [cx + ( hch * cA2 -  hcw * sA2), cy + ( hch * sA2 +  hcw * cA2)];
                var v4 = [cx + (-hch * cA2 -  hcw * sA2), cy + (-hch * sA2 +  hcw * cA2)];
                drawPolygon(g, [v1, v2, v3, v4], brush);
            } else if (shape === 'ring') {
                var numRingPts = 8;
                g.newPath();
                for (var rk = 0; rk <= numRingPts; rk++) {
                    var ra = (rk * 2 * Math.PI) / numRingPts;
                    var rx2 = cx + half * Math.cos(ra);
                    var ry2 = cy + half * Math.sin(ra);
                    if (rk === 0) g.moveTo(rx2, ry2);
                    else g.lineTo(rx2, ry2);
                }
                g.strokePath(pen);
            }
        }

        function drawPolygon(g, points, brush) {
            if (!points || points.length < 3) return;
            g.newPath();
            g.moveTo(points[0][0], points[0][1]);
            for (var i = 1; i < points.length; i++) {
                g.lineTo(points[i][0], points[i][1]);
            }
            g.closePath();
            g.fillPath(brush);
        }

        // ==========================================
        // VINCULAÇÃO DE EVENTOS DOS CONTROLES
        // ==========================================
        ddPreset.onChange = function () {
            var pIdx = ddPreset.selection.index;
            if (pIdx === 0) return; // personalizado
            var preset = PRESETS[pIdx];

            opts.shape = preset.shape;
            opts.grid = preset.grid;
            opts.spacing = preset.spacing;
            opts.minSize = preset.minSize;
            opts.maxSize = preset.maxSize;
            opts.angle = preset.angle;
            opts.invert = preset.invert;
            opts.colorMode = preset.colorMode;
            opts.compound = preset.compound;

            syncUIFromValues();
            collectCurrentOptions();
        };

        function onControlChange() {
            ddPreset.selection = 0; // volta para personalizado se alterar algo
            collectCurrentOptions();
        }

        ddShape.onChange = onControlChange;
        rbHex.onClick = rbSq.onClick = onControlChange;
        chkInv.onClick = chkCompound.onClick = chkClip.onClick = chkKeep.onClick = onControlChange;

        rbSrc.onClick = rbBlk.onClick = rbHexCol.onClick = function () {
            edHex.enabled = rbHexCol.value;
            chkCompound.enabled = !rbSrc.value;
            onControlChange();
        };

        edHex.onChanging = function () {
            collectCurrentOptions();
        };

        // Slider e Edittext sincronizados com validação
        // (limites do bind idênticos aos ranges nativos de cada slider, evitando valores fora da faixa)
        bindSliderAndEdit(sldAng, edAng, -90, 90, 0, onControlChange);
        bindSliderAndEdit(sldSp, edSp, 2, 40, 1, onControlChange);
        bindSliderAndEdit(sldMin, edMin, 0, 20, 1, onControlChange);
        bindSliderAndEdit(sldMax, edMax, 1, 40, 1, onControlChange);

        chkDocPreview.onClick = function () {
            if (chkDocPreview.value) {
                renderArtboardPreview(sourcesData, opts);
            } else {
                cleanArtboardPreview();
            }
        };

        btnHelp.onClick = function () {
            alert(
                '💡 Dicas de Uso do ' + CFG.scriptName + ':\n\n' +
                '• Grade Hexagonal vs Quadrada:\n' +
                '  A grade Hexagonal produz a clássica distribuição isométrica suave (colmeia).\n' +
                '  A grade Quadrada é ideal para estilos de Pixel Art e alinhamento rígido.\n\n' +
                '• Alta Performance (Compound Path):\n' +
                '  Ao escolher Preto ou Cor Hex personalizada, marque "Compound Path".\n' +
                '  Isso agrupa milhares de pontos em um único caminho, deixando o arquivo ultraleve.\n\n' +
                '• Densidade Segura:\n' +
                '  Para manter o Illustrator rápido, mantenha a estimativa abaixo de 8.000 pontos.'
            );
        };

        var dialogResult = null;
        btnOk.onClick = function () {
            collectCurrentOptions();
            cleanArtboardPreview(); // remove preview temporario para gerar oficial
            dialogResult = opts;
            w.close(1);
        };

        btnCancel.onClick = function () {
            cleanArtboardPreview();
            w.close(0);
        };

        w.onClose = function () {
            cleanArtboardPreview();
        };

        // Inicializacao
        syncUIFromValues();
        collectCurrentOptions();
        w.show();

        return dialogResult;
    }

    // =========================================================
    // EXECUÇÃO DO MOTOR DE HALFTONE
    // =========================================================
    function generateItemHalftone(it, targetGroup, opts) {
        if (it.type === 'gradient') {
            return generateGradientHalftone(it.source, targetGroup, opts);
        }
        if (it.fromMosaic) {
            var b = it.bounds;
            var elem = createHalftoneElement(targetGroup, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, it.source.fillColor, opts);
            return elem ? 1 : 0;
        }
        return generateSolidHalftone(it.source, targetGroup, opts);
    }

    function removeTempMosaics(mosaicGroups) {
        if (!mosaicGroups) return;
        for (var m2 = 0; m2 < mosaicGroups.length; m2++) {
            try { mosaicGroups[m2].remove(); } catch (eM2) {}
        }
    }

    function removeOriginalSources(items) {
        for (var j = items.length - 1; j >= 0; j--) {
            try { items[j].source.remove(); } catch (eRem) {}
        }
    }

    function executeHalftone(sourcesData, opts) {
        var prevUI = app.userInteractionLevel;
        app.userInteractionLevel = UserInteractionLevel.DONTDISPLAYALERTS;

        var items = sourcesData.items;
        var hostLayer = topMostLayer(items[0].source) || doc.activeLayer;

        if (hostLayer.locked || !hostLayer.visible) {
            alert('A camada de destino está bloqueada ou oculta. Desbloqueie-a e execute novamente.');
            app.userInteractionLevel = prevUI;
            return;
        }

        var mainResultGroup = hostLayer.groupItems.add();
        mainResultGroup.name = 'Halftone_Result';
        var totalShapes = 0;

        try {
            for (var i = 0; i < items.length; i++) {
                totalShapes += generateItemHalftone(items[i], mainResultGroup, opts);
                if (totalShapes > CFG.maxSafeShapes * 2) {
                    alert('Limite de segurança interrompido (' + totalShapes + ' formas geradas).');
                    break;
                }
            }

            if (totalShapes === 0) {
                mainResultGroup.remove();
                alert('Nenhum ponto foi gerado. Verifique o espaçamento e os tamanhos configurados.');
                return;
            }

            removeTempMosaics(sourcesData.mosaicGroups);

            if (opts.clipToSource && items.length > 0) {
                applyClippingMask(mainResultGroup, sourcesData);
            }
            if (opts.compound && opts.colorMode !== 'source') {
                convertToCompound(mainResultGroup);
            }
            if (!opts.keepSource) {
                removeOriginalSources(items);
            }

            app.redraw();
        } catch (err) {
            alert('Erro durante a geração do Halftone:\n' + err.message + '\n(Linha ' + err.line + ')');
        } finally {
            app.userInteractionLevel = prevUI;
        }
    }

    // =========================================================
    // GERADORES POR TIPO DE FONTE (DRY GRID ENGINE)
    // =========================================================
    function generateGridHalftone(bounds, parentGroup, opts, colorAtPointFn) {
        var bL = bounds[0], bT = bounds[1], bR = bounds[2], bB = bounds[3];
        var midX = (bL + bR) / 2;
        var midY = (bT + bB) / 2;
        var w = Math.abs(bR - bL);
        var h = Math.abs(bT - bB);
        var halfDiag = Math.sqrt(w * w + h * h) / 2;

        var stepX = Math.max(0.1, opts.spacing);
        var stepY = Math.max(0.1, (opts.grid === 'hex') ? (opts.spacing * 0.86602540378) : opts.spacing);

        var rad = opts.angle * Math.PI / 180;
        var cosA = Math.cos(rad);
        var sinA = Math.sin(rad);

        var count = 0;
        var rowIdx = 0;

        for (var ly = halfDiag; ly >= -halfDiag; ly -= stepY) {
            var rowOffset = (opts.grid === 'hex' && (rowIdx % 2 !== 0)) ? (stepX / 2) : 0;

            for (var lx = -halfDiag + rowOffset; lx <= halfDiag; lx += stepX) {
                var x = midX + (lx * cosA - ly * sinA);
                var y = midY + (lx * sinA + ly * cosA);

                if (x >= bL && x <= bR && y >= bB && y <= bT) {
                    var sampleColor = colorAtPointFn(x, y);
                    if (createHalftoneElement(parentGroup, x, y, sampleColor, opts)) {
                        count++;
                        if (count > CFG.maxSafeShapes * 2) return count;
                    }
                }
            }
            rowIdx++;
        }
        return count;
    }

    function generateGradientHalftone(path, parentGroup, opts) {
        var b = path.geometricBounds;
        var w = Math.abs(b[2] - b[0]);
        var h = Math.abs(b[1] - b[3]);
        var grad = path.fillColor;
        var stops = grad.gradient.gradientStops;
        var isLinear = (grad.gradient.type === GradientType.LINEAR);
        var gOrigin = [grad.origin[0], grad.origin[1]];
        var gAngle = grad.angle;
        var gLength = (grad.length && grad.length > 0) ? grad.length : Math.max(w, h);

        return generateGridHalftone(b, parentGroup, opts, function (x, y) {
            var t01;
            if (isLinear) {
                t01 = linearGradT(x, y, gOrigin, gAngle, gLength);
            } else {
                var dx = x - gOrigin[0];
                var dy = y - gOrigin[1];
                t01 = Math.sqrt(dx * dx + dy * dy) / gLength;
            }
            var clampedT = Math.max(0, Math.min(1, t01));
            return sampleStops(stops, clampedT);
        });
    }

    function generateSolidHalftone(path, parentGroup, opts) {
        var b = path.geometricBounds;
        var w = Math.abs(b[2] - b[0]);
        var h = Math.abs(b[1] - b[3]);
        var fillCol = path.fillColor;

        if (w <= opts.spacing * 1.5 && h <= opts.spacing * 1.5) {
            var elem = createHalftoneElement(parentGroup, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, fillCol, opts);
            return elem ? 1 : 0;
        }

        return generateGridHalftone(b, parentGroup, opts, function () {
            return fillCol;
        });
    }

    /**
     * Cria e colore o elemento individual de halftone
     */
    function createHalftoneElement(parent, cx, cy, sampleColor, opts) {
        var lum = calculateLuminance(sampleColor);
        var t = opts.invert ? lum : (1 - lum);
        var size = opts.minSize + (opts.maxSize - opts.minSize) * t;

        if (size <= 0.05) return null;

        var shape;
        var top = cy + size / 2;
        var left = cx - size / 2;

        switch (opts.shape) {
            case 'dot':
                shape = parent.pathItems.ellipse(top, left, size, size);
                break;

            case 'square':
                shape = parent.pathItems.rectangle(top, left, size, size);
                if (opts.angle !== 0) safeRotate(shape, opts.angle);
                break;

            case 'diamond':
                shape = parent.pathItems.rectangle(top, left, size, size);
                safeRotate(shape, opts.angle + 45);
                break;

            case 'line':
                var lineW = size;
                var lineH = Math.max(0.15, size * 0.25);
                shape = parent.pathItems.rectangle(cy + lineH / 2, cx - lineW / 2, lineW, lineH);
                if (opts.angle !== 0) safeRotate(shape, opts.angle);
                break;

            case 'cross':
                var cw = size;
                var ch = Math.max(0.15, size * 0.25);
                var grpCross = parent.groupItems.add();
                grpCross.pathItems.rectangle(cy + ch / 2, cx - cw / 2, cw, ch);
                grpCross.pathItems.rectangle(cy + cw / 2, cx - ch / 2, ch, cw);
                if (opts.angle !== 0) safeRotate(grpCross, opts.angle);
                shape = grpCross;
                break;

            case 'ring':
                // Circulo com contorno para efeito anel
                shape = parent.pathItems.ellipse(top, left, size, size);
                shape.filled = false;
                shape.stroked = true;
                shape.strokeWidth = Math.max(0.3, size * 0.22);
                applyStrokeColor(shape, sampleColor, opts);
                return shape;

            default:
                shape = parent.pathItems.ellipse(top, left, size, size);
                break;
        }

        applyFillColor(shape, sampleColor, opts);
        return shape;
    }

    // =========================================================
    // CORES, MÁSCARAS E OTIMIZAÇÕES
    // =========================================================
    function resolveOutputColor(sourceColor, opts) {
        if (opts.colorMode === 'black') return makeBlackColor();
        if (opts.colorMode === 'custom') return makeColorFromHex(opts.customHex);
        return cloneColorSafe(sourceColor);
    }

    function applyFillColor(item, sourceColor, opts) {
        applyFillRecursive(item, resolveOutputColor(sourceColor, opts));
    }

    function applyStrokeColor(item, sourceColor, opts) {
        try {
            item.stroked = true;
            item.strokeColor = resolveOutputColor(sourceColor, opts);
        } catch (e) {}
    }

    function applyFillRecursive(item, color) {
        if (item.typename === 'GroupItem') {
            for (var i = 0; i < item.pageItems.length; i++) {
                applyFillRecursive(item.pageItems[i], color);
            }
            return;
        }
        try {
            item.filled = true;
            item.fillColor = color;
            item.stroked = false;
        } catch (e) {}
    }

    function applyClippingMask(resultGroup, sourcesData) {
        var items = sourcesData.items;
        var bounds = sourcesData.bounds;

        // Se for um unico objeto vetorial (ex: forma fechada, estrela, circulo com gradiente ou solido):
        if (items.length === 1 && !sourcesData.summary.hasRaster) {
            var src = items[0].source;
            if (src && (src.typename === 'PathItem' || src.typename === 'CompoundPathItem')) {
                try {
                    var mask = src.duplicate(resultGroup, ElementPlacement.PLACEATBEGINNING);
                    prepareMaskItem(mask);
                    mask.zOrder(ZOrderMethod.BRINGTOFRONT);
                    resultGroup.clipped = true;
                    return;
                } catch (e1) {}
            }
        }

        // Se for imagem ou multiplos itens, recorta no retangulo delimitador geral
        try {
            var w = Math.abs(bounds[2] - bounds[0]);
            var h = Math.abs(bounds[1] - bounds[3]);
            if (w > 0 && h > 0) {
                var rectMask = resultGroup.pathItems.rectangle(bounds[1], bounds[0], w, h);
                rectMask.clipping = true;
                rectMask.filled = false;
                rectMask.stroked = false;
                rectMask.zOrder(ZOrderMethod.BRINGTOFRONT);
                resultGroup.clipped = true;
            }
        } catch (e2) {}
    }

    function prepareMaskItem(mask) {
        try {
            if (mask.typename === 'CompoundPathItem') {
                for (var c = 0; c < mask.pathItems.length; c++) {
                    mask.pathItems[c].clipping = true;
                    mask.pathItems[c].filled = false;
                    mask.pathItems[c].stroked = false;
                }
            } else {
                mask.clipping = true;
                mask.filled = false;
                mask.stroked = false;
            }
        } catch (e) {}
    }

    function convertToCompound(group) {
        try {
            var pathsToCombine = [];
            collectLeafPaths(group, pathsToCombine);

            if (pathsToCombine.length <= 1) return;

            var cp = group.parent.compoundPathItems.add();
            cp.name = 'Halftone_Compound';

            for (var i = pathsToCombine.length - 1; i >= 0; i--) {
                try {
                    pathsToCombine[i].moveToBeginning(cp);
                } catch (eMove) {}
            }
            group.remove();
        } catch (eCompound) {}
    }

    function collectLeafPaths(item, list) {
        if (item.typename === 'PathItem') {
            list.push(item);
        } else if (item.typename === 'GroupItem') {
            for (var i = item.pageItems.length - 1; i >= 0; i--) {
                collectLeafPaths(item.pageItems[i], list);
            }
        }
    }

    // =========================================================
    // PRÉ-VISUALIZAÇÃO AO VIVO NA PRANCHETA (LIVE PREVIEW)
    // =========================================================
    var PREVIEW_GROUP_NAME = '__HT_PREVIEW_TEMP__';

    function cleanArtboardPreview() {
        try {
            for (var i = doc.pageItems.length - 1; i >= 0; i--) {
                var it = doc.pageItems[i];
                if (it.name === PREVIEW_GROUP_NAME) {
                    it.remove();
                }
            }
        } catch (e) {}
    }

    function renderArtboardPreview(sourcesData, opts) {
        cleanArtboardPreview();

        var hostLayer = doc.activeLayer;
        if (hostLayer.locked || !hostLayer.visible) return;

        var pvwGroup = hostLayer.groupItems.add();
        pvwGroup.name = PREVIEW_GROUP_NAME;

        var items = sourcesData.items;
        var limit = 1200; // previne travamento da interface durante arrasto de slider
        var count = 0;

        for (var i = 0; i < items.length && count <= limit; i++) {
            count += generateItemHalftone(items[i], pvwGroup, opts);
        }

        app.redraw();
    }

    // =========================================================
    // CÁLCULOS MATEMÁTICOS DE COR E GRADIENTES
    // =========================================================
    function linearGradT(x, y, origin, angleDeg, length) {
        var rad = angleDeg * Math.PI / 180;
        var dx = x - origin[0];
        var dy = y - origin[1];
        return (dx * Math.cos(rad) + dy * Math.sin(rad)) / length;
    }

    function sampleStops(stops, t) {
        var tp = t * 100;
        var a = stops[0], b = stops[stops.length - 1];
        for (var i = 0; i < stops.length - 1; i++) {
            if (tp >= stops[i].rampPoint && tp <= stops[i + 1].rampPoint) {
                a = stops[i];
                b = stops[i + 1];
                break;
            }
        }
        var span = b.rampPoint - a.rampPoint;
        var local = span > 0 ? ((tp - a.rampPoint) / span) : 0;
        return mixColors(a.color, b.color, local);
    }

    function mixColors(c1, c2, t) {
        if (c1.typename === 'RGBColor' && c2.typename === 'RGBColor') {
            var r = new RGBColor();
            r.red   = c1.red   + (c2.red   - c1.red)   * t;
            r.green = c1.green + (c2.green - c1.green) * t;
            r.blue  = c1.blue  + (c2.blue  - c1.blue)  * t;
            return r;
        }
        if (c1.typename === 'CMYKColor' && c2.typename === 'CMYKColor') {
            var k = new CMYKColor();
            k.cyan    = c1.cyan    + (c2.cyan    - c1.cyan)    * t;
            k.magenta = c1.magenta + (c2.magenta - c1.magenta) * t;
            k.yellow  = c1.yellow  + (c2.yellow  - c1.yellow)  * t;
            k.black   = c1.black   + (c2.black   - c1.black)   * t;
            return k;
        }
        if (c1.typename === 'GrayColor' && c2.typename === 'GrayColor') {
            var g = new GrayColor();
            g.gray = c1.gray + (c2.gray - c1.gray) * t;
            return g;
        }
        return t < 0.5 ? cloneColorSafe(c1) : cloneColorSafe(c2);
    }

    function calculateLuminance(c) {
        if (!c) return 1;
        try {
            switch (c.typename) {
                case 'RGBColor':
                    return (0.299 * c.red + 0.587 * c.green + 0.114 * c.blue) / 255;
                case 'CMYKColor':
                    var kk = c.black / 100;
                    var rr = (1 - c.cyan / 100)    * (1 - kk);
                    var gg = (1 - c.magenta / 100) * (1 - kk);
                    var bb = (1 - c.yellow / 100)  * (1 - kk);
                    return 0.299 * rr + 0.587 * gg + 0.114 * bb;
                case 'GrayColor':
                    return 1 - c.gray / 100;
                case 'SpotColor':
                    var tintFactor = (c.tint !== undefined ? c.tint : 100) / 100;
                    var baseLum = (c.spot && c.spot.color) ? calculateLuminance(c.spot.color) : 0;
                    return 1 - (1 - baseLum) * tintFactor;
                default:
                    return 0.5;
            }
        } catch (e) {
            return 0.5;
        }
    }

    function cloneColorSafe(c) {
        if (!c) return makeBlackColor();
        try {
            switch (c.typename) {
                case 'RGBColor':
                    var r = new RGBColor(); r.red = c.red; r.green = c.green; r.blue = c.blue; return r;
                case 'CMYKColor':
                    var k = new CMYKColor(); k.cyan = c.cyan; k.magenta = c.magenta; k.yellow = c.yellow; k.black = c.black; return k;
                case 'GrayColor':
                    var g = new GrayColor(); g.gray = c.gray; return g;
                case 'SpotColor':
                    var s = new SpotColor(); s.spot = c.spot; s.tint = c.tint; return s;
                default:
                    return makeBlackColor();
            }
        } catch (e) {
            return makeBlackColor();
        }
    }

    function makeBlackColor() {
        if (doc.documentColorSpace === DocumentColorSpace.CMYK) {
            var k = new CMYKColor(); k.cyan = 0; k.magenta = 0; k.yellow = 0; k.black = 100;
            return k;
        }
        var r = new RGBColor(); r.red = 0; r.green = 0; r.blue = 0;
        return r;
    }

    function makeColorFromHex(hex) {
        var clean = cleanHex(hex);
        if (clean.length !== 6) return makeBlackColor();

        var R = parseInt(clean.substring(0, 2), 16);
        var G = parseInt(clean.substring(2, 4), 16);
        var B = parseInt(clean.substring(4, 6), 16);

        if (doc.documentColorSpace === DocumentColorSpace.CMYK) {
            var rN = R / 255, gN = G / 255, bN = B / 255;
            var k = 1 - Math.max(rN, gN, bN);
            var c = k < 1 ? ((1 - rN - k) / (1 - k)) : 0;
            var m = k < 1 ? ((1 - gN - k) / (1 - k)) : 0;
            var y = k < 1 ? ((1 - bN - k) / (1 - k)) : 0;
            var col = new CMYKColor();
            col.cyan = c * 100; col.magenta = m * 100; col.yellow = y * 100; col.black = k * 100;
            return col;
        }

        var rgb = new RGBColor(); rgb.red = R; rgb.green = G; rgb.blue = B;
        return rgb;
    }

    function hexToRGBNorm(hex) {
        var clean = cleanHex(hex);
        if (clean.length !== 6) return [0, 0, 0];
        return [
            parseInt(clean.substring(0, 2), 16) / 255,
            parseInt(clean.substring(2, 4), 16) / 255,
            parseInt(clean.substring(4, 6), 16) / 255
        ];
    }

    function cleanHex(str) {
        var clean = String(str || '').replace(/[^0-9a-f]/gi, '');
        if (clean.length === 3) {
            clean = clean.charAt(0) + clean.charAt(0) +
                    clean.charAt(1) + clean.charAt(1) +
                    clean.charAt(2) + clean.charAt(2);
        }
        return clean;
    }

    // =========================================================
    // UTILITÁRIOS E SINCRONIZAÇÃO DE INTERFACE
    // =========================================================
    function bindSliderAndEdit(slider, edit, minVal, maxVal, decimals, onChangeFn) {
        slider.onChanging = function () {
            var val = (decimals > 0) ? parseFloat(slider.value.toFixed(decimals)) : Math.round(slider.value);
            edit.text = String(val);
            if (onChangeFn) onChangeFn();
        };

        edit.onChange = function () {
            var val = parseFloat(String(edit.text || '').replace(/,/g, '.'));
            if (isNaN(val)) val = minVal;
            if (val < minVal) val = minVal;
            if (val > maxVal) val = maxVal;
            slider.value = val;
            edit.text = String((decimals > 0) ? val.toFixed(decimals) : Math.round(val));
            if (onChangeFn) onChangeFn();
        };
    }

    function safeRotate(item, deg) {
        try {
            if (Math.abs(deg) > 0.01) {
                item.rotate(deg, true, true, true, true, Transformation.CENTER);
            }
        } catch (e) {}
    }

    function topMostLayer(item) {
        var p = item;
        while (p && p.typename !== 'Layer') {
            p = p.parent;
        }
        return p;
    }

    function shapeToIdx(key) {
        switch (key) {
            case 'square':  return 1;
            case 'line':    return 2;
            case 'cross':   return 3;
            case 'diamond': return 4;
            case 'ring':    return 5;
            default:        return 0; // dot
        }
    }

    function cloneDefaults(obj) {
        var out = {};
        for (var k in obj) {
            if (obj.hasOwnProperty(k)) out[k] = obj[k];
        }
        return out;
    }

})();
