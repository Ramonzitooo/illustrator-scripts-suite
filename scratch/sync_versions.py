# sync_versions.py — Sincroniza números de versão da documentação com os headers dos scripts
# Uso interno da suíte: falha ruidosamente se qualquer string não bater na contagem esperada.
import io, sys

OPS = {
    'README.md': [
        ('v6.5.0 Gold', 'v6.5.1 Gold', 2),
        ('v4.5.0 Gold', 'v4.5.1 Gold', 4),   # BentoGrid (2x) + QR Pro (2x)
        ('**3. Color Shuffler Ultra** | `v3.0.0 Master`', '**3. Color Shuffler Ultra** | `v3.0.1 Master`', 1),
        ('### 3. Color Shuffler Ultra (`v3.0.0 Master`)', '### 3. Color Shuffler Ultra (`v3.0.1 Master`)', 1),
        ('**7. Block Text** | `v3.0.0 Master`', '**7. Block Text** | `v3.0.1 Master`', 1),
        ('### 7. Block Text (`v3.0.0 Master`)', '### 7. Block Text (`v3.0.1 Master`)', 1),
        ('**8. Guias de Margem Pro** | `v3.0.0 Master`', '**8. Guias de Margem Pro** | `v3.1.0 Master`', 1),
        ('### 8. Guias de Margem Pro (`v3.0.0 Master`)', '### 8. Guias de Margem Pro (`v3.1.0 Master`)', 1),
        ('v2.0.0 Master', 'v2.0.2 Master', 2),   # Nuvem de Palavras (tabela + seção)
        ('v2.0.0 Studio', 'v2.0.1 Studio', 2),   # Halftone (tabela + seção)
    ],
    'GEMINI.md': [
        ('#### 2.1. Color Shuffler Ultra (v3.0.0 Master Edition)', '#### 2.1. Color Shuffler Ultra (v3.0.1 Master Edition)', 1),
        ('#### 2.2. BentoGrid Generator (v4.5.0 Gold Standard Edition)', '#### 2.2. BentoGrid Generator (v4.5.1 Gold Standard Edition)', 1),
        ('#### 2.3. Universal Grid Brockmann (v6.5.0 Gold Standard Edition)', '#### 2.3. Universal Grid Brockmann (v6.5.1 Gold Standard Edition)', 1),
        ('#### 2.4. Guias de Margem Pro (v3.0.0 Master Edition)', '#### 2.4. Guias de Margem Pro (v3.1.0 Master Edition)', 1),
        ('#### 2.5. Block Text (v3.0.0 Master Edition)', '#### 2.5. Block Text (v3.0.1 Master Edition)', 1),
        ('#### 2.6. Halftone Pro (v2.0.0 Studio Edition)', '#### 2.6. Halftone Pro (v2.0.1 Studio Edition)', 1),
        ('#### 2.7. Gerador QR Pro (v4.5.0 Studio Edition)', '#### 2.7. Gerador QR Pro (v4.5.1 Studio Edition)', 1),
        ('#### 2.8. Nuvem de Palavras Pro (v2.0.0 Master Edition)', '#### 2.8. Nuvem de Palavras Pro (v2.0.2 Master Edition)', 1),
        # Árvore de módulos (seção 4) — alinha comentários defasados às versões reais
        ('BENTOGRID.jsx           # Código-fonte v4.0 Master', 'BENTOGRID.jsx           # Código-fonte v4.5.1 Gold', 1),
        ('Color-Shuffler.jsx      # Código-fonte v3.0 Master', 'Color-Shuffler.jsx      # Código-fonte v3.0.1 Master', 1),
        ('Universal Grid Brockmann.jsx # Código-fonte v6.0 Master', 'Universal Grid Brockmann.jsx # Código-fonte v6.5.1 Gold', 1),
        ('Halftone.jsx            # Código-fonte v2.0 Studio', 'Halftone.jsx            # Código-fonte v2.0.1 Studio', 1),
        ('Guias-de-Margem.jsx     # Código-fonte v3.0 Master', 'Guias-de-Margem.jsx     # Código-fonte v3.1.0 Master', 1),
        ('gerador_qr_illustrator.jsx # Código-fonte v4.5 Studio', 'gerador_qr_illustrator.jsx # Código-fonte v4.5.1 Studio', 1),
        ('BLOCK TEXT.jsx          # Código-fonte v3.0 Master', 'BLOCK TEXT.jsx          # Código-fonte v3.0.1 Master', 1),
        ('Nuvem-de-Palavras.jsx   # Código-fonte v1.0 Master', 'Nuvem-de-Palavras.jsx   # Código-fonte v2.0.2 Master', 1),
    ],
}

failures = 0
for fname, rules in OPS.items():
    with io.open(fname, 'r', encoding='utf-8') as f:
        content = f.read()
    for old, new, expected in rules:
        found = content.count(old)
        if found != expected:
            print('FALHA [%s]: esperava %dx, achou %dx -> %r' % (fname, expected, found, old[:60]))
            failures += 1
            continue
        content = content.replace(old, new)
    with io.open(fname, 'w', encoding='utf-8', newline='') as f:
        f.write(content)
    print('OK %s (%d regras)' % (fname, len(rules)))

sys.exit(1 if failures else 0)
