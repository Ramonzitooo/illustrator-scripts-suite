/**
 * Gerador QR Pro — Adobe Illustrator Script v4.5.1 Studio Edition (Padrão Ouro)
 * Gerador de QR Code vetorial puro com recursos de estúdio e pré-impressão gráfica.
 * 
 * Melhorias Padrão Ouro:
 * - Blindagem de Payload PIX (EMVCo / BACEN): sanitização estrita de diacríticos ASCII e parse flexível de valor (.toFixed(2))
 * - Preservação de Cores Especiais (Spot Color / Pantone): referência swatchName mantida intacta na separação de chapas
 * - Correção das Coordenadas da Legenda do Lote: posicionamento relativo ao QR gerado sem empilhamento na origem
 * - Leitura Defensiva de CSV: UTF-8 forçado antes da abertura e descarte automático de linha de cabeçalho
 * - Otimização de Caminho Composto: Horizontal Run-Length Merging para módulos quadrados, reduzindo drasticamente nós para plotters
 * - Totalmente compatível com ECMAScript 3 (ES3 puro) para Illustrator CS6 até CC 2026 / Beta
 */
#target illustrator

(function () {

  // Polyfill ES3 String.prototype.trim
  if (!String.prototype.trim) {
    String.prototype.trim = function () {
      return this.replace(/^\s+|\s+$/g, '');
    };
  }

  // ============================================================
  // QR CODE ENGINE — ISO 18004 (Byte Mode + Reed-Solomon + BCH)
  // ============================================================

  var QRUtil = {
    PATTERN_POSITION_TABLE: [
      [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
      [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
      [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66],
      [6, 26, 48, 70], [6, 26, 50, 74], [6, 30, 54, 78],
      [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90],
      [6, 28, 50, 72, 94], [6, 26, 50, 74, 98],
      [6, 30, 54, 78, 102], [6, 28, 54, 80, 106],
      [6, 32, 58, 84, 110], [6, 30, 58, 86, 114],
      [6, 34, 62, 90, 118], [6, 26, 50, 74, 98, 122],
      [6, 30, 54, 78, 102, 126], [6, 26, 52, 78, 104, 130],
      [6, 30, 56, 82, 108, 134], [6, 34, 60, 86, 112, 138],
      [6, 30, 58, 86, 114, 142], [6, 34, 62, 90, 118, 146],
      [6, 30, 54, 78, 102, 126, 150], [6, 24, 50, 76, 102, 128, 154],
      [6, 28, 54, 80, 106, 132, 158], [6, 32, 58, 84, 110, 136, 162],
      [6, 26, 54, 82, 110, 138, 166], [6, 30, 58, 86, 114, 142, 170]
    ],
    G15: (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0),
    G18: (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0),
    G15_MASK: (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1),

    getBCHTypeInfo: function (data) {
      var d = data << 10;
      while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15) >= 0) {
        d ^= (QRUtil.G15 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G15)));
      }
      return ((data << 10) | d) ^ QRUtil.G15_MASK;
    },
    getBCHTypeNumber: function (data) {
      var d = data << 12;
      while (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18) >= 0) {
        d ^= (QRUtil.G18 << (QRUtil.getBCHDigit(d) - QRUtil.getBCHDigit(QRUtil.G18)));
      }
      return (data << 12) | d;
    },
    getBCHDigit: function (data) {
      var digit = 0;
      while (data !== 0) { digit++; data >>>= 1; }
      return digit;
    },
    getPatternPosition: function (typeNumber) {
      return QRUtil.PATTERN_POSITION_TABLE[typeNumber - 1];
    },
    getMask: function (maskPattern, i, j) {
      switch (maskPattern) {
        case 0: return (i + j) % 2 === 0;
        case 1: return i % 2 === 0;
        case 2: return j % 3 === 0;
        case 3: return (i + j) % 3 === 0;
        case 4: return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0;
        case 5: return (i * j) % 2 + (i * j) % 3 === 0;
        case 6: return ((i * j) % 2 + (i * j) % 3) % 2 === 0;
        case 7: return ((i * j) % 3 + (i + j) % 2) % 2 === 0;
      }
      return false;
    },
    getErrorCorrectPolynomial: function (errorCorrectLength) {
      var a = new QRPolynomial([1], 0);
      for (var i = 0; i < errorCorrectLength; i++) {
        a = a.multiply(new QRPolynomial([1, QRMath.gexp(i)], 0));
      }
      return a;
    },
    getLostPoint: function (qrCode) {
      var moduleCount = qrCode.getModuleCount();
      var lostPoint = 0;
      var i, j, sameCount, dark, r, c;

      for (i = 0; i < moduleCount; i++) {
        for (j = 0; j < moduleCount; j++) {
          sameCount = 0;
          dark = qrCode.isDark(i, j);
          for (r = -1; r <= 1; r++) {
            if (i + r < 0 || moduleCount <= i + r) continue;
            for (c = -1; c <= 1; c++) {
              if (j + c < 0 || moduleCount <= j + c) continue;
              if (r === 0 && c === 0) continue;
              if (dark === qrCode.isDark(i + r, j + c)) sameCount++;
            }
          }
          if (sameCount > 5) lostPoint += (3 + sameCount - 5);
        }
      }

      for (i = 0; i < moduleCount - 1; i++) {
        for (j = 0; j < moduleCount - 1; j++) {
          var count = 0;
          if (qrCode.isDark(i, j)) count++;
          if (qrCode.isDark(i + 1, j)) count++;
          if (qrCode.isDark(i, j + 1)) count++;
          if (qrCode.isDark(i + 1, j + 1)) count++;
          if (count === 0 || count === 4) lostPoint += 3;
        }
      }

      for (i = 0; i < moduleCount; i++) {
        for (j = 0; j < moduleCount - 6; j++) {
          if (qrCode.isDark(i, j) && !qrCode.isDark(i, j + 1) &&
              qrCode.isDark(i, j + 2) && qrCode.isDark(i, j + 3) &&
              qrCode.isDark(i, j + 4) && !qrCode.isDark(i, j + 5) &&
              qrCode.isDark(i, j + 6)) lostPoint += 40;
        }
      }

      for (j = 0; j < moduleCount; j++) {
        for (i = 0; i < moduleCount - 6; i++) {
          if (qrCode.isDark(i, j) && !qrCode.isDark(i + 1, j) &&
              qrCode.isDark(i + 2, j) && qrCode.isDark(i + 3, j) &&
              qrCode.isDark(i + 4, j) && !qrCode.isDark(i + 5, j) &&
              qrCode.isDark(i + 6, j)) lostPoint += 40;
        }
      }

      var darkCount = 0;
      for (i = 0; i < moduleCount; i++) {
        for (j = 0; j < moduleCount; j++) {
          if (qrCode.isDark(i, j)) darkCount++;
        }
      }
      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
      lostPoint += ratio * 10;
      return lostPoint;
    }
  };

  var QRMath = {
    glog: function (n) {
      if (n < 1) throw new Error("glog(" + n + ")");
      return QRMath.LOG_TABLE[n];
    },
    gexp: function (n) {
      while (n < 0) n += 255;
      while (n >= 256) n -= 255;
      return QRMath.EXP_TABLE[n];
    },
    EXP_TABLE: (function () {
      var t = [];
      for (var i = 0; i < 256; i++) t[i] = i < 8 ? (1 << i) : (t[i - 4] ^ t[i - 5] ^ t[i - 6] ^ t[i - 8]);
      return t;
    })(),
    LOG_TABLE: []
  };

  QRMath.LOG_TABLE = (function () {
    var t = new Array(256);
    for (var i = 0; i < 255; i++) t[QRMath.EXP_TABLE[i]] = i;
    return t;
  })();

  function QRPolynomial(num, shift) {
    if (num.length === undefined) throw new Error(num.length + "/" + shift);
    var offset = 0;
    while (offset < num.length && num[offset] === 0) offset++;
    this.num = [];
    for (var i = 0; i < num.length - offset + shift; i++) {
      this.num[i] = i < num.length - offset ? num[i + offset] : 0;
    }
  }
  QRPolynomial.prototype = {
    get: function (index) { return this.num[index]; },
    getLength: function () { return this.num.length; },
    multiply: function (e) {
      var num = [];
      for (var i = 0; i < this.getLength() + e.getLength() - 1; i++) num[i] = 0;
      for (var i = 0; i < this.getLength(); i++) {
        for (var j = 0; j < e.getLength(); j++) {
          num[i + j] ^= QRMath.gexp(QRMath.glog(this.get(i)) + QRMath.glog(e.get(j)));
        }
      }
      return new QRPolynomial(num, 0);
    },
    mod: function (e) {
      if (this.getLength() - e.getLength() < 0) return this;
      var ratio = QRMath.glog(this.get(0)) - QRMath.glog(e.get(0));
      var num = [];
      for (var i = 0; i < this.getLength(); i++) num[i] = this.get(i);
      for (var i = 0; i < e.getLength(); i++) num[i] ^= QRMath.gexp(QRMath.glog(e.get(i)) + ratio);
      return new QRPolynomial(num, 0).mod(e);
    }
  };

  function QRBitBuffer() {
    this.buffer = [];
    this.length = 0;
  }
  QRBitBuffer.prototype = {
    get: function (index) {
      var bufIndex = Math.floor(index / 8);
      return ((this.buffer[bufIndex] >>> (7 - index % 8)) & 1) === 1;
    },
    put: function (num, length) {
      for (var i = 0; i < length; i++) {
        this.putBit(((num >>> (length - i - 1)) & 1) === 1);
      }
    },
    getLengthInBits: function () { return this.length; },
    putBit: function (bit) {
      var bufIndex = Math.floor(this.length / 8);
      if (this.buffer.length <= bufIndex) this.buffer.push(0);
      if (bit) this.buffer[bufIndex] |= (0x80 >>> (this.length % 8));
      this.length++;
    }
  };

  var RS_FULL = {
    "1M":  {ec:10, bl:1,  dc:16}, "1H":  {ec:17, bl:1,  dc:9},
    "2M":  {ec:16, bl:1,  dc:28}, "2H":  {ec:28, bl:1,  dc:16},
    "3M":  {ec:26, bl:1,  dc:44}, "3H":  {ec:22, bl:2,  dc:13},
    "4M":  {ec:18, bl:2,  dc:32}, "4H":  {ec:16, bl:4,  dc:9},
    "5M":  {ec:24, bl:2,  dc:43}, "5H":  {ec:22, bl:2,  dc:11},
    "6M":  {ec:16, bl:4,  dc:27}, "6H":  {ec:28, bl:4,  dc:15},
    "7M":  {ec:18, bl:4,  dc:31}, "7H":  {ec:26, bl:4,  dc:13},
    "8M":  {ec:22, bl:2,  dc:38}, "8H":  {ec:26, bl:4,  dc:14},
    "9M":  {ec:22, bl:3,  dc:36}, "9H":  {ec:24, bl:4,  dc:12},
    "10M": {ec:26, bl:4,  dc:43}, "10H": {ec:28, bl:6,  dc:15},
    "11M": {ec:30, bl:4,  dc:65}, "11H": {ec:28, bl:8,  dc:14},
    "12M": {ec:22, bl:8,  dc:43}, "12H": {ec:26, bl:10, dc:15},
    "13M": {ec:33, bl:8,  dc:55}, "13H": {ec:28, bl:12, dc:15},
    "14M": {ec:36, bl:8,  dc:57}, "14H": {ec:28, bl:16, dc:15},
    "15M": {ec:37, bl:10, dc:55}, "15H": {ec:28, bl:18, dc:15},
    "16M": {ec:40, bl:12, dc:53}, "16H": {ec:28, bl:22, dc:15},
    "17M": {ec:43, bl:14, dc:53}, "17H": {ec:28, bl:26, dc:15},
    "18M": {ec:45, bl:16, dc:53}, "18H": {ec:28, bl:30, dc:15},
    "19M": {ec:48, bl:18, dc:54}, "19H": {ec:28, bl:34, dc:15},
    "20M": {ec:51, bl:20, dc:54}, "20H": {ec:28, bl:40, dc:15}
  };

  function makeQR(text, ecl) {
    ecl = ecl || 'M';
    var bytes = [];
    for (var i = 0; i < text.length; i++) {
      var code = text.charCodeAt(i);
      if (code < 0x80) {
        bytes.push(code);
      } else if (code < 0x800) {
        bytes.push(0xC0 | (code >> 6));
        bytes.push(0x80 | (code & 0x3F));
      } else {
        bytes.push(0xE0 | (code >> 12));
        bytes.push(0x80 | ((code >> 6) & 0x3F));
        bytes.push(0x80 | (code & 0x3F));
      }
    }

    var version = 1;
    var rsInfo;
    for (version = 1; version <= 20; version++) {
      rsInfo = RS_FULL[version + ecl];
      if (!rsInfo) continue;
      var cap = rsInfo.dc * rsInfo.bl;
      if (bytes.length <= cap) break;
    }
    if (version > 20) {
      alert("Texto muito longo para a capacidade máxima do QR Code (Versão 20).");
      return null;
    }

    rsInfo = RS_FULL[version + ecl];
    var moduleCount = version * 4 + 17;

    var buf = new QRBitBuffer();
    buf.put(4, 4); // byte mode
    var lenBits = version < 10 ? 8 : 16;
    buf.put(bytes.length, lenBits);
    for (var i = 0; i < bytes.length; i++) buf.put(bytes[i], 8);

    var totalDataBits = rsInfo.dc * rsInfo.bl * 8;
    if (buf.getLengthInBits() + 4 <= totalDataBits) buf.put(0, 4);
    while (buf.getLengthInBits() % 8 !== 0) buf.putBit(false);
    var padBytes = [0xEC, 0x11];
    var pi = 0;
    while (buf.getLengthInBits() < totalDataBits) {
      buf.put(padBytes[pi], 8);
      pi = (pi + 1) % 2;
    }

    var allData = [], allEC = [];
    var bytesPerBlock = rsInfo.dc;
    var ecPerBlock = rsInfo.ec;
    var poly = QRUtil.getErrorCorrectPolynomial(ecPerBlock);

    for (var bl = 0; bl < rsInfo.bl; bl++) {
      var blockData = [];
      for (var i = 0; i < bytesPerBlock; i++) {
        blockData.push(buf.buffer[bl * bytesPerBlock + i] || 0);
      }
      allData.push(blockData);
      var mp = new QRPolynomial(blockData, ecPerBlock);
      var remainder = mp.mod(poly);
      var ec = [];
      for (var i = 0; i < ecPerBlock; i++) {
        ec.push(remainder.get(i) || 0);
      }
      allEC.push(ec);
    }

    var finalBytes = [];
    var maxLen = 0;
    for (var i = 0; i < allData.length; i++) if (allData[i].length > maxLen) maxLen = allData[i].length;
    for (var i = 0; i < maxLen; i++) {
      for (var bl = 0; bl < allData.length; bl++) {
        if (i < allData[bl].length) finalBytes.push(allData[bl][i]);
      }
    }
    for (var i = 0; i < allEC[0].length; i++) {
      for (var bl = 0; bl < allEC.length; bl++) {
        finalBytes.push(allEC[bl][i]);
      }
    }

    var modules = [];
    var isFunction = [];
    for (var r = 0; r < moduleCount; r++) {
      modules[r] = [];
      isFunction[r] = [];
      for (var c = 0; c < moduleCount; c++) {
        modules[r][c] = false;
        isFunction[r][c] = false;
      }
    }

    function setFunctionModule(r, c, val) {
      modules[r][c] = val;
      isFunction[r][c] = true;
    }

    function drawFinderPattern(row, col) {
      for (var r = -4; r <= 4; r++) {
        for (var c = -4; c <= 4; c++) {
          var nr = row + r, nc = col + c;
          if (nr < 0 || nr >= moduleCount || nc < 0 || nc >= moduleCount) continue;
          var isBorder = (r === -4 || r === 4 || c === -4 || c === 4);
          var isOuterDark = (r >= -3 && r <= 3 && c >= -3 && c <= 3 && (r === -3 || r === 3 || c === -3 || c === 3));
          var isCenter = (r >= -1 && r <= 1 && c >= -1 && c <= 1);
          if (isBorder) {
            setFunctionModule(nr, nc, false);
          } else if (isOuterDark || isCenter) {
            setFunctionModule(nr, nc, true);
          } else {
            setFunctionModule(nr, nc, false);
          }
        }
      }
    }

    drawFinderPattern(3, 3);
    drawFinderPattern(moduleCount - 4, 3);
    drawFinderPattern(3, moduleCount - 4);

    for (var i = 0; i < moduleCount; i++) {
      if (!isFunction[6][i]) setFunctionModule(6, i, i % 2 === 0);
      if (!isFunction[i][6]) setFunctionModule(i, 6, i % 2 === 0);
    }

    var alignPos = QRUtil.getPatternPosition(version);
    for (var ai = 0; ai < alignPos.length; ai++) {
      for (var aj = 0; aj < alignPos.length; aj++) {
        var ar = alignPos[ai], ac = alignPos[aj];
        if (!isFunction[ar][ac]) {
          for (var dy = -2; dy <= 2; dy++) {
            for (var dx = -2; dx <= 2; dx++) {
              setFunctionModule(ar + dy, ac + dx, Math.max(Math.abs(dy), Math.abs(dx)) !== 1);
            }
          }
        }
      }
    }

    setFunctionModule(8, moduleCount - 8, true);

    var fmtReserve = [[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[7,8],[8,8],[8,7],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0]];
    for (var i = 0; i < fmtReserve.length; i++) {
      setFunctionModule(fmtReserve[i][0], fmtReserve[i][1], false);
      setFunctionModule(fmtReserve[i][1], fmtReserve[i][0], false);
    }
    for (var i = 0; i < 8; i++) {
      setFunctionModule(moduleCount - 1 - i, 8, false);
      setFunctionModule(8, moduleCount - 1 - i, false);
    }

    var bitIdx = 0;
    var totalBits = finalBytes.length * 8;
    var right = moduleCount - 1;
    var goUp = true;
    for (var col = right; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (var row2 = 0; row2 < moduleCount; row2++) {
        var r2 = goUp ? (moduleCount - 1 - row2) : row2;
        for (var cc = 0; cc < 2; cc++) {
          var c2 = col - cc;
          if (!isFunction[r2][c2]) {
            var bit = bitIdx < totalBits ?
              ((finalBytes[Math.floor(bitIdx / 8)] >>> (7 - (bitIdx % 8))) & 1) === 1 : false;
            modules[r2][c2] = bit;
            bitIdx++;
          }
        }
      }
      goUp = !goUp;
    }

    var bestMask = 0, bestScore = Infinity;
    for (var mask = 0; mask < 8; mask++) {
      for (var r3 = 0; r3 < moduleCount; r3++) {
        for (var c3 = 0; c3 < moduleCount; c3++) {
          if (!isFunction[r3][c3]) {
            modules[r3][c3] = modules[r3][c3] !== QRUtil.getMask(mask, r3, c3);
          }
        }
      }
      var fi = QRUtil.getBCHTypeInfo(({L:1,M:0,Q:3,H:2}[ecl] << 3) | mask);
      var fiBits = [[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[7,8],[8,8],[8,7],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0]];
      for (var i = 0; i < 15; i++) {
        var isDark = ((fi >> (14 - i)) & 1) === 1;
        modules[fiBits[i][0]][fiBits[i][1]] = isDark;
        modules[fiBits[i][1]][fiBits[i][0]] = isDark;
      }
      for (var i = 0; i < 8; i++) {
        modules[moduleCount - 1 - i][8] = ((fi >> i) & 1) === 1;
        modules[8][moduleCount - 1 - i] = ((fi >> (i + 7)) & 1) === 1;
      }
      modules[moduleCount - 8][8] = true;

      var score = QRUtil.getLostPoint({ isDark: function (r, c) { return modules[r][c]; }, getModuleCount: function () { return moduleCount; } });
      if (score < bestScore) { bestScore = score; bestMask = mask; }

      for (var r3 = 0; r3 < moduleCount; r3++) {
        for (var c3 = 0; c3 < moduleCount; c3++) {
          if (!isFunction[r3][c3]) {
            modules[r3][c3] = modules[r3][c3] !== QRUtil.getMask(mask, r3, c3);
          }
        }
      }
    }

    for (var r3 = 0; r3 < moduleCount; r3++) {
      for (var c3 = 0; c3 < moduleCount; c3++) {
        if (!isFunction[r3][c3]) {
          modules[r3][c3] = modules[r3][c3] !== QRUtil.getMask(bestMask, r3, c3);
        }
      }
    }
    var fiFinal = QRUtil.getBCHTypeInfo(({L:1,M:0,Q:3,H:2}[ecl] << 3) | bestMask);
    var fiBits2 = [[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[7,8],[8,8],[8,7],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0]];
    for (var i = 0; i < 15; i++) {
      var isDark = ((fiFinal >> (14 - i)) & 1) === 1;
      modules[fiBits2[i][0]][fiBits2[i][1]] = isDark;
      modules[fiBits2[i][1]][fiBits2[i][0]] = isDark;
    }
    for (var i = 0; i < 8; i++) {
      modules[moduleCount - 1 - i][8] = ((fiFinal >> i) & 1) === 1;
      modules[8][moduleCount - 1 - i] = ((fiFinal >> (i + 7)) & 1) === 1;
    }
    modules[moduleCount - 8][8] = true;

    return { modules: modules, size: moduleCount };
  }

  // ============================================================
  // UTILIDADES & PAYLOADS
  // ============================================================

  function isFinderPattern(r, c, size) {
    if (r < 7 && c < 7) return true; // Superior Esquerdo
    if (r < 7 && c >= size - 7) return true; // Superior Direito
    if (r >= size - 7 && c < 7) return true; // Inferior Esquerdo
    return false;
  }

  function pad2(n) { var s = String(n); return (s.length < 2 ? "0" : "") + s; }

  function removeDiacritics(str) {
    if (!str) return "";
    var s = String(str);
    var map = {
      'á':'a','à':'a','ã':'a','â':'a','ä':'a','Á':'A','À':'A','Ã':'A','Â':'A','Ä':'A',
      'é':'e','è':'e','ê':'e','ë':'e','É':'E','È':'E','Ê':'E','Ë':'E',
      'í':'i','ì':'i','î':'i','ï':'i','Í':'I','Ì':'I','Î':'I','Ï':'I',
      'ó':'o','ò':'o','õ':'o','ô':'o','ö':'o','Ó':'O','Ò':'O','Õ':'O','Ô':'O','Ö':'O',
      'ú':'u','ù':'u','û':'u','ü':'u','Ú':'U','Ù':'U','Û':'U','Ü':'U',
      'ç':'c','Ç':'C','ñ':'n','Ñ':'N'
    };
    var res = "";
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      res += (map[ch] !== undefined ? map[ch] : ch);
    }
    return res.replace(/[^\x20-\x7E]/g, '');
  }

  function crc16(str) {
    var crc = 0xFFFF;
    for (var i = 0; i < str.length; i++) {
      crc ^= (str.charCodeAt(i) & 0xFF) << 8;
      for (var j = 0; j < 8; j++) {
        crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
        crc &= 0xFFFF;
      }
    }
    var h = crc.toString(16).toUpperCase();
    while (h.length < 4) h = "0" + h;
    return h;
  }

  function tlv(id, val) { return id + pad2(val.length) + val; }

  function buildPIXPayload(chave, nome, cidade, valor) {
    chave = (chave || "").replace(/^\s+|\s+$/g, '');
    nome = removeDiacritics(nome || "Beneficiario").replace(/^\s+|\s+$/g, '');
    if (!nome) nome = "Beneficiario";
    if (nome.length > 25) nome = nome.substring(0, 25);

    cidade = removeDiacritics(cidade || "Brasil").replace(/^\s+|\s+$/g, '');
    if (!cidade) cidade = "Brasil";
    if (cidade.length > 15) cidade = cidade.substring(0, 15);

    var valFormatted = "";
    if (valor !== undefined && valor !== null) {
      var vRaw = String(valor).replace(/^\s+|\s+$/g, '').replace(',', '.');
      if (vRaw.length > 0) {
        var num = parseFloat(vRaw);
        if (!isNaN(num) && num > 0) {
          valFormatted = num.toFixed(2);
        }
      }
    }

    var merchantAccount = tlv("00", "BR.GOV.BCB.PIX") + tlv("01", chave);
    var payload =
      tlv("00", "01") +
      tlv("26", merchantAccount) +
      tlv("52", "0000") +
      tlv("53", "986") +
      (valFormatted ? tlv("54", valFormatted) : "") +
      tlv("58", "BR") +
      tlv("59", nome) +
      tlv("60", cidade) +
      tlv("62", tlv("05", "***"));
    payload += "6304";
    payload += crc16(payload);
    return payload;
  }

  function formatICalDate(str) {
    if (!str) return "";
    var digits = str.replace(/\D/g, "");
    if (digits.length === 8) return digits; // YYYYMMDD
    if (digits.length >= 12) {
      var ymd = digits.substring(0, 8);
      var time = (digits.substring(8, 14) + "000000").substring(0, 6);
      return ymd + "T" + time + "Z";
    }
    return digits;
  }

  function buildEventPayload(title, start, end, loc, desc) {
    var v = [];
    v.push("BEGIN:VCALENDAR");
    v.push("VERSION:2.0");
    v.push("PRODID:-//Gerador QR Pro//Adobe Illustrator//PT");
    v.push("BEGIN:VEVENT");
    v.push("SUMMARY:" + (title || "Evento"));
    if (start) {
      var dtS = formatICalDate(start);
      if (dtS) v.push("DTSTART:" + dtS);
    }
    if (end) {
      var dtE = formatICalDate(end);
      if (dtE) v.push("DTEND:" + dtE);
    }
    if (loc) v.push("LOCATION:" + loc);
    if (desc) v.push("DESCRIPTION:" + desc);
    v.push("END:VEVENT");
    v.push("END:VCALENDAR");
    return v.join("\n");
  }

  function encodeURIComponentES3(str) {
    var utf8bytes = [];
    for (var i = 0; i < str.length; i++) {
      var code = str.charCodeAt(i);
      if (code < 0x80) utf8bytes.push(code);
      else if (code < 0x800) {
        utf8bytes.push(0xC0 | (code >> 6), 0x80 | (code & 0x3F));
      } else {
        utf8bytes.push(0xE0 | (code >> 12), 0x80 | ((code >> 6) & 0x3F), 0x80 | (code & 0x3F));
      }
    }
    var res = "";
    for (var j = 0; j < utf8bytes.length; j++) {
      var b = utf8bytes[j];
      if ((b >= 48 && b <= 57) || (b >= 65 && b <= 90) || (b >= 97 && b <= 122) || b === 45 || b === 95 || b === 46 || b === 126) {
        res += String.fromCharCode(b);
      } else {
        var hex = b.toString(16).toUpperCase();
        if (hex.length === 1) hex = "0" + hex;
        res += "%" + hex;
      }
    }
    return res;
  }

  // ============================================================
  // PERSISTÊNCIA DE PREFERÊNCIAS (JSON RECURSIVO ROBUSTO)
  // ============================================================

  var PREFS_DIR = new Folder(Folder.userData + "/GeradorQRPro");
  var PREFS_FILE = new File(PREFS_DIR.fsName + "/preferences.json");

  function serializeJSON(val) {
    if (val === null || val === undefined) return "null";
    var type = typeof val;
    if (type === "number" || type === "boolean") return String(val);
    if (type === "string") {
      return '"' + val.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r') + '"';
    }
    if (val instanceof Array) {
      var arr = [];
      for (var i = 0; i < val.length; i++) arr.push(serializeJSON(val[i]));
      return "[" + arr.join(",") + "]";
    }
    if (type === "object") {
      var pairs = [];
      for (var k in val) {
        if (val.hasOwnProperty(k)) pairs.push('"' + k + '":' + serializeJSON(val[k]));
      }
      return "{" + pairs.join(",") + "}";
    }
    return "null";
  }

  function loadSavedPrefs() {
    try {
      if (PREFS_FILE.exists) {
        PREFS_FILE.encoding = "UTF-8";
        PREFS_FILE.open("r");
        var data = PREFS_FILE.read();
        PREFS_FILE.close();
        if (data && data.replace(/\s/g, '').length > 2) {
          if (typeof JSON !== "undefined" && JSON.parse) {
            return JSON.parse(data);
          } else {
            return eval("(" + data + ")");
          }
        }
      }
    } catch(e) {}
    return null;
  }

  function saveUserPrefs(prefs) {
    try {
      if (!PREFS_DIR.exists) PREFS_DIR.create();
      PREFS_FILE.encoding = "UTF-8";
      PREFS_FILE.open("w");
      var jsonStr = (typeof JSON !== "undefined" && JSON.stringify) ? JSON.stringify(prefs) : serializeJSON(prefs);
      PREFS_FILE.write(jsonStr);
      PREFS_FILE.close();
    } catch(e) {}
  }

  // ============================================================
  // GERENCIAMENTO DE CORES (CMYK, RGB & AMOSTRAS/SWATCHES)
  // ============================================================

  function getColorLabel(c) {
    if (!c) return "Padrão";
    if (c.swatchName) {
      return "Amostra: " + c.swatchName;
    }
    if (c.label && typeof c.label === "string" && c.label !== "undefined" && c.label !== "") {
      return c.label;
    }
    if (c.isCMYK) {
      var k = (c.k !== undefined && c.k !== null) ? Math.round(c.k) : 100;
      var cyan = Math.round(c.c || 0);
      var mag = Math.round(c.m || 0);
      var yel = Math.round(c.y || 0);
      if (cyan === 0 && mag === 0 && yel === 0 && k === 100) return "Preto Puro K100";
      if (cyan === 0 && mag === 0 && yel === 0 && k === 0) return "Branco (K0)";
      return "C:" + cyan + " M:" + mag + " Y:" + yel + " K:" + k;
    } else {
      var r = (c.r !== undefined && c.r !== null) ? Math.round(c.r) : 0;
      var g = (c.g !== undefined && c.g !== null) ? Math.round(c.g) : 0;
      var b = (c.b !== undefined && c.b !== null) ? Math.round(c.b) : 0;
      if (r === 0 && g === 0 && b === 0) return "Preto";
      if (r === 255 && g === 255 && b === 255) return "Branco";
      return "RGB(" + r + "," + g + "," + b + ")";
    }
  }

  function sanitizeColor(c, isDocCMYK, isDark) {
    if (!c || typeof c !== "object" || (typeof c.r === "undefined" && typeof c.c === "undefined" && typeof c.k === "undefined" && !c.swatchName)) {
      if (isDocCMYK) {
        return isDark ?
          { isCMYK: true, c: 0, m: 0, y: 0, k: 100, label: "Preto Puro K100", swatchName: null } :
          { isCMYK: true, c: 0, m: 0, y: 0, k: 0, label: "Branco (K0)", swatchName: null };
      } else {
        return isDark ?
          { isCMYK: false, r: 0, g: 0, b: 0, label: "Preto", swatchName: null } :
          { isCMYK: false, r: 255, g: 255, b: 255, label: "Branco", swatchName: null };
      }
    }
    if (typeof c.swatchName === "undefined") {
      c.swatchName = null;
    }
    c.label = getColorLabel(c);
    return c;
  }

  function makeColorObj(colorDef, doc) {
    if (!colorDef) return new CMYKColor();

    // Preservar cor especial / Amostras Pantone diretamente da lista de swatches
    if (colorDef.swatchName && doc && doc.swatches) {
      try {
        var sw = doc.swatches.getByName(colorDef.swatchName);
        if (sw && sw.color) {
          return sw.color;
        }
      } catch (swFindErr) {}
    }

    var isDocCMYK = (doc.documentColorSpace === DocumentColorSpace.CMYK);
    if (isDocCMYK) {
      var c = new CMYKColor();
      if (colorDef.isCMYK) {
        c.cyan = colorDef.c !== undefined ? colorDef.c : 0;
        c.magenta = colorDef.m !== undefined ? colorDef.m : 0;
        c.yellow = colorDef.y !== undefined ? colorDef.y : 0;
        c.black = colorDef.k !== undefined ? colorDef.k : 100;
      } else {
        if (colorDef.r === 0 && colorDef.g === 0 && colorDef.b === 0) {
          c.cyan = 0; c.magenta = 0; c.yellow = 0; c.black = 100; // K100 Puro
        } else if (colorDef.r === 255 && colorDef.g === 255 && colorDef.b === 255) {
          c.cyan = 0; c.magenta = 0; c.yellow = 0; c.black = 0;
        } else {
          var r = (colorDef.r || 0) / 255, g = (colorDef.g || 0) / 255, b = (colorDef.b || 0) / 255;
          var k = 1 - Math.max(r, Math.max(g, b));
          c.cyan = k === 1 ? 0 : Math.round(((1 - r - k) / (1 - k)) * 100);
          c.magenta = k === 1 ? 0 : Math.round(((1 - g - k) / (1 - k)) * 100);
          c.yellow = k === 1 ? 0 : Math.round(((1 - b - k) / (1 - k)) * 100);
          c.black = Math.round(k * 100);
        }
      }
      return c;
    } else {
      var rgb = new RGBColor();
      if (!colorDef.isCMYK) {
        rgb.red = colorDef.r !== undefined ? colorDef.r : 0;
        rgb.green = colorDef.g !== undefined ? colorDef.g : 0;
        rgb.blue = colorDef.b !== undefined ? colorDef.b : 0;
      } else {
        var cNorm = (colorDef.c || 0) / 100, mNorm = (colorDef.m || 0) / 100, yNorm = (colorDef.y || 0) / 100;
        var kNorm = (colorDef.k !== undefined ? colorDef.k : 100) / 100;
        rgb.red = Math.round(255 * (1 - cNorm) * (1 - kNorm));
        rgb.green = Math.round(255 * (1 - mNorm) * (1 - kNorm));
        rgb.blue = Math.round(255 * (1 - yNorm) * (1 - kNorm));
      }
      return rgb;
    }
  }

  function showColorDialog(current, isCMYK, doc) {
    var w = new Window("dialog", isCMYK ? "Escolher Cor (CMYK — Impressão)" : "Escolher Cor (RGB — Digital)");
    w.orientation = "column";
    w.alignChildren = ["fill", "top"];
    w.spacing = 10;
    w.margins = 14;

    // Seletor de Amostras do Documento (Swatches)
    var pSwatches = w.add("panel", undefined, "🎨 Amostras do Documento (Swatches)");
    pSwatches.orientation = "row";
    pSwatches.alignChildren = ["left", "center"];
    pSwatches.helpTip = "Carregue cores e Pantone já existentes no documento do Illustrator.";

    var swatchNames = ["-- Selecionar Amostra do Illustrator --"];
    var validSwatches = [];
    if (doc && doc.swatches) {
      for (var s = 0; s < doc.swatches.length; s++) {
        var sw = doc.swatches[s];
        // Filtra amostras reservadas do sistema em EN e PT-BR ([None]/[Nenhum], [Registration]/[Registro])
        if (sw.name && sw.name !== "[None]" && sw.name !== "[Registration]" &&
            sw.name !== "[Nenhum]" && sw.name !== "[Registro]") {
          swatchNames.push(sw.name);
          validSwatches.push(sw);
        }
      }
    }
    var dSwatches = pSwatches.add("dropdownlist", undefined, swatchNames);
    dSwatches.selection = 0;
    dSwatches.preferredSize = [320, 22];

    var selectedSwatchName = (current && current.swatchName) ? current.swatchName : null;
    if (selectedSwatchName && validSwatches.length > 0) {
      for (var sIdx = 0; sIdx < validSwatches.length; sIdx++) {
        if (validSwatches[sIdx].name === selectedSwatchName) {
          dSwatches.selection = sIdx + 1;
          break;
        }
      }
    }

    var pPresets = w.add("panel", undefined, "Presets Rápidos");
    pPresets.orientation = "row";
    pPresets.alignChildren = ["center", "center"];

    var fld1, fld2, fld3, fld4;
    var pValues = w.add("panel", undefined, isCMYK ? "Valores CMYK (0 a 100%)" : "Valores RGB (0 a 255)");
    pValues.orientation = "column";
    pValues.alignChildren = ["fill", "center"];

    if (isCMYK) {
      var btnPretoPuro = pPresets.add("button", undefined, "Preto 100% K");
      btnPretoPuro.helpTip = "Preto puro de canal único (K=100%). Não borra em impressão offset.";
      var btnBranco    = pPresets.add("button", undefined, "Branco");
      var btnAzul      = pPresets.add("button", undefined, "Azul");
      var btnVermelho  = pPresets.add("button", undefined, "Vermelho");

      fld1 = mkRow(pValues, "Ciano (C %):", String(Math.round(current.c || 0)), 60);
      fld2 = mkRow(pValues, "Magenta (M %):", String(Math.round(current.m || 0)), 60);
      fld3 = mkRow(pValues, "Amarelo (Y %):", String(Math.round(current.y || 0)), 60);
      fld4 = mkRow(pValues, "Preto (K %):", String(Math.round(current.k !== undefined ? current.k : 100)), 60);

      btnPretoPuro.onClick = function () { selectedSwatchName = null; dSwatches.selection = 0; fld1.text = "0"; fld2.text = "0"; fld3.text = "0"; fld4.text = "100"; };
      btnBranco.onClick    = function () { selectedSwatchName = null; dSwatches.selection = 0; fld1.text = "0"; fld2.text = "0"; fld3.text = "0"; fld4.text = "0"; };
      btnAzul.onClick      = function () { selectedSwatchName = null; dSwatches.selection = 0; fld1.text = "100"; fld2.text = "75"; fld3.text = "0"; fld4.text = "0"; };
      btnVermelho.onClick  = function () { selectedSwatchName = null; dSwatches.selection = 0; fld1.text = "0"; fld2.text = "100"; fld3.text = "100"; fld4.text = "0"; };
    } else {
      var btnPreto     = pPresets.add("button", undefined, "Preto");
      var btnBrancoR   = pPresets.add("button", undefined, "Branco");
      var btnAzulR     = pPresets.add("button", undefined, "Azul");
      var btnVermelhoR = pPresets.add("button", undefined, "Vermelho");

      fld1 = mkRow(pValues, "Vermelho (R):", String(Math.round(current.r || 0)), 60);
      fld2 = mkRow(pValues, "Verde (G):", String(Math.round(current.g || 0)), 60);
      fld3 = mkRow(pValues, "Azul (B):", String(Math.round(current.b || 0)), 60);

      btnPreto.onClick     = function () { selectedSwatchName = null; dSwatches.selection = 0; fld1.text = "0"; fld2.text = "0"; fld3.text = "0"; };
      btnBrancoR.onClick   = function () { selectedSwatchName = null; dSwatches.selection = 0; fld1.text = "255"; fld2.text = "255"; fld3.text = "255"; };
      btnAzulR.onClick     = function () { selectedSwatchName = null; dSwatches.selection = 0; fld1.text = "0"; fld2.text = "102"; fld3.text = "204"; };
      btnVermelhoR.onClick = function () { selectedSwatchName = null; dSwatches.selection = 0; fld1.text = "204"; fld2.text = "0"; fld3.text = "0"; };
    }

    var onFieldManualChange = function () {
      selectedSwatchName = null;
      if (dSwatches.selection && dSwatches.selection.index > 0) {
        dSwatches.selection = 0;
      }
    };
    fld1.onChange = onFieldManualChange;
    fld2.onChange = onFieldManualChange;
    fld3.onChange = onFieldManualChange;
    if (fld4) fld4.onChange = onFieldManualChange;

    dSwatches.onChange = function () {
      if (dSwatches.selection && dSwatches.selection.index > 0) {
        var chosenSw = validSwatches[dSwatches.selection.index - 1];
        selectedSwatchName = chosenSw.name;
        try {
          var sc = chosenSw.color;
          if (sc.typename === "CMYKColor" && isCMYK) {
            fld1.text = String(Math.round(sc.cyan));
            fld2.text = String(Math.round(sc.magenta));
            fld3.text = String(Math.round(sc.yellow));
            fld4.text = String(Math.round(sc.black));
          } else if (sc.typename === "RGBColor" && !isCMYK) {
            fld1.text = String(Math.round(sc.red));
            fld2.text = String(Math.round(sc.green));
            fld3.text = String(Math.round(sc.blue));
          } else if (sc.typename === "SpotColor") {
            var spotCol = sc.spot.color;
            var t = (sc.tint !== undefined ? sc.tint : 100) / 100;
            if (isCMYK) {
              if (spotCol.typename === "CMYKColor") {
                fld1.text = String(Math.round(spotCol.cyan * t));
                fld2.text = String(Math.round(spotCol.magenta * t));
                fld3.text = String(Math.round(spotCol.yellow * t));
                fld4.text = String(Math.round(spotCol.black * t));
              } else if (spotCol.typename === "RGBColor") {
                var rN = (spotCol.red * t) / 255, gN = (spotCol.green * t) / 255, bN = (spotCol.blue * t) / 255;
                var kN = 1 - Math.max(rN, Math.max(gN, bN));
                fld1.text = String(kN === 1 ? 0 : Math.round(((1 - rN - kN) / (1 - kN)) * 100));
                fld2.text = String(kN === 1 ? 0 : Math.round(((1 - gN - kN) / (1 - kN)) * 100));
                fld3.text = String(kN === 1 ? 0 : Math.round(((1 - bN - kN) / (1 - kN)) * 100));
                fld4.text = String(Math.round(kN * 100));
              }
            } else {
              if (spotCol.typename === "RGBColor") {
                fld1.text = String(Math.round(spotCol.red * t));
                fld2.text = String(Math.round(spotCol.green * t));
                fld3.text = String(Math.round(spotCol.blue * t));
              } else if (spotCol.typename === "CMYKColor") {
                var cN = (spotCol.cyan * t) / 100, mN = (spotCol.magenta * t) / 100, yN = (spotCol.yellow * t) / 100, kValN = (spotCol.black * t) / 100;
                fld1.text = String(Math.round(255 * (1 - cN) * (1 - kValN)));
                fld2.text = String(Math.round(255 * (1 - mN) * (1 - kValN)));
                fld3.text = String(Math.round(255 * (1 - yN) * (1 - kValN)));
              }
            }
          }
        } catch(swErr) {}
      } else {
        selectedSwatchName = null;
      }
    };

    var bg = w.add("group");
    bg.orientation = "row";
    bg.alignment = "center";
    bg.add("button", undefined, "Confirmar", {name: "ok"});
    bg.add("button", undefined, "Cancelar", {name: "cancel"});

    w.center();
    if (w.show() === 1) {
      if (isCMYK) {
        var cVal = Math.min(100, Math.max(0, parseInt(fld1.text, 10) || 0));
        var mVal = Math.min(100, Math.max(0, parseInt(fld2.text, 10) || 0));
        var yVal = Math.min(100, Math.max(0, parseInt(fld3.text, 10) || 0));
        var kVal = Math.min(100, Math.max(0, parseInt(fld4.text, 10) || 0));
        var lbl = selectedSwatchName ? ("Amostra: " + selectedSwatchName) : ("C:" + cVal + " M:" + mVal + " Y:" + yVal + " K:" + kVal);
        if (!selectedSwatchName) {
          if (cVal === 0 && mVal === 0 && yVal === 0 && kVal === 100) lbl = "Preto Puro K100";
          else if (cVal === 0 && mVal === 0 && yVal === 0 && kVal === 0) lbl = "Branco (K0)";
        }
        return { isCMYK: true, c: cVal, m: mVal, y: yVal, k: kVal, label: lbl, swatchName: selectedSwatchName };
      } else {
        var rVal = Math.min(255, Math.max(0, parseInt(fld1.text, 10) || 0));
        var gVal = Math.min(255, Math.max(0, parseInt(fld2.text, 10) || 0));
        var bVal = Math.min(255, Math.max(0, parseInt(fld3.text, 10) || 0));
        var lblR = selectedSwatchName ? ("Amostra: " + selectedSwatchName) : ("RGB(" + rVal + "," + gVal + "," + bVal + ")");
        if (!selectedSwatchName) {
          if (rVal === 0 && gVal === 0 && bVal === 0) lblR = "Preto";
          else if (rVal === 255 && gVal === 255 && bVal === 255) lblR = "Branco";
        }
        return { isCMYK: false, r: rVal, g: gVal, b: bVal, label: lblR, swatchName: selectedSwatchName };
      }
    }
    return null;
  }

  // ============================================================
  // INTERFACE SCRIPTUI COM ACESSIBILIDADE E LAYOUT ESPAÇOSO (520px)
  // ============================================================

  function mkLabeledGroup(parent, label, tip) {
    var g = parent.add("group");
    g.orientation = "row";
    g.alignChildren = ["left", "center"];
    var lbl = g.add("statictext", undefined, label);
    lbl.preferredSize = [150, 20];
    if (tip) lbl.helpTip = tip;
    return g;
  }

  function mkRow(parent, label, defVal, w, tip) {
    var g = mkLabeledGroup(parent, label, tip);
    var fld = g.add("edittext", undefined, defVal || "");
    fld.preferredSize = [w || 280, 22];
    if (tip) fld.helpTip = tip;
    return fld;
  }

  function mkDrop(parent, label, items, tip) {
    var g = mkLabeledGroup(parent, label, tip);
    var dd = g.add("dropdownlist", undefined, items);
    dd.selection = 0;
    dd.preferredSize = [190, 22];
    if (tip) dd.helpTip = tip;
    return dd;
  }

  var PANEL_H = 195;

  function createDialog(doc, savedPrefs) {
    savedPrefs = savedPrefs || {};
    var isDocCMYK = (doc.documentColorSpace === DocumentColorSpace.CMYK);

    // Detectar se há objeto selecionado na prancheta
    var hasSelection = (doc.selection && doc.selection.length > 0);
    var selBounds = null;
    var selSizeMm = 50;
    if (hasSelection) {
      try {
        selBounds = doc.selection[0].geometricBounds; // [left, top, right, bottom]
        var selW = Math.abs(selBounds[2] - selBounds[0]);
        var selH = Math.abs(selBounds[1] - selBounds[3]);
        selSizeMm = Math.min(selW, selH) * 25.4 / 72;
      } catch(e) { hasSelection = false; }
    }

    var dlg = new Window("dialog", "Gerador QR Pro v4.5.1 Studio");
    dlg.orientation = "column";
    dlg.alignChildren = ["fill", "top"];
    dlg.preferredSize = [520, -1];
    dlg.spacing = 8;
    dlg.margins = 14;

    // Header de Contexto
    var headerG = dlg.add("group");
    headerG.orientation = "column";
    headerG.alignChildren = ["fill", "top"];
    headerG.spacing = 3;

    var csBadge = isDocCMYK ? "🎨 Documento CMYK (Modo Impressão — K=100% puro ativo)" : "💻 Documento RGB (Modo Digital / Telas)";
    var lblCS = headerG.add("statictext", undefined, csBadge);
    lblCS.preferredSize = [490, 18];

    var chkFitSel = null;
    if (hasSelection) {
      chkFitSel = headerG.add("checkbox", undefined, "🎯 Encaixar na Seleção Atual (" + selSizeMm.toFixed(1) + " mm no objeto selecionado)");
      chkFitSel.value = true;
      chkFitSel.helpTip = "Substitui as dimensões e posiciona o QR Code perfeitamente sobre o objeto selecionado no Illustrator.";
    }

    // Seletor de Tipo
    var topG = dlg.add("group");
    topG.orientation = "row";
    topG.alignChildren = ["left", "center"];
    var lblType = topG.add("statictext", undefined, "Tipo de Conteúdo:");
    lblType.preferredSize = [150, 22];
    lblType.helpTip = "Escolha o formato dos dados que serão codificados no QR Code.";
    var typeNames = ["WhatsApp", "URL", "PIX", "Wi-Fi", "Contato", "E-mail", "SMS", "Telefone", "Local", "Evento", "Texto"];
    var typeDrop = topG.add("dropdownlist", undefined, typeNames);
    typeDrop.selection = savedPrefs.typeIndex || 0;
    typeDrop.preferredSize = [220, 24];
    typeDrop.helpTip = "Selecione a ação do QR Code (abrir link, pagar via PIX, conectar Wi-Fi, etc.).";

    // Container Empilhado de Formulários
    var container = dlg.add("panel", undefined, "Dados do QR Code");
    container.orientation = "stack";
    container.alignChildren = ["fill", "top"];
    container.preferredSize = [490, PANEL_H];
    container.minimumSize = [490, PANEL_H];
    container.maximumSize = [490, PANEL_H];

    // 1. WhatsApp
    var pWA = container.add("group");
    pWA.orientation = "column"; pWA.alignChildren = "fill"; pWA.margins = [5, 8, 5, 5];
    var fWAPhone = mkRow(pWA, "Telefone (c/ DDI+DDD):", "5511987654321", 280, "Exemplo: 5511987654321 (apenas números ou formatado)");

    // 2. URL
    var pURL = container.add("group");
    pURL.orientation = "column"; pURL.alignChildren = "fill"; pURL.margins = [5, 8, 5, 5];
    var fURL = mkRow(pURL, "Endereço Web (URL):", "https://", 280, "Endereço web completo (ex: https://suaempresa.com.br)");

    // 3. PIX
    var pPIX = container.add("group");
    pPIX.orientation = "column"; pPIX.alignChildren = "fill"; pPIX.margins = [5, 8, 5, 5];
    var fPIXKey  = mkRow(pPIX, "Chave PIX:", "", 280, "CPF, CNPJ, E-mail, Celular ou Chave Aleatória");
    var fPIXName = mkRow(pPIX, "Nome Beneficiário:", "Beneficiario", 280, "Nome da pessoa ou empresa recebedora");
    var fPIXCity = mkRow(pPIX, "Cidade:", "Brasil", 280, "Cidade do beneficiário");
    var fPIXVal  = mkRow(pPIX, "Valor R$ (opcional):", "", 110, "Valor pré-definido (ex: 50.00)");

    // 4. Wi-Fi
    var pWiFi = container.add("group");
    pWiFi.orientation = "column"; pWiFi.alignChildren = "fill"; pWiFi.margins = [5, 8, 5, 5];
    var fWiFiSSID = mkRow(pWiFi, "Nome da Rede (SSID):", "", 280, "Nome exato da rede Wi-Fi");
    var fWiFiPass = mkRow(pWiFi, "Senha da Rede:", "", 280, "Senha de acesso");
    var dWiFiSec  = mkDrop(pWiFi, "Tipo de Segurança:", ["WPA/WPA2", "WEP", "Sem senha (Aberta)"], "Padrão mais comum: WPA/WPA2");
    var cWiFiHide = pWiFi.add("checkbox", undefined, "Rede oculta (Hidden SSID)");
    cWiFiHide.helpTip = "Marque apenas se o nome da rede não é transmitido publicamente.";

    // 5. Contato (vCard 3.0)
    var pContato = container.add("group");
    pContato.orientation = "column"; pContato.alignChildren = "fill"; pContato.margins = [5, 8, 5, 5];
    var fContatoNome  = mkRow(pContato, "Nome Completo:", "", 280, "Nome que aparecerá na agenda do smartphone");
    var fContatoTel   = mkRow(pContato, "Telefone / Celular:", "", 280, "Número de contato principal");
    var fContatoEmail = mkRow(pContato, "E-mail:", "", 280, "Endereço de e-mail");
    var fContatoOrg   = mkRow(pContato, "Empresa / Cargo:", "", 280, "Nome da organização ou função");

    // 6. E-mail
    var pEmail = container.add("group");
    pEmail.orientation = "column"; pEmail.alignChildren = "fill"; pEmail.margins = [5, 8, 5, 5];
    var fEmailTo   = mkRow(pEmail, "Destinatário:", "", 280, "E-mail para envio");
    var fEmailSubj = mkRow(pEmail, "Assunto:", "", 280, "Assunto pré-preenchido");
    var fEmailBody = mkRow(pEmail, "Corpo do E-mail:", "", 280, "Texto inicial da mensagem");

    // 7. SMS
    var pSMS = container.add("group");
    pSMS.orientation = "column"; pSMS.alignChildren = "fill"; pSMS.margins = [5, 8, 5, 5];
    var fSMSPhone = mkRow(pSMS, "Número Destino:", "", 280, "Telefone para envio do SMS");
    var fSMSMsg   = mkRow(pSMS, "Mensagem SMS:", "", 280, "Texto pré-escrito para o SMS");

    // 8. Telefone
    var pTel = container.add("group");
    pTel.orientation = "column"; pTel.alignChildren = "fill"; pTel.margins = [5, 8, 5, 5];
    var fTel = mkRow(pTel, "Telefone p/ Chamada:", "", 280, "Disca diretamente para este número");

    // 9. Local (Geo)
    var pLocal = container.add("group");
    pLocal.orientation = "column"; pLocal.alignChildren = "fill"; pLocal.margins = [5, 8, 5, 5];
    var fLocalLat = mkRow(pLocal, "Latitude:", "-23.550520", 280, "Coordenada de latitude (ex: -23.550520)");
    var fLocalLng = mkRow(pLocal, "Longitude:", "-46.633308", 280, "Coordenada de longitude (ex: -46.633308)");

    // 10. Evento (iCalendar / VEVENT)
    var pEvento = container.add("group");
    pEvento.orientation = "column"; pEvento.alignChildren = "fill"; pEvento.margins = [5, 8, 5, 5];
    var fEvTitle = mkRow(pEvento, "Título do Evento:", "Conferência Tech", 280, "Nome do evento no calendário");
    var fEvStart = mkRow(pEvento, "Início (ex: 2026-04-25):", "2026-04-25 14:00", 280, "Data e hora de início (ex: 2026-04-25 14:00)");
    var fEvEnd   = mkRow(pEvento, "Fim (opcional):", "2026-04-25 18:00", 280, "Data e hora de encerramento");
    var fEvLoc   = mkRow(pEvento, "Local / Endereço:", "São Paulo", 280, "Endereço físico ou link do evento");
    var fEvDesc  = mkRow(pEvento, "Descrição / Pauta:", "", 280, "Detalhes adicionais do evento");

    // 11. Texto Livre
    var pTexto = container.add("group");
    pTexto.orientation = "column"; pTexto.alignChildren = "fill"; pTexto.margins = [5, 8, 5, 5];
    var lblTexto = pTexto.add("statictext", undefined, "Texto livre ou código customizado:");
    lblTexto.helpTip = "Qualquer sequência de caracteres, código promocional ou dados brutos.";
    var fTexto = pTexto.add("edittext", undefined, "", {multiline: true});
    fTexto.preferredSize = [470, 110];
    fTexto.helpTip = "Digite ou cole o texto que deseja codificar.";

    var allPanels = [pWA, pURL, pPIX, pWiFi, pContato, pEmail, pSMS, pTel, pLocal, pEvento, pTexto];

    function showPanel(idx) {
      for (var i = 0; i < allPanels.length; i++) {
        allPanels[i].visible = (i === idx);
      }
    }
    showPanel(typeDrop.selection.index);
    typeDrop.onChange = function () { showPanel(typeDrop.selection.index); };

    // Foco inicial de teclado no primeiro campo
    try {
      if (typeDrop.selection.index === 0) fWAPhone.active = true;
      else if (typeDrop.selection.index === 1) fURL.active = true;
    } catch(e) {}

    // --- Painel de Aparência e Vetorização ---
    var pApar = dlg.add("panel", undefined, "Aparência e Vetorização");
    pApar.orientation = "column";
    pApar.alignChildren = ["fill", "top"];
    pApar.spacing = 7;
    pApar.margins = 10;

    // Linha 1: Tamanho, Margem e Formato de Módulos
    var rowGeom = pApar.add("group");
    rowGeom.orientation = "row";
    rowGeom.alignChildren = ["left", "center"];

    var lblSz = rowGeom.add("statictext", undefined, "Tamanho (mm):");
    lblSz.helpTip = "Dimensão final do QR Code na prancheta.";
    var initSizeVal = (hasSelection && chkFitSel && chkFitSel.value) ? selSizeMm.toFixed(1) :
      (savedPrefs.size !== undefined ? String(savedPrefs.size) : "50");
    var fSize = rowGeom.add("edittext", undefined, initSizeVal);
    fSize.preferredSize = [60, 22];
    fSize.helpTip = "Largura e altura do QR Code em milímetros.";

    var lblMg = rowGeom.add("statictext", undefined, "Margem:");
    lblMg.helpTip = "Margem de respiro ao redor (Quiet Zone). A norma ISO recomenda 4 módulos.";
    var fMargin = rowGeom.add("edittext", undefined, savedPrefs.margin !== undefined ? String(savedPrefs.margin) : "4");
    fMargin.preferredSize = [45, 22];
    fMargin.helpTip = "Número de módulos em branco ao redor do código.";

    var lblSty = rowGeom.add("statictext", undefined, "Estilo Módulos:");
    lblSty.helpTip = "Formato estético dos pontos internos do QR Code.";
    var dStyle = rowGeom.add("dropdownlist", undefined, ["Quadrados (Padrão)", "Arredondados", "Círculos / Pontos"]);
    dStyle.selection = savedPrefs.styleIndex || 0;
    dStyle.preferredSize = [150, 22];
    dStyle.helpTip = "Selecione entre módulos clássicos, cantos suaves ou efeito pontilhado moderno.";

    // Cores com Sanitização Total
    var rawMod = isDocCMYK ? savedPrefs.modColorCMYK : savedPrefs.modColorRGB;
    var defModColor = sanitizeColor(rawMod, isDocCMYK, true);

    var rawBg = isDocCMYK ? savedPrefs.bgColorCMYK : savedPrefs.bgColorRGB;
    var defBgColor = sanitizeColor(rawBg, isDocCMYK, false);

    // Linha 2: Cores e Transparência
    var rowColors = pApar.add("group");
    rowColors.orientation = "row";
    rowColors.alignChildren = ["left", "center"];

    var lblCorMod = rowColors.add("statictext", undefined, "Cor Módulos:");
    lblCorMod.helpTip = "Cor dos módulos escuros do QR Code.";
    var btnColor = rowColors.add("button", undefined, "■  " + defModColor.label);
    btnColor.preferredSize = [145, 24];
    btnColor.colorData = defModColor;
    btnColor.helpTip = "Clique para alterar a cor dos módulos (suporta K=100% puro e Amostras do Documento).";

    var lblCorBg = rowColors.add("statictext", undefined, "Cor Fundo:");
    lblCorBg.helpTip = "Cor de contraste atrás dos módulos.";
    var btnBg = rowColors.add("button", undefined, "■  " + defBgColor.label);
    btnBg.preferredSize = [125, 24];
    btnBg.colorData = defBgColor;
    btnBg.helpTip = "Clique para alterar a cor de fundo do código.";

    var chkTransp = rowColors.add("checkbox", undefined, "Fundo transparente");
    chkTransp.value = (savedPrefs.transparentBg === true);
    chkTransp.helpTip = "Gera apenas os módulos vetoriais sem o quadrado branco atrás.";

    // Linha 3: Opções avançadas
    var rowOpt = pApar.add("group");
    rowOpt.orientation = "row";
    rowOpt.alignChildren = ["left", "center"];

    var chkCompound = rowOpt.add("checkbox", undefined, "Caminho Composto (Unificado)");
    chkCompound.value = (savedPrefs.useCompoundPath !== false);
    chkCompound.helpTip = "Unifica todos os módulos em um único caminho vetorial. Essencial para plotter de recorte e arquivos leves.";

    var chkClassicEyes = rowOpt.add("checkbox", undefined, "Olhos clássicos (Garante leitura)");
    chkClassicEyes.value = (savedPrefs.classicEyes !== false);
    chkClassicEyes.helpTip = "Mantém os 3 marcadores dos cantos quadrados mesmo com módulos redondos, assegurando 100% de leitura.";

    var chkInv = rowOpt.add("checkbox", undefined, "Inverter cores");
    chkInv.value = (savedPrefs.inverted === true);
    chkInv.helpTip = "Troca a cor escura pela cor clara.";

    btnColor.onClick = function () {
      var c = showColorDialog(btnColor.colorData, isDocCMYK, doc);
      if (c) { btnColor.colorData = c; btnColor.text = "■  " + c.label; }
    };
    btnBg.onClick = function () {
      var c = showColorDialog(btnBg.colorData, isDocCMYK, doc);
      if (c) { btnBg.colorData = c; btnBg.text = "■  " + c.label; }
    };

    // --- Painel de Logotipo ---
    var pLogo = dlg.add("panel", undefined, "Logotipo no Centro");
    pLogo.orientation = "row";
    pLogo.alignChildren = ["left", "center"];
    pLogo.margins = 10;

    var chkLogo = pLogo.add("checkbox", undefined, "Reservar centro p/ Logo");
    chkLogo.value = (savedPrefs.includeLogo === true);
    chkLogo.helpTip = "Aumenta a correção de erro para ECL H (30%) e abre espaço seguro no centro.";

    pLogo.add("statictext", undefined, "Recorte:");
    var dLogoBadge = pLogo.add("dropdownlist", undefined, ["Círculo", "Quadrado Arredondado", "Sem Badge (Vazado)"]);
    dLogoBadge.selection = savedPrefs.logoBadgeIndex || 0;
    dLogoBadge.preferredSize = [140, 22];
    dLogoBadge.helpTip = "Formato da proteção de fundo ao redor do logotipo.";

    var btnLogoFile = pLogo.add("button", undefined, "Carregar Logo...");
    btnLogoFile.preferredSize = [120, 24];
    btnLogoFile.helpTip = "Importe diretamente um arquivo de vetor ou imagem (.ai, .svg, .eps, .png, .jpg).";
    var selectedLogoFile = null;

    btnLogoFile.onClick = function () {
      var f = File.openDialog("Selecione o arquivo de Logotipo", "Arquivos de Imagem/Vetor:*.ai;*.eps;*.pdf;*.svg;*.png;*.jpg;*.jpeg");
      if (f) {
        selectedLogoFile = f;
        chkLogo.value = true;
        btnLogoFile.text = "✓ " + (f.name.length > 12 ? f.name.substring(0, 10) + "..." : f.name);
      }
    };

    // --- Painel de Modo Lote (CSV) ---
    var pBatch = dlg.add("panel", undefined, "Modo Lote (Geração em Massa via CSV)");
    pBatch.orientation = "column";
    pBatch.alignChildren = ["fill", "top"];
    pBatch.spacing = 6;
    pBatch.margins = 10;

    var bRow1 = pBatch.add("group");
    bRow1.orientation = "row";
    bRow1.alignChildren = ["left", "center"];

    var chkBatch = bRow1.add("checkbox", undefined, "Ativar Modo Lote");
    chkBatch.value = false;
    chkBatch.helpTip = "Gera múltiplos QR Codes a partir de uma planilha CSV.";

    var btnCSV = bRow1.add("button", undefined, "Carregar CSV...");
    btnCSV.preferredSize = [130, 24];
    btnCSV.enabled = false;
    btnCSV.helpTip = "Selecione seu arquivo .csv de lote.";

    var chkBatchLabel = bRow1.add("checkbox", undefined, "Adicionar legenda de texto sob o QR");
    chkBatchLabel.value = (savedPrefs.addBatchLabel !== false);
    chkBatchLabel.enabled = false;
    chkBatchLabel.helpTip = "Cria um texto editável com o nome e conteúdo abaixo de cada QR code do lote.";

    var bRow2 = pBatch.add("group");
    bRow2.orientation = "row";
    bRow2.alignChildren = ["left", "center"];

    bRow2.add("statictext", undefined, "Colunas na grade:");
    var fBatchCols = bRow2.add("edittext", undefined, savedPrefs.batchCols || "5");
    fBatchCols.preferredSize = [45, 20];
    fBatchCols.enabled = false;
    fBatchCols.helpTip = "Número de códigos por linha na prancheta.";

    bRow2.add("statictext", undefined, "Espaçamento (mm):");
    var fBatchSpacing = bRow2.add("edittext", undefined, savedPrefs.batchSpacing || "10");
    fBatchSpacing.preferredSize = [45, 20];
    fBatchSpacing.enabled = false;
    fBatchSpacing.helpTip = "Distância entre os códigos gerados em milímetros.";

    var csvData = null;

    chkBatch.onClick = function () {
      var on = chkBatch.value;
      btnCSV.enabled = on;
      chkBatchLabel.enabled = on;
      fBatchCols.enabled = on;
      fBatchSpacing.enabled = on;
      typeDrop.enabled = !on;
      container.enabled = !on;
      if (chkFitSel) chkFitSel.enabled = !on;
    };

    btnCSV.onClick = function () {
      var f = File.openDialog("Selecionar arquivo CSV", "CSV:*.csv");
      if (f) {
        csvData = readCSVFile(f);
        if (csvData && csvData.length) {
          alert("Sucesso! CSV carregado: " + csvData.length + " linha(s) de QR Code encontrada(s).");
          btnCSV.text = "✓ " + csvData.length + " QRs";
        } else {
          alert("Arquivo CSV vazio ou em formato incompatível.");
        }
      }
    };

    // --- Botões de Ação ---
    var btns = dlg.add("group");
    btns.orientation = "row";
    btns.alignChildren = ["center", "center"];
    btns.spacing = 15;
    btns.margins = [0, 8, 0, 0];

    var btnGen = btns.add("button", undefined, "Gerar QR Code", {name: "ok"});
    btnGen.preferredSize = [170, 32];
    btnGen.helpTip = "Executa a vetorização e cria o QR Code no Illustrator (Atalho: Enter).";

    var btnCancel = btns.add("button", undefined, "Cancelar", {name: "cancel"});
    btnCancel.preferredSize = [100, 32];
    btnCancel.helpTip = "Fecha a janela sem fazer alterações (Atalho: Esc).";

    btnGen.onClick = function () {
      var tipo = typeDrop.selection.text;
      var content = null;

      if (!chkBatch.value) {
        content = buildContent(tipo);
        if (content === null) return;
      }

      var styleMap = ["square", "rounded", "circle"];
      var badgeMap = ["circle", "rounded", "none"];
      var parsedSize = parseFloat(String(fSize.text || '').replace(/,/g, '.')) || 50;
      var parsedBatchSpacing = parseFloat(String(fBatchSpacing.text || '').replace(/,/g, '.')) || 10;

      var prefsToSave = {
        typeIndex: typeDrop.selection.index,
        size: parsedSize,
        margin: parseInt(fMargin.text, 10) || 4,
        styleIndex: dStyle.selection.index,
        transparentBg: chkTransp.value,
        useCompoundPath: chkCompound.value,
        classicEyes: chkClassicEyes.value,
        inverted: chkInv.value,
        includeLogo: chkLogo.value,
        logoBadgeIndex: dLogoBadge.selection.index,
        batchCols: fBatchCols.text,
        batchSpacing: fBatchSpacing.text,
        addBatchLabel: chkBatchLabel.value
      };

      if (isDocCMYK) {
        prefsToSave.modColorCMYK = btnColor.colorData;
        prefsToSave.bgColorCMYK = btnBg.colorData;
      } else {
        prefsToSave.modColorRGB = btnColor.colorData;
        prefsToSave.bgColorRGB = btnBg.colorData;
      }
      saveUserPrefs(prefsToSave);

      dlg.result = {
        type: tipo,
        content: content,
        size: parsedSize,
        margin: parseInt(fMargin.text, 10) || 4,
        moduleStyle: styleMap[dStyle.selection.index],
        classicEyes: chkClassicEyes.value,
        useCompoundPath: chkCompound.value,
        transparentBg: chkTransp.value,
        modulesColor: btnColor.colorData,
        bgColor: btnBg.colorData,
        inverted: chkInv.value,
        includeLogo: chkLogo.value,
        logoBadge: badgeMap[dLogoBadge.selection.index],
        logoFile: selectedLogoFile,
        fitSelection: (chkFitSel && chkFitSel.value),
        selBounds: selBounds,
        batch: chkBatch.value,
        batchCols: parseInt(fBatchCols.text, 10) || 5,
        batchSpacing: parsedBatchSpacing,
        addBatchLabel: chkBatchLabel.value,
        csvData: csvData
      };
      dlg.close(1);
    };

    function buildContent(tipo) {
      if (tipo === "WhatsApp") {
        var n = fWAPhone.text.trim().replace(/\D/g, '');
        if (!n) { alert("Informe o número de telefone do WhatsApp."); fWAPhone.active = true; return null; }
        return "https://wa.me/" + n;
      }
      if (tipo === "URL") {
        var u = fURL.text.trim();
        if (!u) { alert("Informe o endereço web."); fURL.active = true; return null; }
        return u.indexOf("http") === 0 ? u : "https://" + u;
      }
      if (tipo === "PIX") {
        var k = fPIXKey.text.trim();
        if (!k) { alert("Informe a chave PIX."); fPIXKey.active = true; return null; }
        return buildPIXPayload(k, fPIXName.text.trim() || "Beneficiario", fPIXCity.text.trim() || "Brasil", fPIXVal.text.trim());
      }
      if (tipo === "Wi-Fi") {
        var ssid = fWiFiSSID.text.trim();
        if (!ssid) { alert("Informe o nome da rede (SSID)."); fWiFiSSID.active = true; return null; }
        var secMap = ["WPA", "WEP", "nopass"];
        return "WIFI:T:" + secMap[dWiFiSec.selection.index] + ";S:" + ssid + ";P:" + fWiFiPass.text.trim() + ";H:" + (cWiFiHide.value ? "true" : "false") + ";;";
      }
      if (tipo === "Contato") {
        var nm = fContatoNome.text.trim();
        if (!nm) { alert("Informe o nome do contato."); fContatoNome.active = true; return null; }
        return "BEGIN:VCARD\nVERSION:3.0\nFN:" + nm + "\nTEL:" + fContatoTel.text.trim() + "\nEMAIL:" + fContatoEmail.text.trim() + "\nORG:" + fContatoOrg.text.trim() + "\nEND:VCARD";
      }
      if (tipo === "E-mail") {
        var to = fEmailTo.text.trim();
        if (!to) { alert("Informe o destinatário do e-mail."); fEmailTo.active = true; return null; }
        var p = [];
        if (fEmailSubj.text.trim()) p.push("subject=" + encodeURIComponentES3(fEmailSubj.text.trim()));
        if (fEmailBody.text.trim()) p.push("body=" + encodeURIComponentES3(fEmailBody.text.trim()));
        return "mailto:" + to + (p.length ? "?" + p.join("&") : "");
      }
      if (tipo === "SMS") {
        var sp = fSMSPhone.text.trim().replace(/\D/g, '');
        if (!sp) { alert("Informe o número de telefone p/ SMS."); fSMSPhone.active = true; return null; }
        return "smsto:" + sp + (fSMSMsg.text.trim() ? ":" + fSMSMsg.text.trim() : "");
      }
      if (tipo === "Telefone") {
        var t = fTel.text.trim().replace(/\D/g, '');
        if (!t) { alert("Informe o número de telefone."); fTel.active = true; return null; }
        return "tel:+" + t;
      }
      if (tipo === "Local") {
        var lat = fLocalLat.text.trim();
        var lng = fLocalLng.text.trim();
        if (!lat || !lng) { alert("Informe a latitude e longitude."); fLocalLat.active = true; return null; }
        return "geo:" + lat + "," + lng;
      }
      if (tipo === "Evento") {
        var evT = fEvTitle.text.trim();
        if (!evT) { alert("Informe o título do evento."); fEvTitle.active = true; return null; }
        return buildEventPayload(evT, fEvStart.text.trim(), fEvEnd.text.trim(), fEvLoc.text.trim(), fEvDesc.text.trim());
      }
      if (tipo === "Texto") {
        var tx = fTexto.text.trim();
        if (!tx) { alert("Insira o texto que será codificado."); fTexto.active = true; return null; }
        return tx;
      }
      return null;
    }

    dlg.center();
    return dlg;
  }

  // ============================================================
  // GERENCIAMENTO DE CAMADA DEDICADA & VETORIZAÇÃO
  // ============================================================

  function getOrCreateQRLayer(doc) {
    var layerName = "QR Codes";
    for (var i = 0; i < doc.layers.length; i++) {
      if (doc.layers[i].name === layerName) {
        var l = doc.layers[i];
        l.locked = false;
        l.visible = true;
        return l;
      }
    }
    var newL = doc.layers.add();
    newL.name = layerName;
    return newL;
  }

  function drawQRInDocument(qrData, doc, parentContainer) {
    var ecl = qrData.includeLogo ? 'H' : 'M';
    var result = makeQR(qrData.content, ecl);
    if (!result) return null;

    var modules = result.modules;
    var qrSize = result.size;
    var totalMods = qrSize + qrData.margin * 2;
    var modPt = (qrData.size * 72 / 25.4) / totalMods;
    var totalPt = totalMods * modPt;

    // Criar grupo dentro do container fornecido ou da camada dedicada "QR Codes"
    var containerTarget = parentContainer || getOrCreateQRLayer(doc);
    var grp = containerTarget.groupItems.add();
    grp.name = "QR_" + qrData.type + "_" + (new Date().getTime());

    var darkColor  = makeColorObj(qrData.inverted ? qrData.bgColor : qrData.modulesColor, doc);
    var lightColor = makeColorObj(qrData.inverted ? qrData.modulesColor : qrData.bgColor, doc);

    // Fundo sólido se não for transparente
    if (!qrData.transparentBg) {
      var bg = grp.pathItems.rectangle(totalPt, 0, totalPt, totalPt);
      bg.filled = true;
      bg.stroked = false;
      bg.fillColor = lightColor;
    }

    // Contêiner de módulos (Caminho Composto para pré-impressão/corte ou Grupo padrão)
    var useCP = (qrData.useCompoundPath !== false);
    var containerObj = useCP ? grp.compoundPathItems.add() : grp;

    var midMod = qrSize / 2;
    var logoRadiusMod = (totalMods * 0.24) / 2;
    var hasLogo = qrData.includeLogo;
    var style = qrData.moduleStyle || "square";
    var classicEyes = (qrData.classicEyes !== false);

    // Função interna para testar se módulo está ativo (considerando recorte do logo)
    function isModuleActive(r, c) {
      if (!modules[r][c]) return false;
      if (hasLogo) {
        var dX = c + 0.5 - midMod;
        var dY = r + 0.5 - midMod;
        if (Math.sqrt(dX * dX + dY * dY) < logoRadiusMod) {
          return false;
        }
      }
      return true;
    }

    if (style === "square") {
      // Otimização Horizontal Run-Length Merging (Padrão Ouro para pré-impressão e plotters)
      for (var row = 0; row < qrSize; row++) {
        var col = 0;
        while (col < qrSize) {
          if (isModuleActive(row, col)) {
            var startCol = col;
            while (col < qrSize && isModuleActive(row, col)) {
              col++;
            }
            var runLen = col - startCol;
            var x = (startCol + qrData.margin) * modPt;
            var y = (qrSize - 1 - row + qrData.margin) * modPt;
            var w = runLen * modPt;
            var h = modPt;

            var shape = containerObj.pathItems.rectangle(y + modPt, x, w, h);
            shape.filled = true;
            shape.stroked = false;
            shape.fillColor = darkColor;
          } else {
            col++;
          }
        }
      }
    } else {
      // Estilos arredondados e circulares (renderização módulo a módulo)
      for (var row = 0; row < qrSize; row++) {
        for (var col = 0; col < qrSize; col++) {
          if (isModuleActive(row, col)) {
            var x = (col + qrData.margin) * modPt;
            var y = (qrSize - 1 - row + qrData.margin) * modPt;
            var isFinder = isFinderPattern(row, col, qrSize);

            var shape;
            if (isFinder && classicEyes) {
              shape = containerObj.pathItems.rectangle(y + modPt, x, modPt, modPt);
            } else if (style === "rounded") {
              var rad = modPt * 0.35;
              shape = containerObj.pathItems.roundedRectangle(y + modPt, x, modPt, modPt, rad, rad);
            } else if (style === "circle") {
              shape = containerObj.pathItems.ellipse(y + modPt, x, modPt, modPt);
            } else {
              shape = containerObj.pathItems.rectangle(y + modPt, x, modPt, modPt);
            }

            shape.filled = true;
            shape.stroked = false;
            shape.fillColor = darkColor;
          }
        }
      }
    }

    // Área reservada e inserção do Logotipo
    if (hasLogo) {
      var dia = totalPt * 0.24;
      var cx = totalPt / 2 - dia / 2;
      var cy = totalPt / 2;

      if (qrData.logoBadge !== "none") {
        var badge;
        if (qrData.logoBadge === "rounded") {
          badge = grp.pathItems.roundedRectangle(cy + dia / 2, cx, dia, dia, dia * 0.22, dia * 0.22);
        } else {
          badge = grp.pathItems.ellipse(cy + dia / 2, cx, dia, dia);
        }
        badge.filled = true;
        badge.stroked = false;
        badge.fillColor = lightColor;
      }

      if (qrData.logoFile && qrData.logoFile.exists) {
        try {
          var pItem = grp.placedItems.add();
          pItem.file = qrData.logoFile;
          var maxDim = dia * 0.82;
          var sc = Math.min(maxDim / pItem.width, maxDim / pItem.height);
          pItem.width = pItem.width * sc;
          pItem.height = pItem.height * sc;
          pItem.left = totalPt / 2 - pItem.width / 2;
          pItem.top = totalPt / 2 + pItem.height / 2;
          try { pItem.embed(); } catch(embErr) {}
        } catch(pErr) {}
      }
    }

    return grp;
  }

  // ============================================================
  // LEITURA E PARSING DEFENSIVO DE CSV (OWASP + RFC 4180)
  // ============================================================

  function readCSVFile(file) {
    file.encoding = "UTF-8";
    file.open('r');
    var lines = [];
    var isFirst = true;
    var delimiter = ',';

    while (!file.eof) {
      var rawLine = file.readln();
      if (!rawLine) continue;

      // Sanitiza UTF-8 BOM e detecta delimitador (, ou ; ou tab)
      if (isFirst) {
        rawLine = rawLine.replace(/^\uFEFF/, '');
        var commas = (rawLine.match(/,/g) || []).length;
        var semicolons = (rawLine.match(/;/g) || []).length;
        var tabs = (rawLine.match(/\t/g) || []).length;
        if (semicolons > commas && semicolons > tabs) delimiter = ';';
        else if (tabs > commas && tabs > semicolons) delimiter = '\t';
      }

      var trimmed = rawLine.replace(/^\s+|\s+$/g, '');
      if (trimmed.length > 0) {
        var parsed = parseCSVLine(rawLine, delimiter);
        if (parsed && parsed.length > 0) {
          if (isFirst) {
            isFirst = false;
            var col0 = (parsed[0] || "").replace(/^\s+|\s+$/g, '').toLowerCase();
            if (col0 === "tipo" || col0 === "type" || col0 === "formato" || col0 === "format") {
              continue; // Ignora cabeçalho
            }
          }
          lines.push(parsed);
        }
      }
    }
    file.close();
    return lines;
  }

  function parseCSVLine(line, delimiter) {
    var delim = delimiter || ',';
    var res = [], cur = "", inQ = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line.charAt(i);
      if (ch === '"') {
        if (inQ && i + 1 < line.length && line.charAt(i + 1) === '"') {
          // Aspas duplas escapadas RFC 4180 ("") -> "
          cur += '"';
          i++;
        } else {
          inQ = !inQ;
        }
      } else if (ch === delim && !inQ) {
        res.push(cur.replace(/^\s+|\s+$/g, ''));
        cur = "";
      } else {
        cur += ch;
      }
    }
    res.push(cur.replace(/^\s+|\s+$/g, ''));
    return res;
  }

  // ============================================================
  // FLUXO PRINCIPAL DE EXECUÇÃO
  // ============================================================

  try {
    if (app.documents.length === 0) {
      alert("Por favor, abra ou crie um documento no Adobe Illustrator antes de executar o script.");
      return;
    }

    var doc = app.activeDocument;
    var savedPrefs = loadSavedPrefs();
    var dlg = createDialog(doc, savedPrefs);

    if (dlg.show() === 1) {
      var qd = dlg.result;

      // Obter dimensões da Prancheta Ativa
      var abIndex = doc.artboards.getActiveArtboardIndex();
      var ab = doc.artboards[abIndex];
      var abRect = ab.artboardRect; // [left, top, right, bottom]
      var abWidth = Math.abs(abRect[2] - abRect[0]);
      var abHeight = Math.abs(abRect[1] - abRect[3]);
      var abCenterX = abRect[0] + abWidth / 2;
      var abCenterY = abRect[1] - abHeight / 2;

      if (qd.batch) {
        if (!qd.csvData || !qd.csvData.length) {
          alert("Nenhum dado CSV carregado para o lote.");
          return;
        }

        var ok = 0, fail = 0;
        var cols = qd.batchCols;
        var spacingPt = (qd.size * 72 / 25.4) + (qd.batchSpacing * 72 / 25.4);
        var startX = abRect[0] + 20;
        var startY = abRect[1] - 20;

        // Grupo Mestre do lote para histórico de Undo único e organização na camada
        var qrLayer = getOrCreateQRLayer(doc);
        var batchMasterGroup = qrLayer.groupItems.add();
        batchMasterGroup.name = "Lote_QR_Codes (" + qd.csvData.length + " itens)";

        for (var i = 0; i < qd.csvData.length; i++) {
          var row = qd.csvData[i];
          if (row.length < 2) continue;

          // Sanitiza tipo e conteúdo contra caracteres invisíveis ou quebras de linha
          var tipoCSV = (row[0] || "").replace(/^\s+|\s+$/g, '').toLowerCase();
          var rawVal1 = (row[1] || "").replace(/^\s+|\s+$/g, '');
          var rowContent = "";

          if (tipoCSV === "whatsapp") {
            rowContent = "https://wa.me/" + rawVal1.replace(/\D/g, '');
          } else if (tipoCSV === "url") {
            rowContent = rawVal1.indexOf("http") === 0 ? rawVal1 : "https://" + rawVal1;
          } else if (tipoCSV === "pix") {
            rowContent = buildPIXPayload(rawVal1, (row[2] || "Beneficiario").trim(), (row[3] || "Brasil").trim(), (row[4] || "").trim());
          } else if (tipoCSV.indexOf("wifi") >= 0) {
            var parts = rawVal1.split('|');
            rowContent = "WIFI:T:" + (parts[2] || "WPA").trim() + ";S:" + (parts[0] || "").trim() + ";P:" + (parts[1] || "").trim() + ";H:false;;";
          } else if (tipoCSV === "contato") {
            var parts = rawVal1.split('|');
            rowContent = "BEGIN:VCARD\nVERSION:3.0\nFN:" + (parts[0] || "").trim() + "\nTEL:" + (parts[1] || "").trim() + "\nEMAIL:" + (parts[2] || "").trim() + "\nORG:" + (parts[3] || "").trim() + "\nEND:VCARD";
          } else if (tipoCSV === "e-mail" || tipoCSV === "email") {
            rowContent = "mailto:" + rawVal1;
          } else if (tipoCSV === "sms") {
            var parts = rawVal1.split('|');
            rowContent = "smsto:" + (parts[0] || "").replace(/\D/g, '') + ":" + (parts[1] || "").trim();
          } else if (tipoCSV === "telefone") {
            rowContent = "tel:+" + rawVal1.replace(/\D/g, '');
          } else if (tipoCSV === "local") {
            var parts = rawVal1.split('|');
            rowContent = "geo:" + (parts[0] || "0").trim() + "," + (parts[1] || "0").trim();
          } else if (tipoCSV === "evento") {
            var parts = rawVal1.split('|');
            rowContent = buildEventPayload((parts[0] || "").trim(), (parts[1] || "").trim(), (parts[3] || "").trim(), (parts[2] || "").trim(), "");
          } else {
            rowContent = rawVal1;
          }

          qd.type = row[0];
          qd.content = rowContent;

          try {
            var drawnGrp = drawQRInDocument(qd, doc, batchMasterGroup);
            if (drawnGrp) {
              var col = ok % cols;
              var linha = Math.floor(ok / cols);
              drawnGrp.left = startX + (col * spacingPt);
              drawnGrp.top = startY - (linha * spacingPt);

              // Legenda identificadora abaixo do QR
              if (qd.addBatchLabel) {
                try {
                  var tf = drawnGrp.textFrames.add();
                  var labelStr = row[0] + ": " + rawVal1;
                  if (labelStr.length > 35) labelStr = labelStr.substring(0, 32) + "...";
                  tf.contents = labelStr;
                  tf.left = drawnGrp.left;
                  tf.top = drawnGrp.top - drawnGrp.height - 4;
                  tf.textRange.characterAttributes.size = 7;
                  var darkC = makeColorObj(qd.inverted ? qd.bgColor : qd.modulesColor, doc);
                  tf.textRange.characterAttributes.fillColor = darkC;
                } catch(tfErr) {}
              }

              ok++;
            } else {
              fail++;
            }
          } catch (e) {
            fail++;
          }
        }

        if (ok === 0) {
          try { batchMasterGroup.remove(); } catch (rmErr) {}
        }

        app.redraw();
        alert("Lote Concluído!\n\n✔ QRs Gerados: " + ok + "\n✖ Falhas: " + fail + "\nGrade de " + cols + " colunas agrupada na camada 'QR Codes'.");
      } else {
        var drawnGrp = drawQRInDocument(qd, doc);
        if (drawnGrp) {
          // Encaixar na seleção atual se ativado, ou centralizar na prancheta
          if (qd.fitSelection && qd.selBounds) {
            var selW = Math.abs(qd.selBounds[2] - qd.selBounds[0]);
            var selH = Math.abs(qd.selBounds[1] - qd.selBounds[3]);
            drawnGrp.left = qd.selBounds[0] + (selW - drawnGrp.width) / 2;
            drawnGrp.top = qd.selBounds[1] - (selH - drawnGrp.height) / 2;
          } else {
            drawnGrp.left = abCenterX - drawnGrp.width / 2;
            drawnGrp.top = abCenterY + drawnGrp.height / 2;
          }
          app.redraw();
          alert("QR Code vetorial gerado com sucesso!");
        }
      }
    }
  } catch (e) {
    alert("Erro na execução do script:\n" + e.message + (e.line ? "\nLinha: " + e.line : ""));
  }

})();
