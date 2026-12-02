/**
 * RGUKT Ongole - Semester Registration : Google Apps Script backend
 * ------------------------------------------------------------------
 * GENERATED FILE - edit apps-script/server.js or src/shared/* and run `npm run build:gs`.
 * Paste this whole file into Code.gs of an Apps Script project owned by ncs@rguktong.ac.in.
 * No secrets live in this file: they are kept in Project Settings > Script Properties.
 */

// ===== BEGIN SHARED CORE (generated from src/shared) =====
var Core = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // node_modules/qrcode-generator/qrcode.js
  var require_qrcode = __commonJS({
    "node_modules/qrcode-generator/qrcode.js"(exports, module) {
      var qrcode2 = function() {
        var qrcode3 = function(typeNumber, errorCorrectionLevel) {
          var PAD0 = 236;
          var PAD1 = 17;
          var _typeNumber = typeNumber;
          var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
          var _modules = null;
          var _moduleCount = 0;
          var _dataCache = null;
          var _dataList = [];
          var _this = {};
          var makeImpl = function(test, maskPattern) {
            _moduleCount = _typeNumber * 4 + 17;
            _modules = function(moduleCount) {
              var modules = new Array(moduleCount);
              for (var row = 0; row < moduleCount; row += 1) {
                modules[row] = new Array(moduleCount);
                for (var col = 0; col < moduleCount; col += 1) {
                  modules[row][col] = null;
                }
              }
              return modules;
            }(_moduleCount);
            setupPositionProbePattern(0, 0);
            setupPositionProbePattern(_moduleCount - 7, 0);
            setupPositionProbePattern(0, _moduleCount - 7);
            setupPositionAdjustPattern();
            setupTimingPattern();
            setupTypeInfo(test, maskPattern);
            if (_typeNumber >= 7) {
              setupTypeNumber(test);
            }
            if (_dataCache == null) {
              _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
            }
            mapData(_dataCache, maskPattern);
          };
          var setupPositionProbePattern = function(row, col) {
            for (var r = -1; r <= 7; r += 1) {
              if (row + r <= -1 || _moduleCount <= row + r) continue;
              for (var c = -1; c <= 7; c += 1) {
                if (col + c <= -1 || _moduleCount <= col + c) continue;
                if (0 <= r && r <= 6 && (c == 0 || c == 6) || 0 <= c && c <= 6 && (r == 0 || r == 6) || 2 <= r && r <= 4 && 2 <= c && c <= 4) {
                  _modules[row + r][col + c] = true;
                } else {
                  _modules[row + r][col + c] = false;
                }
              }
            }
          };
          var getBestMaskPattern = function() {
            var minLostPoint = 0;
            var pattern = 0;
            for (var i = 0; i < 8; i += 1) {
              makeImpl(true, i);
              var lostPoint = QRUtil.getLostPoint(_this);
              if (i == 0 || minLostPoint > lostPoint) {
                minLostPoint = lostPoint;
                pattern = i;
              }
            }
            return pattern;
          };
          var setupTimingPattern = function() {
            for (var r = 8; r < _moduleCount - 8; r += 1) {
              if (_modules[r][6] != null) {
                continue;
              }
              _modules[r][6] = r % 2 == 0;
            }
            for (var c = 8; c < _moduleCount - 8; c += 1) {
              if (_modules[6][c] != null) {
                continue;
              }
              _modules[6][c] = c % 2 == 0;
            }
          };
          var setupPositionAdjustPattern = function() {
            var pos = QRUtil.getPatternPosition(_typeNumber);
            for (var i = 0; i < pos.length; i += 1) {
              for (var j = 0; j < pos.length; j += 1) {
                var row = pos[i];
                var col = pos[j];
                if (_modules[row][col] != null) {
                  continue;
                }
                for (var r = -2; r <= 2; r += 1) {
                  for (var c = -2; c <= 2; c += 1) {
                    if (r == -2 || r == 2 || c == -2 || c == 2 || r == 0 && c == 0) {
                      _modules[row + r][col + c] = true;
                    } else {
                      _modules[row + r][col + c] = false;
                    }
                  }
                }
              }
            }
          };
          var setupTypeNumber = function(test) {
            var bits = QRUtil.getBCHTypeNumber(_typeNumber);
            for (var i = 0; i < 18; i += 1) {
              var mod = !test && (bits >> i & 1) == 1;
              _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
            }
            for (var i = 0; i < 18; i += 1) {
              var mod = !test && (bits >> i & 1) == 1;
              _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
            }
          };
          var setupTypeInfo = function(test, maskPattern) {
            var data = _errorCorrectionLevel << 3 | maskPattern;
            var bits = QRUtil.getBCHTypeInfo(data);
            for (var i = 0; i < 15; i += 1) {
              var mod = !test && (bits >> i & 1) == 1;
              if (i < 6) {
                _modules[i][8] = mod;
              } else if (i < 8) {
                _modules[i + 1][8] = mod;
              } else {
                _modules[_moduleCount - 15 + i][8] = mod;
              }
            }
            for (var i = 0; i < 15; i += 1) {
              var mod = !test && (bits >> i & 1) == 1;
              if (i < 8) {
                _modules[8][_moduleCount - i - 1] = mod;
              } else if (i < 9) {
                _modules[8][15 - i - 1 + 1] = mod;
              } else {
                _modules[8][15 - i - 1] = mod;
              }
            }
            _modules[_moduleCount - 8][8] = !test;
          };
          var mapData = function(data, maskPattern) {
            var inc = -1;
            var row = _moduleCount - 1;
            var bitIndex = 7;
            var byteIndex = 0;
            var maskFunc = QRUtil.getMaskFunction(maskPattern);
            for (var col = _moduleCount - 1; col > 0; col -= 2) {
              if (col == 6) col -= 1;
              while (true) {
                for (var c = 0; c < 2; c += 1) {
                  if (_modules[row][col - c] == null) {
                    var dark = false;
                    if (byteIndex < data.length) {
                      dark = (data[byteIndex] >>> bitIndex & 1) == 1;
                    }
                    var mask = maskFunc(row, col - c);
                    if (mask) {
                      dark = !dark;
                    }
                    _modules[row][col - c] = dark;
                    bitIndex -= 1;
                    if (bitIndex == -1) {
                      byteIndex += 1;
                      bitIndex = 7;
                    }
                  }
                }
                row += inc;
                if (row < 0 || _moduleCount <= row) {
                  row -= inc;
                  inc = -inc;
                  break;
                }
              }
            }
          };
          var createBytes = function(buffer, rsBlocks) {
            var offset = 0;
            var maxDcCount = 0;
            var maxEcCount = 0;
            var dcdata = new Array(rsBlocks.length);
            var ecdata = new Array(rsBlocks.length);
            for (var r = 0; r < rsBlocks.length; r += 1) {
              var dcCount = rsBlocks[r].dataCount;
              var ecCount = rsBlocks[r].totalCount - dcCount;
              maxDcCount = Math.max(maxDcCount, dcCount);
              maxEcCount = Math.max(maxEcCount, ecCount);
              dcdata[r] = new Array(dcCount);
              for (var i = 0; i < dcdata[r].length; i += 1) {
                dcdata[r][i] = 255 & buffer.getBuffer()[i + offset];
              }
              offset += dcCount;
              var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
              var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);
              var modPoly = rawPoly.mod(rsPoly);
              ecdata[r] = new Array(rsPoly.getLength() - 1);
              for (var i = 0; i < ecdata[r].length; i += 1) {
                var modIndex = i + modPoly.getLength() - ecdata[r].length;
                ecdata[r][i] = modIndex >= 0 ? modPoly.getAt(modIndex) : 0;
              }
            }
            var totalCodeCount = 0;
            for (var i = 0; i < rsBlocks.length; i += 1) {
              totalCodeCount += rsBlocks[i].totalCount;
            }
            var data = new Array(totalCodeCount);
            var index = 0;
            for (var i = 0; i < maxDcCount; i += 1) {
              for (var r = 0; r < rsBlocks.length; r += 1) {
                if (i < dcdata[r].length) {
                  data[index] = dcdata[r][i];
                  index += 1;
                }
              }
            }
            for (var i = 0; i < maxEcCount; i += 1) {
              for (var r = 0; r < rsBlocks.length; r += 1) {
                if (i < ecdata[r].length) {
                  data[index] = ecdata[r][i];
                  index += 1;
                }
              }
            }
            return data;
          };
          var createData = function(typeNumber2, errorCorrectionLevel2, dataList) {
            var rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, errorCorrectionLevel2);
            var buffer = qrBitBuffer();
            for (var i = 0; i < dataList.length; i += 1) {
              var data = dataList[i];
              buffer.put(data.getMode(), 4);
              buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
              data.write(buffer);
            }
            var totalDataCount = 0;
            for (var i = 0; i < rsBlocks.length; i += 1) {
              totalDataCount += rsBlocks[i].dataCount;
            }
            if (buffer.getLengthInBits() > totalDataCount * 8) {
              throw "code length overflow. (" + buffer.getLengthInBits() + ">" + totalDataCount * 8 + ")";
            }
            if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
              buffer.put(0, 4);
            }
            while (buffer.getLengthInBits() % 8 != 0) {
              buffer.putBit(false);
            }
            while (true) {
              if (buffer.getLengthInBits() >= totalDataCount * 8) {
                break;
              }
              buffer.put(PAD0, 8);
              if (buffer.getLengthInBits() >= totalDataCount * 8) {
                break;
              }
              buffer.put(PAD1, 8);
            }
            return createBytes(buffer, rsBlocks);
          };
          _this.addData = function(data, mode) {
            mode = mode || "Byte";
            var newData = null;
            switch (mode) {
              case "Numeric":
                newData = qrNumber(data);
                break;
              case "Alphanumeric":
                newData = qrAlphaNum(data);
                break;
              case "Byte":
                newData = qr8BitByte(data);
                break;
              case "Kanji":
                newData = qrKanji(data);
                break;
              default:
                throw "mode:" + mode;
            }
            _dataList.push(newData);
            _dataCache = null;
          };
          _this.isDark = function(row, col) {
            if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
              throw row + "," + col;
            }
            return _modules[row][col];
          };
          _this.getModuleCount = function() {
            return _moduleCount;
          };
          _this.make = function() {
            if (_typeNumber < 1) {
              var typeNumber2 = 1;
              for (; typeNumber2 < 40; typeNumber2++) {
                var rsBlocks = QRRSBlock.getRSBlocks(typeNumber2, _errorCorrectionLevel);
                var buffer = qrBitBuffer();
                for (var i = 0; i < _dataList.length; i++) {
                  var data = _dataList[i];
                  buffer.put(data.getMode(), 4);
                  buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber2));
                  data.write(buffer);
                }
                var totalDataCount = 0;
                for (var i = 0; i < rsBlocks.length; i++) {
                  totalDataCount += rsBlocks[i].dataCount;
                }
                if (buffer.getLengthInBits() <= totalDataCount * 8) {
                  break;
                }
              }
              _typeNumber = typeNumber2;
            }
            makeImpl(false, getBestMaskPattern());
          };
          _this.createTableTag = function(cellSize, margin) {
            cellSize = cellSize || 2;
            margin = typeof margin == "undefined" ? cellSize * 4 : margin;
            var qrHtml = "";
            qrHtml += '<table style="';
            qrHtml += " border-width: 0px; border-style: none;";
            qrHtml += " border-collapse: collapse;";
            qrHtml += " padding: 0px; margin: " + margin + "px;";
            qrHtml += '">';
            qrHtml += "<tbody>";
            for (var r = 0; r < _this.getModuleCount(); r += 1) {
              qrHtml += "<tr>";
              for (var c = 0; c < _this.getModuleCount(); c += 1) {
                qrHtml += '<td style="';
                qrHtml += " border-width: 0px; border-style: none;";
                qrHtml += " border-collapse: collapse;";
                qrHtml += " padding: 0px; margin: 0px;";
                qrHtml += " width: " + cellSize + "px;";
                qrHtml += " height: " + cellSize + "px;";
                qrHtml += " background-color: ";
                qrHtml += _this.isDark(r, c) ? "#000000" : "#ffffff";
                qrHtml += ";";
                qrHtml += '"/>';
              }
              qrHtml += "</tr>";
            }
            qrHtml += "</tbody>";
            qrHtml += "</table>";
            return qrHtml;
          };
          _this.createSvgTag = function(cellSize, margin, alt, title) {
            var opts = {};
            if (typeof arguments[0] == "object") {
              opts = arguments[0];
              cellSize = opts.cellSize;
              margin = opts.margin;
              alt = opts.alt;
              title = opts.title;
            }
            cellSize = cellSize || 2;
            margin = typeof margin == "undefined" ? cellSize * 4 : margin;
            alt = typeof alt === "string" ? { text: alt } : alt || {};
            alt.text = alt.text || null;
            alt.id = alt.text ? alt.id || "qrcode-description" : null;
            title = typeof title === "string" ? { text: title } : title || {};
            title.text = title.text || null;
            title.id = title.text ? title.id || "qrcode-title" : null;
            var size = _this.getModuleCount() * cellSize + margin * 2;
            var c, mc, r, mr, qrSvg = "", rect;
            rect = "l" + cellSize + ",0 0," + cellSize + " -" + cellSize + ",0 0,-" + cellSize + "z ";
            qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
            qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : "";
            qrSvg += ' viewBox="0 0 ' + size + " " + size + '" ';
            qrSvg += ' preserveAspectRatio="xMinYMin meet"';
            qrSvg += title.text || alt.text ? ' role="img" aria-labelledby="' + escapeXml([title.id, alt.id].join(" ").trim()) + '"' : "";
            qrSvg += ">";
            qrSvg += title.text ? '<title id="' + escapeXml(title.id) + '">' + escapeXml(title.text) + "</title>" : "";
            qrSvg += alt.text ? '<description id="' + escapeXml(alt.id) + '">' + escapeXml(alt.text) + "</description>" : "";
            qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
            qrSvg += '<path d="';
            for (r = 0; r < _this.getModuleCount(); r += 1) {
              mr = r * cellSize + margin;
              for (c = 0; c < _this.getModuleCount(); c += 1) {
                if (_this.isDark(r, c)) {
                  mc = c * cellSize + margin;
                  qrSvg += "M" + mc + "," + mr + rect;
                }
              }
            }
            qrSvg += '" stroke="transparent" fill="black"/>';
            qrSvg += "</svg>";
            return qrSvg;
          };
          _this.createDataURL = function(cellSize, margin) {
            cellSize = cellSize || 2;
            margin = typeof margin == "undefined" ? cellSize * 4 : margin;
            var size = _this.getModuleCount() * cellSize + margin * 2;
            var min = margin;
            var max = size - margin;
            return createDataURL(size, size, function(x, y) {
              if (min <= x && x < max && min <= y && y < max) {
                var c = Math.floor((x - min) / cellSize);
                var r = Math.floor((y - min) / cellSize);
                return _this.isDark(r, c) ? 0 : 1;
              } else {
                return 1;
              }
            });
          };
          _this.createImgTag = function(cellSize, margin, alt) {
            cellSize = cellSize || 2;
            margin = typeof margin == "undefined" ? cellSize * 4 : margin;
            var size = _this.getModuleCount() * cellSize + margin * 2;
            var img = "";
            img += "<img";
            img += ' src="';
            img += _this.createDataURL(cellSize, margin);
            img += '"';
            img += ' width="';
            img += size;
            img += '"';
            img += ' height="';
            img += size;
            img += '"';
            if (alt) {
              img += ' alt="';
              img += escapeXml(alt);
              img += '"';
            }
            img += "/>";
            return img;
          };
          var escapeXml = function(s) {
            var escaped = "";
            for (var i = 0; i < s.length; i += 1) {
              var c = s.charAt(i);
              switch (c) {
                case "<":
                  escaped += "&lt;";
                  break;
                case ">":
                  escaped += "&gt;";
                  break;
                case "&":
                  escaped += "&amp;";
                  break;
                case '"':
                  escaped += "&quot;";
                  break;
                default:
                  escaped += c;
                  break;
              }
            }
            return escaped;
          };
          var _createHalfASCII = function(margin) {
            var cellSize = 1;
            margin = typeof margin == "undefined" ? cellSize * 2 : margin;
            var size = _this.getModuleCount() * cellSize + margin * 2;
            var min = margin;
            var max = size - margin;
            var y, x, r1, r2, p;
            var blocks = {
              "██": "█",
              "█ ": "▀",
              " █": "▄",
              "  ": " "
            };
            var blocksLastLineNoMargin = {
              "██": "▀",
              "█ ": "▀",
              " █": " ",
              "  ": " "
            };
            var ascii = "";
            for (y = 0; y < size; y += 2) {
              r1 = Math.floor((y - min) / cellSize);
              r2 = Math.floor((y + 1 - min) / cellSize);
              for (x = 0; x < size; x += 1) {
                p = "█";
                if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
                  p = " ";
                }
                if (min <= x && x < max && min <= y + 1 && y + 1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
                  p += " ";
                } else {
                  p += "█";
                }
                ascii += margin < 1 && y + 1 >= max ? blocksLastLineNoMargin[p] : blocks[p];
              }
              ascii += "\n";
            }
            if (size % 2 && margin > 0) {
              return ascii.substring(0, ascii.length - size - 1) + Array(size + 1).join("▀");
            }
            return ascii.substring(0, ascii.length - 1);
          };
          _this.createASCII = function(cellSize, margin) {
            cellSize = cellSize || 1;
            if (cellSize < 2) {
              return _createHalfASCII(margin);
            }
            cellSize -= 1;
            margin = typeof margin == "undefined" ? cellSize * 2 : margin;
            var size = _this.getModuleCount() * cellSize + margin * 2;
            var min = margin;
            var max = size - margin;
            var y, x, r, p;
            var white = Array(cellSize + 1).join("██");
            var black = Array(cellSize + 1).join("  ");
            var ascii = "";
            var line = "";
            for (y = 0; y < size; y += 1) {
              r = Math.floor((y - min) / cellSize);
              line = "";
              for (x = 0; x < size; x += 1) {
                p = 1;
                if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
                  p = 0;
                }
                line += p ? white : black;
              }
              for (r = 0; r < cellSize; r += 1) {
                ascii += line + "\n";
              }
            }
            return ascii.substring(0, ascii.length - 1);
          };
          _this.renderTo2dContext = function(context, cellSize) {
            cellSize = cellSize || 2;
            var length = _this.getModuleCount();
            for (var row = 0; row < length; row++) {
              for (var col = 0; col < length; col++) {
                context.fillStyle = _this.isDark(row, col) ? "black" : "white";
                context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
              }
            }
          };
          return _this;
        };
        qrcode3.stringToBytesFuncs = {
          "default": function(s) {
            var bytes = [];
            for (var i = 0; i < s.length; i += 1) {
              var c = s.charCodeAt(i);
              bytes.push(c & 255);
            }
            return bytes;
          }
        };
        qrcode3.stringToBytes = qrcode3.stringToBytesFuncs["default"];
        qrcode3.createStringToBytes = function(unicodeData, numChars) {
          var unicodeMap = function() {
            var bin = base64DecodeInputStream(unicodeData);
            var read = function() {
              var b = bin.read();
              if (b == -1) throw "eof";
              return b;
            };
            var count = 0;
            var unicodeMap2 = {};
            while (true) {
              var b0 = bin.read();
              if (b0 == -1) break;
              var b1 = read();
              var b2 = read();
              var b3 = read();
              var k = String.fromCharCode(b0 << 8 | b1);
              var v = b2 << 8 | b3;
              unicodeMap2[k] = v;
              count += 1;
            }
            if (count != numChars) {
              throw count + " != " + numChars;
            }
            return unicodeMap2;
          }();
          var unknownChar = "?".charCodeAt(0);
          return function(s) {
            var bytes = [];
            for (var i = 0; i < s.length; i += 1) {
              var c = s.charCodeAt(i);
              if (c < 128) {
                bytes.push(c);
              } else {
                var b = unicodeMap[s.charAt(i)];
                if (typeof b == "number") {
                  if ((b & 255) == b) {
                    bytes.push(b);
                  } else {
                    bytes.push(b >>> 8);
                    bytes.push(b & 255);
                  }
                } else {
                  bytes.push(unknownChar);
                }
              }
            }
            return bytes;
          };
        };
        var QRMode = {
          MODE_NUMBER: 1 << 0,
          MODE_ALPHA_NUM: 1 << 1,
          MODE_8BIT_BYTE: 1 << 2,
          MODE_KANJI: 1 << 3
        };
        var QRErrorCorrectionLevel = {
          L: 1,
          M: 0,
          Q: 3,
          H: 2
        };
        var QRMaskPattern = {
          PATTERN000: 0,
          PATTERN001: 1,
          PATTERN010: 2,
          PATTERN011: 3,
          PATTERN100: 4,
          PATTERN101: 5,
          PATTERN110: 6,
          PATTERN111: 7
        };
        var QRUtil = function() {
          var PATTERN_POSITION_TABLE = [
            [],
            [6, 18],
            [6, 22],
            [6, 26],
            [6, 30],
            [6, 34],
            [6, 22, 38],
            [6, 24, 42],
            [6, 26, 46],
            [6, 28, 50],
            [6, 30, 54],
            [6, 32, 58],
            [6, 34, 62],
            [6, 26, 46, 66],
            [6, 26, 48, 70],
            [6, 26, 50, 74],
            [6, 30, 54, 78],
            [6, 30, 56, 82],
            [6, 30, 58, 86],
            [6, 34, 62, 90],
            [6, 28, 50, 72, 94],
            [6, 26, 50, 74, 98],
            [6, 30, 54, 78, 102],
            [6, 28, 54, 80, 106],
            [6, 32, 58, 84, 110],
            [6, 30, 58, 86, 114],
            [6, 34, 62, 90, 118],
            [6, 26, 50, 74, 98, 122],
            [6, 30, 54, 78, 102, 126],
            [6, 26, 52, 78, 104, 130],
            [6, 30, 56, 82, 108, 134],
            [6, 34, 60, 86, 112, 138],
            [6, 30, 58, 86, 114, 142],
            [6, 34, 62, 90, 118, 146],
            [6, 30, 54, 78, 102, 126, 150],
            [6, 24, 50, 76, 102, 128, 154],
            [6, 28, 54, 80, 106, 132, 158],
            [6, 32, 58, 84, 110, 136, 162],
            [6, 26, 54, 82, 110, 138, 166],
            [6, 30, 58, 86, 114, 142, 170]
          ];
          var G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
          var G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
          var G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
          var _this = {};
          var getBCHDigit = function(data) {
            var digit = 0;
            while (data != 0) {
              digit += 1;
              data >>>= 1;
            }
            return digit;
          };
          _this.getBCHTypeInfo = function(data) {
            var d = data << 10;
            while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
              d ^= G15 << getBCHDigit(d) - getBCHDigit(G15);
            }
            return (data << 10 | d) ^ G15_MASK;
          };
          _this.getBCHTypeNumber = function(data) {
            var d = data << 12;
            while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
              d ^= G18 << getBCHDigit(d) - getBCHDigit(G18);
            }
            return data << 12 | d;
          };
          _this.getPatternPosition = function(typeNumber) {
            return PATTERN_POSITION_TABLE[typeNumber - 1];
          };
          _this.getMaskFunction = function(maskPattern) {
            switch (maskPattern) {
              case QRMaskPattern.PATTERN000:
                return function(i, j) {
                  return (i + j) % 2 == 0;
                };
              case QRMaskPattern.PATTERN001:
                return function(i, j) {
                  return i % 2 == 0;
                };
              case QRMaskPattern.PATTERN010:
                return function(i, j) {
                  return j % 3 == 0;
                };
              case QRMaskPattern.PATTERN011:
                return function(i, j) {
                  return (i + j) % 3 == 0;
                };
              case QRMaskPattern.PATTERN100:
                return function(i, j) {
                  return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 == 0;
                };
              case QRMaskPattern.PATTERN101:
                return function(i, j) {
                  return i * j % 2 + i * j % 3 == 0;
                };
              case QRMaskPattern.PATTERN110:
                return function(i, j) {
                  return (i * j % 2 + i * j % 3) % 2 == 0;
                };
              case QRMaskPattern.PATTERN111:
                return function(i, j) {
                  return (i * j % 3 + (i + j) % 2) % 2 == 0;
                };
              default:
                throw "bad maskPattern:" + maskPattern;
            }
          };
          _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
            var a = qrPolynomial([1], 0);
            for (var i = 0; i < errorCorrectLength; i += 1) {
              a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0));
            }
            return a;
          };
          _this.getLengthInBits = function(mode, type) {
            if (1 <= type && type < 10) {
              switch (mode) {
                case QRMode.MODE_NUMBER:
                  return 10;
                case QRMode.MODE_ALPHA_NUM:
                  return 9;
                case QRMode.MODE_8BIT_BYTE:
                  return 8;
                case QRMode.MODE_KANJI:
                  return 8;
                default:
                  throw "mode:" + mode;
              }
            } else if (type < 27) {
              switch (mode) {
                case QRMode.MODE_NUMBER:
                  return 12;
                case QRMode.MODE_ALPHA_NUM:
                  return 11;
                case QRMode.MODE_8BIT_BYTE:
                  return 16;
                case QRMode.MODE_KANJI:
                  return 10;
                default:
                  throw "mode:" + mode;
              }
            } else if (type < 41) {
              switch (mode) {
                case QRMode.MODE_NUMBER:
                  return 14;
                case QRMode.MODE_ALPHA_NUM:
                  return 13;
                case QRMode.MODE_8BIT_BYTE:
                  return 16;
                case QRMode.MODE_KANJI:
                  return 12;
                default:
                  throw "mode:" + mode;
              }
            } else {
              throw "type:" + type;
            }
          };
          _this.getLostPoint = function(qrcode4) {
            var moduleCount = qrcode4.getModuleCount();
            var lostPoint = 0;
            for (var row = 0; row < moduleCount; row += 1) {
              for (var col = 0; col < moduleCount; col += 1) {
                var sameCount = 0;
                var dark = qrcode4.isDark(row, col);
                for (var r = -1; r <= 1; r += 1) {
                  if (row + r < 0 || moduleCount <= row + r) {
                    continue;
                  }
                  for (var c = -1; c <= 1; c += 1) {
                    if (col + c < 0 || moduleCount <= col + c) {
                      continue;
                    }
                    if (r == 0 && c == 0) {
                      continue;
                    }
                    if (dark == qrcode4.isDark(row + r, col + c)) {
                      sameCount += 1;
                    }
                  }
                }
                if (sameCount > 5) {
                  lostPoint += 3 + sameCount - 5;
                }
              }
            }
            ;
            for (var row = 0; row < moduleCount - 1; row += 1) {
              for (var col = 0; col < moduleCount - 1; col += 1) {
                var count = 0;
                if (qrcode4.isDark(row, col)) count += 1;
                if (qrcode4.isDark(row + 1, col)) count += 1;
                if (qrcode4.isDark(row, col + 1)) count += 1;
                if (qrcode4.isDark(row + 1, col + 1)) count += 1;
                if (count == 0 || count == 4) {
                  lostPoint += 3;
                }
              }
            }
            for (var row = 0; row < moduleCount; row += 1) {
              for (var col = 0; col < moduleCount - 6; col += 1) {
                if (qrcode4.isDark(row, col) && !qrcode4.isDark(row, col + 1) && qrcode4.isDark(row, col + 2) && qrcode4.isDark(row, col + 3) && qrcode4.isDark(row, col + 4) && !qrcode4.isDark(row, col + 5) && qrcode4.isDark(row, col + 6)) {
                  lostPoint += 40;
                }
              }
            }
            for (var col = 0; col < moduleCount; col += 1) {
              for (var row = 0; row < moduleCount - 6; row += 1) {
                if (qrcode4.isDark(row, col) && !qrcode4.isDark(row + 1, col) && qrcode4.isDark(row + 2, col) && qrcode4.isDark(row + 3, col) && qrcode4.isDark(row + 4, col) && !qrcode4.isDark(row + 5, col) && qrcode4.isDark(row + 6, col)) {
                  lostPoint += 40;
                }
              }
            }
            var darkCount = 0;
            for (var col = 0; col < moduleCount; col += 1) {
              for (var row = 0; row < moduleCount; row += 1) {
                if (qrcode4.isDark(row, col)) {
                  darkCount += 1;
                }
              }
            }
            var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
            lostPoint += ratio * 10;
            return lostPoint;
          };
          return _this;
        }();
        var QRMath = function() {
          var EXP_TABLE = new Array(256);
          var LOG_TABLE = new Array(256);
          for (var i = 0; i < 8; i += 1) {
            EXP_TABLE[i] = 1 << i;
          }
          for (var i = 8; i < 256; i += 1) {
            EXP_TABLE[i] = EXP_TABLE[i - 4] ^ EXP_TABLE[i - 5] ^ EXP_TABLE[i - 6] ^ EXP_TABLE[i - 8];
          }
          for (var i = 0; i < 255; i += 1) {
            LOG_TABLE[EXP_TABLE[i]] = i;
          }
          var _this = {};
          _this.glog = function(n) {
            if (n < 1) {
              throw "glog(" + n + ")";
            }
            return LOG_TABLE[n];
          };
          _this.gexp = function(n) {
            while (n < 0) {
              n += 255;
            }
            while (n >= 256) {
              n -= 255;
            }
            return EXP_TABLE[n];
          };
          return _this;
        }();
        function qrPolynomial(num, shift) {
          if (typeof num.length == "undefined") {
            throw num.length + "/" + shift;
          }
          var _num = function() {
            var offset = 0;
            while (offset < num.length && num[offset] == 0) {
              offset += 1;
            }
            var _num2 = new Array(num.length - offset + shift);
            for (var i = 0; i < num.length - offset; i += 1) {
              _num2[i] = num[i + offset];
            }
            return _num2;
          }();
          var _this = {};
          _this.getAt = function(index) {
            return _num[index];
          };
          _this.getLength = function() {
            return _num.length;
          };
          _this.multiply = function(e) {
            var num2 = new Array(_this.getLength() + e.getLength() - 1);
            for (var i = 0; i < _this.getLength(); i += 1) {
              for (var j = 0; j < e.getLength(); j += 1) {
                num2[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i)) + QRMath.glog(e.getAt(j)));
              }
            }
            return qrPolynomial(num2, 0);
          };
          _this.mod = function(e) {
            if (_this.getLength() - e.getLength() < 0) {
              return _this;
            }
            var ratio = QRMath.glog(_this.getAt(0)) - QRMath.glog(e.getAt(0));
            var num2 = new Array(_this.getLength());
            for (var i = 0; i < _this.getLength(); i += 1) {
              num2[i] = _this.getAt(i);
            }
            for (var i = 0; i < e.getLength(); i += 1) {
              num2[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i)) + ratio);
            }
            return qrPolynomial(num2, 0).mod(e);
          };
          return _this;
        }
        ;
        var QRRSBlock = function() {
          var RS_BLOCK_TABLE = [
            // L
            // M
            // Q
            // H
            // 1
            [1, 26, 19],
            [1, 26, 16],
            [1, 26, 13],
            [1, 26, 9],
            // 2
            [1, 44, 34],
            [1, 44, 28],
            [1, 44, 22],
            [1, 44, 16],
            // 3
            [1, 70, 55],
            [1, 70, 44],
            [2, 35, 17],
            [2, 35, 13],
            // 4
            [1, 100, 80],
            [2, 50, 32],
            [2, 50, 24],
            [4, 25, 9],
            // 5
            [1, 134, 108],
            [2, 67, 43],
            [2, 33, 15, 2, 34, 16],
            [2, 33, 11, 2, 34, 12],
            // 6
            [2, 86, 68],
            [4, 43, 27],
            [4, 43, 19],
            [4, 43, 15],
            // 7
            [2, 98, 78],
            [4, 49, 31],
            [2, 32, 14, 4, 33, 15],
            [4, 39, 13, 1, 40, 14],
            // 8
            [2, 121, 97],
            [2, 60, 38, 2, 61, 39],
            [4, 40, 18, 2, 41, 19],
            [4, 40, 14, 2, 41, 15],
            // 9
            [2, 146, 116],
            [3, 58, 36, 2, 59, 37],
            [4, 36, 16, 4, 37, 17],
            [4, 36, 12, 4, 37, 13],
            // 10
            [2, 86, 68, 2, 87, 69],
            [4, 69, 43, 1, 70, 44],
            [6, 43, 19, 2, 44, 20],
            [6, 43, 15, 2, 44, 16],
            // 11
            [4, 101, 81],
            [1, 80, 50, 4, 81, 51],
            [4, 50, 22, 4, 51, 23],
            [3, 36, 12, 8, 37, 13],
            // 12
            [2, 116, 92, 2, 117, 93],
            [6, 58, 36, 2, 59, 37],
            [4, 46, 20, 6, 47, 21],
            [7, 42, 14, 4, 43, 15],
            // 13
            [4, 133, 107],
            [8, 59, 37, 1, 60, 38],
            [8, 44, 20, 4, 45, 21],
            [12, 33, 11, 4, 34, 12],
            // 14
            [3, 145, 115, 1, 146, 116],
            [4, 64, 40, 5, 65, 41],
            [11, 36, 16, 5, 37, 17],
            [11, 36, 12, 5, 37, 13],
            // 15
            [5, 109, 87, 1, 110, 88],
            [5, 65, 41, 5, 66, 42],
            [5, 54, 24, 7, 55, 25],
            [11, 36, 12, 7, 37, 13],
            // 16
            [5, 122, 98, 1, 123, 99],
            [7, 73, 45, 3, 74, 46],
            [15, 43, 19, 2, 44, 20],
            [3, 45, 15, 13, 46, 16],
            // 17
            [1, 135, 107, 5, 136, 108],
            [10, 74, 46, 1, 75, 47],
            [1, 50, 22, 15, 51, 23],
            [2, 42, 14, 17, 43, 15],
            // 18
            [5, 150, 120, 1, 151, 121],
            [9, 69, 43, 4, 70, 44],
            [17, 50, 22, 1, 51, 23],
            [2, 42, 14, 19, 43, 15],
            // 19
            [3, 141, 113, 4, 142, 114],
            [3, 70, 44, 11, 71, 45],
            [17, 47, 21, 4, 48, 22],
            [9, 39, 13, 16, 40, 14],
            // 20
            [3, 135, 107, 5, 136, 108],
            [3, 67, 41, 13, 68, 42],
            [15, 54, 24, 5, 55, 25],
            [15, 43, 15, 10, 44, 16],
            // 21
            [4, 144, 116, 4, 145, 117],
            [17, 68, 42],
            [17, 50, 22, 6, 51, 23],
            [19, 46, 16, 6, 47, 17],
            // 22
            [2, 139, 111, 7, 140, 112],
            [17, 74, 46],
            [7, 54, 24, 16, 55, 25],
            [34, 37, 13],
            // 23
            [4, 151, 121, 5, 152, 122],
            [4, 75, 47, 14, 76, 48],
            [11, 54, 24, 14, 55, 25],
            [16, 45, 15, 14, 46, 16],
            // 24
            [6, 147, 117, 4, 148, 118],
            [6, 73, 45, 14, 74, 46],
            [11, 54, 24, 16, 55, 25],
            [30, 46, 16, 2, 47, 17],
            // 25
            [8, 132, 106, 4, 133, 107],
            [8, 75, 47, 13, 76, 48],
            [7, 54, 24, 22, 55, 25],
            [22, 45, 15, 13, 46, 16],
            // 26
            [10, 142, 114, 2, 143, 115],
            [19, 74, 46, 4, 75, 47],
            [28, 50, 22, 6, 51, 23],
            [33, 46, 16, 4, 47, 17],
            // 27
            [8, 152, 122, 4, 153, 123],
            [22, 73, 45, 3, 74, 46],
            [8, 53, 23, 26, 54, 24],
            [12, 45, 15, 28, 46, 16],
            // 28
            [3, 147, 117, 10, 148, 118],
            [3, 73, 45, 23, 74, 46],
            [4, 54, 24, 31, 55, 25],
            [11, 45, 15, 31, 46, 16],
            // 29
            [7, 146, 116, 7, 147, 117],
            [21, 73, 45, 7, 74, 46],
            [1, 53, 23, 37, 54, 24],
            [19, 45, 15, 26, 46, 16],
            // 30
            [5, 145, 115, 10, 146, 116],
            [19, 75, 47, 10, 76, 48],
            [15, 54, 24, 25, 55, 25],
            [23, 45, 15, 25, 46, 16],
            // 31
            [13, 145, 115, 3, 146, 116],
            [2, 74, 46, 29, 75, 47],
            [42, 54, 24, 1, 55, 25],
            [23, 45, 15, 28, 46, 16],
            // 32
            [17, 145, 115],
            [10, 74, 46, 23, 75, 47],
            [10, 54, 24, 35, 55, 25],
            [19, 45, 15, 35, 46, 16],
            // 33
            [17, 145, 115, 1, 146, 116],
            [14, 74, 46, 21, 75, 47],
            [29, 54, 24, 19, 55, 25],
            [11, 45, 15, 46, 46, 16],
            // 34
            [13, 145, 115, 6, 146, 116],
            [14, 74, 46, 23, 75, 47],
            [44, 54, 24, 7, 55, 25],
            [59, 46, 16, 1, 47, 17],
            // 35
            [12, 151, 121, 7, 152, 122],
            [12, 75, 47, 26, 76, 48],
            [39, 54, 24, 14, 55, 25],
            [22, 45, 15, 41, 46, 16],
            // 36
            [6, 151, 121, 14, 152, 122],
            [6, 75, 47, 34, 76, 48],
            [46, 54, 24, 10, 55, 25],
            [2, 45, 15, 64, 46, 16],
            // 37
            [17, 152, 122, 4, 153, 123],
            [29, 74, 46, 14, 75, 47],
            [49, 54, 24, 10, 55, 25],
            [24, 45, 15, 46, 46, 16],
            // 38
            [4, 152, 122, 18, 153, 123],
            [13, 74, 46, 32, 75, 47],
            [48, 54, 24, 14, 55, 25],
            [42, 45, 15, 32, 46, 16],
            // 39
            [20, 147, 117, 4, 148, 118],
            [40, 75, 47, 7, 76, 48],
            [43, 54, 24, 22, 55, 25],
            [10, 45, 15, 67, 46, 16],
            // 40
            [19, 148, 118, 6, 149, 119],
            [18, 75, 47, 31, 76, 48],
            [34, 54, 24, 34, 55, 25],
            [20, 45, 15, 61, 46, 16]
          ];
          var qrRSBlock = function(totalCount, dataCount) {
            var _this2 = {};
            _this2.totalCount = totalCount;
            _this2.dataCount = dataCount;
            return _this2;
          };
          var _this = {};
          var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {
            switch (errorCorrectionLevel) {
              case QRErrorCorrectionLevel.L:
                return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
              case QRErrorCorrectionLevel.M:
                return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
              case QRErrorCorrectionLevel.Q:
                return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
              case QRErrorCorrectionLevel.H:
                return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
              default:
                return void 0;
            }
          };
          _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {
            var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);
            if (typeof rsBlock == "undefined") {
              throw "bad rs block @ typeNumber:" + typeNumber + "/errorCorrectionLevel:" + errorCorrectionLevel;
            }
            var length = rsBlock.length / 3;
            var list = [];
            for (var i = 0; i < length; i += 1) {
              var count = rsBlock[i * 3 + 0];
              var totalCount = rsBlock[i * 3 + 1];
              var dataCount = rsBlock[i * 3 + 2];
              for (var j = 0; j < count; j += 1) {
                list.push(qrRSBlock(totalCount, dataCount));
              }
            }
            return list;
          };
          return _this;
        }();
        var qrBitBuffer = function() {
          var _buffer = [];
          var _length = 0;
          var _this = {};
          _this.getBuffer = function() {
            return _buffer;
          };
          _this.getAt = function(index) {
            var bufIndex = Math.floor(index / 8);
            return (_buffer[bufIndex] >>> 7 - index % 8 & 1) == 1;
          };
          _this.put = function(num, length) {
            for (var i = 0; i < length; i += 1) {
              _this.putBit((num >>> length - i - 1 & 1) == 1);
            }
          };
          _this.getLengthInBits = function() {
            return _length;
          };
          _this.putBit = function(bit) {
            var bufIndex = Math.floor(_length / 8);
            if (_buffer.length <= bufIndex) {
              _buffer.push(0);
            }
            if (bit) {
              _buffer[bufIndex] |= 128 >>> _length % 8;
            }
            _length += 1;
          };
          return _this;
        };
        var qrNumber = function(data) {
          var _mode = QRMode.MODE_NUMBER;
          var _data = data;
          var _this = {};
          _this.getMode = function() {
            return _mode;
          };
          _this.getLength = function(buffer) {
            return _data.length;
          };
          _this.write = function(buffer) {
            var data2 = _data;
            var i = 0;
            while (i + 2 < data2.length) {
              buffer.put(strToNum(data2.substring(i, i + 3)), 10);
              i += 3;
            }
            if (i < data2.length) {
              if (data2.length - i == 1) {
                buffer.put(strToNum(data2.substring(i, i + 1)), 4);
              } else if (data2.length - i == 2) {
                buffer.put(strToNum(data2.substring(i, i + 2)), 7);
              }
            }
          };
          var strToNum = function(s) {
            var num = 0;
            for (var i = 0; i < s.length; i += 1) {
              num = num * 10 + chatToNum(s.charAt(i));
            }
            return num;
          };
          var chatToNum = function(c) {
            if ("0" <= c && c <= "9") {
              return c.charCodeAt(0) - "0".charCodeAt(0);
            }
            throw "illegal char :" + c;
          };
          return _this;
        };
        var qrAlphaNum = function(data) {
          var _mode = QRMode.MODE_ALPHA_NUM;
          var _data = data;
          var _this = {};
          _this.getMode = function() {
            return _mode;
          };
          _this.getLength = function(buffer) {
            return _data.length;
          };
          _this.write = function(buffer) {
            var s = _data;
            var i = 0;
            while (i + 1 < s.length) {
              buffer.put(
                getCode(s.charAt(i)) * 45 + getCode(s.charAt(i + 1)),
                11
              );
              i += 2;
            }
            if (i < s.length) {
              buffer.put(getCode(s.charAt(i)), 6);
            }
          };
          var getCode = function(c) {
            if ("0" <= c && c <= "9") {
              return c.charCodeAt(0) - "0".charCodeAt(0);
            } else if ("A" <= c && c <= "Z") {
              return c.charCodeAt(0) - "A".charCodeAt(0) + 10;
            } else {
              switch (c) {
                case " ":
                  return 36;
                case "$":
                  return 37;
                case "%":
                  return 38;
                case "*":
                  return 39;
                case "+":
                  return 40;
                case "-":
                  return 41;
                case ".":
                  return 42;
                case "/":
                  return 43;
                case ":":
                  return 44;
                default:
                  throw "illegal char :" + c;
              }
            }
          };
          return _this;
        };
        var qr8BitByte = function(data) {
          var _mode = QRMode.MODE_8BIT_BYTE;
          var _data = data;
          var _bytes = qrcode3.stringToBytes(data);
          var _this = {};
          _this.getMode = function() {
            return _mode;
          };
          _this.getLength = function(buffer) {
            return _bytes.length;
          };
          _this.write = function(buffer) {
            for (var i = 0; i < _bytes.length; i += 1) {
              buffer.put(_bytes[i], 8);
            }
          };
          return _this;
        };
        var qrKanji = function(data) {
          var _mode = QRMode.MODE_KANJI;
          var _data = data;
          var stringToBytes = qrcode3.stringToBytesFuncs["SJIS"];
          if (!stringToBytes) {
            throw "sjis not supported.";
          }
          !function(c, code) {
            var test = stringToBytes(c);
            if (test.length != 2 || (test[0] << 8 | test[1]) != code) {
              throw "sjis not supported.";
            }
          }("友", 38726);
          var _bytes = stringToBytes(data);
          var _this = {};
          _this.getMode = function() {
            return _mode;
          };
          _this.getLength = function(buffer) {
            return ~~(_bytes.length / 2);
          };
          _this.write = function(buffer) {
            var data2 = _bytes;
            var i = 0;
            while (i + 1 < data2.length) {
              var c = (255 & data2[i]) << 8 | 255 & data2[i + 1];
              if (33088 <= c && c <= 40956) {
                c -= 33088;
              } else if (57408 <= c && c <= 60351) {
                c -= 49472;
              } else {
                throw "illegal char at " + (i + 1) + "/" + c;
              }
              c = (c >>> 8 & 255) * 192 + (c & 255);
              buffer.put(c, 13);
              i += 2;
            }
            if (i < data2.length) {
              throw "illegal char at " + (i + 1);
            }
          };
          return _this;
        };
        var byteArrayOutputStream = function() {
          var _bytes = [];
          var _this = {};
          _this.writeByte = function(b) {
            _bytes.push(b & 255);
          };
          _this.writeShort = function(i) {
            _this.writeByte(i);
            _this.writeByte(i >>> 8);
          };
          _this.writeBytes = function(b, off, len) {
            off = off || 0;
            len = len || b.length;
            for (var i = 0; i < len; i += 1) {
              _this.writeByte(b[i + off]);
            }
          };
          _this.writeString = function(s) {
            for (var i = 0; i < s.length; i += 1) {
              _this.writeByte(s.charCodeAt(i));
            }
          };
          _this.toByteArray = function() {
            return _bytes;
          };
          _this.toString = function() {
            var s = "";
            s += "[";
            for (var i = 0; i < _bytes.length; i += 1) {
              if (i > 0) {
                s += ",";
              }
              s += _bytes[i];
            }
            s += "]";
            return s;
          };
          return _this;
        };
        var base64EncodeOutputStream = function() {
          var _buffer = 0;
          var _buflen = 0;
          var _length = 0;
          var _base64 = "";
          var _this = {};
          var writeEncoded = function(b) {
            _base64 += String.fromCharCode(encode(b & 63));
          };
          var encode = function(n) {
            if (n < 0) {
            } else if (n < 26) {
              return 65 + n;
            } else if (n < 52) {
              return 97 + (n - 26);
            } else if (n < 62) {
              return 48 + (n - 52);
            } else if (n == 62) {
              return 43;
            } else if (n == 63) {
              return 47;
            }
            throw "n:" + n;
          };
          _this.writeByte = function(n) {
            _buffer = _buffer << 8 | n & 255;
            _buflen += 8;
            _length += 1;
            while (_buflen >= 6) {
              writeEncoded(_buffer >>> _buflen - 6);
              _buflen -= 6;
            }
          };
          _this.flush = function() {
            if (_buflen > 0) {
              writeEncoded(_buffer << 6 - _buflen);
              _buffer = 0;
              _buflen = 0;
            }
            if (_length % 3 != 0) {
              var padlen = 3 - _length % 3;
              for (var i = 0; i < padlen; i += 1) {
                _base64 += "=";
              }
            }
          };
          _this.toString = function() {
            return _base64;
          };
          return _this;
        };
        var base64DecodeInputStream = function(str) {
          var _str = str;
          var _pos = 0;
          var _buffer = 0;
          var _buflen = 0;
          var _this = {};
          _this.read = function() {
            while (_buflen < 8) {
              if (_pos >= _str.length) {
                if (_buflen == 0) {
                  return -1;
                }
                throw "unexpected end of file./" + _buflen;
              }
              var c = _str.charAt(_pos);
              _pos += 1;
              if (c == "=") {
                _buflen = 0;
                return -1;
              } else if (c.match(/^\s$/)) {
                continue;
              }
              _buffer = _buffer << 6 | decode(c.charCodeAt(0));
              _buflen += 6;
            }
            var n = _buffer >>> _buflen - 8 & 255;
            _buflen -= 8;
            return n;
          };
          var decode = function(c) {
            if (65 <= c && c <= 90) {
              return c - 65;
            } else if (97 <= c && c <= 122) {
              return c - 97 + 26;
            } else if (48 <= c && c <= 57) {
              return c - 48 + 52;
            } else if (c == 43) {
              return 62;
            } else if (c == 47) {
              return 63;
            } else {
              throw "c:" + c;
            }
          };
          return _this;
        };
        var gifImage = function(width, height) {
          var _width = width;
          var _height = height;
          var _data = new Array(width * height);
          var _this = {};
          _this.setPixel = function(x, y, pixel) {
            _data[y * _width + x] = pixel;
          };
          _this.write = function(out) {
            out.writeString("GIF87a");
            out.writeShort(_width);
            out.writeShort(_height);
            out.writeByte(128);
            out.writeByte(0);
            out.writeByte(0);
            out.writeByte(0);
            out.writeByte(0);
            out.writeByte(0);
            out.writeByte(255);
            out.writeByte(255);
            out.writeByte(255);
            out.writeString(",");
            out.writeShort(0);
            out.writeShort(0);
            out.writeShort(_width);
            out.writeShort(_height);
            out.writeByte(0);
            var lzwMinCodeSize = 2;
            var raster = getLZWRaster(lzwMinCodeSize);
            out.writeByte(lzwMinCodeSize);
            var offset = 0;
            while (raster.length - offset > 255) {
              out.writeByte(255);
              out.writeBytes(raster, offset, 255);
              offset += 255;
            }
            out.writeByte(raster.length - offset);
            out.writeBytes(raster, offset, raster.length - offset);
            out.writeByte(0);
            out.writeString(";");
          };
          var bitOutputStream = function(out) {
            var _out = out;
            var _bitLength = 0;
            var _bitBuffer = 0;
            var _this2 = {};
            _this2.write = function(data, length) {
              if (data >>> length != 0) {
                throw "length over";
              }
              while (_bitLength + length >= 8) {
                _out.writeByte(255 & (data << _bitLength | _bitBuffer));
                length -= 8 - _bitLength;
                data >>>= 8 - _bitLength;
                _bitBuffer = 0;
                _bitLength = 0;
              }
              _bitBuffer = data << _bitLength | _bitBuffer;
              _bitLength = _bitLength + length;
            };
            _this2.flush = function() {
              if (_bitLength > 0) {
                _out.writeByte(_bitBuffer);
              }
            };
            return _this2;
          };
          var getLZWRaster = function(lzwMinCodeSize) {
            var clearCode = 1 << lzwMinCodeSize;
            var endCode = (1 << lzwMinCodeSize) + 1;
            var bitLength = lzwMinCodeSize + 1;
            var table = lzwTable();
            for (var i = 0; i < clearCode; i += 1) {
              table.add(String.fromCharCode(i));
            }
            table.add(String.fromCharCode(clearCode));
            table.add(String.fromCharCode(endCode));
            var byteOut = byteArrayOutputStream();
            var bitOut = bitOutputStream(byteOut);
            bitOut.write(clearCode, bitLength);
            var dataIndex = 0;
            var s = String.fromCharCode(_data[dataIndex]);
            dataIndex += 1;
            while (dataIndex < _data.length) {
              var c = String.fromCharCode(_data[dataIndex]);
              dataIndex += 1;
              if (table.contains(s + c)) {
                s = s + c;
              } else {
                bitOut.write(table.indexOf(s), bitLength);
                if (table.size() < 4095) {
                  if (table.size() == 1 << bitLength) {
                    bitLength += 1;
                  }
                  table.add(s + c);
                }
                s = c;
              }
            }
            bitOut.write(table.indexOf(s), bitLength);
            bitOut.write(endCode, bitLength);
            bitOut.flush();
            return byteOut.toByteArray();
          };
          var lzwTable = function() {
            var _map = {};
            var _size = 0;
            var _this2 = {};
            _this2.add = function(key) {
              if (_this2.contains(key)) {
                throw "dup key:" + key;
              }
              _map[key] = _size;
              _size += 1;
            };
            _this2.size = function() {
              return _size;
            };
            _this2.indexOf = function(key) {
              return _map[key];
            };
            _this2.contains = function(key) {
              return typeof _map[key] != "undefined";
            };
            return _this2;
          };
          return _this;
        };
        var createDataURL = function(width, height, getPixel) {
          var gif = gifImage(width, height);
          for (var y = 0; y < height; y += 1) {
            for (var x = 0; x < width; x += 1) {
              gif.setPixel(x, y, getPixel(x, y));
            }
          }
          var b = byteArrayOutputStream();
          gif.write(b);
          var base64 = base64EncodeOutputStream();
          var bytes = b.toByteArray();
          for (var i = 0; i < bytes.length; i += 1) {
            base64.writeByte(bytes[i]);
          }
          base64.flush();
          return "data:image/gif;base64," + base64;
        };
        return qrcode3;
      }();
      !function() {
        qrcode2.stringToBytesFuncs["UTF-8"] = function(s) {
          function toUTF8Array(str) {
            var utf8 = [];
            for (var i = 0; i < str.length; i++) {
              var charcode = str.charCodeAt(i);
              if (charcode < 128) utf8.push(charcode);
              else if (charcode < 2048) {
                utf8.push(
                  192 | charcode >> 6,
                  128 | charcode & 63
                );
              } else if (charcode < 55296 || charcode >= 57344) {
                utf8.push(
                  224 | charcode >> 12,
                  128 | charcode >> 6 & 63,
                  128 | charcode & 63
                );
              } else {
                i++;
                charcode = 65536 + ((charcode & 1023) << 10 | str.charCodeAt(i) & 1023);
                utf8.push(
                  240 | charcode >> 18,
                  128 | charcode >> 12 & 63,
                  128 | charcode >> 6 & 63,
                  128 | charcode & 63
                );
              }
            }
            return utf8;
          }
          return toUTF8Array(s);
        };
      }();
      (function(factory) {
        if (typeof define === "function" && define.amd) {
          define([], factory);
        } else if (typeof exports === "object") {
          module.exports = factory();
        }
      })(function() {
        return qrcode2;
      });
    }
  });

  // src/shared/gs-entry.ts
  var gs_entry_exports = {};
  __export(gs_entry_exports, {
    ACADEMIC: () => ACADEMIC,
    CAMPUS_BY_PREFIX: () => CAMPUS_BY_PREFIX,
    CONTACT_EMAIL: () => CONTACT_EMAIL,
    CURRICULUM: () => CURRICULUM,
    DECLARATION: () => DECLARATION,
    DEPARTMENTS: () => DEPARTMENTS,
    DOMAIN: () => DOMAIN,
    ELIGIBLE_BATCHES: () => ELIGIBLE_BATCHES,
    HARD_COPY_NOTE: () => HARD_COPY_NOTE,
    HOD_SCOPE: () => HOD_SCOPE,
    INSTRUCTIONS: () => INSTRUCTIONS,
    LETTERHEAD: () => LETTERHEAD,
    LOGO_DATA_URI: () => LOGO_DATA_URI,
    MOBILE_RE: () => MOBILE_RE,
    NAME_RE: () => NAME_RE,
    PUBLISHED_YEARS: () => PUBLISHED_YEARS,
    SERVICE_NAME: () => SERVICE_NAME,
    STUDENT_EMAIL_RE: () => STUDENT_EMAIL_RE,
    SUPER_ADMINS: () => SUPER_ADMINS,
    YEAR_LABEL: () => YEAR_LABEL,
    YEAR_ORDINAL: () => YEAR_ORDINAL,
    allSubjectsForDept: () => allSubjectsForDept,
    applyRosterOverride: () => applyRosterOverride,
    canSeeDept: () => canSeeDept,
    cellSafe: () => cellSafe,
    codeFromBytes: () => codeFromBytes,
    departmentsFor: () => departmentsFor,
    departmentsOffering: () => departmentsOffering,
    deptByCode: () => deptByCode,
    engineeringYear: () => engineeringYear,
    fmtDateTime: () => fmtDateTime,
    formatRegId: () => formatRegId,
    groupSubjectsByYear: () => groupSubjectsByYear,
    isYearScopedAutoTick: () => isYearScopedAutoTick,
    normalizeMobile: () => normalizeMobile,
    normalizeName: () => normalizeName,
    parseStudentEmail: () => parseStudentEmail,
    qrDataUri: () => qrDataUri,
    regSeq: () => regSeq,
    registrationHtml: () => registrationHtml,
    roleFor: () => roleFor,
    subjectIdsMatchingPrior: () => subjectIdsMatchingPrior,
    subjectYearOf: () => subjectYearOf,
    subjectsByYearForDept: () => subjectsByYearForDept,
    subjectsFor: () => subjectsFor,
    sumCredits: () => sumCredits,
    validateRegistration: () => validateRegistration,
    verifyPayload: () => verifyPayload
  });

  // src/shared/core.ts
  var import_qrcode_generator = __toESM(require_qrcode(), 1);
  var ACADEMIC = {
    startYear: 2026,
    ayLabel: "AY 2026-27",
    ayShort: "2026-27",
    semester: 2,
    semesterLabel: "SEM-2",
    termKey: "2026-27-S2"
  };
  var DOMAIN = "rguktong.ac.in";
  var CONTACT_EMAIL = `ncs@${DOMAIN}`;
  var SERVICE_NAME = "RGUKT Ongole Semester Registration";
  var STUDENT_EMAIL_RE = /^(?:[osnr]\d{2}\d+|ro\d+)@rguktong\.ac\.in$/i;
  var ELIGIBLE_BATCHES = [19, 20, 21, 22, 23];
  var CAMPUS_BY_PREFIX = {
    o: "Ongole",
    s: "Srikakulam",
    n: "Nuzvid",
    r: "RK Valley"
  };
  var YEAR_LABEL = {
    E1: "1st Year (E1)",
    E2: "2nd Year (E2)",
    E3: "3rd Year (E3)",
    E4: "4th Year (E4)"
  };
  var YEAR_ORDINAL = { E1: "1st", E2: "2nd", E3: "3rd", E4: "4th" };
  var DEPARTMENTS = [
    { code: "CSE", short: "CSE", name: "Computer Science & Engineering" },
    { code: "AIML", short: "CSE (AI & ML)", name: "CSE - Artificial Intelligence & Machine Learning" },
    { code: "ECE", short: "ECE", name: "Electronics & Communication Engineering" },
    { code: "EEE", short: "EEE", name: "Electrical & Electronics Engineering" },
    { code: "CIVIL", short: "Civil", name: "Civil Engineering" },
    { code: "MECH", short: "Mechanical", name: "Mechanical Engineering" }
  ];
  var deptByCode = (code) => DEPARTMENTS.find((d) => d.code === code);
  var SUPER_ADMINS = ["da", "director", "ao", "ncs"].map((u) => `${u}@${DOMAIN}`);
  var HOD_SCOPE = {
    [`hodcse@${DOMAIN}`]: ["CSE", "AIML"],
    [`hodece@${DOMAIN}`]: ["ECE"],
    [`hodce@${DOMAIN}`]: ["CIVIL"],
    [`hodme@${DOMAIN}`]: ["MECH"],
    [`hodeee@${DOMAIN}`]: ["EEE"]
  };
  function roleFor(rawEmail) {
    const email = String(rawEmail || "").trim().toLowerCase();
    if (email.length > 254) return { role: "rejected", email: "", depts: [], reason: "Invalid account." };
    if (SUPER_ADMINS.includes(email)) return { role: "super", email, depts: ["*"] };
    if (HOD_SCOPE[email]) return { role: "hod", email, depts: HOD_SCOPE[email].slice() };
    if (!email.endsWith("@" + DOMAIN)) {
      return { role: "rejected", email, depts: [], reason: `Please sign in with your @${DOMAIN} account.` };
    }
    if (STUDENT_EMAIL_RE.test(email)) return { role: "student", email, depts: [] };
    return {
      role: "rejected",
      email,
      depts: [],
      reason: "This portal is for students and the Dean / HoD offices. Faculty and staff accounts do not need to register for courses."
    };
  }
  var canSeeDept = (r, dept) => r.role === "super" || r.role === "hod" && r.depts.includes(dept);
  function engineeringYear(batch, startYear = ACADEMIC.startYear) {
    return startYear % 100 - batch - 1;
  }
  function parseStudentEmail(rawEmail, curriculum) {
    const email = String(rawEmail || "").trim().toLowerCase();
    const base = {
      ok: false,
      email,
      id: "",
      campus: "",
      batch: 0,
      batchLabel: "",
      yearNum: 0,
      yearCode: null,
      yearLabel: "",
      eligible: false
    };
    if (!STUDENT_EMAIL_RE.test(email)) return { ...base, reason: "Not a student ID email." };
    const local = email.split("@")[0];
    const isRo = /^ro/i.test(local);
    const published = curriculum ? Object.keys(curriculum) : ["E2", "E3", "E4"];
    let batch = 0;
    let batchKnown = false;
    let campus = "";
    let batchLabel = "";
    if (isRo) {
      const rest = local.slice(2);
      const m = rest.match(/^(\d{2})/);
      batchKnown = !!m;
      batch = m ? parseInt(m[1], 10) : 0;
      batchLabel = batchKnown ? `RO${String(batch).padStart(2, "0")}` : "RO";
    } else {
      const prefix = local[0];
      batch = parseInt(local.slice(1, 3), 10);
      batchKnown = Number.isFinite(batch);
      campus = CAMPUS_BY_PREFIX[prefix] || "";
      batchLabel = `${prefix.toUpperCase()}${String(batch).padStart(2, "0")}`;
    }
    const yearNum = batchKnown ? engineeringYear(batch) : 0;
    const yearCode = yearNum >= 1 && yearNum <= 4 ? `E${yearNum}` : null;
    const out = {
      ...base,
      ok: true,
      id: local.toUpperCase(),
      campus,
      batch,
      batchLabel,
      yearNum,
      yearCode,
      yearLabel: yearCode ? YEAR_LABEL[yearCode] : yearNum < 1 ? batchKnown ? "Pre-University Course (PUC)" : "" : "Graduated batch"
    };
    const canDefaultE4 = published.includes("E4") && (isRo || batchKnown && yearNum > 4 && ELIGIBLE_BATCHES.includes(batch));
    if (yearCode && published.includes(yearCode)) {
      out.eligible = true;
    } else if (canDefaultE4) {
      out.yearCode = "E4";
      out.yearNum = 4;
      out.yearLabel = YEAR_LABEL.E4;
      out.eligible = true;
    } else if (!yearCode) {
      out.reason = yearNum < 1 ? `Batch ${out.batchLabel} is in PUC during ${ACADEMIC.ayLabel}. Engineering semester registration opens from E2.` : `Batch ${out.batchLabel} has completed the B.Tech programme.`;
    } else {
      out.reason = `Subjects for ${YEAR_LABEL[yearCode]} are not part of this registration (${ACADEMIC.semesterLabel}, ${ACADEMIC.ayLabel}).`;
    }
    return out;
  }
  function applyRosterOverride(who, roster, curriculum) {
    if (!who.ok || !who.id) return who;
    const row = (roster || []).find((r) => String(r.studentId || "").trim().toUpperCase() === who.id);
    if (!row) return who;
    const year = String(row.year || "").trim().toUpperCase();
    if (!/^E[2-4]$/.test(year)) return who;
    const yearCode = year;
    const out = {
      ...who,
      yearNum: Number(yearCode[1]),
      yearCode,
      yearLabel: YEAR_LABEL[yearCode],
      yearOverridden: true
    };
    const published = curriculum ? Object.keys(curriculum) : ["E2", "E3", "E4"];
    if (!published.includes(yearCode)) {
      out.eligible = false;
      out.reason = `Subjects for ${YEAR_LABEL[yearCode]} are not part of this registration (${ACADEMIC.semesterLabel}, ${ACADEMIC.ayLabel}).`;
    } else {
      out.eligible = true;
      delete out.reason;
    }
    return out;
  }
  var PUBLISHED_YEARS = ["E2", "E3", "E4"];
  function subjectsFor(c, year, dept) {
    if (!year || !dept) return [];
    return c[year] && c[year][dept] || [];
  }
  function departmentsFor(c, year) {
    if (!year || !c[year]) return [];
    return DEPARTMENTS.map((d) => d.code).filter((d) => (c[year][d] || []).length > 0);
  }
  function departmentsOffering(c) {
    return DEPARTMENTS.map((d) => d.code).filter((d) => subjectsByYearForDept(c, d).length > 0);
  }
  function subjectsByYearForDept(c, dept) {
    if (!dept) return [];
    return PUBLISHED_YEARS.map((year) => ({ year, subjects: subjectsFor(c, year, dept) })).filter((g) => g.subjects.length > 0);
  }
  function allSubjectsForDept(c, dept) {
    return subjectsByYearForDept(c, dept).flatMap((g) => g.subjects.map((s) => ({ ...s, year: g.year })));
  }
  function isYearScopedAutoTick(picked, ownYearIds) {
    if (!ownYearIds.length || picked.length !== ownYearIds.length) return false;
    const set = new Set(picked);
    return ownYearIds.every((id) => set.has(id));
  }
  function subjectIdsMatchingPrior(prior, c, dept) {
    const pool = allSubjectsForDept(c, dept);
    const used = /* @__PURE__ */ new Set();
    const ids = [];
    for (const p of prior || []) {
      const pid = String(p.id || "");
      let hit = pid ? pool.find((s) => s.id === pid) : void 0;
      if (!hit && p.code) {
        const code = String(p.code).trim();
        const name = String(p.name || "").trim().toLowerCase();
        const byCode = pool.filter((s) => s.code === code);
        if (byCode.length === 1) hit = byCode[0];
        else if (byCode.length > 1 && name) hit = byCode.find((s) => s.name.trim().toLowerCase() === name);
      }
      if (hit && !used.has(hit.id)) {
        used.add(hit.id);
        ids.push(hit.id);
      }
    }
    return ids;
  }
  function subjectYearOf(s, fallbackYear, c, dept) {
    const y = String(s.year || "").toUpperCase();
    if (/^E[2-4]$/.test(y)) return y;
    const id = String(s.id || "");
    if (/^E[2-4]-/.test(id)) return id.slice(0, 2);
    if (c && dept) {
      for (const year of PUBLISHED_YEARS) {
        if (subjectsFor(c, year, dept).some((x) => x.code === s.code && x.name === s.name)) return year;
      }
    }
    return fallbackYear || "";
  }
  function groupSubjectsByYear(subjects, fallbackYear, c, dept) {
    const buckets = /* @__PURE__ */ new Map();
    for (const s of subjects) {
      const y = subjectYearOf(s, fallbackYear, c, dept) || fallbackYear || "—";
      const list = buckets.get(y) || [];
      list.push(s);
      buckets.set(y, list);
    }
    const rank = (y) => {
      const i = PUBLISHED_YEARS.indexOf(y);
      return i < 0 ? 99 : i;
    };
    return [...buckets.entries()].sort((a, b) => rank(a[0]) - rank(b[0])).map(([year, subs]) => ({ year, subjects: subs }));
  }
  var sumCredits = (subs) => Math.round(subs.reduce((a, s) => a + (Number(s.credits) || 0), 0) * 10) / 10;
  var normalizeName = (s) => String(s || "").toUpperCase().replace(/[^A-Z .']/g, " ").replace(/\s+/g, " ").replace(/\s*\.\s*/g, ". ").replace(/\s+/g, " ").trim();
  var NAME_RE = /^[A-Z][A-Z .']{1,79}$/;
  var normalizeMobile = (s) => {
    let d = String(s || "").replace(/\D/g, "");
    if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
    if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
    return d;
  };
  var MOBILE_RE = /^[6-9]\d{9}$/;
  function validateRegistration(input, student, c, opts) {
    const errors = {};
    const anyYear = !!(opts == null ? void 0 : opts.anyYearOfDept);
    if (!student.ok || !student.eligible || !student.yearCode) {
      errors.student = student.reason || "This account is not eligible for semester registration.";
    }
    const dept = String(input.dept || "").toUpperCase().slice(0, 12);
    const all = anyYear ? allSubjectsForDept(c, dept) : subjectsFor(c, student.yearCode, dept).map((s) => ({ ...s, year: student.yearCode || "E2" }));
    if (!deptByCode(dept)) errors.dept = "Please choose your department.";
    else if (!all.length) errors.dept = anyYear ? "Subjects for this department are not yet published." : "Subjects for this year and department are not yet published.";
    const name = normalizeName(String(input.name || "").slice(0, 200));
    if (!name) errors.name = "Enter your name exactly as printed on your 10th class marks memo.";
    else if (!NAME_RE.test(name) || name.replace(/[^A-Z]/g, "").length < 3)
      errors.name = "Use letters, spaces, dots and apostrophes only (3-80 characters).";
    const mobile = normalizeMobile(String(input.mobile || "").slice(0, 20));
    if (!MOBILE_RE.test(mobile)) errors.mobile = "Enter a valid 10-digit Indian mobile number (starts with 6, 7, 8 or 9).";
    const ids = Array.isArray(input.subjectIds) ? Array.from(new Set(input.subjectIds.slice(0, 80).map((x) => String(x).slice(0, 64)))) : [];
    const chosen = all.filter((s) => ids.includes(s.id));
    if (!ids.length) errors.subjects = "Tick at least one subject you are registering for.";
    else if (!chosen.length || chosen.length !== ids.length) {
      errors.subjects = anyYear ? "One or more selected subjects are not offered in this department." : "One or more selected subjects are not offered for your year and department.";
    }
    if (input.declaration !== true) errors.declaration = "Please read the instructions and tick the declaration.";
    const ok = Object.keys(errors).length === 0;
    return ok ? { ok, errors, value: { dept, name, mobile, subjects: chosen, totalCredits: sumCredits(chosen) } } : { ok, errors };
  }
  var formatRegId = (dept, year, seq) => `ONG-${ACADEMIC.ayShort.replace("-", "")}-S${ACADEMIC.semester}-${dept}-${year}-${String(seq).padStart(4, "0")}`;
  var regSeq = (regId) => {
    const m = /-(\d{4,})$/.exec(String(regId || ""));
    return m ? parseInt(m[1], 10) : 0;
  };
  var cellSafe = (v) => {
    if (typeof v !== "string") return v;
    return /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
  };
  var verifyPayload = (r) => [r.regId, r.email.toLowerCase(), r.totalCredits, r.subjectCodes].join("|");
  function codeFromBytes(bytes) {
    const A = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    let out = "";
    for (let i = 0; i < 10; i++) out += A[(bytes[i] % 256 + 256) % 32];
    return out.slice(0, 5) + "-" + out.slice(5);
  }
  function qrDataUri(text, cell = 3) {
    const q = (0, import_qrcode_generator.default)(0, "M");
    q.addData(text);
    q.make();
    return q.createDataURL(cell, 2);
  }
  var INSTRUCTIONS = [
    "Making the attendance in all the sessions is mandatory and having 75% of attendance is mandatory to write EST examinations.",
    "You are permitted only for the registered courses.",
    "Every student should be aware of all the academic guidelines and have a quick note of periodic changes being made in it.",
    "It is mandatory to get minimum marks (in between 40 to 50) to get pass grade in any of the examinations. For complete information, you may refer the grading procedure as per the academic regulations applicable.",
    "Students are responsible to inform their parents, about attendance requirement (75% of Attendance) to appear for EST exams."
  ];
  var HARD_COPY_NOTE = "The hard copy of the SEMESTER registration form should be submitted to Office of Head of the Department.";
  var DECLARATION = "I have read the above mentioned guidelines and declare that I obey the institute guidelines, failing which I am liable to any action to be taken on me.";
  var LETTERHEAD = {
    university: "Rajiv Gandhi University of Knowledge Technologies",
    act: "(A.P. Government Act 18 of 2008)",
    campus: "RGUKT Ongole, RGUKT-A.P.",
    address: "Santhanuthalapadu (V&M), Prakasam District, Andhra Pradesh - 523225",
    web: "www.rguktong.ac.in"
  };

  // src/shared/pdf.ts
  var esc = (s) => String(s != null ? s : "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  function fmtDateTime(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    const ist = new Date(d.getTime() + 330 * 6e4);
    const p = (n) => String(n).padStart(2, "0");
    const mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][ist.getUTCMonth()];
    let h = ist.getUTCHours();
    const ap = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${p(ist.getUTCDate())} ${mon} ${ist.getUTCFullYear()}, ${p(h)}:${p(ist.getUTCMinutes())} ${ap} IST`;
  }
  var fmtCredits = (n) => Number.isInteger(n) ? String(n) : n.toFixed(1);
  function registrationHtml(r, opts) {
    const dept = deptByCode(r.dept);
    const year = YEAR_LABEL[r.year] || r.year;
    const rows = r.subjects.map((s, i) => {
      const sy = String(s.year || r.year || "");
      return `<tr><td class="c">${i + 1}</td><td class="c">${esc(sy)}</td><td class="c mono">${esc(s.code)}</td><td>${esc(s.name)}</td><td class="c">${fmtCredits(Number(s.credits))}</td></tr>`;
    }).join("");
    const ins = INSTRUCTIONS.map((t, i) => `<p class="ins">${i + 1}. ${esc(t)}</p>`).join("");
    return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(r.regId)} - Semester Registration</title>
<style>
  @page { size: A4; margin: 14mm 14mm 12mm 14mm; }
  body { font-family: 'Times New Roman', Times, Georgia, serif; color: #1b1b1b; font-size: 11.5pt; margin: 0; }
  table { border-collapse: collapse; }
  .head td { vertical-align: middle; }
  .uni { font-size: 15.5pt; font-weight: bold; letter-spacing: .2px; margin: 0 0 4px 0; }
  .sub { font-size: 11pt; margin: 2px 0; }
  .rule { border-top: 2px solid #7a1f1f; border-bottom: 1px solid #7a1f1f; height: 2px; margin: 8px 0 10px 0; }
  .title { text-align: center; font-weight: bold; font-size: 14pt; margin: 6px 0 12px 0; letter-spacing: .3px; }
  .meta td { padding: 3px 2px; font-size: 11pt; }
  .meta b { letter-spacing: .3px; }
  .subs { width: 100%; margin-top: 10px; border: 1px solid #8a8a8a; }
  .subs th, .subs td { border: 1px solid #b9b9b9; padding: 5px 6px; font-size: 10.5pt; }
  .subs th { background: #f1ece2; font-weight: bold; }
  .subs .cap { text-align: center; font-weight: bold; font-size: 12pt; padding: 7px; background: #faf7f1; }
  .subs .tot td { font-weight: bold; background: #f6f1e7; }
  .c { text-align: center; }
  .mono { font-family: 'Courier New', Courier, monospace; font-size: 10pt; }
  h4 { margin: 14px 0 4px 0; font-size: 11.5pt; }
  .ins { margin: 3px 0; font-size: 10pt; line-height: 1.35; }
  .note { margin: 6px 0; font-size: 10pt; }
  .decl { font-size: 10pt; line-height: 1.35; margin: 3px 0; }
  .foot td { vertical-align: top; }
  .stamp { border: 3px double #1d5b52; color: #1d5b52; padding: 6px 12px; text-align: center; width: 230px; }
  .stamp .big { font-size: 13pt; font-weight: bold; letter-spacing: 1.5px; }
  .stamp .sm { font-size: 8.5pt; margin-top: 2px; }
  .sig { font-size: 9.5pt; color: #333; padding-top: 26px; }
  .tiny { font-size: 8pt; color: #555; }
  @media screen { body { padding: 18px 22px; max-width: 820px; margin: 0 auto; } }
  .preview { color: #b4532a; font-size: 9pt; text-align: center; border: 1px dashed #b4532a; padding: 3px; margin-bottom: 6px; }
</style></head><body>
${opts.preview ? '<div class="preview">PREVIEW / DEMO COPY - generated from sample data, not an official registration.</div>' : ""}
<table class="head" width="100%"><tr>
  <td width="96" style="text-align:left"><img src="${esc(opts.logoDataUri)}" width="90" alt="RGUKT"></td>
  <td style="text-align:center">
    <div class="uni">${esc(LETTERHEAD.university)}</div>
    <div class="sub">${esc(LETTERHEAD.act)}</div>
    <div class="sub">${esc(LETTERHEAD.campus)}</div>
    <div class="sub">${esc(LETTERHEAD.address)}</div>
  </td>
  <td width="40"></td>
</tr></table>
<div class="rule"></div>
<div class="title">STUDENT REGISTRATION FORM FOR ${ACADEMIC.semesterLabel}, AY ${ACADEMIC.ayShort}</div>
<table class="meta" width="100%">
  <tr><td width="50%"><b>ID:</b> ${esc(r.studentId)}</td><td><b>NAME:</b> ${esc(r.name)}</td></tr>
  <tr><td><b>BRANCH:</b> ${esc(dept ? dept.short : r.dept)}</td><td><b>YEAR:</b> ${esc(year)}</td></tr>
  <tr><td><b>MOBILE:</b> ${esc(r.mobile)}</td><td><b>EMAIL:</b> ${esc(r.email)}</td></tr>
  <tr><td><b>REG. NO:</b> <span class="mono">${esc(r.regId)}</span></td><td><b>REGISTERED ON:</b> ${esc(fmtDateTime(r.createdAt))}</td></tr>
</table>
<table class="subs">
  <tr><td class="cap" colspan="5">SUBJECTS REGISTERED FOR THE ${ACADEMIC.semesterLabel}, ${ACADEMIC.ayShort}</td></tr>
  <tr><th width="8%">SNO</th><th width="10%">YEAR</th><th width="18%">SUBCODE</th><th>SUBNAME</th><th width="12%">CREDITS</th></tr>
  ${rows}
  <tr class="tot"><td colspan="4" style="text-align:right">TOTAL CREDITS REGISTERED</td><td class="c">${fmtCredits(Number(r.totalCredits))}</td></tr>
</table>
<h4>General Instruction for Students:</h4>
${ins}
<p class="note">Note:- ${esc(HARD_COPY_NOTE)}</p>
<h4>Declaration:</h4>
<p class="decl">${esc(DECLARATION)}</p>
<p class="decl">&#9745; Accepted online by the student at the time of registration (${esc(fmtDateTime(r.createdAt))}).</p>
<table class="foot" width="100%" style="margin-top:14px"><tr>
  <td width="96"><img src="${esc(opts.qrDataUri)}" width="88" height="88" alt="QR"></td>
  <td style="padding-left:8px">
    <div class="tiny"><b>Verification code:</b> <span class="mono">${esc(r.verifyCode)}</span></div>
    ${opts.verifyUrl ? `<div class="tiny">Scan the QR or open the link below to verify this registration:</div>
    <div class="tiny mono">${esc(opts.verifyUrl)}</div>` : '<div class="tiny">Verify this registration on the semester registration portal (Verify a form) with the number and code above.</div>'}
    <div class="sig">Signature of the Student: ____________________</div>
  </td>
  <td width="250" style="text-align:right">
    <table align="right"><tr><td class="stamp">
      <div class="big">VERIFIED BY</div>
      <div class="big">DEAN OFFICE</div>
      <div class="sm">Dean of Academics &middot; RGUKT Ongole</div>
      <div class="sm">${esc(ACADEMIC.semesterLabel)} &middot; AY ${esc(ACADEMIC.ayShort)}</div>
      <div class="sm">Ref: ${esc(r.regId)}</div>
    </td></tr></table>
  </td>
</tr></table>
<p class="tiny" style="margin-top:10px;text-align:center">This is a system-generated registration form of RGUKT Ongole (${esc(LETTERHEAD.web)}). Any alteration renders it invalid.</p>
</body></html>`;
  }

  // src/shared/logo.ts
  var LOGO_DATA_URI = "data:image/png;base64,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";

  // src/data/curriculum.json
  var curriculum_default = {
    E2: {
      CSE: [
        {
          code: "23BM2202",
          name: "Introduction to Operation Research",
          credits: 3,
          type: "theory",
          offeredBy: "MANAGEMENT",
          id: "E2-CSE-01"
        },
        {
          code: "23CS2201",
          name: "Computer Organization & Architecture",
          credits: 3,
          type: "theory",
          offeredBy: "CSE",
          id: "E2-CSE-02"
        },
        {
          code: "23CS2202",
          name: "Data Science with Python",
          credits: 3,
          type: "theory",
          offeredBy: "CSE",
          id: "E2-CSE-03"
        },
        {
          code: "23CS2203",
          name: "Web Technologies",
          credits: 3,
          type: "theory",
          offeredBy: "CSE",
          id: "E2-CSE-04"
        },
        {
          code: "23CS2204",
          name: "Compiler Design",
          credits: 3,
          type: "theory",
          offeredBy: "CSE",
          id: "E2-CSE-05"
        },
        {
          code: "23CS2281",
          name: "Computer Organization & Architecture Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "CSE",
          id: "E2-CSE-06"
        },
        {
          code: "23CS2282",
          name: "Data Science with Python Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "CSE",
          id: "E2-CSE-07"
        },
        {
          code: "23CS2283",
          name: "Web Technologies Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "CSE",
          id: "E2-CSE-08"
        }
      ],
      AIML: [
        {
          code: "25AI2201",
          name: "Web Technologies",
          credits: 3,
          type: "theory",
          offeredBy: "CSE",
          id: "E2-AIML-01"
        },
        {
          code: "25AI2202",
          name: "Operating Systems",
          credits: 3,
          type: "theory",
          offeredBy: "CSE",
          id: "E2-AIML-02"
        },
        {
          code: "25AI2203",
          name: "Machine Learning",
          credits: 4,
          type: "theory",
          offeredBy: "CSE",
          id: "E2-AIML-03"
        },
        {
          code: "25AI2204",
          name: "Computer Networks",
          credits: 3,
          type: "theory",
          offeredBy: "CSE",
          id: "E2-AIML-04"
        },
        {
          code: "25AI2205",
          name: "Artificial Intelligence",
          credits: 4,
          type: "theory",
          offeredBy: "CSE",
          id: "E2-AIML-05"
        },
        {
          code: "25AI2281",
          name: "Operating Systems Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "CSE",
          id: "E2-AIML-06"
        },
        {
          code: "25AI2282",
          name: "Machine Learning Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "CSE",
          id: "E2-AIML-07"
        },
        {
          code: "25AI2283",
          name: "Web Technologies Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "CSE",
          id: "E2-AIML-08"
        },
        {
          code: "25MA2203",
          name: "Skill Development Course-II",
          credits: 1,
          type: "theory",
          offeredBy: "MATHS",
          id: "E2-AIML-09"
        }
      ],
      ECE: [
        {
          code: "23EC2201",
          name: "Communication Systems-1",
          credits: 4,
          type: "theory",
          offeredBy: "ECE",
          id: "E2-ECE-01"
        },
        {
          code: "23EC2202",
          name: "Digital System Design",
          credits: 3,
          type: "theory",
          offeredBy: "ECE",
          id: "E2-ECE-02"
        },
        {
          code: "23EC2203",
          name: "Linear Integrated Circuits",
          credits: 4,
          type: "theory",
          offeredBy: "ECE",
          id: "E2-ECE-03"
        },
        {
          code: "23EC2204",
          name: "Electromagnetic Waves and Guided Media",
          credits: 4,
          type: "theory",
          offeredBy: "ECE",
          id: "E2-ECE-04"
        },
        {
          code: "23EC2285",
          name: "Robotics Laboratory",
          credits: 2.5,
          type: "lab",
          offeredBy: "ECE",
          id: "E2-ECE-05"
        },
        {
          code: "23EC2281",
          name: "Communication Systems-1 Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "ECE",
          id: "E2-ECE-06"
        },
        {
          code: "23EC2282",
          name: "Digital System Design Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "ECE",
          id: "E2-ECE-07"
        },
        {
          code: "23EC2283",
          name: "Linear Integrated Circuits Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "ECE",
          id: "E2-ECE-08"
        },
        {
          code: "23EC2205",
          name: "Foundations to Artificial Intelligence",
          credits: 1,
          type: "theory",
          offeredBy: "CSE",
          id: "E2-ECE-09"
        }
      ],
      EEE: [
        {
          code: "23EE2201",
          name: "Power Systems-I",
          credits: 4,
          type: "theory",
          offeredBy: "EEE",
          id: "E2-EEE-01"
        },
        {
          code: "23EE2202",
          name: "Control Systems",
          credits: 4,
          type: "theory",
          offeredBy: "EEE",
          id: "E2-EEE-02"
        },
        {
          code: "23EE2203",
          name: "Power Electronics",
          credits: 4,
          type: "theory",
          offeredBy: "EEE",
          id: "E2-EEE-03"
        },
        {
          code: "23EE2204",
          name: "Machine Learning",
          credits: 3,
          type: "theory",
          offeredBy: "EEE",
          id: "E2-EEE-04"
        },
        {
          code: "23EC2203",
          name: "Linear Integrated Circuits",
          credits: 4,
          type: "theory",
          offeredBy: "ECE",
          id: "E2-EEE-05"
        },
        {
          code: "23EE2281",
          name: "Robotics Laboratory",
          credits: 1,
          type: "lab",
          offeredBy: "EEE",
          id: "E2-EEE-06"
        },
        {
          code: "23EE2282",
          name: "Control Systems Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "EEE",
          id: "E2-EEE-07"
        },
        {
          code: "23EE2283",
          name: "Power Electronics Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "EEE",
          id: "E2-EEE-08"
        },
        {
          code: "23EC2283",
          name: "Linear Integrated Circuits Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "ECE",
          id: "E2-EEE-09"
        }
      ],
      CIVIL: [
        {
          code: "23CE2201",
          name: "Hydraulics Engineering",
          credits: 3,
          type: "theory",
          offeredBy: "Civil",
          id: "E2-CIVIL-01"
        },
        {
          code: "23CE2202",
          name: "Environmental Engineering -I",
          credits: 3,
          type: "theory",
          offeredBy: "Civil",
          id: "E2-CIVIL-02"
        },
        {
          code: "23CE2203",
          name: "GeoTechnical Engineering - I",
          credits: 4,
          type: "theory",
          offeredBy: "Civil",
          id: "E2-CIVIL-03"
        },
        {
          code: "23CE2204",
          name: "Structural Analysis",
          credits: 4,
          type: "theory",
          offeredBy: "Civil",
          id: "E2-CIVIL-04"
        },
        {
          code: "23CE2205",
          name: "Water Resource Engineering",
          credits: 3,
          type: "theory",
          offeredBy: "Civil",
          id: "E2-CIVIL-05"
        },
        {
          code: "23MA2201",
          name: "Introduction to Probability and Statistics",
          credits: 3,
          type: "theory",
          offeredBy: "Mathematics",
          id: "E2-CIVIL-06"
        },
        {
          code: "23CE2281",
          name: "Hydraulics Engineering - Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "Civil",
          id: "E2-CIVIL-07"
        },
        {
          code: "23CE2282",
          name: "GeoTechnical Engineering - Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "Civil",
          id: "E2-CIVIL-08"
        }
      ],
      MECH: [
        {
          code: "23MA2201",
          name: "Probability and Statistics",
          credits: 3,
          type: "theory",
          offeredBy: "S&H - Maths",
          id: "E2-MECH-01"
        },
        {
          code: "23ME2201",
          name: "Design of Machine Elements",
          credits: 4,
          type: "theory",
          offeredBy: "Mechanical",
          id: "E2-MECH-02"
        },
        {
          code: "23ME2202",
          name: "Dynamics of Machinery",
          credits: 4,
          type: "theory",
          offeredBy: "Mechanical",
          id: "E2-MECH-03"
        },
        {
          code: "23ME2203",
          name: "Fluid Mechanics & Hydraulic Machinery",
          credits: 4,
          type: "theory",
          offeredBy: "Mechanical",
          id: "E2-MECH-04"
        },
        {
          code: "23ME2204",
          name: "Metal Cutting & Machine Tools",
          credits: 4,
          type: "theory",
          offeredBy: "Mechanical",
          id: "E2-MECH-05"
        },
        {
          code: "23HS2201",
          name: "Biology for Engineers",
          credits: 0,
          type: "theory",
          offeredBy: "Mechanical",
          id: "E2-MECH-06"
        },
        {
          code: "23ME2282",
          name: "Fluid Mechanics & Hydraulic Machinery Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "Mechanical",
          id: "E2-MECH-07"
        },
        {
          code: "23ME2281",
          name: "Metal Cutting & Machine Tools Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "Mechanical",
          id: "E2-MECH-08"
        }
      ]
    },
    E3: {
      CSE: [
        {
          code: "23CS3201",
          name: "Cryptography and Networks Security",
          credits: 4,
          type: "theory",
          offeredBy: "CSE",
          id: "E3-CSE-01"
        },
        {
          code: "23CS2202",
          name: "Machine Learning",
          credits: 3,
          type: "theory",
          offeredBy: "CSE",
          id: "E3-CSE-02"
        },
        {
          code: "23CS32XX",
          name: "Distributed Operating System(Elective)",
          credits: 3,
          type: "theory",
          elective: true,
          offeredBy: "CSE",
          id: "E3-CSE-03"
        },
        {
          code: "NPTEL",
          name: "Objected Oriented System Development Using UML ,Java and Patterns",
          credits: 3,
          type: "theory",
          nptel: true,
          offeredBy: "CSE",
          id: "E3-CSE-04"
        },
        {
          code: "NPTEL",
          name: "Foundation of Deep learning:Concepts and Applications",
          credits: 3,
          type: "theory",
          nptel: true,
          offeredBy: "CSE",
          id: "E3-CSE-05"
        },
        {
          code: "23EG3283",
          name: "English Language Communications Skills Lab-III",
          credits: 1.5,
          type: "lab",
          offeredBy: "ENGLISH",
          id: "E3-CSE-06"
        },
        {
          code: "23CS3235",
          name: "Mini Project",
          credits: 3,
          type: "project",
          offeredBy: "CSE",
          id: "E3-CSE-07"
        },
        {
          code: "23CS3203",
          name: "Career Development Course",
          credits: 0,
          type: "theory",
          offeredBy: "MATHS/CSE",
          id: "E3-CSE-08"
        }
      ],
      ECE: [
        {
          code: "23EC32XX",
          name: "AI (Open Elective 1)",
          credits: 3,
          type: "theory",
          elective: true,
          offeredBy: "ECE",
          id: "E3-ECE-01"
        },
        {
          code: "23EC32XX",
          name: "ES(Subject Elective 2)",
          credits: 3,
          type: "theory",
          elective: true,
          offeredBy: "ECE",
          id: "E3-ECE-02"
        },
        {
          code: "23XX32XX",
          name: "PR (Subject Elective 1)",
          credits: 3,
          type: "theory",
          elective: true,
          offeredBy: "ECE",
          id: "E3-ECE-03"
        },
        {
          code: "23XX32XX",
          name: "LPS(Open Elective 2) or NPTEL",
          credits: 3,
          type: "theory",
          nptel: true,
          elective: true,
          offeredBy: "ECE",
          id: "E3-ECE-04"
        },
        {
          code: "23EC3291",
          name: "Mini Project-II",
          credits: 1.5,
          type: "project",
          offeredBy: "ECE",
          id: "E3-ECE-05"
        },
        {
          code: "23HS3201",
          name: "Career Development Course",
          credits: 0,
          type: "theory",
          offeredBy: "S &H",
          id: "E3-ECE-06"
        },
        {
          code: "23EG3283",
          name: "English-Language Communication skills Lab-III",
          credits: 1.5,
          type: "lab",
          offeredBy: "S &H",
          id: "E3-ECE-07"
        },
        {
          code: "23HS3101",
          name: "Indian Constitution",
          credits: 0,
          type: "theory",
          offeredBy: "S &H",
          id: "E3-ECE-08"
        }
      ],
      EEE: [
        {
          code: "23EE3204",
          name: "Elective-1: Power System Operation & Control",
          credits: 3,
          type: "theory",
          elective: true,
          offeredBy: "EEE",
          id: "E3-EEE-01"
        },
        {
          code: "23EE3205",
          name: "Elective-2: Non Conventional Energy Sources",
          credits: 3,
          type: "theory",
          elective: true,
          offeredBy: "EEE",
          id: "E3-EEE-02"
        },
        {
          code: "NPTEL",
          name: "Open Elective-1:The Joy of Computing using Python",
          credits: 3,
          type: "theory",
          elective: true,
          offeredBy: "EEE",
          nptel: true,
          id: "E3-EEE-03"
        },
        {
          code: "NPTEL",
          name: "Open Elective: Smart Grid",
          credits: 3,
          type: "theory",
          elective: true,
          offeredBy: "EEE",
          nptel: true,
          id: "E3-EEE-04"
        },
        {
          code: "23EG3283",
          name: "English Language Communication skills lab-3",
          credits: 1.5,
          type: "lab",
          offeredBy: "S&H",
          id: "E3-EEE-05"
        },
        {
          code: "23EE3292",
          name: "Mini Project-II",
          credits: 1,
          type: "project",
          offeredBy: "EEE",
          id: "E3-EEE-06"
        },
        {
          code: "23HS3201",
          name: "Indian Constitution",
          credits: 0,
          type: "theory",
          offeredBy: "S&H",
          id: "E3-EEE-07"
        },
        {
          code: "23HS3203",
          name: "Career Development Course",
          credits: 0,
          type: "theory",
          offeredBy: "S&H",
          id: "E3-EEE-08"
        }
      ],
      CIVIL: [
        {
          code: "23CE3201",
          name: "Building Planning and Drawing",
          credits: 2.5,
          type: "theory",
          offeredBy: "Civil",
          id: "E3-CIVIL-01"
        },
        {
          code: "23CE3202",
          name: "Design of Steel Structures",
          credits: 4,
          type: "theory",
          offeredBy: "Civil",
          id: "E3-CIVIL-02"
        },
        {
          code: "23CE3203",
          name: "Transportation Engineering-I",
          credits: 3,
          type: "theory",
          offeredBy: "Civil",
          id: "E3-CIVIL-03"
        },
        {
          code: "23CE3204",
          name: "Estimating & Costing",
          credits: 3,
          type: "theory",
          offeredBy: "Civil",
          id: "E3-CIVIL-04"
        },
        {
          code: "23CEXXXX",
          name: "Professional Elective Course–I",
          credits: 3,
          type: "theory",
          nptel: true,
          elective: true,
          offeredBy: "Civil (NPTEL",
          id: "E3-CIVIL-05"
        },
        {
          code: "23EG3283",
          name: "English Language Communication Skills Lab - I",
          credits: 1.5,
          type: "lab",
          offeredBy: "English",
          id: "E3-CIVIL-06"
        },
        {
          code: "23CE3281",
          name: "Transportation Engineering - LAB",
          credits: 1.5,
          type: "lab",
          offeredBy: "Civil",
          id: "E3-CIVIL-07"
        },
        {
          code: "23BM3204",
          name: "Personality and Professional Development Skills",
          credits: 1.5,
          type: "theory",
          offeredBy: "Management",
          id: "E3-CIVIL-08"
        }
      ],
      MECH: [
        {
          code: "23ME3201",
          name: "Operations Research",
          credits: 4,
          type: "theory",
          offeredBy: "Mechanical",
          id: "E3-MECH-01"
        },
        {
          code: "23ME3202",
          name: "Finite Element Methods",
          credits: 4,
          type: "theory",
          offeredBy: "Mechanical",
          id: "E3-MECH-02"
        },
        {
          code: "23ME3203",
          name: "Computer Aided Drawing/ Computer Aided Manufacturing",
          credits: 3,
          type: "theory",
          offeredBy: "Mechanical",
          id: "E3-MECH-03"
        },
        {
          code: "23CS3224",
          name: "Artificial Intelligence and Machine Learning",
          credits: 3,
          type: "theory",
          offeredBy: "CSE",
          id: "E3-MECH-04"
        },
        {
          code: "23ME3281",
          name: "Computer Aided Drawing/ Computer Aided Manufacturing Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "Mechanical",
          id: "E3-MECH-05"
        },
        {
          code: "23ME3282",
          name: "Computer Aided Engineering Lab",
          credits: 1.5,
          type: "lab",
          offeredBy: "Mechanical",
          id: "E3-MECH-06"
        },
        {
          code: "23EG3283",
          name: "English Language Communication Skills Lab III",
          credits: 1.5,
          type: "lab",
          offeredBy: "S&H - English",
          id: "E3-MECH-07"
        },
        {
          code: "23ME3291",
          name: "Summer Internship",
          credits: 6,
          type: "project",
          offeredBy: "Mechanical",
          id: "E3-MECH-08"
        }
      ]
    },
    E4: {
      CSE: [
        {
          code: "NPTEL",
          name: "SOCIAL NETWORKS",
          credits: 3,
          type: "theory",
          nptel: true,
          offeredBy: "CSE(NPTEL)",
          id: "E4-CSE-01"
        },
        {
          code: "NPTEL",
          name: "HUMAN COMPUTER INTERACTION(IN ENGLISH)",
          credits: 3,
          type: "theory",
          nptel: true,
          offeredBy: "CSE(NPTEL)",
          id: "E4-CSE-02"
        },
        {
          code: "NPTEL/REGULAR",
          name: "FOUNDATION OF CYBER PHYSICAL SYSTEMS/SOFT SKILLS",
          credits: 3,
          type: "theory",
          nptel: true,
          offeredBy: "CSE(NPTEL)/ENGLISH",
          id: "E4-CSE-03"
        },
        {
          code: "23CS4238",
          name: "PROJECT-II",
          credits: 6,
          type: "project",
          offeredBy: "CSE",
          id: "E4-CSE-04"
        },
        {
          code: "23HS4299",
          name: "COMMUNITY SERVICE",
          credits: 2,
          type: "project",
          offeredBy: "CSE",
          id: "E4-CSE-05"
        }
      ],
      ECE: [
        {
          code: "23EC42XX",
          name: "Elective-5 (NPTEL)",
          credits: 3,
          type: "theory",
          nptel: true,
          elective: true,
          id: "E4-ECE-01"
        },
        {
          code: "23XX42XX",
          name: "Open Elective-4 (Soft Skills) + NPTEL",
          credits: 3,
          type: "theory",
          nptel: true,
          elective: true,
          offeredBy: "S&H",
          id: "E4-ECE-02"
        },
        {
          code: "23HS4299",
          name: "Community Service",
          credits: 2,
          type: "project",
          offeredBy: "ECE",
          id: "E4-ECE-03"
        },
        {
          code: "23EC4294",
          name: "Project-II and Dissertation",
          credits: 6,
          type: "project",
          offeredBy: "ECE",
          id: "E4-ECE-04"
        }
      ],
      EEE: [
        {
          code: "22EE4246",
          name: "Elective-5: Measurements and Instrumentation",
          credits: 3,
          type: "theory",
          elective: true,
          offeredBy: "EEE",
          nptel: true,
          id: "E4-EEE-01"
        },
        {
          code: "NPTEL",
          name: "Open Elective-4: Cloud Computing -NPTEL",
          credits: 3,
          type: "theory",
          nptel: true,
          elective: true,
          offeredBy: "EEE",
          id: "E4-EEE-02"
        },
        {
          code: "22HS4299",
          name: "Community Service",
          credits: 2,
          type: "project",
          offeredBy: "EEE",
          id: "E4-EEE-03"
        },
        {
          code: "22EE4290",
          name: "Project-II & Dissertation",
          credits: 6,
          type: "project",
          offeredBy: "EEE",
          id: "E4-EEE-04"
        }
      ],
      CIVIL: [
        {
          code: "23CE42XX",
          name: "Professional Elective Course -5 (Advanced Concrete Technology)",
          credits: 3,
          type: "theory",
          nptel: true,
          elective: true,
          offeredBy: "Civil (NPTEL)",
          id: "E4-CIVIL-01"
        },
        {
          code: "23CE42XX",
          name: "Open Elective Course - 3/MOOC-2 (Air Pollution and Control)",
          credits: 3,
          type: "theory",
          nptel: true,
          elective: true,
          offeredBy: "Civil (NPTEL)",
          id: "E4-CIVIL-02"
        },
        {
          code: "23XX42XX",
          name: "Open Elective Course-4 (Soft Skills and Communication)",
          credits: 3,
          type: "theory",
          elective: true,
          offeredBy: "English",
          id: "E4-CIVIL-03"
        },
        {
          code: "23CE4292",
          name: "Project - 2",
          credits: 5,
          type: "project",
          offeredBy: "Civil",
          id: "E4-CIVIL-04"
        },
        {
          code: "23HS4299",
          name: "Community Services",
          credits: 2,
          type: "project",
          id: "E4-CIVIL-05"
        }
      ],
      MECH: [
        {
          code: "23ME4201",
          name: "Non Destructive Testing",
          credits: 3,
          type: "theory",
          offeredBy: "Mechanical",
          id: "E4-MECH-01"
        },
        {
          code: "23HS4203",
          name: "Soft skills",
          credits: 3,
          type: "theory",
          offeredBy: "S&H - English",
          id: "E4-MECH-02"
        },
        {
          code: "23ME4281",
          name: "Community Service",
          credits: 2,
          type: "project",
          offeredBy: "Mechanical",
          id: "E4-MECH-03"
        },
        {
          code: "23ME4293",
          name: "Project",
          credits: 6,
          type: "project",
          offeredBy: "Mechanical",
          id: "E4-MECH-04"
        }
      ]
    }
  };

  // src/shared/gs-entry.ts
  var CURRICULUM = curriculum_default;
  return __toCommonJS(gs_entry_exports);
})();
// ===== END SHARED CORE =====

