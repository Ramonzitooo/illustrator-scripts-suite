/**
 * Nuvem-de-Palavras.jsx — Gerador Paramétrico de Nuvem de Palavras Vetorial
 * @description Gera nuvens de palavras tipográficas e vetorizadas na prancheta ativa do Illustrator,
 *              com Live Preview em tempo real, suporte a Logo Central com zona de exclusão protegida,
 *              leitura de fontes do documento, empacotamento em Espiral de Arquimedes, colisão AABB,
 *              escala logarítmica/linear, conversão em curvas e botão de re-seed estocástico.
 * @author Ramon Cavalcanti & Antigravity Suite
 * @version 2.0.2 (Master Edition)
 * @target illustrator
 * @compatibility CS6 - CC 2026, Win/Mac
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

    if (!Array.prototype.indexOf) {
        Array.prototype.indexOf = function (searchElement, fromIndex) {
            var k = fromIndex || 0;
            if (k < 0) k = Math.max(0, this.length + k);
            for (; k < this.length; k++) {
                if (k in this && this[k] === searchElement) return k;
            }
            return -1;
        };
    }

    // =========================================================
    // CONFIGURAÇÃO & DICIONÁRIO DE CONSTANTES
    // =========================================================
    var CFG = {
        scriptName: 'Nuvem de Palavras Pro',
        version: '2.0.2',
        edition: 'Master Edition',
        aiVers: parseFloat(app.version),
        isMac: /mac/i.test($.os),
        layerName: 'Nuvem de Palavras',
        tempLayerName: '__Nuvem_Preview_Temp__',
        groupName: 'Grupo Nuvem de Palavras',
        maxAttemptsPerWord: 400,
        spiralStep: 2.2,         // Passo radial por radiano
        spiralDeltaAngle: 0.32,  // Incremento angular da espiral (em radianos)
        defaults: {
            minCharLength: 3,
            topWordsCount: 40,
            minFontSize: 14,
            maxFontSize: 72,
            scaleType: 'log',     // 'log' ou 'linear'
            enableRotation: true,
            padding: 4,
            logoPadding: 16,
            keepInsideArtboard: true,
            filterStopWords: true,
            paletteName: 'Editorial Bold',
            applyOpacityDepth: true,
            createOutlines: false,
            livePreview: true
        },
        paletas: {
            'Editorial Bold': [
                [24, 24, 27],     // Grafite profundo
                [220, 38, 38],    // Vermelho editorial
                [39, 39, 42],     // Cinza escuro
                [113, 113, 122],  // Ardósia médio
                [185, 28, 28]     // Carmim
            ],
            'Vibrante Moderno': [
                [37, 99, 235],    // Azul Klein
                [249, 115, 22],   // Laranja elétrico
                [16, 185, 129],   // Verde esmeralda
                [234, 179, 8],    // Mostarda solar
                [147, 51, 234],   // Roxo púrpura
                [15, 23, 42]      // Azul escuro
            ],
            'Gradiente Frio': [
                [15, 23, 42],     // Azul noite
                [30, 58, 138],    // Azul marinho
                [37, 99, 235],    // Azul cobalto
                [14, 165, 233],   // Ciano vívido
                [20, 184, 166]    // Turquesa
            ],
            'Monocromático Escuro': [
                [24, 24, 27],     // Quase preto
                [63, 63, 70],     // Grafite
                [113, 113, 122],  // Cinza médio
                [161, 161, 170]   // Cinza suave
            ],
            'Preto Puro Técnico (K:100)': [
                [0, 0, 0]         // Preto absoluto
            ]
        },
        stopWords: [
            'A', 'À', 'ADEUS', 'AGORA', 'AI', 'AÍ', 'AINDA', 'ALEM', 'ALÉM', 'ALGO', 'ALGUEM', 'ALGUÉM', 'ALI',
            'ANO', 'ANOS', 'ANTES', 'AO', 'AOS', 'APENAS', 'APOIO', 'APOS', 'APÓS', 'AQUELE', 'AQUELA', 'AQUELES',
            'AQUELAS', 'AQUILO', 'AS', 'ÀS', 'ASSIM', 'ATE', 'ATÉ', 'ATRAVES', 'ATRAVÉS', 'BEM', 'BOA', 'BOAS',
            'BOM', 'BONS', 'CADA', 'CERTO', 'CERTA', 'COM', 'COMO', 'CONTRA', 'CONTUDO', 'CUJO', 'CUJA', 'CUJOS',
            'CUJAS', 'DA', 'DAS', 'DE', 'DELA', 'DELAS', 'DELE', 'DELES', 'DEPOIS', 'DENTRO', 'DESSA', 'DESSAS',
            'DESSE', 'DESSES', 'DESTA', 'DESTAS', 'DESTE', 'DESTES', 'DEVE', 'DEVEM', 'DEVENDO', 'DEVERIA', 'DIA',
            'DIAS', 'DISSO', 'DISSTO', 'DIZ', 'DIZER', 'DO', 'DOS', 'E', 'É', 'ELA', 'ELAS', 'ELE', 'ELES', 'EM',
            'ENQUANTO', 'ENTAO', 'ENTÃO', 'ENTRE', 'ERA', 'ERAM', 'ESSA', 'ESSAS', 'ESSE', 'ESSES', 'ESTA', 'ESTÁ',
            'ESTAS', 'ESTÃO', 'ESTAO', 'ESTAR', 'ESTAVA', 'ESTAVAM', 'ESTE', 'ESTES', 'ESTIVE', 'ESTIVERAM', 'ESTOU',
            'EU', 'EXEMPLO', 'FAZ', 'FAZER', 'FAZEM', 'FAZENDO', 'FEZ', 'FIM', 'FOI', 'FOMOS', 'FOR', 'FORAM',
            'FOSSE', 'FOSSEM', 'GRANDE', 'GRANDES', 'HAVIA', 'HAVIAM', 'HAVER', 'HOJE', 'HORA', 'HORAS', 'IA',
            'IAM', 'INDO', 'ISSO', 'ISTO', 'JA', 'JÁ', 'JAMAIS', 'JUNTO', 'LÁ', 'LA', 'LHE', 'LHES',
            'LOGO', 'MAIOR', 'MAIORIA', 'MAIS', 'MAS', 'ME', 'MEDIDA', 'MEIO', 'MENOR', 'MENOS', 'MESMO', 'MESMA',
            'MESMOS', 'MESMAS', 'MEU', 'MEUS', 'MINHA', 'MINHAS', 'MOMENTO', 'MUITO', 'MUITA', 'MUITOS', 'MUITAS',
            'NA', 'NADA', 'NAO', 'NÃO', 'NAS', 'NEM', 'NENHUM', 'NENHUMA', 'NO', 'NOITE', 'NOME', 'NOS', 'NÓS',
            'NOSSO', 'NOSSA', 'NOSSOS', 'NOSSAS', 'NOVA', 'NOVAS', 'NOVO', 'NOVOS', 'NUM', 'NUMA', 'NUNCA', 'O',
            'OBRIGADO', 'OITAVO', 'ONDE', 'ONTEM', 'OPCAO', 'OPÇÃO', 'OS', 'OU', 'OUTRA', 'OUTRAS', 'OUTRO', 'OUTROS',
            'PARA', 'PELA', 'PELAS', 'PELO', 'PELOS', 'PERANTE', 'PERTO', 'PODE', 'PODEM', 'PODENDO', 'PODER',
            'PODERIA', 'PONTO', 'PONTOS', 'POR', 'PORQUE', 'PORQUÊ', 'PORTANTO', 'POSSIVEL', 'POSSÍVEL', 'POUCO',
            'POUCA', 'POUCOS', 'POUCAS', 'PRIMEIRO', 'PRIMEIRA', 'PROPRIO', 'PRÓPRIO', 'PROPRIA', 'PRÓPRIA', 'QUAIS',
            'QUAL', 'QUALQUER', 'QUANDO', 'QUANTO', 'QUANTA', 'QUANTOS', 'QUANTAS', 'QUASE', 'QUATRO', 'QUE', 'QUEM',
            'QUER', 'QUIZ', 'SABE', 'SABER', 'SAO', 'SÃO', 'SE', 'SEGUNDO', 'SEI', 'SEJA', 'SEJAM', 'SEM', 'SEMPRE',
            'SENDO', 'SER', 'SERA', 'SERÁ', 'SERAO', 'SERÃO', 'SERIA', 'SERIAM', 'SETE', 'SEU', 'SEUS', 'SI', 'SIDO',
            'SIM', 'SO', 'SÓ', 'SOB', 'SOBRE', 'SOBRANDO', 'SOMOS', 'SOU', 'SUA', 'SUAS', 'TAL', 'TALVEZ', 'TAMBEM',
            'TAMBÉM', 'TANTO', 'TANTA', 'TANTOS', 'TANTAS', 'TEM', 'TÊM', 'TEMOS', 'TENHO', 'TER', 'TERA', 'TERÁ',
            'TERAO', 'TERÃO', 'TERIA', 'TERIAM', 'TEVE', 'TINHA', 'TINHAM', 'TIPO', 'TODA', 'TODAS', 'TODO', 'TODOS',
            'TRES', 'TRÊS', 'TUDO', 'ULTIMO', 'ÚLTIMO', 'UM', 'UMA', 'UMAS', 'UNS', 'USO', 'VAI', 'VAO', 'VÃO',
            'VARIOS', 'VÁRIOS', 'VARIAS', 'VÁRIAS', 'VEZ', 'VEZES', 'VINDO', 'VINTE', 'VOCE', 'VOCÊ', 'VOCES',
            'VOCÊS', 'VOS', 'VÓS', 'VOSSO', 'VOSSA', 'VOSSOS', 'VOSSAS'
        ],
        sampleText: (
            'O design gráfico contemporâneo é uma disciplina estruturada em tipografia, harmonia, proporção ' +
            'e comunicação visual de alta precisão. A criação de layouts arrojados exige domínio de grid, escala, ' +
            'ritmo, contraste, composição e hierarquia estética. Designers inovadores exploram vetores paramétricos, ' +
            'paletas de cores dinâmicas, identidades visuais memoráveis e arquitetura da informação limpa. ' +
            'A tipografia editorial define a personalidade da marca através de fontes geométricas, serifadas e ' +
            'grotescas refinadas. O design visual transforma dados complexos em beleza, usabilidade e narrativa cativante. ' +
            'Arte, tecnologia, software, criatividade, vetor, estética, experiência, equilíbrio e inspiração ' +
            'convergem na construção de produtos memoráveis.'
        )
    };

    // =========================================================
    // FLUXO PRINCIPAL BLINDADO (TOP-LEVEL ECC TRY-CATCH)
    // =========================================================
    try {
        if (!/illustrator/i.test(app.name)) {
            alert('Este script deve ser executado exclusivamente dentro do Adobe Illustrator.');
            return;
        }
        if (app.documents.length === 0) {
            alert('Nenhum documento aberto.\nAbra ou crie um documento antes de executar o "' + CFG.scriptName + '".');
            return;
        }
        if (CFG.aiVers < 16) {
            alert('Este script requer o Adobe Illustrator CS6 ou superior.\nVersão detectada: ' + CFG.aiVers);
            return;
        }

        var doc = app.activeDocument;

        // Detecta se há objeto selecionado (Logo / Ícone Central)
        var logoInfo = detectarObjetoCentral();

        // Diálogo interativo com Live Preview
        var dialogResult = exibirInterface(logoInfo);
        if (!dialogResult) {
            // Usuário cancelou ou fechou a janela: limpa preview e restaura prancheta
            limparCamada(CFG.tempLayerName);
            app.redraw();
            return;
        }

        // Limpa preview temporário antes da geração definitiva
        limparCamada(CFG.tempLayerName);

        // Geração permanente
        executarGeracao(dialogResult, false);

    } catch (eGlobal) {
        alert('Erro ao executar o ' + CFG.scriptName + ':\n' + eGlobal.message + '\n(Linha ' + eGlobal.line + ')');
    }

    // =========================================================
    // DETECÇÃO DEFENSIVA DE LOGO / ELEMENTO CENTRAL
    // =========================================================
    function extrairBoundsValidos(item) {
        try {
            if (!item || item.typename === 'TextRange') return null;
            var gb = item.geometricBounds;
            return (gb && gb.length === 4) ? gb : null;
        } catch (e) {
            return null;
        }
    }

    function detectarObjetoCentral() {
        var emptyLogo = {
            hasLogo: false,
            bounds: null,
            width: 0,
            height: 0,
            label: 'Nenhum objeto selecionado (usando centro da prancheta)'
        };
        var sel = doc.selection;
        if (!sel || sel.length === 0) return emptyLogo;

        var minL = 9999999, maxT = -9999999, maxR = -9999999, minB = 9999999;
        var validCount = 0;

        for (var s = 0; s < sel.length; s++) {
            var gb = extrairBoundsValidos(sel[s]);
            if (gb) {
                minL = Math.min(minL, gb[0]);
                maxT = Math.max(maxT, gb[1]);
                maxR = Math.max(maxR, gb[2]);
                minB = Math.min(minB, gb[3]);
                validCount++;
            }
        }

        if (validCount === 0) return emptyLogo;

        var wPt = maxR - minL;
        var hPt = maxT - minB;
        return {
            hasLogo: true,
            bounds: [minL, maxT, maxR, minB],
            width: Math.round(wPt * 10) / 10,
            height: Math.round(hPt * 10) / 10,
            label: 'Objeto detectado (' + Math.round(wPt) + ' × ' + Math.round(hPt) + ' pt)'
        };
    }

    // =========================================================
    // INTERFACE GRÁFICA (ScriptUI Dialog) COM LIVE PREVIEW
    // =========================================================
    function exibirInterface(logo) {
        var w = new Window('dialog', CFG.scriptName + ' v' + CFG.version + ' — ' + CFG.edition);
        w.orientation = 'column';
        w.alignChildren = ['fill', 'top'];
        w.spacing = 8;
        w.margins = 12;

        var randomSeedOffset = Math.random() * 1000;

        // --- PAINEL 1: ENTRADA DE TEXTO ---
        var pnlText = w.add('panel', undefined, '1. Entrada de Texto');
        pnlText.orientation = 'column';
        pnlText.alignChildren = ['fill', 'top'];
        pnlText.margins = [10, 12, 10, 8];
        pnlText.spacing = 6;

        var edtRawText = pnlText.add('edittext', undefined, CFG.sampleText, {
            multiline: true,
            wantReturn: true,
            scrollable: true
        });
        edtRawText.preferredSize.height = 80;

        var grpTextActions = pnlText.add('group');
        grpTextActions.orientation = 'row';
        grpTextActions.alignChildren = ['left', 'center'];
        grpTextActions.spacing = 8;

        var btnImport = grpTextActions.add('button', undefined, '📁 Importar Arquivo .txt');
        btnImport.preferredSize.height = 24;

        var btnLimpar = grpTextActions.add('button', undefined, 'Limpar Texto');
        btnLimpar.preferredSize.height = 24;

        var btnExemplo = grpTextActions.add('button', undefined, 'Restaurar Exemplo');
        btnExemplo.preferredSize.height = 24;

        var lblCharCount = grpTextActions.add('statictext', undefined, '');
        lblCharCount.alignment = ['fill', 'center'];

        // --- PAINEL 2: FILTROS & CONTEÚDO ---
        var pnlFilters = w.add('panel', undefined, '2. Filtros & Conteúdo');
        pnlFilters.orientation = 'column';
        pnlFilters.alignChildren = ['fill', 'center'];
        pnlFilters.margins = [10, 10, 10, 8];
        pnlFilters.spacing = 6;

        var grpFilterRow1 = pnlFilters.add('group');
        grpFilterRow1.orientation = 'row';
        grpFilterRow1.alignChildren = ['left', 'center'];
        grpFilterRow1.spacing = 14;

        var chkStopWords = grpFilterRow1.add('checkbox', undefined, 'Ignorar Stop Words em Português');
        chkStopWords.value = CFG.defaults.filterStopWords;

        grpFilterRow1.add('statictext', undefined, 'Min. Caracteres:');
        var edtMinLen = grpFilterRow1.add('edittext', undefined, String(CFG.defaults.minCharLength));
        edtMinLen.characters = 3;

        grpFilterRow1.add('statictext', undefined, 'Top N Palavras:');
        var edtTopN = grpFilterRow1.add('edittext', undefined, String(CFG.defaults.topWordsCount));
        edtTopN.characters = 4;

        var grpCustomStop = pnlFilters.add('group');
        grpCustomStop.orientation = 'row';
        grpCustomStop.alignChildren = ['left', 'center'];
        grpCustomStop.spacing = 6;
        grpCustomStop.add('statictext', undefined, 'Excluir extras (separadas por vírgula):');
        var edtCustomStop = grpCustomStop.add('edittext', undefined, '');
        edtCustomStop.preferredSize.width = 300;

        // --- PAINEL 3: TIPOGRAFIA & ESCALA ---
        var pnlTypo = w.add('panel', undefined, '3. Tipografia & Escala Visual');
        pnlTypo.orientation = 'column';
        pnlTypo.alignChildren = ['fill', 'center'];
        pnlTypo.margins = [10, 10, 10, 8];
        pnlTypo.spacing = 6;

        var grpFontRow = pnlTypo.add('group');
        grpFontRow.orientation = 'row';
        grpFontRow.alignChildren = ['left', 'center'];
        grpFontRow.spacing = 8;
        grpFontRow.add('statictext', undefined, 'Família Tipográfica:');

        var ddFonts = grpFontRow.add('dropdownlist', undefined, []);
        ddFonts.preferredSize.width = 350;

        var fontList = carregarFontesDisponiveis();
        for (var f = 0; f < fontList.items.length; f++) {
            ddFonts.add('item', fontList.items[f].displayName);
        }
        ddFonts.selection = fontList.defaultIndex >= 0 ? fontList.defaultIndex : 0;

        var grpSizes = pnlTypo.add('group');
        grpSizes.orientation = 'row';
        grpSizes.alignChildren = ['left', 'center'];
        grpSizes.spacing = 14;

        grpSizes.add('statictext', undefined, 'Tamanho Mínimo:');
        var edtMinSize = grpSizes.add('edittext', undefined, String(CFG.defaults.minFontSize));
        edtMinSize.characters = 4;
        grpSizes.add('statictext', undefined, 'pt');

        grpSizes.add('statictext', undefined, 'Tamanho Máximo:');
        var edtMaxSize = grpSizes.add('edittext', undefined, String(CFG.defaults.maxFontSize));
        edtMaxSize.characters = 4;
        grpSizes.add('statictext', undefined, 'pt');

        var rbLog = grpSizes.add('radiobutton', undefined, 'Logarítmica (Recomendado)');
        var rbLinear = grpSizes.add('radiobutton', undefined, 'Linear');
        rbLog.value = (CFG.defaults.scaleType === 'log');
        rbLinear.value = !rbLog.value;

        // --- PAINEL 4: MODO LOGO CENTRAL & LAYOUT ---
        var pnlLayout = w.add('panel', undefined, '4. Layout & Modo Logo Central');
        pnlLayout.orientation = 'column';
        pnlLayout.alignChildren = ['fill', 'center'];
        pnlLayout.margins = [10, 10, 10, 8];
        pnlLayout.spacing = 6;

        // Linha do Logo
        var grpLogoRow = pnlLayout.add('group');
        grpLogoRow.orientation = 'row';
        grpLogoRow.alignChildren = ['left', 'center'];
        grpLogoRow.spacing = 10;

        var chkUseLogo = grpLogoRow.add('checkbox', undefined, 'Orbitar ao redor do Logo Selecionado');
        chkUseLogo.value = logo.hasLogo;
        chkUseLogo.enabled = logo.hasLogo;

        var lblLogoInfo = grpLogoRow.add('statictext', undefined, logo.label);

        grpLogoRow.add('statictext', undefined, 'Respiro do Logo:');
        var edtLogoPad = grpLogoRow.add('edittext', undefined, String(CFG.defaults.logoPadding));
        edtLogoPad.characters = 3;
        grpLogoRow.add('statictext', undefined, 'pt');
        edtLogoPad.enabled = logo.hasLogo;

        // Linha de Orientação, Padding e Opacidade
        var grpOptRow = pnlLayout.add('group');
        grpOptRow.orientation = 'row';
        grpOptRow.alignChildren = ['left', 'center'];
        grpOptRow.spacing = 12;

        var chkRotation = grpOptRow.add('checkbox', undefined, 'Rotação 0°/90° (25% vertical)');
        chkRotation.value = CFG.defaults.enableRotation;

        grpOptRow.add('statictext', undefined, 'Respiro Palavras:');
        var edtPadding = grpOptRow.add('edittext', undefined, String(CFG.defaults.padding));
        edtPadding.characters = 3;
        grpOptRow.add('statictext', undefined, 'pt');

        var chkOpacity = grpOptRow.add('checkbox', undefined, 'Profundidade por Opacidade');
        chkOpacity.value = CFG.defaults.applyOpacityDepth;

        var chkOutlines = grpOptRow.add('checkbox', undefined, 'Converter em Curvas');
        chkOutlines.value = CFG.defaults.createOutlines;

        // Linha de Paleta
        var grpPalRow = pnlLayout.add('group');
        grpPalRow.orientation = 'row';
        grpPalRow.alignChildren = ['left', 'center'];
        grpPalRow.spacing = 10;

        grpPalRow.add('statictext', undefined, 'Paleta Cromática:');
        var ddPalette = grpPalRow.add('dropdownlist', undefined, []);
        ddPalette.preferredSize.width = 240;

        for (var pName in CFG.paletas) {
            if (CFG.paletas.hasOwnProperty(pName)) {
                ddPalette.add('item', pName);
            }
        }
        ddPalette.add('item', 'Amostras do Documento (Swatches)');
        ddPalette.selection = 0; // Editorial Bold

        var chkArtboardBound = grpPalRow.add('checkbox', undefined, 'Restringir à prancheta');
        chkArtboardBound.value = CFG.defaults.keepInsideArtboard;

        // --- BARRA INFERIOR DE AÇÕES & LIVE PREVIEW ---
        var grpActions = w.add('group');
        grpActions.orientation = 'row';
        grpActions.alignChildren = ['fill', 'center'];
        grpActions.spacing = 8;

        var chkLivePreview = grpActions.add('checkbox', undefined, 'Live Preview em tempo real');
        chkLivePreview.value = CFG.defaults.livePreview;

        var btnReSeed = grpActions.add('button', undefined, '🎲 Nova Distribuição (Re-Seed)');
        btnReSeed.preferredSize.height = 32;

        var spacer = grpActions.add('group');
        spacer.alignment = ['fill', 'fill'];

        var btnCancel = grpActions.add('button', undefined, 'Cancelar', { name: 'cancel' });
        btnCancel.preferredSize.height = 32;

        var btnOk = grpActions.add('button', undefined, '✓ Gerar Definitivo', { name: 'ok' });
        btnOk.preferredSize.height = 32;

        // =========================================================
        // LISTENERS & DISPARADORES DE PREVIEW DINÂMICO
        // =========================================================
        function parseDecimal(valStr, fallback) {
            var v = parseFloat(String(valStr || '').replace(/,/g, '.'));
            return isNaN(v) ? fallback : v;
        }

        function parseIntSafe(valStr, fallback) {
            var v = parseInt(String(valStr || '').replace(/,/g, '.'), 10);
            return (isNaN(v) || v <= 0) ? fallback : v;
        }

        function obterFonteSelecionada() {
            if (ddFonts.selection && fontList.items[ddFonts.selection.index]) {
                return fontList.items[ddFonts.selection.index].fontObj;
            }
            return null;
        }

        function obterOpcoesAtuais() {
            return {
                rawText: edtRawText.text,
                filterStopWords: chkStopWords.value,
                customStopWords: edtCustomStop.text,
                minCharLength: parseIntSafe(edtMinLen.text, 3),
                topWordsCount: parseIntSafe(edtTopN.text, 40),
                selectedFont: obterFonteSelecionada(),
                minFontSize: parseDecimal(edtMinSize.text, 14),
                maxFontSize: parseDecimal(edtMaxSize.text, 72),
                scaleType: rbLog.value ? 'log' : 'linear',
                enableRotation: chkRotation.value,
                padding: parseDecimal(edtPadding.text, 4),
                logoPadding: parseDecimal(edtLogoPad.text, 16),
                useLogo: chkUseLogo.value && logo.hasLogo,
                logoBounds: logo.bounds,
                keepInsideArtboard: chkArtboardBound.value,
                paletteName: ddPalette.selection ? ddPalette.selection.text : 'Editorial Bold',
                applyOpacityDepth: chkOpacity.value,
                createOutlines: chkOutlines.value,
                randomSeed: randomSeedOffset
            };
        }

        function atualizarContadorTexto() {
            var raw = edtRawText.text.trim();
            var charCount = raw.length;
            var wordCount = raw ? raw.split(/\s+/).length : 0;
            lblCharCount.text = charCount + ' caracteres | ~' + wordCount + ' palavras';
        }

        function dispararPreview() {
            if (!chkLivePreview.value) {
                limparCamada(CFG.tempLayerName);
                app.redraw();
                return;
            }
            try {
                limparCamada(CFG.tempLayerName);
                var opts = obterOpcoesAtuais();
                executarGeracao(opts, true);
            } catch (ePrev) {}
        }

        // Listeners de atualização
        edtRawText.onChanging = function () {
            atualizarContadorTexto();
        };

        btnImport.onClick = function () {
            var txtFile = File.openDialog(
                'Selecione um arquivo de texto para a Nuvem de Palavras',
                'Arquivos de Texto:*.txt;*.text;*.md,Todos os Arquivos:*.*'
            );
            if (txtFile && txtFile.exists) {
                try {
                    txtFile.encoding = 'UTF-8';
                    txtFile.open('r');
                    var content = txtFile.read();
                    txtFile.close();
                    if (content && content.length > 0) {
                        edtRawText.text = content;
                        atualizarContadorTexto();
                        dispararPreview();
                    } else {
                        alert('O arquivo selecionado está vazio.');
                    }
                } catch (e) {
                    alert('Erro ao carregar o arquivo:\n' + e.message);
                }
            }
        };

        btnLimpar.onClick = function () {
            edtRawText.text = '';
            atualizarContadorTexto();
            dispararPreview();
            edtRawText.active = true;
        };

        btnExemplo.onClick = function () {
            edtRawText.text = CFG.sampleText;
            atualizarContadorTexto();
            dispararPreview();
        };

        btnReSeed.onClick = function () {
            randomSeedOffset = Math.random() * 10000;
            dispararPreview();
        };

        chkLivePreview.onClick = dispararPreview;
        chkStopWords.onClick = dispararPreview;
        chkRotation.onClick = dispararPreview;
        chkOpacity.onClick = dispararPreview;
        chkArtboardBound.onClick = dispararPreview;
        chkUseLogo.onClick = function () {
            edtLogoPad.enabled = chkUseLogo.value && logo.hasLogo;
            dispararPreview();
        };
        rbLog.onClick = dispararPreview;
        rbLinear.onClick = dispararPreview;
        ddFonts.onChange = dispararPreview;
        ddPalette.onChange = dispararPreview;

        edtMinLen.onChange = dispararPreview;
        edtTopN.onChange = dispararPreview;
        edtMinSize.onChange = dispararPreview;
        edtMaxSize.onChange = dispararPreview;
        edtPadding.onChange = dispararPreview;
        edtLogoPad.onChange = dispararPreview;
        edtCustomStop.onChange = dispararPreview;

        atualizarContadorTexto();

        w.onShow = function () {
            try {
                if (chkLivePreview.value) {
                    dispararPreview();
                }
            } catch (eShow) {}
        };

        // Validação ao confirmar
        var confirmedResult = null;
        btnOk.onClick = function () {
            var rawText = edtRawText.text.trim();
            if (rawText.length === 0) {
                alert('Por favor, insira ou importe um texto para gerar a nuvem de palavras.');
                edtRawText.active = true;
                return;
            }

            var minSz = parseDecimal(edtMinSize.text, NaN);
            var maxSz = parseDecimal(edtMaxSize.text, NaN);
            if (isNaN(minSz) || isNaN(maxSz) || minSz <= 0 || maxSz <= 0 || minSz > maxSz) {
                alert('Os tamanhos de fonte devem ser válidos e o Tamanho Mínimo não pode exceder o Máximo.');
                edtMinSize.active = true;
                return;
            }

            confirmedResult = obterOpcoesAtuais();
            w.close(1);
        };

        btnCancel.onClick = function () {
            limparCamada(CFG.tempLayerName);
            app.redraw();
            w.close(0);
        };

        w.onClose = function () {
            if (!confirmedResult) {
                limparCamada(CFG.tempLayerName);
                app.redraw();
            }
        };

        var res = w.show();
        if (res !== 1) return null;

        return confirmedResult;
    }

    // =========================================================
    // CARREGADOR DE FONTES (DOCUMENTO + SISTEMA)
    // =========================================================
    function formatarNomeFonte(f, sufixo, prefixo) {
        var fam = f.family || f.name;
        var st = f.style ? ' (' + f.style + ')' : '';
        return (prefixo || '') + fam + st + (sufixo || '');
    }

    function coletarFontesDoDocumento(items, seenFontNames) {
        try {
            var docFrames = doc.textFrames;
            var limit = Math.min(docFrames.length, 60);
            for (var df = 0; df < limit; df++) {
                try {
                    var tfFont = docFrames[df].textRange.characterAttributes.textFont;
                    if (tfFont && !seenFontNames[tfFont.name]) {
                        seenFontNames[tfFont.name] = true;
                        items.push({
                            displayName: formatarNomeFonte(tfFont, ' [Do Documento]', '★ '),
                            fontObj: tfFont,
                            name: tfFont.name
                        });
                    }
                } catch (eDf) {}
            }
        } catch (eDocScan) {}
    }

    function coletarFontesDoSistema(items, seenFontNames) {
        var defaultIndex = 0;
        var preferredFound = false;
        try {
            var allFonts = app.textFonts;
            for (var i = 0; i < allFonts.length && items.length < 120; i++) {
                try {
                    var f = allFonts[i];
                    if (!seenFontNames[f.name]) {
                        seenFontNames[f.name] = true;
                        items.push({
                            displayName: formatarNomeFonte(f, '', ''),
                            fontObj: f,
                            name: f.name
                        });
                        // Define como padrão a primeira família editorial/UI conhecida,
                        // em qualquer posição da lista (não apenas se for a 1ª coletada)
                        if (!preferredFound && /myriad|helvetica|arial|segoe|roboto|montserrat/i.test(f.family || f.name)) {
                            defaultIndex = items.length - 1;
                            preferredFound = true;
                        }
                    }
                } catch (eF) {}
            }
        } catch (eAll) {}
        return defaultIndex;
    }

    function carregarFontesDisponiveis() {
        var items = [];
        var seenFontNames = {};
        coletarFontesDoDocumento(items, seenFontNames);
        var defaultIndex = coletarFontesDoSistema(items, seenFontNames);

        if (items.length === 0) {
            items.push({ displayName: 'Fonte Padrão do Sistema', fontObj: null, name: 'Default' });
        }
        return { items: items, defaultIndex: defaultIndex };
    }

    // =========================================================
    // PROCESSAMENTO DE TEXTO & FREQUÊNCIA
    // =========================================================
    function construirMapaStopWords(filterStopWords, customStopStr) {
        var stopMap = {};
        if (filterStopWords) {
            for (var sw = 0; sw < CFG.stopWords.length; sw++) {
                stopMap[CFG.stopWords[sw]] = true;
            }
        }
        if (customStopStr && customStopStr.length > 0) {
            var extras = customStopStr.split(/[,;\s]+/);
            for (var ex = 0; ex < extras.length; ex++) {
                var cleanedEx = extras[ex].replace(/[^\wÀ-ÖØ-öø-ÿ]/g, '').toUpperCase();
                if (cleanedEx.length > 0) stopMap[cleanedEx] = true;
            }
        }
        return stopMap;
    }

    function processarTexto(rawText, filterStopWords, customStopStr, minLength, topLimit) {
        if (!rawText) return [];
        var stopMap = construirMapaStopWords(filterStopWords, customStopStr);

        var sanitized = rawText
            .replace(/[\.,\/#!$%\^&\*;:{}=\-_`~()?"'«»“”‘’—–[\]<>\\|\+@\d\t\r\n]/g, ' ')
            .toUpperCase();

        var rawTokens = sanitized.split(/\s+/);
        var counts = {};
        var uniqueTerms = [];

        for (var t = 0; t < rawTokens.length; t++) {
            var token = rawTokens[t].replace(/^[^\wÀ-ÖØ-öø-ÿ]+|[^\wÀ-ÖØ-öø-ÿ]+$/g, '');
            if (token.length < minLength || stopMap[token]) continue;

            if (!counts[token]) {
                counts[token] = 1;
                uniqueTerms.push(token);
            } else {
                counts[token]++;
            }
        }

        uniqueTerms.sort(function (a, b) { return counts[b] - counts[a]; });
        var selectedTerms = uniqueTerms.slice(0, topLimit);
        var results = [];
        for (var s = 0; s < selectedTerms.length; s++) {
            results.push({ word: selectedTerms[s], frequency: counts[selectedTerms[s]] });
        }
        return results;
    }

    // =========================================================
    // CÁLCULO DE ESCALA TIPOGRÁFICA
    // =========================================================
    function calcularTamanhoFonte(freq, minFreq, maxFreq, minSize, maxSize, isLog) {
        if (maxFreq <= minFreq) {
            return (minSize + maxSize) / 2;
        }

        if (isLog) {
            var logMin = Math.log(minFreq);
            var logMax = Math.log(maxFreq);
            var logF = Math.log(freq);

            if (Math.abs(logMax - logMin) < 0.00001) {
                return (minSize + maxSize) / 2;
            }

            var ratioLog = (logF - logMin) / (logMax - logMin);
            return minSize + ratioLog * (maxSize - minSize);
        } else {
            var ratioLinear = (freq - minFreq) / (maxFreq - minFreq);
            return minSize + ratioLinear * (maxSize - minSize);
        }
    }

    // =========================================================
    // GERENCIAMENTO DA CAMADA E LIMPEZA
    // =========================================================
    function limparCamada(nomeCamada) {
        try {
            for (var l = doc.layers.length - 1; l >= 0; l--) {
                if (doc.layers[l].name === nomeCamada) {
                    doc.layers[l].locked = false;
                    doc.layers[l].visible = true;
                    doc.layers[l].remove();
                }
            }
        } catch (e) {}
    }

    function obterOuCriarCamada(nomeCamada, isPreview) {
        var targetLayer = null;
        for (var i = 0; i < doc.layers.length; i++) {
            if (doc.layers[i].name === nomeCamada) {
                targetLayer = doc.layers[i];
                break;
            }
        }

        if (!targetLayer) {
            targetLayer = doc.layers.add();
            targetLayer.name = nomeCamada;
        } else {
            targetLayer.locked = false;
            targetLayer.visible = true;
            for (var p = targetLayer.pageItems.length - 1; p >= 0; p--) {
                try {
                    targetLayer.pageItems[p].remove();
                } catch (eRm) {}
            }
        }

        if (isPreview) {
            targetLayer.printable = false;
        }

        return targetLayer;
    }

    // =========================================================
    // DETECÇÃO DE COLISÃO GEOMÉTRICA (AABB) COM PADDING
    // =========================================================
    // No Illustrator DOM: bounds = [left, top, right, bottom], onde TOP > BOTTOM
    function caixasColidem(b1, b2, pad) {
        if (b1[2] + pad < b2[0]) return false; // Direita de 1 à esquerda de 2
        if (b1[0] - pad > b2[2]) return false; // Esquerda de 1 à direita de 2
        if (b1[3] - pad > b2[1]) return false; // Base de 1 acima do Topo de 2
        if (b1[1] + pad < b2[3]) return false; // Topo de 1 abaixo da Base de 2
        return true;
    }

    function estaDentroDaPrancheta(b, abRect) {
        return (
            b[0] >= abRect[0] &&
            b[2] <= abRect[2] &&
            b[1] <= abRect[1] &&
            b[3] >= abRect[3]
        );
    }

    // =========================================================
    // SISTEMA CROMÁTICO
    // =========================================================
    function rgbParaCorDocumento(rgbVal) {
        if (doc.documentColorSpace === DocumentColorSpace.CMYK) {
            var cmyk = new CMYKColor();
            var rNorm = rgbVal[0] / 255;
            var gNorm = rgbVal[1] / 255;
            var bNorm = rgbVal[2] / 255;
            var k = 1 - Math.max(rNorm, Math.max(gNorm, bNorm));
            var denom = (1 - k) || 1;
            cmyk.cyan    = (k < 1) ? Math.round(((1 - rNorm - k) / denom) * 100) : 0;
            cmyk.magenta = (k < 1) ? Math.round(((1 - gNorm - k) / denom) * 100) : 0;
            cmyk.yellow  = (k < 1) ? Math.round(((1 - bNorm - k) / denom) * 100) : 0;
            cmyk.black   = Math.round(k * 100);
            return cmyk;
        }
        var rgb = new RGBColor();
        rgb.red = rgbVal[0]; rgb.green = rgbVal[1]; rgb.blue = rgbVal[2];
        return rgb;
    }

    function obterAmostraDocumentoPorIndice(index) {
        try {
            var sw = doc.swatches;
            var validSwatches = [];
            for (var s = 0; s < sw.length; s++) {
                var swName = sw[s].name;
                if (swName !== '[Nenhum]' && swName !== '[Registro]' && swName !== 'None' && swName !== 'Registration') {
                    validSwatches.push(sw[s]);
                }
            }
            if (validSwatches.length > 0) {
                return validSwatches[index % validSwatches.length].color;
            }
        } catch (eSw) {}
        return null;
    }

    function obterCorItem(index, paletteName) {
        if (paletteName === 'Amostras do Documento (Swatches)') {
            var swCol = obterAmostraDocumentoPorIndice(index);
            if (swCol) return swCol;
        }
        var rgbArray = CFG.paletas[paletteName] || CFG.paletas['Editorial Bold'];
        return rgbParaCorDocumento(rgbArray[index % rgbArray.length]);
    }

    // =========================================================
    // ALGORITMO PRINCIPAL DE EMPACOTAMENTO
    // =========================================================
    function calcularGeometriaInicial(abRect, opt) {
        var placedBoxes = [];
        if (opt.useLogo && opt.logoBounds) {
            var lb = opt.logoBounds;
            var lPad = opt.logoPadding;
            placedBoxes.push([lb[0] - lPad, lb[1] + lPad, lb[2] + lPad, lb[3] - lPad]);
            var logoSpan = Math.max(lb[2] - lb[0], lb[1] - lb[3]);
            return {
                x0: (lb[0] + lb[2]) / 2,
                y0: (lb[1] + lb[3]) / 2,
                placedBoxes: placedBoxes,
                minSpiralRadius: (logoSpan / 2) + lPad
            };
        }
        return {
            x0: (abRect[0] + abRect[2]) / 2,
            y0: (abRect[1] + abRect[3]) / 2,
            placedBoxes: placedBoxes,
            minSpiralRadius: 0
        };
    }

    function criarFramePalavra(masterGroup, item, index, minFreq, maxFreq, opt) {
        var fontSize = calcularTamanhoFonte(
            item.frequency, minFreq, maxFreq, opt.minFontSize, opt.maxFontSize, opt.scaleType === 'log'
        );
        var tf = masterGroup.textFrames.add();
        tf.contents = item.word;

        var ca = tf.textRange.characterAttributes;
        ca.size = fontSize;
        if (opt.selectedFont) {
            try { ca.textFont = opt.selectedFont; } catch (eFnt) {}
        }
        try { ca.fillColor = obterCorItem(index, opt.paletteName); } catch (eCol) {}

        if (opt.applyOpacityDepth) {
            var opacRatio = (maxFreq > minFreq) ? (item.frequency - minFreq) / (maxFreq - minFreq) : 1;
            tf.opacity = Math.round(65 + (opacRatio * 35));
        }

        var pseudoRotRandom = Math.abs(Math.sin(opt.randomSeed + (index * 37.17)));
        if (opt.enableRotation && pseudoRotRandom < 0.25 && (opt.useLogo || index > 0)) {
            tf.rotate(90);
        }
        return tf;
    }

    function temColisaoNaLista(candBox, placedBoxes, padding) {
        for (var b = 0; b < placedBoxes.length; b++) {
            if (caixasColidem(candBox, placedBoxes[b], padding)) return true;
        }
        return false;
    }

    function tentarPosicionarPalavra(tf, index, geo, abRect, opt) {
        var initBounds = tf.geometricBounds;
        var tfW = initBounds[2] - initBounds[0];
        var tfH = initBounds[1] - initBounds[3];

        if (!opt.useLogo && index === 0) {
            tf.translate((geo.x0 - tfW / 2) - initBounds[0], (geo.y0 + tfH / 2) - initBounds[1]);
            geo.placedBoxes.push(tf.geometricBounds);
            return true;
        }

        var wordAngleSeed = (opt.randomSeed + (index * 1.6180339887)) * 2 * Math.PI;
        for (var stepCount = 0; stepCount < CFG.maxAttemptsPerWord; stepCount++) {
            var theta = wordAngleSeed + (stepCount * CFG.spiralDeltaAngle);
            var radius = geo.minSpiralRadius + (CFG.spiralStep * (stepCount + 1));

            var candLeft = (geo.x0 + radius * Math.cos(theta)) - (tfW / 2);
            var candTop  = (geo.y0 + radius * Math.sin(theta)) + (tfH / 2);
            var candBox  = [candLeft, candTop, candLeft + tfW, candTop - tfH];

            if (opt.keepInsideArtboard && !estaDentroDaPrancheta(candBox, abRect)) continue;
            if (!temColisaoNaLista(candBox, geo.placedBoxes, opt.padding)) {
                tf.translate(candLeft - initBounds[0], candTop - initBounds[1]);
                geo.placedBoxes.push(tf.geometricBounds);
                return true;
            }
        }
        return false;
    }

    function executarGeracao(opt, isPreview) {
        var startTime = new Date().getTime();
        var wordData = processarTexto(
            opt.rawText, opt.filterStopWords, opt.customStopWords, opt.minCharLength, opt.topWordsCount
        );

        if (wordData.length === 0) {
            if (!isPreview) alert('Nenhuma palavra atendeu aos filtros selecionados.', CFG.scriptName);
            return;
        }

        var maxFreq = wordData[0].frequency;
        var minFreq = wordData[wordData.length - 1].frequency;
        var abIndex = 0;
        try { abIndex = doc.artboards.getActiveArtboardIndex(); } catch (eAb) { abIndex = 0; }
        var abRect = doc.artboards[abIndex].artboardRect;

        var geo = calcularGeometriaInicial(abRect, opt);
        var targetLayer = obterOuCriarCamada(isPreview ? CFG.tempLayerName : CFG.layerName, isPreview);
        var masterGroup = targetLayer.groupItems.add();
        masterGroup.name = isPreview ? '__Preview_Group__' : CFG.groupName;

        var createdTextFrames = [];
        var discardedWords = 0;

        for (var i = 0; i < wordData.length; i++) {
            var tf = criarFramePalavra(masterGroup, wordData[i], i, minFreq, maxFreq, opt);
            if (tentarPosicionarPalavra(tf, i, geo, abRect, opt)) {
                createdTextFrames.push(tf);
            } else {
                try { tf.remove(); } catch (eRmWord) {}
                discardedWords++;
            }
        }

        if (!isPreview && opt.createOutlines) {
            for (var o = createdTextFrames.length - 1; o >= 0; o--) {
                try { createdTextFrames[o].createOutline(); } catch (eOut) {}
            }
        }

        if (masterGroup.pageItems.length === 0) {
            try { masterGroup.remove(); } catch (eMg) {}
        }

        app.redraw();

        if (!isPreview) {
            var elapsedSeconds = ((new Date().getTime() - startTime) / 1000).toFixed(1);
            alert(
                '✓ ' + CFG.scriptName + ' ' + CFG.edition + ' gerada com sucesso!\n\n' +
                'Palavras posicionadas: ' + createdTextFrames.length + ' / ' + wordData.length + '\n' +
                'Palavras descartadas:   ' + discardedWords + ' (teto de 400 tentativas)\n' +
                'Modo Logo Central:     ' + (opt.useLogo ? 'Ativo (Zona Protegida)' : 'Inativo (Centro da Prancheta)') + '\n' +
                'Curvas (Outlines):      ' + (opt.createOutlines ? 'Sim (Vetores puros)' : 'Não (Texto editável)') + '\n' +
                'Camada de destino:     "' + CFG.layerName + '"\n' +
                'Tempo de execução:     ' + elapsedSeconds + 's',
                CFG.scriptName
            );
        }
    }

})();
