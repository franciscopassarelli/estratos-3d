// Prueba cada objeto y variante: geometría cerrada, volumen positivo, sin piezas flotantes y exportación.
import { OBJECTS } from '../src/objects/index.js';
import { buildModel, statusOf } from '../src/core/pipeline.js';
import { exportModel } from '../src/export/formats.js';
import fs from 'fs';
fs.mkdirSync('out', { recursive: true });

const variants = {
  llavero: [{}, { variant: 'rect', mode: 'engraved' }, { variant: 'capsule', mode: 'inlay', symbol: 'heart' }, { font: 'pacifico', text: 'Martín' }, { holeSide: 'top', font: 'bungee', text: 'ÑANDÚ' }, { variant: 'rect', rim: 1.5, symbol: 'paw' }, { font: 'titan', text: 'Ale' }, { variant: 'bar', text: 'JAXSON' }, { variant: 'bar', font: 'pacifico', text: 'Alex' }],
  'botellero-copas': [{}, { base: 'patas' }, { base: 'patas', arms: false, depth: 110 }, { arms: false }, { depth: 100, ribs: false }, { depth: 200, stem: 12, arm: 30 }],
  'porta-capsulas-ola': [{}, { test: true }, { columns: 4, rows: 7, stagger: false }, { columns: 2, rows: 3 }, { columns: 5, rows: 8, wall: 3 }],
  'porta-capsulas-corazon': [{}, { test: true }, { test: true, rim: 34, neck: 28 }, { columns: 3 }, { columns: 5, rim: 34, neck: 28 }, { columns: 6, wall: 3 }],
  'porta-capsulas': [{}, { brand: false }, { perColumn: 3, baseRings: 1 }, { perColumn: 6, wall: 1.6, rim: 40, neck: 33 }],
  'caja-panuelos': [{}, { opening: 'slot', hole: 70, tiers: 1, texture: false }, { inner: 90, height: 100, tiers: 2, wave: 4, ribs: 60 }],
  'llavero-articulado': [{}, { text: 'Mason', font: 'archivo' }, { text: 'LIAM', font: 'bungee', split: 30 }, { text: 'Ava', font: 'pacifico', letterHeight: 12 }],
  'llavero-placa': [{}, { icon: 'sparkle', line2: 'LOGO' }, { icon: 'waves', dashes: false, border: false, size: 32 }, { line1: '', line3: '', icon: 'none' }],
  'llavero-pelota-tenis': [{}, { layout: 'horizontal', phrasePos: 'outside' }, { namePos: 'inside' }, { phrasePos: 'outside', namePos: 'inside', seams: false }, { line1: '', name: 'Martina', size: 30 }, { name: '', layout: 'horizontal' }, { name: 'Alejandro Jr', size: 44, nameFont: 'titan' }, { line1: 'Club Los Pinos', name: 'Ñandú', font: 'bungee', phrasePos: 'outside', layout: 'horizontal' }],
  'llavero-lettering': [{}, { line2: 'slogan', symbol: 'star' }, { line1: '', line2: 'Nombre', layered: false }, { font: 'titan', line2: 'frase', symbol: 'heart' }],
  'llavero-camion': [{}, { line1: 'CORREO', line2: 'EXPRESO' }, { line1: '', line2: '' }, { length: 55, line1: 'ENVÍOS' }, { length: 95, thickness: 6, relief: 1.6, line1: 'LOGÍSTICA', line2: 'ARGENTINA' }],
  'llavero-inicial': [{}, { letter: 'L', name: 'Luca' }, { letter: 'D', name: 'Diego' }, { letter: 'A', name: 'Alejandro' }, { letter: 'o', name: 'Olivia', letterFont: 'archivo' }, { letter: 'I', name: 'Isabella María' }],
  placa: [{}, { shape: 'oval', mode: 'inlay', decoration: 'heart' }, { shape: 'badge', mode: 'engraved', holes: 'none', line2: '' }, { font: 'archivo', line1: 'Consultorio 3', line2: 'Dra. Pérez', border: 0 }],
  'soporte-celular': [{}, { cable: false }, { design: 'ranuras' }, { design: 'ondas' }, { design: 'manzana' }, { design: 'robot' }, { design: 'texto', text: 'Martina' }, { angle: 78, backLength: 150, width: 120 }],
  organizador: [{}, { variant: 'cups', cols: 3, rows: 2, label: '' }, { cols: 1, rows: 1, radius: 0 }],
  maceta: [{}, { variant: 'waves', twist: 0 }, { variant: 'smooth', drain: 0 }, { sides: 3, twist: 120 }],
  'display-qr': [{}, { qrType: 'whatsapp', qrData: '11 5466 1930', footer: '', lean: 0, border: 0 }, { qrType: 'text', qrData: 'Alias: mi.negocio — ñ', ecc: 'Q', width: 200, height: 220, qrSize: 160 }, { qrType: 'instagram', qrData: '@estratos3d', title: '', width: 70, height: 90 }],
  'cartel-wifi': [{}, { password: 'clave1234', showPassword: true }, { security: 'nopass', title: '', hidden: true }],
  'llavero-qr': [{}, { backText: '', frontText: '' }, { qrType: 'url', qrData: 'estratos3d.com', ecc: 'M', qrSize: 40 }, { qrType: 'instagram', qrData: '@estratos3d', backText: 'Ñandú' }],
  posavasos: [{}, { shape: 'hex', pattern: 'diamonds', textMode: 'engraved', holder: true, count: 1 }, { shape: 'square', pattern: 'rays', text: '', count: 2 }, { pattern: 'rings', channel: false, count: 6 }, { pattern: 'none', text: 'AB', font: 'archivo', holder: true, capacity: 8 }],
  'bandeja-cajon': [{}, { printSet: 'all', modulesX: 3, modulesY: 2, drawerW: 420, drawerD: 300, divX: 1, divY: 3, dividerPct: 100, radius: 0 }, { divX: 5, divY: 1, radius: 12, dividerPct: 30 }],
  'soporte-auriculares': [{}, { textMode: 'engraved', saddleSpan: 200, height: 200 }, { text: '', mast: 14, baseDepth: 80, saddleRadius: 90 }],
  'soporte-mandos': [{}, { bays: 3, bayWidth: 70, angle: 55, backHeight: 140 }, { bays: 1, text: '' }, { dividers: false }],
  'soporte-notebook': [{}, { slots: 3, device: 8, tilt: 15, gap: 6 }, { slots: 2, device: 35, sleeve: 10, tilt: 0 }],
  'adorno-navidad': [{}, { shape: 'estrella', text: 'Mateo' }, { shape: 'arbol', rim: 0 }, { shape: 'campana', font: 'pacifico' }, { shape: 'etiqueta', text: 'Para Juli' }, { shape: 'bola', text: '' }],
  'estrella-arbol': [{}, { style: 'open' }, { points: 6, style: 'open', frame: 2.2 }, { points: 8, sharp: 55 }, { stem: false }],
  'copo-nieve': [{}, { seed: 42, branches: 5, center: 'ring' }, { seed: 88, center: 'star', size: 120 }, { seed: 3, branches: 1, size: 40 }],
  servilletero: [{}, { trees: 5, diameter: 45 }, { trees: 12, diameter: 70, treeSize: 90 }],
  'galleta-jengibre': [{}, { text: 'Juli', buttons: 3 }, { outline: false, bow: false, hanger: false, size: 50 }, { text: 'Mateo', font: 'pacifico', size: 140 }],
  'baston-caramelo': [{}, { holly: false }, { stripes: 12, width: 12, size: 90 }, { size: 200, width: 28, stripes: 4, slant: 35 }],
  'arbol-zigzag': [{}, { star: false, ridge: 0 }, { tiers: 8, points: 4, height: 250 }, { tiers: 2, notch: 32, points: 10, diameter: 150 }],
  'arbol-conico': [{}, { lobes: 0, twist: 0 }, { lobes: 14, waveDepth: 10, height: 220 }],
  'organizador-controles': [{}, { shape: 'rect', frontRow: false, slots: 4 }, { front: 100, back: 60 }],
  'llavero-pared-panal': [{}, { irregular: false, hooks: 8 }, { cols: 3, rows: 2, hooks: 2 }, { seed: 42, cols: 7, rows: 5, cell: 25 }],
  'portalapices-panal': [{}, { rings: 1 }, { rings: 3, cell: 18, dome: 60 }],
  'florero-low-poly': [{}, { sides: 6, rows: 3 }, { twist: 90, rows: 8, sides: 12 }, { mode: 'vase' }, { belly: 45, wall: 3, neck: 50 }],
  'lampara-led': [{}, { style: 'hongo' }, { style: 'hongo', cable: false, diameter: 90, height: 100, led: 55 }, { style: 'acanalada', diameter: 100 }, { style: 'ondulada', diameter: 100 }, { cable: false, tiers: 4 }, { style: 'texturada', diameter: 100, height: 180 }, { style: 'espiral', diameter: 120 }, { style: 'saturno' }, { style: 'saturno', diameter: 140, ringWidth: 35, ringBands: 5, cable: false }],
  'tachito-tapa': [{}, { texture: false }, { width: 90, height: 100, cell: 12 }],
  botellero: [{}, { bottles: 1, bottle: 90 }, { bottles: 3, bottle: 60 }, { bottles: 4, bottle: 55, thickness: 3 }],
  'organizador-maquillaje': [{}, { rows: 1, cols: 4 }, { tray: 0, cols: 5, cell: 30 }],
  'organizador-labiales': [{}, { cols: 3, rows: 5 }, { cols: 1, rows: 10, item: 12, back: false }],
  'posavasos-monstera': [{}, { count: 1, slits: 6, size: 140 }, { slits: 2, size: 75, holes: false, count: 1 }],
  'cartel-deslizante': [{}, { title: '', holes: false, width: 125, windowWidth: 40, word1: 'ABIERTO', word2: 'CERRADO' }, { border: 0, height: 50, title: 'BAÑO', word1: 'BAÑO', word2: 'PRIVADO' }],
};
let fail = 0;
for (const def of OBJECTS) {
  for (const [i, v] of (variants[def.id] || [{}]).entries()) {
    for (const o of def.orientations) {
      const m = buildModel(def, v, o.id);
      const a = m.analysis;
      const ok = a && a.closed && a.volume > 0 && a.floating === 0;
      if (!ok) fail++;
      console.log(`${ok ? 'OK  ' : 'FAIL'} ${def.id}#${i} [${o.id}] ${statusOf(m)} parts=${m.parts.length} tris=${a?.triangles} closed=${a?.closed}(${a?.openEdges}/${a?.badEdges}) vol=${a?.volume.toFixed(0)} dims=${a && [a.dims.x, a.dims.y, a.dims.z].map((n) => n.toFixed(1)).join('x')} overhang=${a?.overhang.toFixed(0)} float=${a?.floating} ${m.ms.toFixed(0)}ms`);
      for (const is of m.issues) console.log('      ', is.level, '-', is.msg);
      if (i === 0 && o === def.orientations[0]) for (const fmt of ['3mf', 'stl', 'obj']) for (const f of exportModel(m, fmt, { stlMode: 'parts' })) fs.writeFileSync('out/' + f.name, f.bytes);
    }
  }
}
console.log(fail ? `${fail} fallos` : 'Todo correcto');
process.exit(fail ? 1 : 0);