// =====================================================================================
//  SERVER  (runs as the script owner, ncs@rguktong.ac.in; every request is re-checked here)
// =====================================================================================
var APP = {
  ROOT: 'RGUKT Ongole Semester Registration',
  SPREADSHEET_TITLE: 'RGUKT Ongole Semester Registration - Data',
  REG_SHEET: 'Registrations',
  CUR_SHEET: 'Curriculum',
  SET_SHEET: 'Settings',
  AUDIT_SHEET: 'Audit',
  ROSTER_SHEET: 'Roster',
  REG_HEADERS: ['Registration ID', 'Timestamp', 'Email', 'Student ID', 'Name', 'Mobile', 'Year', 'Department', 'Semester',
    'Subject Codes', 'Total Credits', 'Status', 'Subject Names', 'Subjects JSON', 'Verify Code', 'PDF File ID',
    'Email Status', 'Updated At', 'Updated By'],
  CUR_HEADERS: ['Year', 'Department', 'Subject ID', 'Code', 'Name', 'Credits', 'Type', 'Offered By', 'NPTEL', 'Elective', 'Active'],
  AUDIT_HEADERS: ['Timestamp', 'Actor', 'Action', 'Registration ID', 'Details'],
  ROSTER_HEADERS: ['Student ID', 'Name', 'Year', 'Department'],
  RATE_PER_MIN: 40,
  REGISTER_PER_10MIN: 6,
  MAX_ZIP: 150,
  // Public defaults so the owner does not have to type Script Properties. A Script Property with the
  // same name always wins (set PUBLIC_URL to "none" to print only the verification code).
  DEFAULT_GOOGLE_CLIENT_ID: '406293612411-v4o1qi0gtgitjubq2hc9vtai9suhd96a.apps.googleusercontent.com',
  DEFAULT_PUBLIC_URL: 'https://dataong.in/',
  MAX_BODY: 2500000, // bytes; the roster upload is the largest legitimate request
  CONFIG_PER_MIN: 900, // unauthenticated, across all visitors (Apps Script cannot see client IPs)
};
// Script cache is shared by every deployment of this project. Version these keys so an older
// deployed Code.gs cannot serve a stale config (without features) to a newer one. Auth (tok:)
// and rate-limit (rl:) keys stay unversioned so sessions remain compatible.
var CACHE_CONFIG = 'config:v3';
var CACHE_CURRICULUM = 'curriculum:v3';
var ACTIONS = { me: 1, register: 1, myPdf: 1, resendMine: 1, adminData: 1, adminPdf: 1, adminZip: 1, adminUpdate: 1, adminDelete: 1,
  adminReopen: 1, adminResend: 1, adminSettings: 1, adminRoster: 1, adminAudit: 1 };
