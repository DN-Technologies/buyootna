#!/usr/bin/env node
'use strict';
// Usage: node scripts/gen-beta-icons.js  (from apps/mobile; rerun when the
// production icons change). Writes src/assets/images/*-beta.png.
// Builds Buyootna Beta's icons from the production ones: the same logo, a
// little smaller and higher, over an orange «BETA» band (no new artwork).
const sharp = require('sharp');
const dir = require('node:path').join(__dirname, '..', 'src', 'assets', 'images');
const ORANGE = '#E8590C';
const band = (w, h, y, bh, fontSize) => Buffer.from(`
<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="${y}" width="${w}" height="${bh}" fill="${ORANGE}"/>
  <text x="${w / 2}" y="${y + bh / 2}" dominant-baseline="central" text-anchor="middle"
        font-family="Arial Black, Arial, Helvetica, sans-serif" font-weight="900"
        font-size="${fontSize}" letter-spacing="${fontSize * 0.18}" fill="#FFFFFF">BETA</text>
</svg>`);
(async () => {
  // iOS / general icon: white, logo at 74% raised, band across the bottom
  const logo = await sharp(`${dir}/icon.png`).resize(760, 760).toBuffer();
  await sharp({ create: { width: 1024, height: 1024, channels: 4, background: '#FFFFFF' } })
    .composite([
      { input: logo, top: 40, left: 132 },
      { input: band(1024, 1024, 800, 224, 150), top: 0, left: 0 },
    ])
    .png()
    .toFile(`${dir}/icon-beta.png`);
  // Android adaptive: the mask shows about the middle 66%, so the band sits
  // inside it (y 660-810) and the logo above it
  const fg = await sharp(`${dir}/android-icon-foreground.png`).resize(500, 500).toBuffer();
  await sharp({ create: { width: 1024, height: 1024, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: fg, top: 168, left: 262 }])
    .png()
    .toFile(`${dir}/android-icon-foreground-beta.png`);
  await sharp({ create: { width: 1024, height: 1024, channels: 4, background: '#FFFFFF' } })
    .composite([{ input: band(1024, 1024, 660, 150, 100), top: 0, left: 0 }])
    .png()
    .toFile(`${dir}/android-icon-background-beta.png`);
  console.log('ok');
})();
