#!/usr/bin/env node
/**
 * Baut die App-Icons als PNG — ohne Abhaengigkeit, nur zlib.
 *
 * Ein Ei in Eigelb auf Salbei, dieselben Toene wie die Oberflaeche. Gezeichnet
 * wird vierfach ueberabgetastet, sonst franst die Kante aus. Aufrufen nach
 * jeder Aenderung an den Farben oder der Form:
 *
 *     node tools/icons-bauen.js
 */
const zlib = require("node:zlib");
const fs = require("node:fs");
const path = require("node:path");

const SAGE = [0x43, 0x72, 0x4d];   // --sage
const YOLK = [0xf7, 0xe3, 0xbe];   // helles Eigelb, damit es auf Salbei traegt

/** Ist (x,y) im Ei? Unten rund und breit, nach oben schmaler. */
function imEi(x, y, mx, my, rx, ry) {
  const dy = (y - my) / ry;            // y waechst nach unten
  // Der waagerechte Halbmesser nimmt nach unten zu — daher die Eiform.
  const schmal = rx * (1 + 0.16 * dy);
  const dx = (x - mx) / schmal;
  return dx * dx + dy * dy <= 1;
}

function imRundeck(x, y, groesse, radius) {
  const r = radius;
  const cx = Math.min(Math.max(x, r), groesse - r);
  const cy = Math.min(Math.max(y, r), groesse - r);
  const dx = x - cx, dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

function zeichne(groesse, maskable) {
  const AA = 4;                       // Ueberabtastung
  const rand = maskable ? 0.1 : 0;    // maskable: sicherer Bereich innen
  const radius = maskable ? groesse / 2 : groesse * 0.22;
  const pix = Buffer.alloc(groesse * groesse * 4);

  const mx = groesse / 2, my = groesse / 2;
  const rx = groesse * (maskable ? 0.19 : 0.23);
  const ry = groesse * (maskable ? 0.25 : 0.30);

  for (let y = 0; y < groesse; y++) {
    for (let x = 0; x < groesse; x++) {
      let grund = 0, ei = 0;
      for (let sy = 0; sy < AA; sy++) {
        for (let sx = 0; sx < AA; sx++) {
          const px = x + (sx + 0.5) / AA, py = y + (sy + 0.5) / AA;
          if (maskable || imRundeck(px, py, groesse, radius)) grund++;
          if (imEi(px, py, mx, my, rx, ry)) ei++;
        }
      }
      const n = AA * AA;
      const aGrund = grund / n, aEi = ei / n;
      const i = (y * groesse + x) * 4;
      // Ei ueber Grund, Grund ueber nichts.
      const misch = (kanal) => Math.round(SAGE[kanal] * (1 - aEi) + YOLK[kanal] * aEi);
      pix[i] = misch(0); pix[i + 1] = misch(1); pix[i + 2] = misch(2);
      pix[i + 3] = Math.round(255 * Math.max(aGrund, aEi * aGrund));
    }
  }
  return pix;
}

function png(groesse, pix) {
  const roh = Buffer.alloc(groesse * (groesse * 4 + 1));
  for (let y = 0; y < groesse; y++) {
    roh[y * (groesse * 4 + 1)] = 0;   // Filter: keiner
    pix.copy(roh, y * (groesse * 4 + 1) + 1, y * groesse * 4, (y + 1) * groesse * 4);
  }
  const crcTab = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTab[n] = c >>> 0;
  }
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTab[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (typ, daten) => {
    const laenge = Buffer.alloc(4);
    laenge.writeUInt32BE(daten.length);
    const koerper = Buffer.concat([Buffer.from(typ, "ascii"), daten]);
    const pruef = Buffer.alloc(4);
    pruef.writeUInt32BE(crc(koerper));
    return Buffer.concat([laenge, koerper, pruef]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(groesse, 0);
  ihdr.writeUInt32BE(groesse, 4);
  ihdr[8] = 8;      // Bittiefe
  ihdr[9] = 6;      // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(roh, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const ziel = path.join(__dirname, "..", "public", "icons");
fs.mkdirSync(ziel, { recursive: true });
for (const [datei, groesse, maskable] of [
  ["icon-192.png", 192, false],
  ["icon-512.png", 512, false],
  ["icon-maskable-512.png", 512, true],
  ["apple-touch-icon.png", 180, true],
]) {
  const p = path.join(ziel, datei);
  fs.writeFileSync(p, png(groesse, zeichne(groesse, maskable)));
  console.log(p, fs.statSync(p).size + " Bytes");
}