var GENERIC_UNAVAILABLE = 'The registration service is not available right now. Please try again later.';
var ACTIVE = 'Registered';

function props_() { return PropertiesService.getScriptProperties(); }
function prop_(k, d) { var v = props_().getProperty(k); return v === null || v === '' ? d : v; }
/** Public site address used in e-mails / QR codes. Comes ONLY from the PUBLIC_URL Script Property. */
function appUrl_() {
  var u = String(prop_('PUBLIC_URL', prop_('APP_URL', APP.DEFAULT_PUBLIC_URL)) || '').trim();
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?(\/[\w.~%\/-]*)?$/i.test(u)) return '';
  return /\/$/.test(u) ? u : u + '/';
}
/** Never let user-supplied text become a spreadsheet formula. */
function cell_(v) { return Core.cellSafe(v); }

// ---------------------------------- HTTP ------------------------------------------
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'verify') return json_(safe_(function () { return verify_(p); }));
  // Not cached: used to tell a new deployment from an old one even when 'config' cache is stale.
  return json_({ ok: true, service: 'rgukt-ongole-semester-registration', term: Core.ACADEMIC.termKey, time: new Date().toISOString(), features: { crossYearSubjects: true } });
}

function doPost(e) {
  return json_(safe_(function () {
    var raw = (e && e.postData && e.postData.contents) || '{}';
    if (raw.length > APP.MAX_BODY) throw fail_('BAD_REQUEST', 'Request too large.');
    var body = {};
    try { body = JSON.parse(raw); } catch (x) { throw fail_('BAD_REQUEST', 'Malformed request.'); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw fail_('BAD_REQUEST', 'Malformed request.');
    var a = String(body.action || '').slice(0, 32);
    if (a === 'config') { rateLimit_('public', 'config', APP.CONFIG_PER_MIN, 60); return config_(); }
    if (a === 'verify') return verify_(body);
    if (!ACTIONS[a]) throw fail_('BAD_REQUEST', 'Unknown action.');
    var user = verifyIdToken_(body.idToken);
    rateLimit_(user.email, 'any', APP.RATE_PER_MIN, 60);
    var role = Core.roleFor(user.email);
    if (role.role === 'rejected') throw fail_('FORBIDDEN', role.reason);
    switch (a) {
      case 'me': return me_(user, role);
      case 'register': need_(role, 'student'); return register_(user, body);
      case 'myPdf': need_(role, 'student'); return myPdf_(user);
      case 'resendMine': need_(role, 'student'); return resendMine_(user);
      case 'adminData': needAdmin_(role); return adminData_(role);
      case 'adminPdf': needAdmin_(role); return adminPdf_(role, body);
      case 'adminZip': needAdmin_(role); return adminZip_(role, body);
      case 'adminUpdate': need_(role, 'super'); return adminUpdate_(role, body);
      case 'adminDelete': need_(role, 'super'); return adminDelete_(role, body);
      case 'adminReopen': need_(role, 'super'); return adminReopen_(role, body);
      case 'adminResend': need_(role, 'super'); return adminResend_(role, body);
      case 'adminSettings': need_(role, 'super'); return adminSettings_(role, body);
      case 'adminRoster': need_(role, 'super'); return adminRoster_(role, body);
      case 'adminAudit': need_(role, 'super'); return adminAudit_();
    }
    throw fail_('BAD_REQUEST', 'Unknown action.');
  }));
}

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function fail_(code, msg) { var e = new Error(msg); e.code = code; return e; }
function safe_(fn) {
  try { var data = fn(); return { ok: true, data: data }; }
  catch (e) {
    // Only messages we wrote ourselves (with a code) reach the browser; everything else is logged and hidden.
    if (!e || !e.code) { console.error(e && e.stack || e); return { ok: false, code: 'SERVER', fields: null, error: 'Something went wrong on the server. Please try again in a minute.' }; }
    if (e.code === 'CONFIG') { console.error('CONFIG: ' + e.message); return { ok: false, code: 'UNAVAILABLE', fields: null, error: GENERIC_UNAVAILABLE }; }
    return { ok: false, code: e.code, fields: e.fields || null, error: e.message };
  }
}
function need_(role, r) { if (role.role !== r) throw fail_('FORBIDDEN', 'You do not have access to this action.'); }
function needAdmin_(role) { if (role.role !== 'super' && role.role !== 'hod') throw fail_('FORBIDDEN', 'Dashboard access is limited to the Dean office and HoDs.'); }

// ---------------------------------- Auth -------------------------------------------
function verifyIdToken_(tok) {
  if (!tok || typeof tok !== 'string' || tok.length > 4096) throw fail_('AUTH', 'Please sign in with Google again.');
  var cid = prop_('GOOGLE_CLIENT_ID', APP.DEFAULT_GOOGLE_CLIENT_ID);
  if (!cid) throw fail_('CONFIG', 'GOOGLE_CLIENT_ID Script Property missing.');
  var cache = CacheService.getScriptCache();
  var key = 'tok:' + hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, tok));
  var hit = cache.get(key);
  if (hit) return JSON.parse(hit);
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(tok), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw fail_('AUTH', 'Your sign-in has expired. Please sign in again.');
  var p = {};
  try { p = JSON.parse(res.getContentText()); } catch (x) { throw fail_('AUTH', 'Please sign in with Google again.'); }
  var now = Math.floor(Date.now() / 1000);
  var again = 'Your sign-in could not be verified. Please sign in again.';
  if (p.aud !== cid) throw fail_('AUTH', again);
  if (p.iss !== 'accounts.google.com' && p.iss !== 'https://accounts.google.com') throw fail_('AUTH', again);
  if (!(Number(p.exp) > now) || Number(p.iat) > now + 300) throw fail_('AUTH', 'Your sign-in has expired. Please sign in again.');
  var email = String(p.email || '').trim().toLowerCase();
  if (!email || email.length > 254 || String(p.email_verified) !== 'true') throw fail_('AUTH', again);
  var hd = String(p.hd || '').toLowerCase();
  var college = hd === Core.DOMAIN && /@rguktong\.ac\.in$/.test(email);
  if (!college) throw fail_('FORBIDDEN', 'Please sign in with your @' + Core.DOMAIN + ' account.');
  var user = { email: email, name: String(p.name || '').slice(0, 120), picture: /^https:\/\/[a-z0-9.-]*googleusercontent\.com\//.test(String(p.picture || '')) ? String(p.picture) : '' };
  cache.put(key, JSON.stringify(user), Math.max(30, Math.min(1800, Number(p.exp) - now - 30)));
  return user;
}
function hex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function rateLimit_(who, bucket, max, windowSec) {
  var c = CacheService.getScriptCache();
  var k = 'rl:' + bucket + ':' + who + ':' + Math.floor(Date.now() / 1000 / windowSec);
  var n = Number(c.get(k) || 0) + 1;
  c.put(k, String(n), windowSec + 5);
  if (n > max) throw fail_('RATE', 'Too many requests. Please wait a minute and try again.');
}

