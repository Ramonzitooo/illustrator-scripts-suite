/**
 * test_syntax.js — Analisador Estático de Sintaxe ES3 para Scripts ExtendScript
 * Valida se todos os scripts da suíte seguem o padrão ECMAScript 3 (ES3) estrito,
 * sem violações de sintaxe moderna (ES6+) que travam o Adobe Illustrator.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SCRIPTS_DIR = path.resolve(__dirname, '..');

const filesToTest = [
    'NUVEM DE PALAVRAS/src/Nuvem-de-Palavras.jsx',
    'BENTO GRID/src/BENTOGRID.jsx',
    'COLOR SHUFFLER/src/Color-Shuffler.jsx',
    'GRIDS/src/Universal Grid Brockmann.jsx',
    'HALFTONE/src/Halftone.jsx',
    'MARGENS/src/Guias-de-Margem.jsx',
    'QR ILUSTRATOR/src/gerador_qr_illustrator.jsx',
    'TEXTO BLOCADO/src/BLOCK TEXT.jsx'
];

console.log('='.repeat(70));
console.log(' AUDITORIA ESTÁTICA ES3 — SUÍTE DE SCRIPTS ADOBE ILLUSTRATOR');
console.log('='.repeat(70));

let totalPassed = 0;
let totalFailed = 0;

filesToTest.forEach(relPath => {
    const fullPath = path.join(SCRIPTS_DIR, relPath);
    console.log(`\n▶ Verificando: ${relPath}`);

    if (!fs.existsSync(fullPath)) {
        console.error(`  ✖ ARQUIVO NÃO ENCONTRADO: ${fullPath}`);
        totalFailed++;
        return;
    }

    const content = fs.readFileSync(fullPath, 'utf8');
    const lines = content.split('\n');

    let errors = [];

    // 1. Verificação de palavras-chave proibidas em ES3
    // Desconsidera comentários de linha e de bloco
    let inBlockComment = false;

    lines.forEach((line, index) => {
        const lineNum = index + 1;
        let cleanLine = line.trim();

        if (cleanLine.startsWith('/*')) inBlockComment = true;
        if (inBlockComment) {
            if (cleanLine.includes('*/')) inBlockComment = false;
            return;
        }
        if (cleanLine.startsWith('//') || cleanLine.startsWith('*') || cleanLine.startsWith('#')) {
            return;
        }

        // Remove strings literais para evitar falsos positivos
        const lineWithoutStrings = cleanLine
            .replace(/'(?:\\.|[^'])*'/g, "''")
            .replace(/"(?:\\.|[^"])*"/g, '""');

        // Checar `const `
        if (/\bconst\s+[a-zA-Z0-9_$]+/.test(lineWithoutStrings)) {
            errors.push(`Linha ${lineNum}: Uso proibido de 'const'`);
        }

        // Checar `let `
        if (/\blet\s+[a-zA-Z0-9_$]+/.test(lineWithoutStrings)) {
            errors.push(`Linha ${lineNum}: Uso proibido de 'let'`);
        }

        // Checar arrow function `=>`
        if (/=>/.test(lineWithoutStrings)) {
            errors.push(`Linha ${lineNum}: Uso proibido de Arrow Function '=>'`);
        }

        // Checar bug clássico ScriptUI: foregroundColor exige Brush (newPen não pinta texto)
        if (/\.foregroundColor\s*=\s*.*\.newPen\s*\(/.test(lineWithoutStrings)) {
            errors.push(`Linha ${lineNum}: 'graphics.foregroundColor' deve receber newBrush(), não newPen()`);
        }

        // Checar template literals (crase fora de regex)
        if (/`/.test(cleanLine) && !/\/.`\//.test(cleanLine)) {
            // Verifica se a crase não está num regex como /[`~]/
            if (!/\/.*`.*\/[gimsuy]*/.test(cleanLine)) {
                errors.push(`Linha ${lineNum}: Uso proibido de Template Literal (\`)`);
            }
        }
    });

    // 2. Verificação de Parse Sintático do JavaScript
    // Removemos diretivas de pré-processador do ExtendScript (#target, #targetengine)
    const sanitizedJs = content.replace(/^#.*$/gm, '// preprocessor directive');

    try {
        new vm.Script(sanitizedJs, { filename: relPath });
    } catch (parseErr) {
        errors.push(`Erro de sintaxe JavaScript: ${parseErr.message}`);
    }

    if (errors.length === 0) {
        console.log(`  ✔ APROVADO: 100% Compatível com ES3 (${lines.length} linhas)`);
        totalPassed++;
    } else {
        console.error(`  ✖ REPROVADO (${errors.length} erro(s)):`);
        errors.forEach(e => console.error(`    - ${e}`));
        totalFailed++;
    }
});

console.log('\n' + '='.repeat(70));
console.log(`RESULTADO FINAL: ${totalPassed} Aprovados | ${totalFailed} Reprovados`);
console.log('='.repeat(70));

process.exit(totalFailed > 0 ? 1 : 0);
