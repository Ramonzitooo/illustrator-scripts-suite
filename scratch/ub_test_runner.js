/**
 * ub_test_runner.js — Suite de Testes Comportamentais (TDD / ub-mode)
 * Executa os 8 scripts Adobe Illustrator em um ambiente Mock DOM completo (Node VM)
 * e verifica comportamento real, Boundary Discipline, Idempotência e Pré-Impressão.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');

// ============================================================================
// MOCK ADOBE ILLUSTRATOR DOM + SCRIPTUI ENGINE
// ============================================================================
function createIllustratorSandbox(customSetup) {
    const alerts = [];
    const prefs = {};

    function RGBColor() { this.typename = 'RGBColor'; this.red = 0; this.green = 0; this.blue = 0; }
    function CMYKColor() { this.typename = 'CMYKColor'; this.cyan = 0; this.magenta = 0; this.yellow = 0; this.black = 0; }
    function GrayColor() { this.typename = 'GrayColor'; this.gray = 0; }
    function NoColor() { this.typename = 'NoColor'; }
    function SpotColor() {
        this.typename = 'SpotColor';
        this.tint = 100;
        this.spot = { name: 'PANTONE 185 C', color: new RGBColor() };
    }
    function GradientColor() {
        this.typename = 'GradientColor';
        this.origin = [0, 0];
        this.angle = 0;
        this.length = 100;
        this.gradient = {
            type: 'LinearGradient',
            gradientStops: [
                { rampPoint: 0, color: Object.assign(new RGBColor(), { red: 0, green: 0, blue: 0 }) },
                { rampPoint: 100, color: Object.assign(new RGBColor(), { red: 255, green: 255, blue: 255 }) }
            ]
        };
    }

    function createPathItem(parentLayerOrGroup, top = 100, left = 0, width = 50, height = 50) {
        const item = {
            typename: 'PathItem',
            name: '',
            parent: parentLayerOrGroup,
            layer: parentLayerOrGroup && parentLayerOrGroup.typename === 'Layer' ? parentLayerOrGroup : (parentLayerOrGroup ? parentLayerOrGroup.layer : null),
            locked: false,
            hidden: false,
            guides: false,
            clipping: false,
            filled: true,
            fillColor: Object.assign(new RGBColor(), { red: 20, green: 40, blue: 80 }),
            stroked: false,
            strokeColor: new NoColor(),
            strokeWidth: 1,
            opacity: 100,
            top: top,
            left: left,
            width: width,
            height: height,
            get geometricBounds() {
                return [this.left, this.top, this.left + this.width, this.top - this.height];
            },
            setEntirePath(pts) {
                this._points = pts;
                if (pts && pts.length >= 2) {
                    const xs = pts.map(p => p[0]);
                    const ys = pts.map(p => p[1]);
                    this.left = Math.min(...xs);
                    this.top = Math.max(...ys);
                    this.width = Math.max(...xs) - this.left;
                    this.height = this.top - Math.min(...ys);
                }
            },
            rotate(deg) {
                this._rotated = (this._rotated || 0) + deg;
            },
            resize(sx, sy) {
                this.width *= (sx / 100);
                this.height *= (sy / 100);
            },
            translate(dx, dy) {
                this.left += dx;
                this.top += dy;
            },
            duplicate(targetContainer) {
                const copy = createPathItem(targetContainer || parentLayerOrGroup, this.top, this.left, this.width, this.height);
                if (targetContainer && targetContainer.pageItems) targetContainer.pageItems.push(copy);
                return copy;
            },
            zOrder() {},
            moveToBeginning(target) {
                this. removeFromParent();
                this.parent = target;
                if (target.pageItems) target.pageItems.unshift(this);
            },
            move(target) {
                this.removeFromParent();
                this.parent = target;
                if (target.pageItems) target.pageItems.push(this);
            },
            removeFromParent() {
                if (this.parent && this.parent.pageItems) {
                    const idx = this.parent.pageItems.indexOf(this);
                    if (idx >= 0) this.parent.pageItems.splice(idx, 1);
                }
                if (this.parent && this.parent.pathItems) {
                    const idx = this.parent.pathItems.indexOf(this);
                    if (idx >= 0) this.parent.pathItems.splice(idx, 1);
                }
            },
            remove() {
                this.removeFromParent();
            }
        };
        return item;
    }

    function createTextFrame(parentContainer, contents = 'TEXTO', top = 200, left = 50, width = 100, height = 24) {
        const tf = {
            typename: 'TextFrame',
            name: '',
            contents: contents,
            kind: 'PointText',
            parent: parentContainer,
            layer: parentContainer && parentContainer.typename === 'Layer' ? parentContainer : (parentContainer ? parentContainer.layer : null),
            locked: false,
            hidden: false,
            opacity: 100,
            top: top,
            left: left,
            width: width,
            height: height,
            position: [left, top],
            textRange: {
                characterAttributes: {
                    size: 12,
                    fillColor: Object.assign(new RGBColor(), { red: 0, green: 0, blue: 0 }),
                    strokeColor: new NoColor(),
                    textFont: { name: 'ArialMT', family: 'Arial', style: 'Regular' }
                },
                paragraphAttributes: {
                    justification: 'center'
                }
            },
            get geometricBounds() {
                return [this.left, this.top, this.left + this.width, this.top - this.height];
            },
            resize(sx, sy) {
                this.width *= (sx / 100);
                this.height *= (sy / 100);
            },
            translate(dx, dy) {
                this.left += dx;
                this.top += dy;
            },
            rotate(deg) {
                if (Math.abs(deg) === 90) {
                    const tmp = this.width;
                    this.width = this.height;
                    this.height = tmp;
                }
            },
            createOutline() {
                const grp = createContainer('GroupItem', this.parent);
                grp.left = this.left;
                grp.top = this.top;
                grp.width = this.width;
                grp.height = this.height;
                this.remove();
                return grp;
            },
            moveToBeginning(target) {
                this.remove();
                this.parent = target;
                if (target.pageItems) target.pageItems.unshift(this);
            },
            move(target) {
                this.remove();
                this.parent = target;
                if (target.pageItems) target.pageItems.push(this);
            },
            remove() {
                if (this.parent && this.parent.pageItems) {
                    const i = this.parent.pageItems.indexOf(this);
                    if (i >= 0) this.parent.pageItems.splice(i, 1);
                }
                if (this.parent && this.parent.textFrames) {
                    const i = this.parent.textFrames.indexOf(this);
                    if (i >= 0) this.parent.textFrames.splice(i, 1);
                }
            }
        };
        return tf;
    }

    function createContainer(typename, parent) {
        const container = {
            typename: typename,
            name: '',
            parent: parent || null,
            layer: typename === 'Layer' ? null : (parent && parent.typename === 'Layer' ? parent : (parent ? parent.layer : null)),
            locked: false,
            visible: true,
            hidden: false,
            printable: true,
            clipped: false,
            left: 0,
            top: 0,
            width: 100,
            height: 100,
            pageItems: [],
            pathItems: [],
            groupItems: [],
            textFrames: [],
            compoundPathItems: [],
            get geometricBounds() {
                return [this.left, this.top, this.left + this.width, this.top - this.height];
            },
            translate(dx, dy) {
                this.left += dx;
                this.top += dy;
            },
            rotate(deg) {
                this._rotated = (this._rotated || 0) + deg;
            },
            moveToBeginning(target) {
                this.remove();
                this.parent = target;
                if (target.pageItems) target.pageItems.unshift(this);
            },
            remove() {
                if (this.parent && this.parent.layers) {
                    const idx = this.parent.layers.indexOf(this);
                    if (idx >= 0) this.parent.layers.splice(idx, 1);
                }
                if (this.parent && this.parent.pageItems) {
                    const idx = this.parent.pageItems.indexOf(this);
                    if (idx >= 0) this.parent.pageItems.splice(idx, 1);
                }
                if (this.parent && this.parent.groupItems) {
                    const idx = this.parent.groupItems.indexOf(this);
                    if (idx >= 0) this.parent.groupItems.splice(idx, 1);
                }
            }
        };
        if (typename === 'Layer') container.layer = container;

        container.pathItems.add = function () {
            const p = createPathItem(container);
            container.pathItems.push(p);
            container.pageItems.push(p);
            return p;
        };
        container.pathItems.rectangle = function (top, left, width, height) {
            const p = createPathItem(container, top, left, width, height);
            container.pathItems.push(p);
            container.pageItems.push(p);
            return p;
        };
        container.pathItems.roundedRectangle = function (top, left, width, height) {
            const p = createPathItem(container, top, left, width, height);
            container.pathItems.push(p);
            container.pageItems.push(p);
            return p;
        };
        container.pathItems.ellipse = function (top, left, width, height) {
            const p = createPathItem(container, top, left, width, height);
            container.pathItems.push(p);
            container.pageItems.push(p);
            return p;
        };
        container.groupItems.add = function () {
            const g = createContainer('GroupItem', container);
            container.groupItems.push(g);
            container.pageItems.push(g);
            return g;
        };
        container.textFrames.add = function () {
            const tf = createTextFrame(container);
            container.textFrames.push(tf);
            container.pageItems.push(tf);
            return tf;
        };
        container.textFrames.pointText = function (pos) {
            const tf = createTextFrame(container, '', pos[1], pos[0]);
            container.textFrames.push(tf);
            container.pageItems.push(tf);
            return tf;
        };
        container.compoundPathItems.add = function () {
            const cp = createContainer('CompoundPathItem', container);
            cp.filled = true;
            cp.stroked = false;
            container.compoundPathItems.push(cp);
            container.pageItems.push(cp);
            return cp;
        };

        return container;
    }

    const doc = {
        name: 'TestDoc.ai',
        documentColorSpace: 'RGB',
        rulerUnits: 'Millimeters',
        documentBleedTopOffset: 0,
        artboards: [
            { name: 'Artboard 1', artboardRect: [0, 800, 600, 0] },
            { name: 'Artboard 2', artboardRect: [700, 800, 1300, 0] }
        ],
        layers: [],
        selection: [],
        swatches: [],
        swatchGroups: [],
        textFrames: [],
        get pageItems() {
            const all = [];
            function collect(c) {
                for (let i = 0; i < c.pageItems.length; i++) {
                    const it = c.pageItems[i];
                    all.push(it);
                    if (it.pageItems) collect(it);
                }
            }
            for (let l = 0; l < this.layers.length; l++) collect(this.layers[l]);
            return all;
        },
        get pathItems() {
            return this.pageItems.filter(i => i.typename === 'PathItem');
        },
        get groupItems() {
            return this.pageItems.filter(i => i.typename === 'GroupItem');
        }
    };

    let activeAbIdx = 0;
    doc.artboards.getActiveArtboardIndex = () => activeAbIdx;
    doc.artboards.setActiveArtboardIndex = (idx) => { activeAbIdx = idx; };

    doc.layers.add = function () {
        const l = createContainer('Layer', doc);
        doc.layers.unshift(l);
        return l;
    };
    doc.layers.getByName = function (name) {
        const found = doc.layers.find(l => l.name === name);
        if (!found) throw new Error('Layer not found: ' + name);
        return found;
    };

    const defaultLayer = doc.layers.add();
    defaultLayer.name = 'Layer 1';
    doc.activeLayer = defaultLayer;

    // Default Swatches including a SpotColor (Pantone)
    const spotSwatchColor = new SpotColor();
    spotSwatchColor.tint = 80;
    spotSwatchColor.spot = {
        name: 'PANTONE 185 C',
        color: Object.assign(new RGBColor(), { red: 230, green: 40, blue: 50 })
    };
    const defaultSwatches = [
        { name: '[Nenhum]', color: new NoColor() },
        { name: '[Registro]', color: new NoColor() },
        { name: 'PANTONE 185 C', color: spotSwatchColor },
        { name: 'Azul Corporativo', color: Object.assign(new RGBColor(), { red: 10, green: 80, blue: 200 }) }
    ];
    doc.swatches = defaultSwatches.slice();
    doc.swatches.add = function () {
        const s = { name: '', color: new RGBColor() };
        doc.swatches.push(s);
        return s;
    };
    doc.swatches.getByName = function (name) {
        const found = doc.swatches.find(s => s.name === name);
        if (!found) throw new Error('Swatch not found: ' + name);
        return found;
    };

    doc.swatchGroups = [
        {
            name: 'Grupo Pantone',
            getAllSwatches() {
                return [defaultSwatches[2], defaultSwatches[3]];
            },
            addSwatch() {}
        }
    ];
    doc.swatchGroups.add = function () {
        const sg = { name: '', getAllSwatches: () => [], addSwatch: () => {} };
        doc.swatchGroups.push(sg);
        return sg;
    };

    // ScriptUI Window Mock
    const createdWindows = [];
    function createControl(type, text, props) {
        const ctrl = {
            type: type,
            text: text !== undefined && text !== null ? String(text) : '',
            value: typeof text === 'boolean' ? text : (typeof text === 'number' ? text : false),
            visible: true,
            enabled: true,
            active: false,
            characters: 8,
            justify: 'left',
            orientation: 'row',
            alignChildren: 'left',
            alignment: 'left',
            spacing: 4,
            margins: 4,
            preferredSize: { width: 100, height: 24 },
            minimumSize: { width: 0, height: 0 },
            maximumSize: { width: 1000, height: 1000 },
            children: [],
            items: [],
            selection: null,
            properties: props || {},
            layout: { layout() {} },
            graphics: {
                font: { name: 'Segoe UI' },
                BrushType: { SOLID_COLOR: 1 },
                PenType: { SOLID_COLOR: 1 },
                newBrush: () => ({}),
                newPen: () => ({}),
                newPath: () => {},
                rectPath: () => {},
                ellipsePath: () => {},
                moveTo: () => {},
                lineTo: () => {},
                closePath: () => {},
                fillPath: () => {},
                strokePath: () => {},
                drawString: () => {}
            },
            notify(ev) {
                if (ev === 'onDraw' && typeof this.onDraw === 'function') this.onDraw();
            },
            add(childType, bounds, childText, childProps) {
                if ((this.type === 'dropdownlist' || this.type === 'listbox') && childType === 'item') {
                    const itemObj = {
                        text: String(bounds),
                        index: this.items.length,
                        selected: false
                    };
                    this.items.push(itemObj);
                    return itemObj;
                }
                const c = createControl(childType, childText, childProps);
                if (childType === 'slider') {
                    c.value = typeof childText === 'number' ? childText : 0;
                    c.minvalue = typeof childProps === 'number' ? childProps : 0;
                }
                if (childType === 'dropdownlist' && Array.isArray(childText)) {
                    c.text = '';
                    childText.forEach((t, idx) => {
                        c.items.push({ text: String(t), index: idx });
                    });
                }
                let selIndex = 0;
                if (childType === 'dropdownlist') {
                    Object.defineProperty(c, 'selection', {
                        get() {
                            return c.items[selIndex] || null;
                        },
                        set(v) {
                            if (v === null) selIndex = -1;
                            else if (typeof v === 'number') selIndex = v;
                            else if (v && typeof v.index === 'number') selIndex = v.index;
                        }
                    });
                }
                this.children.push(c);
                return c;
            },
            removeAll() {
                this.items = [];
            },
            remove(child) {
                const idx = this.children.indexOf(child);
                if (idx >= 0) this.children.splice(idx, 1);
            }
        };
        return ctrl;
    }

    function Window(type, title) {
        const win = createControl('window', title);
        win._closeCode = 0;
        win.center = function () {};
        win.close = function (code) {
            win._closeCode = code || 0;
            if (typeof win.onClose === 'function') win.onClose();
        };
        win.show = function () {
            if (typeof win.onShow === 'function') win.onShow();
            if (customSetup && typeof customSetup.onWindowShow === 'function') {
                customSetup.onWindowShow(win, sandbox);
            } else {
                // Default: click OK button
                const okBtn = findControl(win, c => c.type === 'button' && (c.properties.name === 'ok' || /Criar|Gerar|Blocar|Aplicar/i.test(c.text)));
                if (okBtn && typeof okBtn.onClick === 'function') okBtn.onClick();
            }
            return win._closeCode;
        };
        createdWindows.push(win);
        return win;
    }

    function findControl(root, predicate) {
        if (predicate(root)) return root;
        for (let i = 0; i < (root.children || []).length; i++) {
            const found = findControl(root.children[i], predicate);
            if (found) return found;
        }
        return null;
    }

    function findAllControls(root, predicate, out = []) {
        if (predicate(root)) out.push(root);
        for (let i = 0; i < (root.children || []).length; i++) {
            findAllControls(root.children[i], predicate, out);
        }
        return out;
    }

    const sandbox = {
        app: {
            name: 'Adobe Illustrator',
            version: '28.0.0',
            documents: [doc],
            activeDocument: doc,
            userInteractionLevel: 1,
            textFonts: [
                { name: 'ArialMT', family: 'Arial', style: 'Regular' },
                { name: 'Helvetica-Bold', family: 'Helvetica', style: 'Bold' }
            ],
            preferences: {
                getStringPreference: (k) => prefs[k] || '',
                setStringPreference: (k, v) => { prefs[k] = String(v); },
                getIntegerPreference: (k) => parseInt(prefs[k] || '0', 10),
                setIntegerPreference: (k, v) => { prefs[k] = String(v); }
            },
            redraw() {},
            executeMenuCommand() {},
            showColorPicker(c) { return true; }
        },
        $: { os: 'Windows 11' },
        DocumentColorSpace: { RGB: 'RGB', CMYK: 'CMYK' },
        RulerUnits: {
            Millimeters: 'Millimeters',
            Centimeters: 'Centimeters',
            Inches: 'Inches',
            Pixels: 'Pixels',
            Picas: 'Picas',
            Points: 'Points'
        },
        UserInteractionLevel: { DONTDISPLAYALERTS: 0, DISPLAYALERTS: 1 },
        Transformation: {
            TOPLEFT: 'TOPLEFT',
            CENTER: 'CENTER',
            DOCUMENTORIGIN: 'DOCUMENTORIGIN'
        },
        ElementPlacement: {
            PLACEATBEGINNING: 'PLACEATBEGINNING',
            PLACEATEND: 'PLACEATEND',
            INSIDE: 'INSIDE'
        },
        ZOrderMethod: { BRINGTOFRONT: 'BRINGTOFRONT' },
        GradientType: { LINEAR: 'LinearGradient', RADIAL: 'RadialGradient' },
        PointType: { POINTTEXT: 'PointText', AREATEXT: 'AreaText' },
        Justification: { CENTER: 'center', LEFT: 'left', RIGHT: 'right' },
        RGBColor,
        CMYKColor,
        GrayColor,
        NoColor,
        SpotColor,
        GradientColor,
        Window,
        ScriptUI: {
            FontStyle: { BOLD: 'BOLD', REGULAR: 'REGULAR', ITALIC: 'ITALIC' },
            newFont: (name, style, size) => ({ name, style, size }),
            environment: { keyboardState: { keyName: '' } }
        },
        File: function (p) {
            this.fsName = p || 'mock.txt';
            this.exists = false;
            this.encoding = 'UTF-8';
            this.open = () => true;
            this.read = () => '';
            this.readln = () => '';
            this.write = () => {};
            this.close = () => {};
        },
        Folder: Object.assign(function (p) {
            this.fsName = p || '/tmp';
            this.exists = true;
            this.create = () => true;
        }, { userData: '/tmp' }),
        alert: (msg) => { alerts.push(String(msg)); },
        confirm: () => true,
        prompt: () => 'Teste',
        // Helpers exposed for test assertions
        _doc: doc,
        _alerts: alerts,
        _prefs: prefs,
        _createdWindows: createdWindows,
        _findControl: findControl,
        _findAllControls: findAllControls,
        _createPathItem: createPathItem,
        _createTextFrame: createTextFrame,
        _createContainer: createContainer
    };
    sandbox.File.openDialog = () => null;
    sandbox.File.decode = (s) => s;

    if (customSetup && typeof customSetup.init === 'function') {
        customSetup.init(sandbox);
    }

    return sandbox;
}

function runScript(relPath, customSetup) {
    const fullPath = path.join(ROOT, relPath);
    const rawCode = fs.readFileSync(fullPath, 'utf8');
    const cleanJs = rawCode.replace(/^#.*$/gm, '// directive');
    const sandbox = createIllustratorSandbox(customSetup);
    vm.createContext(sandbox);
    vm.runInContext(cleanJs, sandbox, { filename: relPath });
    return sandbox;
}

// ============================================================================
// TEST RUNNER
// ============================================================================
let passed = 0;
let failed = 0;

function test(name, fn) {
    try {
        fn();
        console.log(`  ✔ PASS: ${name}`);
        passed++;
    } catch (err) {
        console.error(`  ✖ FAIL: ${name}`);
        console.error(`    Reason: ${err.message}`);
        failed++;
    }
}

console.log('='.repeat(78));
console.log(' UB-MODE TDD SUITE — TESTES COMPORTAMENTAIS DOS 8 SCRIPTS');
console.log('='.repeat(78));

// ----------------------------------------------------------------------------
// 1. MARGENS: Guias-de-Margem.jsx
// ----------------------------------------------------------------------------
console.log('\n[1/8] MARGENS/src/Guias-de-Margem.jsx');

test('1.1 Crop Marks devem ser desenhadas mesmo quando Guias de Sangria estiverem desmarcadas', () => {
    const sb = runScript('MARGENS/src/Guias-de-Margem.jsx', {
        onWindowShow(win, s) {
            const chkBleed = s._findControl(win, c => c.type === 'checkbox' && /Sangria/i.test(c.text));
            const chkCrop = s._findControl(win, c => c.type === 'checkbox' && /Marcas de Corte/i.test(c.text));
            const btnOk = s._findControl(win, c => c.type === 'button' && c.properties.name === 'ok');
            chkBleed.value = false;
            chkCrop.value = true;
            btnOk.onClick();
        }
    });
    const layer = sb._doc.layers.find(l => l.name === 'Guias de Margem');
    assert(layer, 'Camada Guias de Margem deve existir');
    // 4 guias de margem + 8 marcas de corte = 12 itens
    assert.strictEqual(layer.pageItems.length, 12, `Esperado 12 itens (4 guias + 8 marcas de corte), mas obteve ${layer.pageItems.length}`);
});

test('1.2 Desmarcar "Substituir existentes" deve preservar guias anteriores na camada', () => {
    const sb = runScript('MARGENS/src/Guias-de-Margem.jsx', {
        init(s) {
            const existingLayer = s._doc.layers.add();
            existingLayer.name = 'Guias de Margem';
            existingLayer.pathItems.add();
            existingLayer.pathItems.add();
        },
        onWindowShow(win, s) {
            const chkSub = s._findControl(win, c => c.type === 'checkbox' && /Substituir existentes/i.test(c.text));
            const chkBleed = s._findControl(win, c => c.type === 'checkbox' && /Sangria/i.test(c.text));
            const chkCrop = s._findControl(win, c => c.type === 'checkbox' && /Marcas de Corte/i.test(c.text));
            const btnOk = s._findControl(win, c => c.type === 'button' && c.properties.name === 'ok');
            chkSub.value = false;
            chkBleed.value = false;
            chkCrop.value = false;
            btnOk.onClick();
        }
    });
    const layer = sb._doc.layers.find(l => l.name === 'Guias de Margem');
    assert.strictEqual(layer.pageItems.length, 6, `Esperado 6 itens (2 preservados + 4 novos), mas obteve ${layer.pageItems.length}`);
});

test('1.3 Camada de preview _GUIAS_PREVIEW_TEMP deve ser printable=false e removida ao cancelar', () => {
    let previewPrintable = null;
    const sb = runScript('MARGENS/src/Guias-de-Margem.jsx', {
        onWindowShow(win, s) {
            const prevLayer = s._doc.layers.find(l => l.name === '_GUIAS_PREVIEW_TEMP');
            if (prevLayer) previewPrintable = prevLayer.printable;
            const btnCancel = s._findControl(win, c => c.type === 'button' && c.properties.name === 'cancel');
            btnCancel.onClick();
        }
    });
    assert.strictEqual(previewPrintable, false, 'Camada _GUIAS_PREVIEW_TEMP deve ter printable = false');
    const leftover = sb._doc.layers.find(l => l.name === '_GUIAS_PREVIEW_TEMP');
    assert(!leftover, 'Camada _GUIAS_PREVIEW_TEMP deve ser removida ao cancelar');
});

// ----------------------------------------------------------------------------
// 2. TEXTO BLOCADO: BLOCK TEXT.jsx
// ----------------------------------------------------------------------------
console.log('\n[2/8] TEXTO BLOCADO/src/BLOCK TEXT.jsx');

test('2.1 Boundary Discipline: deve aceitar separador decimal com vírgula em Largura ("250,5") e Espaçamento ("7,5")', () => {
    const sb = runScript('TEXTO BLOCADO/src/BLOCK TEXT.jsx', {
        init(s) {
            const l = s._doc.activeLayer;
            const tf1 = l.textFrames.add(); tf1.contents = 'LINHA UM'; tf1.top = 300; tf1.left = 50; tf1.width = 100; tf1.height = 20;
            const tf2 = l.textFrames.add(); tf2.contents = 'LINHA DOIS'; tf2.top = 250; tf2.left = 50; tf2.width = 80; tf2.height = 20;
            s._doc.selection = [tf1, tf2];
        },
        onWindowShow(win, s) {
            const edits = s._findAllControls(win, c => c.type === 'edittext');
            const dds = s._findAllControls(win, c => c.type === 'dropdownlist');
            edits[0].text = '250,5';
            edits[1].text = '7,5';
            dds[0].selection = 0; // pt
            dds[1].selection = 0; // pt
            const btnOk = s._findControl(win, c => c.type === 'button' && (c.properties.name === 'ok' || /Gerar QR|Aplicar Grid/i.test(c.text)));
            btnOk.onClick();
        }
    });
    assert.strictEqual(sb._prefs['BLOCKTEXT_v3_width'], '250.5', `Largura salva esperada '250.5', obteve '${sb._prefs['BLOCKTEXT_v3_width']}'`);
    assert.strictEqual(sb._prefs['BLOCKTEXT_v3_spacing'], '7.5', `Espaçamento salvo esperado '7.5', obteve '${sb._prefs['BLOCKTEXT_v3_spacing']}'`);
});

test('2.2 Live Preview silencioso: digitar valor temporariamente vazio não deve disparar alert modal durante onChange', () => {
    const sb = runScript('TEXTO BLOCADO/src/BLOCK TEXT.jsx', {
        init(s) {
            const l = s._doc.activeLayer;
            const tf1 = l.textFrames.add(); tf1.top = 300; tf1.width = 100;
            const tf2 = l.textFrames.add(); tf2.top = 250; tf2.width = 80;
            s._doc.selection = [tf1, tf2];
        },
        onWindowShow(win, s) {
            const edits = s._findAllControls(win, c => c.type === 'edittext');
            edits[0].text = '';
            if (edits[0].onChange) edits[0].onChange();
            const btnCancel = s._findControl(win, c => c.type === 'button' && c.properties.name === 'cancel');
            btnCancel.onClick();
        }
    });
    assert.strictEqual(sb._alerts.length, 0, `Nenhum alert deve disparar durante Live Preview, mas disparou: ${sb._alerts.join(' | ')}`);
});

test('2.3 Suporte a Amostras do Documento (Swatches) incluindo SpotColor na alternância de cores por linha', () => {
    let tf1Color = null;
    runScript('TEXTO BLOCADO/src/BLOCK TEXT.jsx', {
        init(s) {
            const l = s._doc.activeLayer;
            const tf1 = l.textFrames.add(); tf1.top = 300; tf1.width = 100;
            const tf2 = l.textFrames.add(); tf2.top = 250; tf2.width = 80;
            s._doc.selection = [tf1, tf2];
        },
        onWindowShow(win, s) {
            const chkCol = s._findControl(win, c => c.type === 'checkbox' && /Colorir linhas/i.test(c.text));
            const dds = s._findAllControls(win, c => c.type === 'dropdownlist');
            const ddPal = dds[2];
            const swatchIdx = ddPal.items.findIndex(it => /Amostras|Swatches/i.test(it.text));
            assert(swatchIdx >= 0, 'Dropdown de paletas deve incluir Amostras do Documento (Swatches)');
            chkCol.value = true;
            ddPal.selection = swatchIdx;
            const btnOk = s._findControl(win, c => c.type === 'button' && (c.properties.name === 'ok' || /Gerar QR|Aplicar Grid/i.test(c.text)));
            btnOk.onClick();
            tf1Color = s._doc.selection[0].textRange.characterAttributes.fillColor;
        }
    });
    assert(tf1Color && tf1Color.typename === 'SpotColor', 'Primeira linha deve receber a amostra SpotColor do documento');
});

// ----------------------------------------------------------------------------
// 3. NUVEM DE PALAVRAS: Nuvem-de-Palavras.jsx
// ----------------------------------------------------------------------------
console.log('\n[3/8] NUVEM DE PALAVRAS/src/Nuvem-de-Palavras.jsx');

test('3.1 Boundary Discipline: deve aceitar vírgula decimal em tamanhos de fonte ("14,5" / "68,5") e respiros ("4,5")', () => {
    let minApplied = Infinity;
    const sb = runScript('NUVEM DE PALAVRAS/src/Nuvem-de-Palavras.jsx', {
        onWindowShow(win, s) {
            const edits = s._findAllControls(win, c => c.type === 'edittext');
            // edits: [rawText, minLen, topN, customStop, minSize, maxSize, logoPad, padding]
            edits[4].text = '14,5';
            edits[5].text = '68,5';
            edits[7].text = '4,5';
            const btnOk = s._findControl(win, c => c.type === 'button' && (c.properties.name === 'ok' || /Gerar QR|Aplicar Grid/i.test(c.text)));
            btnOk.onClick();
        }
    });
    const layer = sb._doc.layers.find(l => l.name === 'Nuvem de Palavras');
    assert(layer, 'Camada Nuvem de Palavras deve ser criada');
    const grp = layer.groupItems[0];
    assert(grp && grp.textFrames.length > 0, 'Deve gerar textFrames na nuvem');
    grp.textFrames.forEach(tf => {
        if (tf.textRange.characterAttributes.size < minApplied) {
            minApplied = tf.textRange.characterAttributes.size;
        }
    });
    assert(Math.abs(minApplied - 14.5) < 0.01, `Menor fonte aplicada esperada 14.5pt, mas obteve ${minApplied}pt`);
});

test('3.2 Camada de preview __Nuvem_Preview_Temp__ deve ter printable=false e ser removida ao cancelar', () => {
    let previewPrintable = null;
    const sb = runScript('NUVEM DE PALAVRAS/src/Nuvem-de-Palavras.jsx', {
        onWindowShow(win, s) {
            const prevLayer = s._doc.layers.find(l => l.name === '__Nuvem_Preview_Temp__');
            if (prevLayer) previewPrintable = prevLayer.printable;
            const btnCancel = s._findControl(win, c => c.type === 'button' && c.properties.name === 'cancel');
            btnCancel.onClick();
        }
    });
    assert.strictEqual(previewPrintable, false, 'Camada __Nuvem_Preview_Temp__ deve ter printable = false');
    const leftover = sb._doc.layers.find(l => l.name === '__Nuvem_Preview_Temp__');
    assert(!leftover, 'Camada __Nuvem_Preview_Temp__ deve ser removida ao cancelar');
});

// ----------------------------------------------------------------------------
// 4. HALFTONE: Halftone.jsx
// ----------------------------------------------------------------------------
console.log('\n[4/8] HALFTONE/src/Halftone.jsx');

test('4.1 Boundary Discipline: deve aceitar vírgula decimal em Espaço ("10,5"), Tam. Mín ("1,5") e Tam. Máx ("8,5")', () => {
    let generatedSizes = [];
    const sb = runScript('HALFTONE/src/Halftone.jsx', {
        init(s) {
            const p = s._doc.activeLayer.pathItems.rectangle(100, 0, 40, 40);
            // Branco puro (luminância 1.0 -> t = 0 -> minSize)
            p.fillColor = Object.assign(new s.RGBColor(), { red: 255, green: 255, blue: 255 });
            s._doc.selection = [p];
        },
        onWindowShow(win, s) {
            const edits = s._findAllControls(win, c => c.type === 'edittext');
            // edits: [edAng, edSp, edMin, edMax, edHex]
            edits[1].text = '10,5';
            edits[2].text = '1,5';
            edits[3].text = '8,5';
            const btnOk = s._findControl(win, c => c.type === 'button' && (c.properties.name === 'ok' || /Gerar QR|Aplicar Grid/i.test(c.text)));
            btnOk.onClick();
        }
    });
    const resGrp = sb._doc.activeLayer.groupItems.find(g => g.name === 'Halftone_Result');
    assert(resGrp, 'Grupo Halftone_Result deve existir');
    const ellipses = resGrp.pathItems.filter(p => !p.clipping);
    assert(ellipses.length > 0, 'Deve gerar pontos de halftone');
    assert(Math.abs(ellipses[0].width - 1.5) < 0.01, `Ponto para branco puro deve ter minSize = 1.5pt, mas obteve ${ellipses[0].width}pt`);
});

test('4.2 Luminância de SpotColor deve considerar a cor base do Spot (amarelo claro != preto)', () => {
    let yellowDotWidth = 0;
    let blackDotWidth = 0;

    runScript('HALFTONE/src/Halftone.jsx', {
        init(s) {
            const p1 = s._doc.activeLayer.pathItems.rectangle(100, 0, 30, 30);
            const yellowSpot = new s.SpotColor();
            yellowSpot.tint = 100;
            yellowSpot.spot = { name: 'Pantone Yellow', color: Object.assign(new s.RGBColor(), { red: 255, green: 255, blue: 0 }) };
            p1.fillColor = yellowSpot;
            s._doc.selection = [p1];
        },
        onWindowShow(win, s) {
            const btnOk = s._findControl(win, c => c.type === 'button' && (c.properties.name === 'ok' || /Gerar QR|Aplicar Grid/i.test(c.text)));
            btnOk.onClick();
        }
    });

    const sbYellow = runScript('HALFTONE/src/Halftone.jsx', {
        init(s) {
            const p1 = s._doc.activeLayer.pathItems.rectangle(100, 0, 30, 30);
            const yellowSpot = new s.SpotColor();
            yellowSpot.tint = 100;
            yellowSpot.spot = { name: 'Pantone Yellow', color: Object.assign(new s.RGBColor(), { red: 255, green: 255, blue: 0 }) };
            p1.fillColor = yellowSpot;
            s._doc.selection = [p1];
        }
    });
    const sbBlack = runScript('HALFTONE/src/Halftone.jsx', {
        init(s) {
            const p1 = s._doc.activeLayer.pathItems.rectangle(100, 0, 30, 30);
            const blackSpot = new s.SpotColor();
            blackSpot.tint = 100;
            blackSpot.spot = { name: 'Pantone Black', color: Object.assign(new s.RGBColor(), { red: 0, green: 0, blue: 0 }) };
            p1.fillColor = blackSpot;
            s._doc.selection = [p1];
        }
    });

    const yPts = sbYellow._doc.activeLayer.groupItems.find(g => g.name === 'Halftone_Result').pathItems.filter(p => !p.clipping);
    const kPts = sbBlack._doc.activeLayer.groupItems.find(g => g.name === 'Halftone_Result').pathItems.filter(p => !p.clipping);
    yellowDotWidth = yPts[0].width;
    blackDotWidth = kPts[0].width;
    assert(yellowDotWidth < blackDotWidth * 0.5, `SpotColor amarelo claro (${yellowDotWidth.toFixed(2)}pt) deve gerar ponto muito menor que SpotColor preto (${blackDotWidth.toFixed(2)}pt)`);
});

// ----------------------------------------------------------------------------
// 5. COLOR SHUFFLER: Color-Shuffler.jsx
// ----------------------------------------------------------------------------
console.log('\n[5/8] COLOR SHUFFLER/src/Color-Shuffler.jsx');

test('5.1 Amostras do Documento com SpotColor devem extrair RGB real e preservar SpotColor ao pintar', () => {
    const sb = runScript('COLOR SHUFFLER/src/Color-Shuffler.jsx', {
        init(s) {
            const l = s._doc.activeLayer;
            const p1 = l.pathItems.rectangle(100, 0, 40, 40);
            // Deixar apenas a amostra SpotColor no grupo para garantir determinismo
            s._doc.swatchGroups[0].getAllSwatches = () => [s._doc.swatches[2]]; // PANTONE 185 C
            s._doc.selection = [p1];
        },
        onWindowShow(win, s) {
            const radSwatches = s._findControl(win, c => c.type === 'radiobutton' && /Amostras do Doc/i.test(c.text));
            radSwatches.value = true;
            radSwatches.onClick();
            const btnOk = s._findControl(win, c => c.type === 'button' && (c.properties.name === 'ok' || /Gerar QR|Aplicar Grid/i.test(c.text)));
            btnOk.onClick();
        }
    });
    const painted = sb._doc.selection[0].fillColor;
    assert.strictEqual(painted.typename, 'SpotColor', `Esperado preservar SpotColor ao pintar a partir de amostra Pantone, mas obteve ${painted.typename} (${JSON.stringify(painted)})`);
});

test('5.2 Cancelar após aplicar Jitter de Rotação e Escala deve restaurar 100% o snapshot original', () => {
    let p1Ref = null;
    runScript('COLOR SHUFFLER/src/Color-Shuffler.jsx', {
        init(s) {
            p1Ref = s._doc.activeLayer.pathItems.rectangle(100, 0, 50, 50);
            p1Ref.fillColor = Object.assign(new s.RGBColor(), { red: 12, green: 34, blue: 56 });
            s._doc.selection = [p1Ref];
        },
        onWindowShow(win, s) {
            const chkRot = s._findControl(win, c => c.type === 'checkbox' && /Jitter Rotação/i.test(c.text));
            const chkScale = s._findControl(win, c => c.type === 'checkbox' && /Jitter Escala/i.test(c.text));
            chkRot.value = true; chkRot.onClick();
            chkScale.value = true; chkScale.onClick();
            const btnCancel = s._findControl(win, c => c.type === 'button' && c.properties.name === 'cancel');
            btnCancel.onClick();
        }
    });
    assert.strictEqual(p1Ref.fillColor.red, 12, 'Cor original deve ser restaurada ao cancelar');
    assert(Math.abs(p1Ref.width - 50) < 0.001, 'Largura original deve ser restaurada ao cancelar');
    assert(Math.abs(p1Ref._rotated || 0) < 0.001, 'Rotação original deve ser restaurada ao cancelar');
});

// ----------------------------------------------------------------------------
// 6. QR ILLUSTRATOR: gerador_qr_illustrator.jsx
// ----------------------------------------------------------------------------
console.log('\n[6/8] QR ILUSTRATOR/src/gerador_qr_illustrator.jsx');

test('6.1 Boundary Discipline: deve aceitar vírgula decimal no tamanho do QR Code ("42,5" mm)', () => {
    const sb = runScript('QR ILUSTRATOR/src/gerador_qr_illustrator.jsx', {
        onWindowShow(win, s) {
            const edits = s._findAllControls(win, c => c.type === 'edittext');
            // Encontra o campo fSize (valor padrão '50')
            const sizeField = edits.find(e => e.text === '50');
            assert(sizeField, 'Campo de tamanho do QR Code deve existir');
            sizeField.text = '42,5';
            const btnOk = s._findControl(win, c => c.type === 'button' && (c.properties.name === 'ok' || /Gerar QR|Aplicar Grid/i.test(c.text)));
            btnOk.onClick();
        }
    });
    const qrLayer = sb._doc.layers.find(l => l.name === 'QR Codes');
    assert(qrLayer && qrLayer.groupItems.length === 1, 'Deve gerar grupo QR Code na camada QR Codes');
    const bgRect = qrLayer.groupItems[0].pathItems[0];
    const expectedPt = 42.5 * 2.834645669291339;
    assert(Math.abs(bgRect.width - expectedPt) < 0.1, `Tamanho esperado ${expectedPt.toFixed(2)}pt (42,5mm), mas obteve ${bgRect.width.toFixed(2)}pt`);
});

// ----------------------------------------------------------------------------
// 7. BENTO GRID: BENTOGRID.jsx
// ----------------------------------------------------------------------------
console.log('\n[7/8] BENTO GRID/src/BENTOGRID.jsx');

test('7.1 Execução definitiva cria grupo mestre não-destrutivo e bordas de 1pt em qualquer unidade', () => {
    const sb = runScript('BENTO GRID/src/BENTOGRID.jsx', {
        init(s) {
            s._doc.rulerUnits = 'Centimeters';
            const bentoLayer = s._doc.layers.add();
            bentoLayer.name = 'BentoGrid';
            const prevGrp = bentoLayer.groupItems.add();
            prevGrp.name = 'BentoGrid_Antigo';
        }
    });
    const bentoLayer = sb._doc.layers.find(l => l.name === 'BentoGrid');
    assert.strictEqual(bentoLayer.groupItems.length, 2, 'Deve preservar o grupo antigo e adicionar o novo grupo mestre');
    const newMaster = bentoLayer.groupItems.find(g => g.name !== 'BentoGrid_Antigo');
    const firstCardRect = newMaster.groupItems[0].pathItems[0];
    assert.strictEqual(firstCardRect.strokeWidth, 1, 'Espessura da borda UI deve ser exatamente 1pt mesmo em centímetros');
});

// ----------------------------------------------------------------------------
// 8. UNIVERSAL GRID BROCKMANN: Universal Grid Brockmann.jsx
// ----------------------------------------------------------------------------
console.log('\n[8/8] GRIDS/src/Universal Grid Brockmann.jsx');

test('8.1 Modo Estúdio preserva cores (guides=false), define printable=false e suporta Snap to Baseline', () => {
    const sb = runScript('GRIDS/src/Universal Grid Brockmann.jsx', {
        onWindowShow(win, s) {
            const chkBase = s._findControl(win, c => c.type === 'checkbox' && /Linha de Base/i.test(c.text));
            const btnSnap = s._findControl(win, c => c.type === 'button' && /Ajustar Mancha ao Leading/i.test(c.text));
            chkBase.value = true;
            if (chkBase.onClick) chkBase.onClick();
            if (btnSnap && btnSnap.onClick) btnSnap.onClick();
            const btnOk = s._findControl(win, c => c.type === 'button' && (c.properties.name === 'ok' || /Gerar QR|Aplicar Grid/i.test(c.text)));
            btnOk.onClick();
        }
    });
    const gridLayer = sb._doc.layers.find(l => /^GRID_/i.test(l.name));
    assert(gridLayer, 'Camada Grid Brockmann deve ser criada');
    assert.strictEqual(gridLayer.printable, false, 'Camada do grid deve ter printable = false');
    assert.strictEqual(gridLayer.locked, true, 'Camada do grid deve ser travada no modo Estúdio');
    assert(gridLayer.groupItems.length > 0 && gridLayer.groupItems[0].pathItems[0].guides === false, 'Modo Estúdio deve manter guides = false para preservar cores');
});

console.log('\n' + '='.repeat(78));
console.log(`RESULTADO TDD: ${passed} Passaram | ${failed} Falharam`);
console.log('='.repeat(78));
process.exit(failed > 0 ? 1 : 0);