// ---------------------------------- Storage ----------------------------------------
function ss_() {
  var id = prop_('SPREADSHEET_ID', '');
  if (!id) throw fail_('CONFIG', 'SPREADSHEET_ID missing - run setup().');
  return SpreadsheetApp.openById(id);
}
function sheet_(name) { var s = ss_().getSheetByName(name); if (!s) throw fail_('CONFIG', 'Missing sheet "' + name + '". Run setup() again.'); return s; }
function rowsOf_(name) {
  var sh = sheet_(name), last = sh.getLastRow();
  if (last < 2) return [];
  var vals = sh.getRange(2, 1, last - 1, sh.getLastColumn()).getValues();
  return vals.map(function (r, i) { r._row = i + 2; return r; });
}
function regFromRow_(r) {
  var subjects = [];
  try { subjects = JSON.parse(r[13] || '[]'); } catch (e) { subjects = []; }
  return {
    regId: String(r[0]), createdAt: toIso_(r[1]), email: String(r[2]), studentId: String(r[3]), name: String(r[4]),
    mobile: String(r[5]), year: String(r[6]), dept: String(r[7]), termKey: String(r[8]), subjects: subjects,
    totalCredits: Number(r[10]), status: String(r[11]), verifyCode: String(r[14]), pdfFileId: String(r[15] || ''),
    emailStatus: String(r[16] || ''), updatedAt: toIso_(r[17]), updatedBy: String(r[18] || ''), _row: r._row,
  };
}
function rowFromReg_(g) {
  return [g.regId, new Date(g.createdAt), g.email, g.studentId, g.name, "'" + g.mobile, g.year, g.dept, g.termKey,
    g.subjects.map(function (s) { return s.code; }).join(', '), g.totalCredits, g.status,
    g.subjects.map(function (s) { return s.name; }).join('; '), JSON.stringify(g.subjects), g.verifyCode, g.pdfFileId || '',
    g.emailStatus || '', g.updatedAt ? new Date(g.updatedAt) : '', g.updatedBy || ''].map(cell_);
}
function toIso_(v) { if (!v) return ''; var d = v instanceof Date ? v : new Date(v); return isNaN(d.getTime()) ? '' : d.toISOString(); }
function allRegs_() { return rowsOf_(APP.REG_SHEET).map(regFromRow_).filter(function (g) { return g.regId; }); }
function writeReg_(g) { sheet_(APP.REG_SHEET).getRange(g._row, 1, 1, APP.REG_HEADERS.length).setValues([rowFromReg_(g)]); }
function findReg_(regId) {
  var g = allRegs_().filter(function (x) { return x.regId === String(regId || ''); })[0];
  if (!g) throw fail_('NOT_FOUND', 'Registration not found.');
  return g;
}
function activeRegFor_(email) {
  return allRegs_().filter(function (g) { return g.email === email && g.termKey === Core.ACADEMIC.termKey && g.status === ACTIVE; })[0] || null;
}
function latestReopenedRegFor_(email) {
  var list = allRegs_().filter(function (g) { return g.email === email && g.termKey === Core.ACADEMIC.termKey && g.status === 'Re-opened'; });
  list.sort(function (a, b) {
    var ta = Date.parse(a.updatedAt || a.createdAt || '') || 0;
    var tb = Date.parse(b.updatedAt || b.createdAt || '') || 0;
    return tb - ta;
  });
  return list[0] || null;
}
function audit_(actor, action, regId, details) {
  var d = typeof details === 'string' ? details : JSON.stringify(details);
  sheet_(APP.AUDIT_SHEET).appendRow([new Date(), actor, action, regId || '', String(d || '').slice(0, 45000)].map(cell_));
}

