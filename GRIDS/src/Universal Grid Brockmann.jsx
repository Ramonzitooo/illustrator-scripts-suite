#target illustrator
#targetengine "main"

/**
 * Universal Grid Brockmann
 * @version 6.5.1 (Gold Standard Edition)
 * @description O gerador definitivo de grades tipográficas no estilo suíço (Müller-Brockmann).
 *              Inclui Baseline Grid (Linhas de Base Tipográficas ancoradas no leading),
 *              Ajuste Matemático Canónico de Müller-Brockmann (Snap to Baseline),
 *              Rótulos Editoriais de colunas/linhas com ordenação infinita,
 *              paletas de guias personalizáveis com suporte a guias nativas ou modo estúdio,
 *              camadas não-imprimíveis defensivas, presets suíços/digitais e Live Preview.
 * @author Ramon Cavalcanti & Antigravity Suite
 * @compatibility CC 2019 - CC 2026 (Win/Mac)
 */

(function () {
    'use strict';

    var CFG = {
        scriptName: 'Universal Grid Brockmann',
        scriptVersion: '6.5.1',
        edition: 'Gold Standard Edition',
        layerPrefix: 'GRID_',
        previewLayerName: '_GRID_PREVIEW_TEMP',
        prefPrefix: 'UniversalGridBrockmann_v6_',
        tolerance: 0.001,
        maxMarginPercent: 0.80,
        minAiVersion: 23,
        maxLayerNameLength: 80,
        recentLimit: 3,
        factors: { 'pt':1, 'px':1, 'mm':2.83464567, 'cm':28.3464567, 'in':72, 'pc':12 }
    };

    if (!/illustrator/i.test(app.name)) { alert('Execute dentro do Adobe Illustrator.'); return; }
    if (app.documents.length === 0) { alert('Abra um documento antes de rodar o script.'); return; }
    if (parseFloat(app.version) < CFG.minAiVersion) { alert('Requer Illustrator CC 2019 ou superior.'); return; }

    var doc = app.activeDocument;
    var docUnit = detectDocumentUnit();

    // ── UTILS ──
    function normalizeDecimal(str) { return String(str).replace(/,/g, '.'); }
    function parseValue(str, integerOnly) {
        var clean = normalizeDecimal(str);
        if (!clean || /^\s*$/.test(clean)) return NaN;
        return integerOnly ? parseInt(clean, 10) : parseFloat(clean);
    }
    function isFiniteNumber(n) { return typeof n === 'number' && !isNaN(n) && isFinite(n); }
    function roundUser(value, digits) { var p = Math.pow(10, digits || 1); return Math.round(value * p) / p; }
    function clone(obj) { var k, o = {}; for (k in obj) if (obj.hasOwnProperty(k)) o[k] = obj[k]; return o; }

    function detectDocumentUnit() {
        try {
            var u = doc.rulerUnits;
            if (u === RulerUnits.Millimeters) return 'mm';
            if (u === RulerUnits.Centimeters) return 'cm';
            if (u === RulerUnits.Points)      return 'pt';
            if (u === RulerUnits.Pixels)      return 'px';
            if (u === RulerUnits.Inches)      return 'in';
            if (u === RulerUnits.Picas)       return 'pc';
        } catch (e) {}
        return 'mm';
    }

    function convertToPt(value, unit) { var f = CFG.factors[unit]; return f ? parseFloat(value) * f : 0; }
    function ptToUserUnit(pt, unit)   { var f = CFG.factors[unit]; return f ? pt / f : pt; }

    function mmToUnit(val, unit) {
        var ptVal = val * CFG.factors['mm'];
        var converted = ptVal / CFG.factors[unit];
        return Math.round(converted * 100) / 100;
    }

    function snapPt(v, params) { return (params.unit === 'px' && params.roundToPixel) ? Math.round(v) : v; }
    function abDimensions(r) { return { L:r[0], T:r[1], R:r[2], B:r[3], W:r[2]-r[0], H:r[1]-r[3] }; }

    function safeArtboardName(name, index) {
        var raw = String(name || '').replace(/^\s+|\s+$/g, '');
        return raw || ('Prancheta_' + (index + 1));
    }
    function sanitizeLayerName(base) {
        var clean = String(base || 'GRID').replace(/[^\w\-\s]/g,'_').replace(/\s+/g,'_').replace(/_+/g,'_').replace(/^_+|_+$/g,'');
        if (!clean) clean = 'GRID';
        return clean.length > CFG.maxLayerNameLength ? clean.substring(0, CFG.maxLayerNameLength) : clean;
    }

    function makeRGB(r,g,b)     { var c=new RGBColor();  c.red=r; c.green=g; c.blue=b; return c; }
    function makeCMYK(cy,m,y,k) { var c=new CMYKColor(); c.cyan=cy; c.magenta=m; c.yellow=y; c.black=k; return c; }

    var THEME_COLORS = {
        'Magenta':   { gRGB:[255,0,128],   gCMYK:[0,100,20,0],  bRGB:[245,175,210], bCMYK:[0,35,10,0] },
        'Laranja':   { gRGB:[255,120,0],   gCMYK:[0,60,100,0],  bRGB:[245,195,150], bCMYK:[0,25,45,0] },
        'Dark Mode': { gRGB:[90,95,110],   gCMYK:[40,30,20,30], bRGB:[140,145,160], bCMYK:[20,15,10,15] },
        'Ciano':     { gRGB:[0,120,255],   gCMYK:[90,50,0,0],   bRGB:[180,205,235], bCMYK:[25,12,0,0] }
    };

    function resolveThemeColor(corTema, isBaseline) {
        var entry = THEME_COLORS[corTema] || THEME_COLORS['Ciano'];
        if (doc.documentColorSpace === DocumentColorSpace.RGB) {
            var rgb = isBaseline ? entry.bRGB : entry.gRGB;
            return makeRGB(rgb[0], rgb[1], rgb[2]);
        }
        var cmyk = isBaseline ? entry.bCMYK : entry.gCMYK;
        return makeCMYK(cmyk[0], cmyk[1], cmyk[2], cmyk[3]);
    }

    function getCustomGuideColor(corTema) { return resolveThemeColor(corTema, false); }
    function getBaselineColor(corTema)    { return resolveThemeColor(corTema, true); }

    function getBoundaryColor() { return doc.documentColorSpace===DocumentColorSpace.RGB ? makeRGB(255,70,70)   : makeCMYK(0,100,90,0); }
    function getPreviewColor()  { return doc.documentColorSpace===DocumentColorSpace.RGB ? makeRGB(255,160,0)   : makeCMYK(0,35,100,0); }

    function getColumnLetter(colIndex) {
        var s = '';
        var n = colIndex;
        while (n >= 0) {
            s = String.fromCharCode((n % 26) + 65) + s;
            n = Math.floor(n / 26) - 1;
        }
        return s;
    }

    function calculateTypeArea(abRect, mPt) {
        var L=abRect[0]+mPt.left, T=abRect[1]-mPt.top, R=abRect[2]-mPt.right, B=abRect[3]+mPt.bottom;
        if ((R-L)<=CFG.tolerance || (T-B)<=CFG.tolerance) return null;
        return { L:L, T:T, R:R, B:B, W:R-L, H:T-B };
    }

    function paramsToPt(params) {
        return {
            margins: {
                top:    convertToPt(params.margins.top,    params.unit),
                bottom: convertToPt(params.margins.bottom, params.unit),
                left:   convertToPt(params.margins.left,   params.unit),
                right:  convertToPt(params.margins.right,  params.unit)
            },
            gutterH: convertToPt(params.gutterH, params.unit),
            gutterV: convertToPt(params.gutterV, params.unit),
            columns: params.columns,
            rows:    params.rows
        };
    }

    function getDefaultValues() {
        var bm = docUnit==='px' ? 32 : (docUnit==='pt' ? 24 : mmToUnit(10, docUnit));
        return {
            unit: docUnit, gridName: 'GRID',
            margins: { top:bm, bottom:bm, left:bm, right:bm },
            columns: docUnit==='px' ? 12 : 6,
            rows:    docUnit==='px' ? 8  : 6,
            gutterH: docUnit==='px' ? 24 : mmToUnit(5, docUnit),
            gutterV: docUnit==='px' ? 24 : mmToUnit(5, docUnit),
            lockLayer: true, equalMargins: false, sameGutter: true,
            roundToPixel: docUnit==='px',
            baselineGrid: false,
            baselineLeading: 12, // 12pt
            columnLabels: false,
            corTema: 'Ciano',
            useNativeGuides: false
        };
    }

    // ── PREFS ──
    function prefKey(n) { return CFG.prefPrefix+n; }
    function prefGet(n,fb) { try { return app.preferences.getStringPreference(prefKey(n)); } catch(e) { return fb; } }
    function prefSet(n,v) { try { app.preferences.setStringPreference(prefKey(n),String(v)); } catch(e) {} }
    function encodeName(s) { return String(s||'').replace(/\|/g,'／').replace(/@@/g,'—'); }
    function decodeName(s) { return String(s||''); }

    function serializePreset(p) {
        return [encodeName(p.name||'Preset'), p.gridName||'GRID',
            p.margins.top, p.margins.bottom, p.margins.left, p.margins.right,
            p.columns, p.rows, p.gutterH, p.gutterV,
            p.lockLayer?1:0, p.equalMargins?1:0, p.sameGutter?1:0, p.roundToPixel?1:0,
            p.unit||docUnit,
            p.baselineGrid?1:0, p.baselineLeading||12, p.columnLabels?1:0,
            p.corTema||'Ciano',
            p.useNativeGuides?1:0
        ].join('|');
    }

    function deserializePreset(str) {
        if (!str || str.indexOf('|') === -1) return null;
        var p = str.split('|');
        if (p.length < 14) return null;
        var savedUnit = (p.length >= 15 && CFG.factors[p[14]]) ? p[14] : docUnit;
        function conv(v) {
            var n = parseValue(v, false);
            if (!isFiniteNumber(n)) return n;
            if (savedUnit === docUnit) return n;
            return roundUser(ptToUserUnit(convertToPt(n, savedUnit), docUnit), 2);
        }
        return {
            name: decodeName(p[0]), gridName: p[1]||'GRID',
            margins: { top:conv(p[2]), bottom:conv(p[3]), left:conv(p[4]), right:conv(p[5]) },
            columns: parseValue(p[6], true), rows: parseValue(p[7], true),
            gutterH: conv(p[8]), gutterV: conv(p[9]),
            lockLayer: p[10] === '1', equalMargins: p[11] === '1', sameGutter: p[12] === '1', roundToPixel: p[13] === '1',
            unit: docUnit,
            baselineGrid: p.length >= 16 ? p[15] === '1' : false,
            baselineLeading: p.length >= 17 ? parseValue(p[16], false) : 12,
            columnLabels: p.length >= 18 ? p[17] === '1' : false,
            corTema: (p.length >= 19 && p[18]) ? p[18] : 'Ciano',
            useNativeGuides: p.length >= 20 ? p[19] === '1' : false
        };
    }

    function buildNamedPreset(params, label) {
        var copy = clone(params);
        copy.name = label;
        copy.margins = clone(params.margins);
        return copy;
    }

    function loadPresetListPref(key) {
        var raw = prefGet(key, '');
        if (!raw) return [];
        var parts = raw.split('@@'), out = [];
        for (var i = 0; i < parts.length; i++) {
            var p = deserializePreset(parts[i]);
            if (p) out.push(p);
        }
        return out;
    }

    function savePresetListPref(key, list, maxCount) {
        var out = [], limit = maxCount ? Math.min(list.length, maxCount) : list.length;
        for (var i = 0; i < limit; i++) out.push(serializePreset(list[i]));
        prefSet(key, out.join('@@'));
    }

    function loadLastPreset() { return deserializePreset(prefGet('lastPreset','')) || getDefaultValues(); }
    function saveLastPreset(params) { prefSet('lastPreset', serializePreset(buildNamedPreset(params, 'Último'))); }

    function loadFavorites() { return loadPresetListPref('favorites'); }
    function saveFavorites(list) { savePresetListPref('favorites', list, 0); }
    function addOrReplaceFavorite(preset) {
        var list = loadFavorites(), found = -1;
        for (var i = 0; i < list.length; i++) {
            if (String(list[i].name) === String(preset.name)) { found = i; break; }
        }
        if (found >= 0) list[found] = preset; else list.push(preset);
        saveFavorites(list);
    }

    function loadRecents() { return loadPresetListPref('recentPresets'); }
    function saveRecents(list) { savePresetListPref('recentPresets', list, CFG.recentLimit); }
    function pushRecent(params, label) {
        var recents = loadRecents();
        var preset = buildNamedPreset(params, label || 'Recente');
        var filtered = [], sig = serializePreset(preset);
        for (var i = 0; i < recents.length; i++) {
            if (serializePreset(recents[i]) !== sig) filtered.push(recents[i]);
        }
        filtered.unshift(preset);
        saveRecents(filtered);
    }

    // ── CATÁLOGO DE PRESETS ──
    function getPresetCatalog(unit) {
        function u(mm) { return mmToUnit(mm, unit); }
        var list = [];

        if (unit === 'px') {
            list.push({label:'[Digital] Mobile 4 col', tip:'Telas compactas. Margens e gutters pensados para UI.',
                data:{columns:4, rows:8, gutterH:16, gutterV:16, margins:{top:24,bottom:24,left:16,right:16}, roundToPixel:true, baselineGrid:true, baselineLeading:8}});
            list.push({label:'[Digital] Desktop 12 col', tip:'Padrão clássico de web responsiva.',
                data:{columns:12,rows:8, gutterH:24, gutterV:24, margins:{top:32,bottom:32,left:32,right:32}, roundToPixel:true, baselineGrid:true, baselineLeading:8}});
            list.push({label:'[Digital] 8pt system', tip:'Múltiplos de 8 para consistência de interface.',
                data:{columns:12,rows:8, gutterH:24, gutterV:24, margins:{top:32,bottom:32,left:24,right:24}, roundToPixel:true, baselineGrid:true, baselineLeading:8}});
        } else {
            list.push({label:'[Editorial] 6 col Suíço', tip:'Base canônica de Müller-Brockmann para revistas e cartazes.',
                data:{columns:6, rows:6, gutterH:u(5), gutterV:u(5), margins:{top:u(14),bottom:u(18),left:u(12),right:u(12)}, roundToPixel:false, baselineGrid:true, baselineLeading:12}});
            list.push({label:'[Editorial] 12 col Avançado', tip:'Máxima flexibilidade para diagramação complexa.',
                data:{columns:12,rows:6, gutterH:u(4), gutterV:u(4), margins:{top:u(12),bottom:u(16),left:u(10),right:u(10)}, roundToPixel:false, baselineGrid:true, baselineLeading:11}});
            list.push({label:'[Editorial] Revista 2 col', tip:'Artigos longos e leitura imersiva.',
                data:{columns:2, rows:6, gutterH:u(5), gutterV:u(5), margins:{top:u(12),bottom:u(18),left:u(14),right:u(10)}, roundToPixel:false, baselineGrid:true, baselineLeading:13}});
            list.push({label:'[Editorial] Revista 3 col', tip:'Três colunas clássicas para periódicos.',
                data:{columns:3, rows:6, gutterH:u(4), gutterV:u(5), margins:{top:u(12),bottom:u(18),left:u(14),right:u(10)}, roundToPixel:false, baselineGrid:true, baselineLeading:12}});
            list.push({label:'[Sistema] Regra dos Terços', tip:'Composição visual 3×3 pura.',
                data:{columns:3, rows:3, gutterH:0, gutterV:0, margins:{top:0,bottom:0,left:0,right:0}, roundToPixel:false, baselineGrid:false, baselineLeading:12}});
        }
        return list;
    }

    // ── VALIDAÇÃO ──
    function checkNonNegative(val, field, label, issues) {
        if (!isFiniteNumber(val) || val < 0) issues.push({ field: field, msg: label + ' inválido' });
    }

    function collectBasicParamIssues(params, selectedArtboards) {
        var issues = [];
        if (!selectedArtboards || selectedArtboards.length === 0) issues.push({ field: 'boards', msg: 'Nenhuma prancheta selecionada' });
        if (!params.columns || params.columns < 1) issues.push({ field: 'columns', msg: 'Colunas deve ser >= 1' });
        if (!params.rows    || params.rows < 1)    issues.push({ field: 'rows',    msg: 'Linhas deve ser >= 1' });

        var m = params.margins;
        checkNonNegative(m.top,           'mTop',    'Margem topo', issues);
        checkNonNegative(m.bottom,        'mBottom', 'Margem base', issues);
        checkNonNegative(m.left,          'mLeft',   'Margem esq',  issues);
        checkNonNegative(m.right,         'mRight',  'Margem dir',  issues);
        checkNonNegative(params.gutterH,  'gutterH', 'Gutter H',    issues);
        checkNonNegative(params.gutterV,  'gutterV', 'Gutter V',    issues);

        if (params.baselineGrid && (!isFiniteNumber(params.baselineLeading) || params.baselineLeading < 2)) {
            issues.push({ field: 'baseline', msg: 'Leading mínimo é 2pt' });
        }
        return issues;
    }

    function validateArtboardGeometry(ab, pPt, params) {
        var dims = abDimensions(ab.rect);
        if ((pPt.margins.left + pPt.margins.right) >= (dims.W * CFG.maxMarginPercent) ||
            (pPt.margins.top + pPt.margins.bottom) >= (dims.H * CFG.maxMarginPercent)) {
            return { ok: false, issues: [{ field: 'margins', msg: 'Margens excessivas na ' + ab.name }], message: 'Margens ocupam mais de 80% da ' + ab.name };
        }
        var ta = calculateTypeArea(ab.rect, pPt.margins);
        if (!ta) return { ok: false, issues: [{ field: 'margins', msg: 'Mancha gráfica nula na ' + ab.name }], message: 'Área útil nula na ' + ab.name };

        var colW = (ta.W - pPt.gutterH * (params.columns - 1)) / params.columns;
        var rowH = (ta.H - pPt.gutterV * (params.rows - 1)) / params.rows;
        if (colW <= CFG.tolerance) return { ok: false, issues: [{ field: 'gutterH', msg: 'Colunas colapsadas na ' + ab.name }], message: 'Gutter horizontal muito grande' };
        if (rowH <= CFG.tolerance) return { ok: false, issues: [{ field: 'gutterV', msg: 'Linhas colapsadas na ' + ab.name }], message: 'Gutter vertical muito grande' };
        return null;
    }

    function validateInputs(params, selectedArtboards) {
        var issues = collectBasicParamIssues(params, selectedArtboards);
        if (issues.length > 0) return { ok: false, issues: issues, message: issues[0].msg };

        var pPt = paramsToPt(params);
        for (var i = 0; i < selectedArtboards.length; i++) {
            var geoErr = validateArtboardGeometry(selectedArtboards[i], pPt, params);
            if (geoErr) return geoErr;
        }
        return { ok: true, issues: [], message: 'Grid válido e proporcional' };
    }

    // ── CAMADAS E GERAÇÃO ──
    function ensureLayer(name) {
        var l;
        try {
            l = doc.layers.getByName(name);
            l.locked = false; l.visible = true;
        } catch(e) {
            l = doc.layers.add(); l.name = name;
        }
        // Blindagem de pré-impressão: camadas de grid/preview nunca imprimem por engano
        try { l.printable = false; } catch(ep) {}
        return l;
    }

    function removeLayerIfExists(name) {
        try { var l = doc.layers.getByName(name); l.locked = false; l.remove(); } catch(e) {}
    }

    function removeAllGridLayers(includePreview) {
        for (var i = doc.layers.length - 1; i >= 0; i--) {
            var ly = doc.layers[i];
            if (ly.name.indexOf(CFG.layerPrefix) === 0 || (includePreview && ly.name === CFG.previewLayerName)) {
                ly.locked = false; ly.remove();
            }
        }
    }

    function clearPreviewLayer() { removeLayerIfExists(CFG.previewLayerName); }

    function drawGuideLine(container,x1,y1,x2,y2,color,makeGuide,strokeW) {
        var line=container.pathItems.add(); line.stroked=true; line.filled=false;
        line.strokeWidth=strokeW||0.35; line.strokeColor=color;
        line.setEntirePath([[x1,y1],[x2,y2]]);
        if (makeGuide) {
            try { line.guides = true; } catch(e) {}
        }
        return line;
    }

    function drawBoundary(container,ta,color) {
        var rect=container.pathItems.rectangle(ta.T,ta.L,ta.W,ta.H);
        rect.stroked=true; rect.filled=false; rect.strokeWidth=0.75; rect.strokeColor=color;
        try { rect.guides = false; } catch(e) {}
        return rect;
    }

    function drawBaselineGridOnArtboard(group, ta, params, baseCol, makeGuides) {
        var leadPt = params.baselineLeading;
        var curBaseY = ta.T - leadPt;
        var maxBaseLines = 600;
        var baseLineCount = 0;
        while (curBaseY > ta.B + CFG.tolerance && baseLineCount < maxBaseLines) {
            drawGuideLine(group, snapPt(ta.L, params), snapPt(curBaseY, params), snapPt(ta.R, params), snapPt(curBaseY, params), baseCol, makeGuides, 0.2);
            curBaseY -= leadPt;
            baseLineCount++;
        }
    }

    function drawEditorialLabelsOnArtboard(group, ab, ta, p, params, colW, rowH, gc) {
        try {
            var curX = ta.L;
            for (var cl = 0; cl < params.columns; cl++) {
                var tfC = group.textFrames.add();
                tfC.contents = getColumnLetter(cl);
                tfC.textRange.characterAttributes.size = 7;
                tfC.textRange.characterAttributes.fillColor = gc;
                tfC.left = curX + (colW / 2) - 3;
                tfC.top = Math.min(ab.rect[1] - 2, ta.T + 11);
                curX += colW + p.gutterH;
            }
            var curY = ta.T;
            for (var rw = 0; rw < params.rows; rw++) {
                var tfR = group.textFrames.add();
                tfR.contents = (rw + 1) < 10 ? ('0' + (rw + 1)) : String(rw + 1);
                tfR.textRange.characterAttributes.size = 7;
                tfR.textRange.characterAttributes.fillColor = gc;
                tfR.left = Math.max(ab.rect[0] + 2, ta.L - 16);
                tfR.top = curY - (rowH / 2) + 3;
                curY -= (rowH + p.gutterV);
            }
        } catch (eLabels) {}
    }

    function buildGridOnArtboard(ab,index,params,container,isPreview) {
        var p=paramsToPt(params), ta=calculateTypeArea(ab.rect,p.margins); if(!ta) return null;
        var group=container.groupItems.add(); group.name='Grid_'+safeArtboardName(ab.name,index);

        var gc=isPreview ? getPreviewColor() : getCustomGuideColor(params.corTema);
        var bc=isPreview ? getPreviewColor() : getBoundaryColor();
        var makeGuides = !isPreview && !!params.useNativeGuides;

        drawBoundary(group,ta,bc);

        var colW=(ta.W-p.gutterH*(params.columns-1))/params.columns;
        var rowH=(ta.H-p.gutterV*(params.rows-1))/params.rows;
        var x,y,i;

        drawGuideLine(group,snapPt(ta.L,params),snapPt(ta.T,params),snapPt(ta.L,params),snapPt(ta.B,params),gc,makeGuides);
        drawGuideLine(group,snapPt(ta.R,params),snapPt(ta.T,params),snapPt(ta.R,params),snapPt(ta.B,params),gc,makeGuides);
        drawGuideLine(group,snapPt(ta.L,params),snapPt(ta.T,params),snapPt(ta.R,params),snapPt(ta.T,params),gc,makeGuides);
        drawGuideLine(group,snapPt(ta.L,params),snapPt(ta.B,params),snapPt(ta.R,params),snapPt(ta.B,params),gc,makeGuides);

        x=ta.L;
        for(i=0;i<params.columns-1;i++){
            x+=colW; drawGuideLine(group,snapPt(x,params),snapPt(ta.T,params),snapPt(x,params),snapPt(ta.B,params),gc,makeGuides);
            x+=p.gutterH; drawGuideLine(group,snapPt(x,params),snapPt(ta.T,params),snapPt(x,params),snapPt(ta.B,params),gc,makeGuides);
        }

        y=ta.T;
        for(i=0;i<params.rows-1;i++){
            y-=rowH; drawGuideLine(group,snapPt(ta.L,params),snapPt(y,params),snapPt(ta.R,params),snapPt(y,params),gc,makeGuides);
            y-=p.gutterV; drawGuideLine(group,snapPt(ta.L,params),snapPt(y,params),snapPt(ta.R,params),snapPt(y,params),gc,makeGuides);
        }

        if (params.baselineGrid && params.baselineLeading >= 2) {
            var baseCol = isPreview ? getPreviewColor() : getBaselineColor(params.corTema);
            drawBaselineGridOnArtboard(group, ta, params, baseCol, makeGuides);
        }

        if (params.columnLabels && !isPreview) {
            drawEditorialLabelsOnArtboard(group, ab, ta, p, params, colW, rowH, gc);
        }

        return { group:group, typeArea:ta, colW:colW, rowH:rowH };
    }

    function applyGridToArtboards(params,selectedArtboards,isPreview) {
        var layer,ab,layerName;
        if (isPreview) {
            clearPreviewLayer(); layer=ensureLayer(CFG.previewLayerName);
            for(var i=0;i<selectedArtboards.length;i++){
                ab=selectedArtboards[i];
                buildGridOnArtboard(ab,ab.index,params,layer,true);
            }
            return { count:selectedArtboards.length, layers:[layer] };
        }
        var createdLayers=[];
        for(var j=0;j<selectedArtboards.length;j++){
            ab=selectedArtboards[j];
            layerName=CFG.layerPrefix+sanitizeLayerName(params.gridName+'_'+safeArtboardName(ab.name,ab.index));
            removeLayerIfExists(layerName);
            layer=ensureLayer(layerName);
            buildGridOnArtboard(ab,ab.index,params,layer,false);
            // Trava camada no final se solicitado ou quando mantendo cores no modo estúdio
            if (params.lockLayer !== false || !params.useNativeGuides) {
                try { layer.locked = true; } catch(e) {}
            }
            createdLayers.push(layer);
        }
        return { count:createdLayers.length, layers:createdLayers };
    }

    function getActiveArtboardIndex() { try{return doc.artboards.getActiveArtboardIndex();}catch(e){return 0;} }
    function apply8ptToFields(ui) {
        function n8(n){return Math.max(0,Math.round(n/8)*8);}
        ui.eTop.text    =String(n8(parseValue(ui.eTop.text,false)||0));
        ui.eBottom.text =String(n8(parseValue(ui.eBottom.text,false)||0));
        ui.eLeft.text   =String(n8(parseValue(ui.eLeft.text,false)||0));
        ui.eRight.text  =String(n8(parseValue(ui.eRight.text,false)||0));
        ui.eGutterH.text=String(n8(parseValue(ui.eGutterH.text,false)||0));
        ui.eGutterV.text=String(n8(parseValue(ui.eGutterV.text,false)||0));
    }
    function fieldLabel(base,hasError){ return hasError ? ('⚠ '+base) : base; }

    function paintStatusText(el, text, rgba) {
        el.text = text;
        // ScriptUI: foregroundColor exige um Brush (newPen não pinta texto)
        try { el.graphics.foregroundColor = el.graphics.newBrush(el.graphics.BrushType.SOLID_COLOR, rgba); } catch(e){}
    }
    function setStatusOk(el, msg)      { paintStatusText(el, '✅  ' + msg, [0.35, 0.85, 0.35, 1]); }
    function setStatusError(el, msg)   { paintStatusText(el, '⚠  ' + msg,  [1, 0.4, 0.15, 1]); }
    function setStatusNeutral(el, msg) { paintStatusText(el, msg,          [0.75, 0.75, 0.75, 1]); }

    // =========================================================
    // UI PRINCIPAL GOLD STANDARD EDITION (v6.5)
    // =========================================================
    function showDialog() {
        var initial = loadLastPreset();
        var presetCatalog = getPresetCatalog(docUnit);

        var w = new Window('dialog', CFG.scriptName + ' ' + CFG.edition + ' v' + CFG.scriptVersion);
        w.orientation   = 'row';
        w.alignChildren = ['left','top'];
        w.spacing       = 12;
        w.margins       = 14;

        // ── COLUNA ESQUERDA ──────────────────────────────────────
        var leftCol = w.add('group');
        leftCol.orientation   = 'column';
        leftCol.alignChildren = ['fill','top'];
        leftCol.spacing       = 8;
        leftCol.preferredSize = [250,-1];

        // Painel Pranchetas
        var pnlBoards = leftCol.add('panel', undefined, 'Pranchetas');
        pnlBoards.orientation   = 'column';
        pnlBoards.alignChildren = ['fill','top'];
        pnlBoards.spacing       = 6;
        pnlBoards.margins       = [10,14,10,10];

        var gBtns = pnlBoards.add('group');
        gBtns.orientation = 'row';
        gBtns.spacing     = 3;
        var btnAll     = gBtns.add('button', undefined, 'Todas');    btnAll.preferredSize.width=46;
        var btnNone    = gBtns.add('button', undefined, 'Nenhuma');  btnNone.preferredSize.width=56;
        var btnActive  = gBtns.add('button', undefined, 'Ativa');    btnActive.preferredSize.width=44;
        var btnRefresh = gBtns.add('button', undefined, '↻');        btnRefresh.preferredSize.width=28;

        var lbBoards = pnlBoards.add('listbox', undefined, [], { multiselect: true });
        lbBoards.preferredSize = [230, 160];

        function rebuildArtboardList() {
            lbBoards.removeAll();
            var active = getActiveArtboardIndex();
            for (var i = 0; i < doc.artboards.length; i++) {
                var item = lbBoards.add('item', (i + 1) + '. ' + safeArtboardName(doc.artboards[i].name, i));
                if (i === active) item.selected = true;
            }
        }
        rebuildArtboardList();

        // Painel Métricas e Resumo
        var pnlSummary = leftCol.add('panel', undefined, 'Métricas da Mancha Gráfica');
        pnlSummary.orientation   = 'column';
        pnlSummary.alignChildren = ['fill','top'];
        pnlSummary.spacing       = 3;
        pnlSummary.margins       = [10,12,10,10];

        var txtSummary = pnlSummary.add('statictext', undefined, 'Selecione uma prancheta...', { multiline: true });
        txtSummary.preferredSize = [230, 100];

        // Painel de Dicas de Tipografia
        var pnlTip = leftCol.add('panel', undefined, 'Dica Suíça');
        pnlTip.margins = [10,10,10,10];
        var txtTip = pnlTip.add('statictext', undefined, '', { multiline: true });
        txtTip.preferredSize = [230, 60];

        function getTipText() {
            return docUnit === 'px'
                ? 'Em digital, use múltiplos de 8px nas margens e gutters para handoff perfeito com front-end.'
                : 'Müller-Brockmann: a harmonia nasce da relação modular entre a entrelinha tipográfica e a coluna.';
        }

        // ── COLUNA DIREITA ───────────────────────────────────────
        var rightCol = w.add('group');
        rightCol.orientation   = 'column';
        rightCol.alignChildren = ['fill','top'];
        rightCol.spacing       = 8;

        var pnlGrid = rightCol.add('panel', undefined, 'Configuração da Grade');
        pnlGrid.orientation   = 'column';
        pnlGrid.alignChildren = ['fill','top'];
        pnlGrid.spacing       = 6;
        pnlGrid.margins       = [12,14,12,12];

        var LW = 120;
        function row(parent) { var g=parent.add('group'); g.orientation='row'; g.alignChildren=['left','center']; g.spacing=6; return g; }
        function lbl(parent,text,w2) { var s=parent.add('statictext',undefined,text); if(w2) s.preferredSize.width=w2; return s; }
        function edt(parent,val,chars) { var e=parent.add('edittext',undefined,String(val)); e.characters=chars||7; return e; }

        // Nome
        var gName=row(pnlGrid); lbl(gName,'Nome do grid:',LW);
        var eGridName=gName.add('edittext',undefined,initial.gridName||'GRID'); eGridName.characters=22;

        // Preset rápido
        var gPreset=row(pnlGrid); lbl(gPreset,'Preset clássico:',LW);
        var ddPreset=gPreset.add('dropdownlist',undefined,['Personalizado']); ddPreset.preferredSize.width=250;
        var presetMap=[null];
        for(var pi=0;pi<presetCatalog.length;pi++){ddPreset.add('item',presetCatalog[pi].label);presetMap.push(presetCatalog[pi]);}
        ddPreset.selection=0;

        // Favoritos e Recentes
        var gFav=row(pnlGrid); lbl(gFav,'Favoritos / Recentes:',LW);
        var ddFav=gFav.add('dropdownlist',undefined,['— favoritos —']); ddFav.preferredSize.width=120;
        var btnSaveFav=gFav.add('button',undefined,'Salvar ★');
        var ddRecent=gFav.add('dropdownlist',undefined,['— recentes —']); ddRecent.preferredSize.width=120;

        function populatePresetDropdown(dd, header, list) {
            dd.removeAll();
            dd.add('item', header);
            for (var i = 0; i < list.length; i++) dd.add('item', list[i].name);
            dd.selection = 0;
        }
        function refreshFavoritesUI(){ populatePresetDropdown(ddFav, '— favoritos —', loadFavorites()); }
        function refreshRecentsUI()  { populatePresetDropdown(ddRecent, '— recentes —', loadRecents()); }
        refreshFavoritesUI(); refreshRecentsUI();

        // Divisor
        var divider=pnlGrid.add('panel',undefined,''); divider.alignment='fill'; divider.preferredSize.height=1;

        // Margens
        var gM1=row(pnlGrid);
        var lblTop   =lbl(gM1,'Margem topo ('+docUnit+'):',LW); var eTop   =edt(gM1,initial.margins.top);
        var lblBottom=lbl(gM1,'Base:',44);                      var eBottom=edt(gM1,initial.margins.bottom);

        var gM2=row(pnlGrid);
        var lblLeft =lbl(gM2,'Margem esq ('+docUnit+'):',LW);  var eLeft =edt(gM2,initial.margins.left);
        var lblRight=lbl(gM2,'Direita:',44);                    var eRight=edt(gM2,initial.margins.right);

        // Colunas e Linhas
        var gG1=row(pnlGrid);
        var lblCols=lbl(gG1,'Colunas:',LW); var eCols=edt(gG1,initial.columns);
        var lblRows=lbl(gG1,'Linhas:',44);   var eRows=edt(gG1,initial.rows);

        // Gutters
        var gG2=row(pnlGrid);
        var lblGutterH=lbl(gG2,'Gutter H ('+docUnit+'):',LW); var eGutterH=edt(gG2,initial.gutterH);
        var lblGutterV=lbl(gG2,'V:',44);                       var eGutterV=edt(gG2,initial.gutterV);

        // BASELINE GRID & AJUSTE CANÓNICO (Snap to Baseline)
        var gBase=row(pnlGrid);
        var chkBaseline = gBase.add('checkbox', undefined, '📖 Linha de Base:');
        chkBaseline.value = initial.baselineGrid;
        var eBaseline = gBase.add('edittext', undefined, String(initial.baselineLeading));
        eBaseline.characters = 4;
        gBase.add('statictext', undefined, 'pt');

        var btnSnapBaseline = gBase.add('button', undefined, '📐 Ajustar Mancha ao Leading');
        btnSnapBaseline.helpTip = 'Ajuste Canónico Müller-Brockmann: calibra a altura do módulo, Gutter V e a margem base para coincidência exata com o leading tipográfico.';

        // Rótulos editoriais
        var gLabels=row(pnlGrid);
        var chkLabels = gLabels.add('checkbox', undefined, 'Rótulos Editoriais nos Cabeçalhos (Col A, B... / Linha 01, 02...)');
        chkLabels.value = initial.columnLabels;

        // Checkboxes de opções
        var gCk1=row(pnlGrid);
        var chkEqualMargins=gCk1.add('checkbox',undefined,'Mesmas margens');
        chkEqualMargins.value=initial.equalMargins;
        var chkSameGutter  =gCk1.add('checkbox',undefined,'Mesmo gutter H/V');
        chkSameGutter.value  =initial.sameGutter;

        var gCk2=row(pnlGrid);
        var chkLock   =gCk2.add('checkbox',undefined,'Travar camada');
        chkLock.value   =initial.lockLayer;
        var chkNativeGuides = gCk2.add('checkbox', undefined, 'Usar guias nativas do AI');
        chkNativeGuides.value = !!initial.useNativeGuides;
        chkNativeGuides.helpTip = 'Se desmarcado (Modo Estúdio Recomendado), preserva as cores do tema, espessura fina da baseline e trava a camada.';

        var chkRoundPx=gCk2.add('checkbox',undefined,'Arredondar p/ pixel');
        chkRoundPx.value=initial.roundToPixel;
        chkRoundPx.enabled=(docUnit==='px');

        // Linha de Cor das Guias + 8pt + unidade
        var gCk3=row(pnlGrid);
        gCk3.add('statictext', undefined, 'Cor das Guias:');
        var ddCorGuia = gCk3.add('dropdownlist', undefined, ['Ciano', 'Magenta', 'Laranja', 'Dark Mode']);
        ddCorGuia.selection = 0;
        if (initial.corTema) {
            for (var cti = 0; cti < ddCorGuia.items.length; cti++) {
                if (ddCorGuia.items[cti].text === initial.corTema) {
                    ddCorGuia.selection = cti;
                    break;
                }
            }
        }

        var btn8pt=gCk3.add('button',undefined,'Aplicar 8pt System');
        btn8pt.enabled=(docUnit==='px');
        gCk3.add('statictext',undefined,'Unidade ativa: '+docUnit);

        // Status
        var statusText=rightCol.add('statictext',undefined,'Pronto.');
        statusText.preferredSize.width=440;

        // Botões de ação
        var gActions=rightCol.add('group');
        gActions.orientation='row';
        gActions.spacing=6;
        var btnPreview=gActions.add('button',undefined,'Pré-visualizar');
        var btnApply  =gActions.add('button',undefined,'✓ Aplicar Grid');
        var btnReset  =gActions.add('button',undefined,'Reset');
        var btnRemove =gActions.add('button',undefined,'Remover grids');
        var btnClose  =gActions.add('button',undefined,'Fechar');

        var UI={eTop:eTop,eBottom:eBottom,eLeft:eLeft,eRight:eRight,eGutterH:eGutterH,eGutterV:eGutterV};

        // ── FUNÇÕES INTERNAS ──
        function getSelectedArtboards() {
            var out=[];
            for(var i=0;i<lbBoards.items.length;i++){
                if(lbBoards.items[i].selected) out.push({index:i,name:safeArtboardName(doc.artboards[i].name,i),rect:doc.artboards[i].artboardRect});
            }
            return out;
        }

        function getParams() {
            return {
                unit: docUnit, gridName: eGridName.text||'GRID',
                margins: {
                    top:    parseValue(eTop.text,false),
                    bottom: parseValue(eBottom.text,false),
                    left:   parseValue(eLeft.text,false),
                    right:  parseValue(eRight.text,false)
                },
                columns: parseValue(eCols.text,true),
                rows:    parseValue(eRows.text,true),
                gutterH: parseValue(eGutterH.text,false),
                gutterV: parseValue(eGutterV.text,false),
                lockLayer:       chkLock.value,
                equalMargins:    chkEqualMargins.value,
                sameGutter:      chkSameGutter.value,
                roundToPixel:    chkRoundPx.value,
                baselineGrid:    chkBaseline.value,
                baselineLeading: parseValue(eBaseline.text,false) || 12,
                columnLabels:    chkLabels.value,
                corTema:         ddCorGuia.selection ? ddCorGuia.selection.text : 'Ciano',
                useNativeGuides: chkNativeGuides.value
            };
        }

        function applyParamsToUI(p) {
            if(!p) return;
            eGridName.text=p.gridName||'GRID';
            eTop.text   =String(p.margins.top);    eBottom.text=String(p.margins.bottom);
            eLeft.text  =String(p.margins.left);   eRight.text =String(p.margins.right);
            eCols.text  =String(p.columns);        eRows.text  =String(p.rows);
            eGutterH.text=String(p.gutterH);       eGutterV.text=String(p.gutterV);
            chkLock.value        =p.lockLayer!==false;
            chkEqualMargins.value=!!p.equalMargins;
            chkSameGutter.value  =p.sameGutter!==false;
            chkRoundPx.value     =!!p.roundToPixel;
            if(p.baselineGrid !== undefined) chkBaseline.value = !!p.baselineGrid;
            if(p.baselineLeading) eBaseline.text = String(p.baselineLeading);
            if(p.columnLabels !== undefined) chkLabels.value = !!p.columnLabels;
            if(p.useNativeGuides !== undefined) chkNativeGuides.value = !!p.useNativeGuides;
            if(p.corTema) {
                for (var ci = 0; ci < ddCorGuia.items.length; ci++) {
                    if (ddCorGuia.items[ci].text === p.corTema) {
                        ddCorGuia.selection = ci;
                        break;
                    }
                }
            }
            updateValidationState();
        }

        function updateSummary(params,selected,validation) {
            if(!validation.ok||selected.length===0){txtSummary.text='— Parâmetros inválidos —';return;}
            var ab=selected[0], pPt=paramsToPt(params), ta=calculateTypeArea(ab.rect,pPt.margins);
            if(!ta){txtSummary.text='— Área útil nula —';return;}
            var colW=roundUser(ptToUserUnit((ta.W-pPt.gutterH*(params.columns-1))/params.columns,docUnit),2);
            var rowH=roundUser(ptToUserUnit((ta.H-pPt.gutterV*(params.rows-1))/params.rows,docUnit),2);
            var taW =roundUser(ptToUserUnit(ta.W,docUnit),2);
            var taH =roundUser(ptToUserUnit(ta.H,docUnit),2);
            var ratio=roundUser(ta.W/ta.H,3);

            var baselineInfo = '';
            if (params.baselineGrid && params.baselineLeading >= 2) {
                var leadPt = params.baselineLeading;
                var rowHPt = convertToPt(rowH, docUnit);
                var linesInRow = Math.round(rowHPt / leadPt);
                var rem = Math.abs(rowHPt - (linesInRow * leadPt));
                var snapStatus = (rem < 0.05) ? (' (' + linesInRow + ' linhas exatas)') : (' (~' + roundUser(rowHPt / leadPt, 1) + ' linhas)');
                baselineInfo = '\nLinha de Base: ' + leadPt + ' pt' + snapStatus;
            }

            txtSummary.text=
                'Prancheta: '+ab.name+'\n'+
                'Mancha Gráfica: '+taW+' × '+taH+' '+docUnit+' (proporção '+ratio+')\n'+
                'Módulo: '+colW+' × '+rowH+' '+docUnit+'\n'+
                'Grid: '+params.columns+' col × '+params.rows+' lin'+
                baselineInfo;
        }

        function paintValidation(issues) {
            var errMap={};
            for(var i=0;i<issues.length;i++) errMap[issues[i].field]=true;
            lblTop.text   =fieldLabel('Margem topo ('+docUnit+'):', errMap.mTop||errMap.margins);
            lblBottom.text=fieldLabel('Base:',                      errMap.mBottom||errMap.margins);
            lblLeft.text  =fieldLabel('Margem esq ('+docUnit+'):',  errMap.mLeft||errMap.margins);
            lblRight.text =fieldLabel('Direita:',                   errMap.mRight||errMap.margins);
            lblCols.text  =fieldLabel('Colunas:',                   errMap.columns);
            lblRows.text  =fieldLabel('Linhas:',                    errMap.rows);
            lblGutterH.text=fieldLabel('Gutter H ('+docUnit+'):',   errMap.gutterH);
            lblGutterV.text=fieldLabel('V:',                        errMap.gutterV);
        }

        function hasActivePreview() {
            try {
                var l = doc.layers.getByName(CFG.previewLayerName);
                return (l !== null && l !== undefined);
            } catch (e) {
                return false;
            }
        }

        function updateValidationState() {
            var params=getParams();
            if(params.equalMargins){
                var topVal=params.margins.top;
                if(isFiniteNumber(topVal)){
                    eBottom.text=String(topVal); eLeft.text=String(topVal); eRight.text=String(topVal);
                    params.margins.bottom=topVal; params.margins.left=topVal; params.margins.right=topVal;
                }
            }
            if(params.sameGutter){
                var gH=params.gutterH;
                if(isFiniteNumber(gH)){eGutterV.text=String(gH);params.gutterV=gH;}
            }
            var selected=getSelectedArtboards();
            var validation=validateInputs(params,selected);
            paintValidation(validation.issues);
            updateSummary(params,selected,validation);

            if(validation.ok){
                setStatusOk(statusText, validation.message);
                btnApply.enabled=true; btnPreview.enabled=true; btnSaveFav.enabled=true;
                // Sincronização inteligente de Live Preview: se ativo, atualiza em tempo real
                if (hasActivePreview()) {
                    var prevLevel = app.userInteractionLevel;
                    app.userInteractionLevel = UserInteractionLevel.DONTDISPLAYALERTS;
                    try {
                        clearPreviewLayer();
                        applyGridToArtboards(params, selected, true);
                        app.redraw();
                    } catch (ePrev) {}
                    finally {
                        app.userInteractionLevel = prevLevel;
                    }
                }
            } else {
                setStatusError(statusText, validation.message);
                btnApply.enabled=false; btnPreview.enabled=false; btnSaveFav.enabled=false;
                if (hasActivePreview()) {
                    clearPreviewLayer();
                    app.redraw();
                }
            }
        }

        // ── EVENTOS ──
        btnAll.onClick    =function(){for(var i=0;i<lbBoards.items.length;i++)lbBoards.items[i].selected=true; updateValidationState();};
        btnNone.onClick   =function(){for(var i=0;i<lbBoards.items.length;i++)lbBoards.items[i].selected=false;updateValidationState();};
        btnActive.onClick =function(){var idx=getActiveArtboardIndex();for(var i=0;i<lbBoards.items.length;i++)lbBoards.items[i].selected=(i===idx);updateValidationState();};
        btnRefresh.onClick=function(){rebuildArtboardList();updateValidationState();};
        lbBoards.onChange =updateValidationState;

        ddPreset.onChange=function(){
            if(!ddPreset.selection||ddPreset.selection.index===0){txtTip.text=getTipText();return;}
            var preset=presetMap[ddPreset.selection.index], current=getParams();
            current.columns=preset.data.columns; current.rows=preset.data.rows;
            current.gutterH=preset.data.gutterH; current.gutterV=preset.data.gutterV;
            current.margins=clone(preset.data.margins); current.roundToPixel=!!preset.data.roundToPixel;
            if(preset.data.baselineGrid !== undefined) current.baselineGrid = preset.data.baselineGrid;
            if(preset.data.baselineLeading) current.baselineLeading = preset.data.baselineLeading;
            applyParamsToUI(current); txtTip.text=preset.tip;
        };

        btnSaveFav.onClick=function(){
            var params=getParams(), name=prompt('Nome do favorito:',params.gridName||'Meu Grid');
            if(!name)return;
            addOrReplaceFavorite({
                name:name, gridName:params.gridName, margins:clone(params.margins),
                columns:params.columns, rows:params.rows, gutterH:params.gutterH, gutterV:params.gutterV,
                lockLayer:params.lockLayer, equalMargins:params.equalMargins, sameGutter:params.sameGutter,
                roundToPixel:params.roundToPixel, baselineGrid:params.baselineGrid, baselineLeading:params.baselineLeading,
                columnLabels:params.columnLabels, corTema:params.corTema, useNativeGuides:params.useNativeGuides
            });
            refreshFavoritesUI(); setStatusNeutral(statusText,'✅ Favorito salvo: '+name);
        };
        ddFav.onChange   =function(){if(!ddFav.selection||ddFav.selection.index===0)return;var f=loadFavorites();if(f[ddFav.selection.index-1])applyParamsToUI(f[ddFav.selection.index-1]);};
        ddRecent.onChange=function(){if(!ddRecent.selection||ddRecent.selection.index===0)return;var r=loadRecents();if(r[ddRecent.selection.index-1])applyParamsToUI(r[ddRecent.selection.index-1]);};

        chkEqualMargins.onClick=updateValidationState; chkSameGutter.onClick=updateValidationState;
        chkLock.onClick=updateValidationState; chkRoundPx.onClick=updateValidationState;
        chkBaseline.onClick=updateValidationState; chkLabels.onClick=updateValidationState;
        chkNativeGuides.onClick=updateValidationState; ddCorGuia.onChange=updateValidationState;

        // Ajuste Matemático Canónico Müller-Brockmann (Snap to Baseline)
        btnSnapBaseline.onClick = function () {
            var selected = getSelectedArtboards();
            if (selected.length === 0) {
                alert('Selecione pelo menos uma prancheta na lista à esquerda.');
                return;
            }
            var leadPt = parseValue(eBaseline.text, false);
            if (!isFiniteNumber(leadPt) || leadPt < 2) {
                alert('Informe um valor de Leading válido (mínimo 2 pt) antes de ajustar.');
                eBaseline.active = true;
                return;
            }

            chkBaseline.value = true;
            var leadUser = ptToUserUnit(leadPt, docUnit);

            var ab = selected[0];
            var dims = abDimensions(ab.rect);
            var abHUser = ptToUserUnit(dims.H, docUnit);

            var mTop = parseValue(eTop.text, false);
            if (!isFiniteNumber(mTop) || mTop < 0) mTop = 0;

            var rows = parseValue(eRows.text, true);
            if (!isFiniteNumber(rows) || rows < 1) rows = 6;

            var curGutterV = parseValue(eGutterV.text, false);
            var gutterVLines = 1;
            if (isFiniteNumber(curGutterV) && curGutterV > 0) {
                gutterVLines = Math.max(1, Math.round(curGutterV / leadUser));
            }
            var gutTotal = (rows - 1) * (gutterVLines * leadUser);

            var curMBottom = parseValue(eBottom.text, false);
            if (!isFiniteNumber(curMBottom) || curMBottom < 0) curMBottom = mTop;

            var targetTaH = abHUser - mTop - curMBottom;
            var targetRowH = (targetTaH - gutTotal) / rows;
            var linesPerRow = Math.max(1, Math.round(targetRowH / leadUser));

            // Garante margem base positiva ou nula
            while (linesPerRow >= 1) {
                var rowHCalc = linesPerRow * leadUser;
                var taHCalc = (rows * rowHCalc) + gutTotal;
                var bottomCalc = abHUser - mTop - taHCalc;
                if (bottomCalc >= 0) break;
                linesPerRow--;
            }
            if (linesPerRow < 1) linesPerRow = 1;

            var finalRowH = linesPerRow * leadUser;
            var finalTaH = (rows * finalRowH) + gutTotal;
            var finalBottom = abHUser - mTop - finalTaH;

            eGutterV.text = String(roundUser(gutterVLines * leadUser, 2));
            eBottom.text = String(roundUser(finalBottom, 2));
            chkSameGutter.value = false;

            txtTip.text = 'Ajuste Canónico: ' + linesPerRow + ' linhas de base por módulo (' + roundUser(finalRowH, 2) + ' ' + docUnit + ') com gutter V de ' + gutterVLines + ' linha(s).';
            updateValidationState();
        };

        btn8pt.onClick=function(){apply8ptToFields(UI);chkRoundPx.value=true;txtTip.text='Modo 8pt aplicado. Grid mais amigo do design system.';updateValidationState();};

        var liveInputs=[eGridName,eTop,eBottom,eLeft,eRight,eCols,eRows,eGutterH,eGutterV,eBaseline];
        for(var li=0;li<liveInputs.length;li++) liveInputs[li].onChanging=updateValidationState;

        btnReset.onClick=function(){applyParamsToUI(getDefaultValues());ddPreset.selection=0;txtTip.text=getTipText();};

        btnPreview.onClick=function(){
            var params=getParams(),selected=getSelectedArtboards(),validation=validateInputs(params,selected);
            if(!validation.ok){updateValidationState();return;}
            var prev=app.userInteractionLevel; app.userInteractionLevel=UserInteractionLevel.DONTDISPLAYALERTS;
            try{
                clearPreviewLayer(); applyGridToArtboards(params,selected,true); app.redraw();
                setStatusOk(statusText,'Preview atualizado em '+selected.length+' prancheta(s).');
                btnPreview.text='↻ Atualizar Preview';
            } catch(e){alert('Erro no preview:\n'+e.message);}
            finally{app.userInteractionLevel=prev;}
        };

        btnApply.onClick=function(){
            var params=getParams(),selected=getSelectedArtboards(),validation=validateInputs(params,selected);
            if(!validation.ok){updateValidationState();return;}
            var prev=app.userInteractionLevel; app.userInteractionLevel=UserInteractionLevel.DONTDISPLAYALERTS;
            try{
                clearPreviewLayer(); var result=applyGridToArtboards(params,selected,false); app.redraw();
                saveLastPreset(params); pushRecent(params,params.gridName); refreshRecentsUI();
                setStatusOk(statusText,'Grid aplicado em '+result.count+' prancheta(s).');
                btnPreview.text='Pré-visualizar';
            } catch(e){alert('Erro ao aplicar grid:\n'+e.message+(e.line?'\nLinha: '+e.line:''));}
            finally{app.userInteractionLevel=prev;}
        };

        btnRemove.onClick=function(){
            if(!confirm('Remover todas as camadas de grid do documento?'))return;
            var prev=app.userInteractionLevel; app.userInteractionLevel=UserInteractionLevel.DONTDISPLAYALERTS;
            try{removeAllGridLayers(true);app.redraw();setStatusNeutral(statusText,'Todos os grids removidos.');btnPreview.text='Pré-visualizar';}
            catch(e){alert('Erro:\n'+e.message);}
            finally{app.userInteractionLevel=prev;}
        };

        btnClose.onClick=function(){try{clearPreviewLayer();app.redraw();}catch(e){}w.close();};
        w.onClose=function(){try{clearPreviewLayer();app.redraw();}catch(e){}};

        // ── INICIALIZAÇÃO ──
        updateValidationState();
        txtTip.text=getTipText();
        w.center();
        w.show();
    }

    try { showDialog(); }
    catch(e) { alert('Erro em '+CFG.scriptName+':\n'+e.message+(e.line?'\nLinha: '+e.line:'')); }

})();