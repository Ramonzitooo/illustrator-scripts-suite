/**
 * ub_audit.js — Uncle Bob Disciplined Engineering Lever (Crapper, Dryer, Boundary & Dead Code Audit)
 * Analisa todos os 8 scripts da suíte Adobe Illustrator sob as regras do /ub-mode.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

const SCRIPTS = [
    'NUVEM DE PALAVRAS/src/Nuvem-de-Palavras.jsx',
    'BENTO GRID/src/BENTOGRID.jsx',
    'COLOR SHUFFLER/src/Color-Shuffler.jsx',
    'GRIDS/src/Universal Grid Brockmann.jsx',
    'HALFTONE/src/Halftone.jsx',
    'MARGENS/src/Guias-de-Margem.jsx',
    'QR ILUSTRATOR/src/gerador_qr_illustrator.jsx',
    'TEXTO BLOCADO/src/BLOCK TEXT.jsx'
];

// Lexical scanner that strips comments, strings, and regex literals safely
function sanitizeCodeKeepStructure(code) {
    let out = '';
    let i = 0;
    const len = code.length;
    let lastNonSpace = '';

    while (i < len) {
        const ch = code[i];
        const next = code[i + 1];

        // Line comment
        if (ch === '/' && next === '/') {
            while (i < len && code[i] !== '\n') i++;
            continue;
        }
        // Block comment
        if (ch === '/' && next === '*') {
            i += 2;
            while (i < len && !(code[i] === '*' && code[i + 1] === '/')) {
                if (code[i] === '\n') out += '\n';
                i++;
            }
            i += 2;
            continue;
        }
        // String literal
        if (ch === "'" || ch === '"') {
            const quote = ch;
            out += quote + quote;
            i++;
            while (i < len && code[i] !== quote) {
                if (code[i] === '\\') i += 2;
                else {
                    if (code[i] === '\n') out += '\n';
                    i++;
                }
            }
            i++;
            lastNonSpace = quote;
            continue;
        }
        // Regex literal (when '/' follows an operator/keyword boundary)
        if (ch === '/' && '=(,[!:;&|?+-*~^%<>'.includes(lastNonSpace)) {
            out += '/R/';
            i++;
            let inCharClass = false;
            while (i < len) {
                if (code[i] === '\\') { i += 2; continue; }
                if (code[i] === '[') inCharClass = true;
                else if (code[i] === ']') inCharClass = false;
                else if (code[i] === '/' && !inCharClass) { i++; break; }
                else if (code[i] === '\n') { out += '\n'; break; }
                i++;
            }
            while (i < len && /[gimsuy]/.test(code[i])) i++;
            lastNonSpace = '/';
            continue;
        }

        out += ch;
        if (!/\s/.test(ch)) lastNonSpace = ch;
        i++;
    }
    return out;
}

function extractFunctions(code) {
    const cleanCode = sanitizeCodeKeepStructure(code);
    const funcs = [];
    const fnRegex = /function\s+([a-zA-Z0-9_$]+)\s*\(([^)]*)\)\s*\{/g;
    let match;

    while ((match = fnRegex.exec(cleanCode)) !== null) {
        const name = match[1];
        const params = match[2];
        const startIdx = match.index;
        const startLine = cleanCode.substring(0, startIdx).split('\n').length;

        let depth = 0;
        let endIdx = startIdx;
        for (let i = startIdx; i < cleanCode.length; i++) {
            if (cleanCode[i] === '{') depth++;
            else if (cleanCode[i] === '}') {
                depth--;
                if (depth === 0) {
                    endIdx = i + 1;
                    break;
                }
            }
        }

        const cleanBody = cleanCode.substring(startIdx, endIdx);
        const endLine = cleanCode.substring(0, endIdx).split('\n').length;

        // Subtract nested named functions from CC calculation so parent orchestrators/UI dialogs aren't double-counted
        const bodyWithoutSignature = cleanBody.replace(/^function\s+[a-zA-Z0-9_$]+\s*\([^)]*\)\s*\{/, '');
        let ownBody = '';
        let d = 0;
        let nestedFnStart = -1;
        const innerCheck = bodyWithoutSignature;
        // Compute CC on own body (excluding nested function bodies)
        let ownClean = innerCheck.replace(/function\s*[a-zA-Z0-9_$]*\s*\([^)]*\)\s*\{/g, 'FN_START{');
        let strippedOwn = '';
        let fnDepth = 0;
        let braceStack = [];
        for (let i = 0; i < ownClean.length; i++) {
            if (ownClean.substring(i, i + 9) === 'FN_START{') {
                braceStack.push('FN');
                fnDepth++;
                i += 8;
                continue;
            }
            if (ownClean[i] === '{') {
                braceStack.push('BLK');
            } else if (ownClean[i] === '}') {
                const popped = braceStack.pop();
                if (popped === 'FN') fnDepth--;
                continue;
            }
            if (fnDepth === 0) strippedOwn += ownClean[i];
        }

        const branchMatches = strippedOwn.match(/\b(if|for|while|case|catch)\b|\?|\|\||&&/g);
        const cc = 1 + (branchMatches ? branchMatches.length : 0);

        const normalized = strippedOwn
            .replace(/\b[a-zA-Z_$][a-zA-Z0-9_$]*\b/g, 'ID')
            .replace(/\d+(\.\d+)?/g, 'NUM')
            .replace(/\s+/g, '');

        funcs.push({
            name,
            params,
            startLine,
            endLine,
            lines: endLine - startLine + 1,
            cc,
            cleanBody,
            normalized
        });
    }
    return { cleanCode, funcs };
}

function similarity(s1, s2) {
    if (s1.length < 70 || s2.length < 70) return 0;
    const lenRatio = Math.min(s1.length, s2.length) / Math.max(s1.length, s2.length);
    if (lenRatio < 0.75) return 0;

    const bigrams = (str) => {
        const map = new Map();
        for (let i = 0; i < str.length - 1; i++) {
            const bg = str.substring(i, i + 2);
            map.set(bg, (map.get(bg) || 0) + 1);
        }
        return map;
    };
    const b1 = bigrams(s1);
    const b2 = bigrams(s2);
    let intersection = 0;
    for (const [k, v] of b1.entries()) {
        if (b2.has(k)) intersection += Math.min(v, b2.get(k));
    }
    return (2.0 * intersection) / ((s1.length - 1) + (s2.length - 1));
}

console.log('='.repeat(78));
console.log(' UB-MODE LEVER: AUDITORIA ESTRUTURAL, BOUNDARY, DEAD CODE, CRAPPER & DRYER');
console.log('='.repeat(78));

SCRIPTS.forEach(rel => {
    const full = path.join(ROOT, rel);
    const code = fs.readFileSync(full, 'utf8');
    const { cleanCode, funcs } = extractFunctions(code);

    console.log(`\n▶ ${rel} (${code.split('\n').length} linhas, ${funcs.length} funções nomeadas)`);

    // 1. Dead functions check
    const deadFuncs = [];
    funcs.forEach(f => {
        const regex = new RegExp('\\b' + f.name + '\\b', 'g');
        const matches = cleanCode.match(regex);
        const count = matches ? matches.length : 0;
        if (count <= 1) {
            deadFuncs.push(`${f.name} (L${f.startLine})`);
        }
    });
    if (deadFuncs.length > 0) {
        console.log(`  [DEAD CODE] Funções nunca chamadas: ${deadFuncs.join(', ')}`);
    }

    // 2. Unsanitized parseFloat on .text without comma replacement
    const rawParseFloats = [];
    const lines = code.split('\n');
    lines.forEach((line, i) => {
        if (/parseFloat\s*\(\s*[a-zA-Z0-9_$.]+\.text\s*\)/.test(line)) {
            rawParseFloats.push(`L${i + 1}: ${line.trim()}`);
        }
    });
    if (rawParseFloats.length > 0) {
        console.log(`  [BOUNDARY] parseFloat direto em .text sem .replace(',', '.'):`);
        rawParseFloats.forEach(p => console.log(`    - ${p}`));
    }

    // 3. Dryer check (similarity >= 0.80)
    const dupes = [];
    for (let i = 0; i < funcs.length; i++) {
        for (let j = i + 1; j < funcs.length; j++) {
            const sim = similarity(funcs[i].normalized, funcs[j].normalized);
            if (sim >= 0.80) {
                dupes.push(`${funcs[i].name} (L${funcs[i].startLine}) ~ ${funcs[j].name} (L${funcs[j].startLine}) [${(sim * 100).toFixed(0)}%]`);
            }
        }
    }
    if (dupes.length > 0) {
        console.log(`  [DRYER >= 0.80] Duplicação estrutural detectada:`);
        dupes.forEach(d => console.log(`    - ${d}`));
    }

    // 4. High CC functions (own CC >= 10)
    const highCC = funcs
        .filter(f => f.cc >= 10)
        .sort((a, b) => b.cc - a.cc);
    if (highCC.length > 0) {
        console.log(`  [CRAPPER] Funções com CC próprio >= 10:`);
        highCC.forEach(f => console.log(`    - ${f.name} (L${f.startLine}-L${f.endLine}, ${f.lines}L): CC=${f.cc}`));
    }
});