function roster_() {
  return rowsOf_(APP.ROSTER_SHEET).map(function (r) {
    return { studentId: String(r[0]).trim().toUpperCase(), name: String(r[1] || ''), year: String(r[2] || '').toUpperCase(), dept: String(r[3] || '').toUpperCase() };
  }).filter(function (r) { return r.studentId; });
}
/** Student identity, with a Roster Year override when one is set (detained students). */
function identity_(email) {
  var cur = curriculum_();
  return Core.applyRosterOverride(Core.parseStudentEmail(email, cur), roster_(), cur);
}

function curriculum_() {
  var c = CacheService.getScriptCache(), hit = c.get(CACHE_CURRICULUM);
  if (hit) return JSON.parse(hit);
  var out = {};
  rowsOf_(APP.CUR_SHEET).forEach(function (r) {
    if (!r[0] || !r[1] || String(r[10]).toUpperCase() === 'FALSE') return;
    var y = String(r[0]).trim(), d = String(r[1]).trim().toUpperCase();
    var s = { id: String(r[2]).trim(), code: String(r[3]).trim(), name: String(r[4]).trim(), credits: Number(r[5]) || 0, type: String(r[6] || 'theory').trim() };
    if (r[7]) s.offeredBy = String(r[7]);
    if (String(r[8]).toUpperCase() === 'TRUE') s.nptel = true;
    if (String(r[9]).toUpperCase() === 'TRUE') s.elective = true;
    ((out[y] = out[y] || {})[d] = out[y][d] || []).push(s);
  });
  if (!Object.keys(out).length) out = Core.CURRICULUM;
  c.put(CACHE_CURRICULUM, JSON.stringify(out), 300);
  return out;
}

function settings_() {
  var s = { open: true, opensAt: '', closesAt: '', announcement: '', tone: 'info' };
  rowsOf_(APP.SET_SHEET).forEach(function (r) {
    var k = String(r[0]), v = r[1];
    if (k === 'registrationOpen') s.open = String(v).toUpperCase() !== 'FALSE';
    if (k === 'opensAt') s.opensAt = toIso_(v);
    if (k === 'closesAt') s.closesAt = toIso_(v);
    if (k === 'announcement') s.announcement = String(v || '');
    if (k === 'announcementTone') s.tone = String(v || 'info');
  });
  var now = Date.now();
  s.isOpenNow = s.open && (!s.opensAt || now >= new Date(s.opensAt).getTime()) && (!s.closesAt || now <= new Date(s.closesAt).getTime());
  return s;
}

// ---------------------------------- Public -----------------------------------------
function config_() {
  var c = CacheService.getScriptCache(), hit = c.get(CACHE_CONFIG);
  if (hit) return JSON.parse(hit);
  var out = { term: Core.ACADEMIC, settings: settings_(), curriculum: curriculum_(), features: { crossYearSubjects: true } };
  try { c.put(CACHE_CONFIG, JSON.stringify(out), 60); } catch (e) { }
  return out;
}
function clearConfigCache_() {
  var c = CacheService.getScriptCache();
  c.remove(CACHE_CONFIG); c.remove(CACHE_CURRICULUM);
  c.remove('config'); c.remove('curriculum'); // legacy keys written by older deployments
}

function verify_(p) {
  var id = String(p.regId || p.id || '').slice(0, 64), code = String(p.code || p.c || '').toUpperCase().slice(0, 16);
  rateLimit_('public', 'verify', 120, 60);
  if (!/^ONG-[A-Z0-9-]{6,58}$/.test(id) || !/^[2-9A-Z]{5}-[2-9A-Z]{5}$/.test(code)) return { valid: false };
  var g = allRegs_().filter(function (x) { return x.regId === id; })[0];
  if (!g || !code || g.verifyCode !== code) return { valid: false };
  return { valid: g.status === ACTIVE, status: g.status, regId: g.regId, studentId: g.studentId, name: g.name, year: g.year,
    dept: g.dept, totalCredits: g.totalCredits, subjects: g.subjects.map(function (s) { return s.code; }), createdAt: g.createdAt, updatedAt: g.updatedAt };
}

// ---------------------------------- Student ----------------------------------------
/**
 * Registration numbers never repeat, even after a delete: a per-(term, dept, year) counter in Script
 * Properties is combined with the highest number already in the sheet. Must be called inside the lock.
 */
function nextRegId_(regs, dept, year) {
  var same = regs.filter(function (x) { return x.termKey === Core.ACADEMIC.termKey && x.dept === dept && x.year === year; });
  var key = 'SEQ:' + Core.ACADEMIC.termKey + ':' + dept + ':' + year, p = props_();
  var n = Number(p.getProperty(key) || 0);
  same.forEach(function (x) { n = Math.max(n, Core.regSeq(x.regId)); });
  n += 1;
  p.setProperty(key, String(n));
  return Core.formatRegId(dept, year, n);
}
function me_(user, role) {
  var out = { email: user.email, name: user.name, picture: user.picture, role: role.role, depts: role.depts, settings: settings_() };
  if (role.role === 'student') {
    out.identity = identity_(user.email);
    out.registration = publicReg_(activeRegFor_(user.email));
    if (!out.registration) out.priorRegistration = publicReg_(latestReopenedRegFor_(user.email));
  }
  return out;
}
function publicReg_(g) { if (!g) return null; var o = JSON.parse(JSON.stringify(g)); delete o._row; delete o.pdfFileId; return o; }

function register_(user, body) {
  rateLimit_(user.email, 'register', APP.REGISTER_PER_10MIN, 600);
  var st = settings_();
  if (!st.isOpenNow) throw fail_('CLOSED', 'Registration is closed right now. Please contact the Dean office.');
  var cur = curriculum_();
  var who = identity_(user.email);
  var input = body.registration && typeof body.registration === 'object' ? body.registration : {};
  var v = Core.validateRegistration({ dept: input.dept, name: input.name, mobile: input.mobile, subjectIds: input.subjectIds, declaration: input.declaration === true }, who, cur, { anyYearOfDept: true });
  if (!v.ok) { var e = fail_('INVALID', 'Please correct the highlighted fields.'); e.fields = v.errors; throw e; }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) throw fail_('BUSY', 'Many students are registering right now. Please press Submit again.');
  var g;
  try {
    var regs = allRegs_();
    var dup = regs.filter(function (x) { return x.email === user.email && x.termKey === Core.ACADEMIC.termKey && x.status === ACTIVE; })[0];
    if (dup) throw fail_('DUPLICATE', 'You have already registered for ' + Core.ACADEMIC.semesterLabel + ' (' + dup.regId + ').');
    g = {
      regId: nextRegId_(regs, v.value.dept, who.yearCode), createdAt: new Date().toISOString(), email: user.email,
      studentId: who.id, name: v.value.name, mobile: v.value.mobile, year: who.yearCode, dept: v.value.dept,
      termKey: Core.ACADEMIC.termKey, subjects: v.value.subjects.map(function (s) { return { code: s.code, name: s.name, credits: s.credits, year: s.year }; }),
      totalCredits: v.value.totalCredits, status: ACTIVE, emailStatus: 'Pending',
    };
    g.verifyCode = sign_(g);
    var sh = sheet_(APP.REG_SHEET);
    sh.appendRow(rowFromReg_(g));
    g._row = sh.getLastRow();
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  var pdf = null;
  try { pdf = storePdf_(g); } catch (e) { console.error('PDF failed', e); g.emailStatus = 'PDF failed - retrying'; writeReg_(g); }
  if (pdf) deliver_(g, pdf);
  return { registration: publicReg_(g), pdfBase64: pdf ? Utilities.base64Encode(pdf.getBytes()) : null };
}

function myPdf_(user) {
  var g = activeRegFor_(user.email);
  if (!g) throw fail_('NOT_FOUND', 'No registration found for this semester.');
  return { fileName: g.regId + '.pdf', pdfBase64: Utilities.base64Encode(pdfOf_(g).getBytes()) };
}
function resendMine_(user) {
  rateLimit_(user.email, 'resend', 3, 3600);
  var g = activeRegFor_(user.email);
  if (!g) throw fail_('NOT_FOUND', 'No registration found for this semester.');
  deliver_(g, pdfOf_(g));
  return { emailStatus: g.emailStatus };
}

// ---------------------------------- PDF + mail -------------------------------------
function sign_(g) {
  var secret = prop_('VERIFY_SECRET', '');
  if (!secret) throw fail_('CONFIG', 'VERIFY_SECRET missing. Run setup().');
  var payload = Core.verifyPayload({ regId: g.regId, email: g.email, totalCredits: g.totalCredits, subjectCodes: g.subjects.map(function (s) { return s.code; }).join(',') });
  return Core.codeFromBytes(Utilities.computeHmacSha256Signature(payload, secret));
}
function verifyUrl_(g) { var base = appUrl_(); return base ? base + '#/verify/' + encodeURIComponent(g.regId) + '?c=' + g.verifyCode : ''; }
function buildPdf_(g) {
  var url = verifyUrl_(g);
  var html = Core.registrationHtml(g, { logoDataUri: Core.LOGO_DATA_URI, qrDataUri: Core.qrDataUri(url || (g.regId + ' ' + g.verifyCode), 3), verifyUrl: url });
  return HtmlService.createHtmlOutput(html).getAs(MimeType.PDF).setName(g.regId + '.pdf');
}
function folderPath_(parts) {
  var f = DriveApp.getFolderById(prop_('ROOT_FOLDER_ID', '') || setupFolders_());
  parts.forEach(function (p) { var it = f.getFoldersByName(p); f = it.hasNext() ? it.next() : f.createFolder(p); });
  return f;
}
function storePdf_(g) {
  var blob = buildPdf_(g);
  if (g.pdfFileId) { try { DriveApp.getFileById(g.pdfFileId).setTrashed(true); } catch (e) { } }
  var file = folderPath_(['PDFs', g.dept, g.year]).createFile(blob);
  g.pdfFileId = file.getId();
  writeReg_(g);
  return blob;
}
function pdfOf_(g) {
  if (g.pdfFileId) { try { return DriveApp.getFileById(g.pdfFileId).getBlob().setName(g.regId + '.pdf'); } catch (e) { } }
  return storePdf_(g);
}
function deliver_(g, pdf) {
  if (MailApp.getRemainingDailyQuota() < 1) { g.emailStatus = 'Queued (daily mail quota)'; writeReg_(g); return; }
  try {
    MailApp.sendEmail({ to: g.email, subject: 'Semester registration confirmed - ' + g.regId + ' (' + Core.ACADEMIC.semesterLabel + ', ' + Core.ACADEMIC.ayLabel + ')',
      htmlBody: mailHtml_(g), body: mailText_(g), name: Core.SERVICE_NAME, replyTo: Core.CONTACT_EMAIL, attachments: [pdf] });
    g.emailStatus = 'Sent ' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM yyyy, hh:mm a');
  } catch (e) { g.emailStatus = 'Queued (' + String(e.message || e).slice(0, 60) + ')'; }
  writeReg_(g);
}
function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function mailText_(g) {
  return 'Dear ' + g.name + ',\n\nYour registration for ' + Core.ACADEMIC.semesterLabel + ', ' + Core.ACADEMIC.ayLabel + ' is confirmed.\n' +
    'Registration No: ' + g.regId + '\nSubjects: ' + g.subjects.length + ' | Total credits: ' + g.totalCredits +
    '\n\nYour registration form (PDF) is attached. Print it and submit the hard copy to the Office of the Head of the Department.\n' +
    (verifyUrl_(g) ? 'Verify: ' + verifyUrl_(g) + '\n' : 'Verification code: ' + g.verifyCode + '\n') +
    '\nThis is an official message from ' + Core.SERVICE_NAME + ', operated by the institution.\nFor questions, write to ' + Core.CONTACT_EMAIL + '.\n';
}
function mailHtml_(g) {
  var dept = Core.deptByCode(g.dept), rows = g.subjects.map(function (s, i) {
    var y = s.year || g.year || '';
    return '<tr><td style="padding:6px 8px;border-bottom:1px solid #eee3d3;color:#6b6457">' + (i + 1) + '</td><td style="padding:6px 8px;border-bottom:1px solid #eee3d3">' + esc_(y) +
      '</td><td style="padding:6px 8px;border-bottom:1px solid #eee3d3;font-family:Menlo,Consolas,monospace;font-size:12px">' + esc_(s.code) +
      '</td><td style="padding:6px 8px;border-bottom:1px solid #eee3d3">' + esc_(s.name) + '</td><td style="padding:6px 8px;border-bottom:1px solid #eee3d3;text-align:right">' + s.credits + '</td></tr>';
  }).join('');
  return '<div style="background:#f5efe3;padding:24px 12px;font-family:Georgia,serif;color:#1e2b2a">' +
    '<div style="max-width:600px;margin:0 auto;background:#fffdf8;border:1px solid #e6dccb;border-radius:14px;overflow:hidden">' +
    '<div style="background:#15524b;color:#fdf6e8;padding:20px 24px"><div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;opacity:.8">RGUKT Ongole &middot; Dean Office</div>' +
    '<div style="font-size:22px;margin-top:6px">Your semester registration is confirmed</div></div>' +
    '<div style="padding:22px 24px;font-family:Helvetica,Arial,sans-serif;font-size:14px;line-height:1.55">' +
    '<p style="margin:0 0 12px">Dear <b>' + esc_(g.name) + '</b>,</p>' +
    '<p style="margin:0 0 16px">Your course registration for <b>' + Core.ACADEMIC.semesterLabel + ', ' + Core.ACADEMIC.ayLabel + '</b> has been recorded. The signed-off form is attached as a PDF.</p>' +
    '<table style="width:100%;border-collapse:collapse;background:#f8f3ea;border-radius:10px;margin-bottom:16px"><tr>' +
    '<td style="padding:12px 14px"><div style="font-size:11px;color:#7a6f5c;text-transform:uppercase;letter-spacing:1px">Registration No.</div><div style="font-family:Menlo,Consolas,monospace;font-size:14px;margin-top:2px">' + esc_(g.regId) + '</div></td>' +
    '<td style="padding:12px 14px"><div style="font-size:11px;color:#7a6f5c;text-transform:uppercase;letter-spacing:1px">ID &middot; Branch &middot; Year</div><div style="margin-top:2px">' + esc_(g.studentId) + ' &middot; ' + esc_(dept ? dept.short : g.dept) + ' &middot; ' + esc_(g.year) + '</div></td>' +
    '<td style="padding:12px 14px;text-align:right"><div style="font-size:11px;color:#7a6f5c;text-transform:uppercase;letter-spacing:1px">Credits</div><div style="font-size:20px;color:#b5532c;margin-top:2px"><b>' + g.totalCredits + '</b></div></td></tr></table>' +
    '<table style="width:100%;border-collapse:collapse;font-size:13px">' + rows + '</table>' +
    '<p style="margin:18px 0 6px"><b>Next step:</b> print the attached form, sign it and submit the hard copy to the Office of the Head of the Department.</p>' +
    '<p style="margin:0 0 18px;color:#6b6457;font-size:12px">Verification code <b>' + esc_(g.verifyCode) + '</b>' +
    (appUrl_() ? ' &middot; <a style="color:#15524b" href="' + esc_(verifyUrl_(g)) + '">Verify this registration</a> &middot; <a style="color:#15524b" href="' + esc_(appUrl_()) + '#/my">Open my registration</a>' : '') + '</p>' +
    '<p style="margin:0;color:#6b6457;font-size:12px">This is an official message from ' + esc_(Core.SERVICE_NAME) + ', operated by the institution. For questions, write to <a style="color:#15524b" href="mailto:' + esc_(Core.CONTACT_EMAIL) + '">' + esc_(Core.CONTACT_EMAIL) + '</a>.</p>' +
    '</div></div></div>';
}

/** Time-driven trigger (every 15 min, installed by setup): retries PDFs/e-mails that could not go out. */
function processEmailQueue() {
  var regs = allRegs_().filter(function (g) { return g.status === ACTIVE && !/^Sent/.test(g.emailStatus); });
  for (var i = 0; i < regs.length; i++) {
    if (MailApp.getRemainingDailyQuota() < 1) break;
    var g = regs[i];
    try { deliver_(g, g.pdfFileId ? pdfOf_(g) : storePdf_(g)); } catch (e) { console.error('queue', g.regId, e); }
  }
}

// ---------------------------------- Admin ------------------------------------------
function scoped_(role) {
  return allRegs_().filter(function (g) { return g.termKey === Core.ACADEMIC.termKey && Core.canSeeDept(role, g.dept); });
}
function adminData_(role) {
  var regs = scoped_(role).map(function (g) { var o = publicReg_(g); return o; });
  var roster = rowsOf_(APP.ROSTER_SHEET).map(function (r) { return { studentId: String(r[0]).trim().toUpperCase(), name: String(r[1] || ''), year: String(r[2] || ''), dept: String(r[3] || '').toUpperCase() }; })
    .filter(function (r) { return r.studentId && (role.role === 'super' || role.depts.indexOf(r.dept) >= 0); });
  return { role: role.role, depts: role.depts, regs: regs, roster: roster, settings: settings_(), curriculum: curriculum_(), mailQuota: MailApp.getRemainingDailyQuota() };
}
function scopedReg_(role, regId) {
  var g = findReg_(regId);
  if (!Core.canSeeDept(role, g.dept)) throw fail_('FORBIDDEN', 'This registration belongs to another department.');
  return g;
}
function adminPdf_(role, b) { var g = scopedReg_(role, b.regId); audit_(role.email, 'download-pdf', g.regId, ''); return { fileName: g.regId + '.pdf', pdfBase64: Utilities.base64Encode(pdfOf_(g).getBytes()) }; }
function adminZip_(role, b) {
  var ids = (Array.isArray(b.regIds) ? b.regIds : []).slice(0, APP.MAX_ZIP).map(function (x) { return String(x).slice(0, 64); });
  var blobs = ids.map(function (id) { return pdfOf_(scopedReg_(role, id)); });
  if (!blobs.length) throw fail_('INVALID', 'Choose at least one registration.');
  var zip = Utilities.zip(blobs, 'registrations.zip');
  audit_(role.email, 'download-zip', '', ids.length + ' forms');
  return { fileName: 'RGUKT-Ongole-' + Core.ACADEMIC.termKey + '-registrations.zip', zipBase64: Utilities.base64Encode(zip.getBytes()) };
}
function adminUpdate_(role, b) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var g = findReg_(b.regId), before = JSON.stringify({ name: g.name, mobile: g.mobile, dept: g.dept, subjects: g.subjects.map(function (s) { return s.code; }), status: g.status });
    var cur = curriculum_(), who = identity_(g.email), p = b.patch && typeof b.patch === 'object' ? b.patch : {};
    var subjectIds = Array.isArray(p.subjectIds) ? p.subjectIds : null;
    if (!subjectIds) { // keep current subjects (match by code within the (possibly new) department, any year)
      var codes = g.subjects.map(function (s) { return s.code + '|' + s.name; });
      subjectIds = Core.allSubjectsForDept(cur, p.dept || g.dept).filter(function (s) { return codes.indexOf(s.code + '|' + s.name) >= 0; }).map(function (s) { return s.id; });
    }
    var v = Core.validateRegistration({ dept: p.dept || g.dept, name: p.name != null ? p.name : g.name, mobile: p.mobile != null ? p.mobile : g.mobile, subjectIds: subjectIds, declaration: true }, who, cur, { anyYearOfDept: true });
    if (!v.ok) { var e = fail_('INVALID', Object.keys(v.errors).map(function (k) { return v.errors[k]; }).join(' ')); throw e; }
    g.name = v.value.name; g.mobile = v.value.mobile; g.dept = v.value.dept;
    g.subjects = v.value.subjects.map(function (s) { return { code: s.code, name: s.name, credits: s.credits, year: s.year }; });
    g.totalCredits = v.value.totalCredits; g.updatedAt = new Date().toISOString(); g.updatedBy = role.email;
    g.verifyCode = sign_(g);
    writeReg_(g);
  } finally { lock.releaseLock(); }
  var pdf = storePdf_(g);
  if (b.resend) deliver_(g, pdf);
  audit_(role.email, 'edit', g.regId, { before: JSON.parse(before), after: { name: g.name, mobile: g.mobile, dept: g.dept, subjects: g.subjects.map(function (s) { return s.code; }) }, resent: !!b.resend });
  return { registration: publicReg_(g) };
}
function adminDelete_(role, b) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  var g;
  try { g = findReg_(b.regId); sheet_(APP.REG_SHEET).deleteRow(g._row); } finally { lock.releaseLock(); }
  if (g.pdfFileId) { try { DriveApp.getFileById(g.pdfFileId).setTrashed(true); } catch (e) { } }
  audit_(role.email, 'delete', g.regId, { reason: String(b.reason || '').slice(0, 300), snapshot: publicReg_(g) });
  return { deleted: g.regId };
}
function adminReopen_(role, b) {
  var g = findReg_(b.regId);
  g.status = 'Re-opened'; g.updatedAt = new Date().toISOString(); g.updatedBy = role.email;
  writeReg_(g);
  audit_(role.email, 'reopen', g.regId, { reason: String(b.reason || '').slice(0, 300) });
  return { registration: publicReg_(g) };
}
function adminResend_(role, b) { var g = findReg_(b.regId); deliver_(g, pdfOf_(g)); audit_(role.email, 'resend', g.regId, g.emailStatus); return { emailStatus: g.emailStatus }; }
function adminSettings_(role, b) {
  var s = b.settings || {}, sh = sheet_(APP.SET_SHEET);
  var vals = [['registrationOpen', s.open === false ? 'FALSE' : 'TRUE'], ['opensAt', s.opensAt ? new Date(s.opensAt) : ''], ['closesAt', s.closesAt ? new Date(s.closesAt) : ''],
    ['announcement', cell_(String(s.announcement || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').slice(0, 500))], ['announcementTone', ['info', 'warn', 'success'].indexOf(s.tone) >= 0 ? s.tone : 'info']];
  sh.getRange(2, 1, vals.length, 2).setValues(vals);
  clearConfigCache_();
  audit_(role.email, 'settings', '', vals);
  return { settings: settings_() };
}
function adminRoster_(role, b) {
  var rows = (Array.isArray(b.rows) ? b.rows : []).slice(0, 20000).map(function (r) {
    r = r || {};
    var y = String(r.year || '').toUpperCase().trim(), d = String(r.dept || '').toUpperCase().trim();
    return [String(r.studentId || '').trim().toUpperCase().slice(0, 16), cell_(String(r.name || '').replace(/[\u0000-\u001f]/g, ' ').slice(0, 100)),
      /^E[1-4]$/.test(y) ? y : '', Core.deptByCode(d) ? d : ''];
  }).filter(function (r) { return /^[OSNR]\d{2}\d{2,8}$/.test(r[0]); });
  var sh = sheet_(APP.ROSTER_SHEET);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 4).clearContent();
  if (rows.length) sh.getRange(2, 1, rows.length, 4).setValues(rows);
  audit_(role.email, 'roster', '', rows.length + ' students');
  return { count: rows.length };
}
function adminAudit_() {
  return { entries: rowsOf_(APP.AUDIT_SHEET).slice(-500).reverse().map(function (r) { return { at: toIso_(r[0]), actor: r[1], action: r[2], regId: r[3], details: String(r[4]).slice(0, 2000) }; }) };
}

// ---------------------------------- Setup ------------------------------------------
function setupFolders_() {
  var p = props_(), id = p.getProperty('ROOT_FOLDER_ID');
  if (id) { try { DriveApp.getFolderById(id); return id; } catch (e) { } }
  var it = DriveApp.getFoldersByName(APP.ROOT), f = it.hasNext() ? it.next() : DriveApp.createFolder(APP.ROOT);
  p.setProperty('ROOT_FOLDER_ID', f.getId());
  return f.getId();
}
function ensureSheet_(ss, name, headers) {
  var s = ss.getSheetByName(name) || ss.insertSheet(name);
  s.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#15524b').setFontColor('#fdf6e8');
  s.setFrozenRows(1);
  return s;
}
/** Run once from the editor, signed in as the script owner (ncs@rguktong.ac.in). Safe to run again: it creates a fresh Sheet and Drive folder if none exist, and syncs the Curriculum tab. */
function setup() {
  var p = props_();
  var rootId = setupFolders_(), root = DriveApp.getFolderById(rootId);
  var ss = null, sid = p.getProperty('SPREADSHEET_ID');
  if (sid) { try { ss = SpreadsheetApp.openById(sid); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create(APP.SPREADSHEET_TITLE);
    DriveApp.getFileById(ss.getId()).moveTo(root);
    p.setProperty('SPREADSHEET_ID', ss.getId());
  }
  ss.setSpreadsheetTimeZone('Asia/Kolkata');
  var reg = ensureSheet_(ss, APP.REG_SHEET, APP.REG_HEADERS);
  reg.getRange('B:B').setNumberFormat('dd-mmm-yyyy hh:mm am/pm');
  reg.getRange('F:F').setNumberFormat('@');
  var cur = ensureSheet_(ss, APP.CUR_SHEET, APP.CUR_HEADERS);
  if (cur.getLastRow() < 2) {
    var rows = [];
    Object.keys(Core.CURRICULUM).forEach(function (y) {
      Object.keys(Core.CURRICULUM[y]).forEach(function (d) {
        Core.CURRICULUM[y][d].forEach(function (s) { rows.push([y, d, s.id, s.code, s.name, s.credits, s.type, s.offeredBy || '', !!s.nptel, !!s.elective, true]); });
      });
    });
    cur.getRange(2, 1, rows.length, APP.CUR_HEADERS.length).setValues(rows);
  }
  var set = ensureSheet_(ss, APP.SET_SHEET, ['Key', 'Value']);
  if (set.getLastRow() < 2) set.getRange(2, 1, 5, 2).setValues([['registrationOpen', 'TRUE'], ['opensAt', ''], ['closesAt', ''], ['announcement', ''], ['announcementTone', 'info']]);
  ensureSheet_(ss, APP.AUDIT_SHEET, APP.AUDIT_HEADERS);
  ensureSheet_(ss, APP.ROSTER_SHEET, APP.ROSTER_HEADERS);
  var s1 = ss.getSheetByName('Sheet1'); if (s1 && ss.getSheets().length > 1) ss.deleteSheet(s1);
  if (!p.getProperty('VERIFY_SECRET')) p.setProperty('VERIFY_SECRET', Utilities.getUuid() + Utilities.getUuid());
  syncCurriculum();
  removeTestData();
  if (!appUrl_()) console.warn('PUBLIC_URL Script Property is not set: e-mails and QR codes will carry the verification code only (no link).');
  folderPath_(['PDFs']);
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'processEmailQueue'; });
  if (!has) ScriptApp.newTrigger('processEmailQueue').timeBased().everyMinutes(15).create();
  clearConfigCache_();
  console.log('Setup complete.\nSpreadsheet: ' + ss.getUrl() + '\nDrive folder: ' + root.getUrl() + '\nGOOGLE_CLIENT_ID: ' + prop_('GOOGLE_CLIENT_ID', APP.DEFAULT_GOOGLE_CLIENT_ID) +
    '\nPUBLIC_URL: ' + (appUrl_() || '(not set)'));
}

/**
 * One-time cleanup of the retired test-account feature (safe to run any time; setup() also calls it):
 * deletes the TEST_ACCOUNTS Script Property, every test registration row (Test = TEST, ID TEST-..., or
 * number ending -T001...), their PDFs, and the old "Test" column header.
 */
function removeTestData() {
  var p = props_(), removed = 0;
  if (p.getProperty('TEST_ACCOUNTS') !== null) p.deleteProperty('TEST_ACCOUNTS');
  var id = p.getProperty('SPREADSHEET_ID');
  if (id) {
    var sh = SpreadsheetApp.openById(id).getSheetByName(APP.REG_SHEET);
    if (sh && sh.getLastRow() >= 1) {
      var lastCol = Math.max(sh.getLastColumn(), 20), vals = sh.getRange(1, 1, sh.getLastRow(), lastCol).getValues();
      for (var i = vals.length - 1; i >= 1; i--) {
        var r = vals[i];
        var isTest = String(r[19] || '').toUpperCase() === 'TEST' || /^TEST-/i.test(String(r[3] || '')) || /-T\d+$/.test(String(r[0] || ''));
        if (!isTest) continue;
        if (r[15]) { try { DriveApp.getFileById(String(r[15])).setTrashed(true); } catch (e) { } }
        sh.deleteRow(i + 1);
        removed++;
      }
      if (String(vals[0][19] || '') === 'Test') sh.getRange(1, 20, 1, 1).setValues([['']]);
    }
    if (removed) audit_('system', 'remove-test-data', '', removed + ' test registration(s) deleted');
  }
  console.log('Test data removed: ' + removed + ' row(s); TEST_ACCOUNTS property deleted.');
  return removed;
}

/** Subject IDs taken out of the curriculum: syncCurriculum() sets their Active cell to FALSE (the row is kept). */
var RETIRED_SUBJECT_IDS = []; // E3-EEE-03 Joy of Computing was reactivated; do not retire it again

/**
 * Copies subject changes from the bundled curriculum (this Code.gs) into the Curriculum sheet, which is
 * what the live app reads. Rows are matched by Year + Department + Subject ID: code, name, credits, type,
 * offered-by, NPTEL and elective are updated when they differ; subjects missing from the sheet are added.
 * Rows listed in RETIRED_SUBJECT_IDS are switched off (Active = FALSE). Otherwise the Active column and any
 * extra rows you added by hand are left alone. Safe to run any time.
 */
function syncCurriculum() {
  var sh = sheet_(APP.CUR_SHEET), n = APP.CUR_HEADERS.length, last = sh.getLastRow();
  var vals = last >= 2 ? sh.getRange(2, 1, last - 1, n).getValues() : [];
  var seen = {}, changed = [], added = [], retired = [];
  vals.forEach(function (r, i) {
    var y = String(r[0]).trim(), d = String(r[1]).trim().toUpperCase(), sid = String(r[2]).trim();
    seen[y + '|' + d + '|' + sid] = true;
    if (RETIRED_SUBJECT_IDS.indexOf(sid) >= 0) {
      if (String(r[10]).toUpperCase() !== 'FALSE') { sh.getRange(i + 2, 11, 1, 1).setValues([[false]]); retired.push(sid + ': ' + r[4] + ' (now inactive)'); }
      return;
    }
    var list = (Core.CURRICULUM[y] || {})[d] || [], s = null;
    for (var k = 0; k < list.length; k++) if (list[k].id === sid) s = list[k];
    if (!s) return;
    var want = [s.code, s.name, s.credits, s.type, s.offeredBy || '', !!s.nptel, !!s.elective];
    var have = [String(r[3]).trim(), String(r[4]).trim(), Number(r[5]) || 0, String(r[6]).trim(), String(r[7] || ''), String(r[8]).toUpperCase() === 'TRUE', String(r[9]).toUpperCase() === 'TRUE'];
    if (JSON.stringify(want) === JSON.stringify(have)) return;
    sh.getRange(i + 2, 4, 1, 7).setValues([want]);
    changed.push(sid + ': ' + have[1] + ' -> ' + s.name + ' (' + s.code + ')');
  });
  Object.keys(Core.CURRICULUM).forEach(function (y) {
    Object.keys(Core.CURRICULUM[y]).forEach(function (d) {
      Core.CURRICULUM[y][d].forEach(function (s) {
        if (seen[y + '|' + d + '|' + s.id]) return;
        sh.appendRow([y, d, s.id, s.code, s.name, s.credits, s.type, s.offeredBy || '', !!s.nptel, !!s.elective, true]);
        added.push(s.id + ': ' + s.name);
      });
    });
  });
  clearConfigCache_();
  var all = changed.concat(added, retired);
  if (all.length) audit_('system', 'sync-curriculum', '', all.join('; ').slice(0, 2000));
  console.log('Curriculum synced. Updated ' + changed.length + ', added ' + added.length + ', deactivated ' + retired.length + '.\n' + all.join('\n'));
  return { updated: changed, added: added, deactivated: retired };
}

/** Optional check: builds a sample PDF into the Drive folder so you can see the letterhead. */
function selfTest() {
  var g = { regId: Core.formatRegId('CSE', 'E3', 0), termKey: Core.ACADEMIC.termKey, createdAt: new Date().toISOString(), email: 'o220000@' + Core.DOMAIN,
    studentId: 'O220000', name: 'SAMPLE STUDENT', mobile: '9876543210', year: 'E3', dept: 'CSE', status: ACTIVE,
    subjects: Core.CURRICULUM.E3.CSE.map(function (s) { return { code: s.code, name: s.name, credits: s.credits }; }) };
  g.totalCredits = Core.sumCredits(g.subjects);
  g.verifyCode = sign_(g);
  var f = folderPath_([]).createFile(buildPdf_(g).setName('SELF-TEST sample registration.pdf'));
  console.log(JSON.stringify({ spreadsheet: !!prop_('SPREADSHEET_ID', ''), clientId: !!prop_('GOOGLE_CLIENT_ID', ''), mailQuota: MailApp.getRemainingDailyQuota(), samplePdf: f.getUrl() }, null, 2));
}
