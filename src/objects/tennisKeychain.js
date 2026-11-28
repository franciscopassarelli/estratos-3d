// Llavero pelota de tenis, todo en una sola pieza: pelota amarilla con costuras blancas y una placa negra
// que sigue el contorno de todo. La frase del club y el nombre de la persona pueden ir DENTRO de la pelota
// (letras blancas con borde negro) o AFUERA (blancas sobre la placa), con la pelota arriba o a la izquierda.
// Placa negra abajo; encima, pelota, borde, costuras y letras en la misma capa fina.
import { union, difference, intersection, offset, stroke, bbox, translate, scale, circle, rect, islandCount } from '../core/geometry2d.js';
import { textRegion } from '../core/text.js';
import { extrudeRegion, part } from '../core/mesh.js';

/** Arco de circunferencia centrada en (cx, 0), en grados, como trazo. */
function arc(cx, r, a0, a1, w) {
  const pts = [];
  const n = Math.max(12, Math.round(Math.abs(a1 - a0) / 3));
  for (let i = 0; i <= n; i++) { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; pts.push({ x: cx + Math.cos(a) * r, y: Math.sin(a) * r }); }
  return stroke(pts, w, 'round');
}

/** Apila regiones (arriba → abajo) con el bloque centrado en y=0; alineadas al centro o a la izquierda (x=0). */
function stack(items, gap, align) {
  const bs = items.map((i) => bbox(i.region));
  const H = bs.reduce((s, b) => s + b.h, 0) + gap * (items.length - 1);
  let top = H / 2;
  return items.map((it, k) => {
    const b = bs[k];
    const dx = align === 'left' ? -b.minX : -b.cx;
    const r = { ...it, region: translate(it.region, dx, top - b.h / 2 - b.cy) };
    top -= b.h + gap;
    return r;
  });
}

export default {
  id: 'llavero-pelota-tenis',
  name: 'Llavero pelota de tenis',
  category: 'accesorios',
  description: 'Una pelota de tenis amarilla con la frase del club y el nombre de la persona, todo en una sola pieza con placa negra que sigue el contorno. Elegís si cada texto va dentro de la pelota o afuera. Ideal para clubes, torneos y regalos deportivos. A varios colores.',
  tags: ['llavero', 'tenis', 'pelota', 'club', 'deporte', 'padel', 'nombre', 'souvenir', 'torneo', 'varios colores'],
  printTime: '40–60 min',
  defaults: {
    line1: 'Kicker Klub Haus', name: 'Andrea', font: 'archivo', nameFont: 'pacifico',
    layout: 'vertical', phrasePos: 'inside', namePos: 'outside', seams: true, size: 36,
    thickness: 2.4, relief: 0.8, border: 2, edge: 0.9,
    colorBase: '#111111', colorBall: '#E3F000', colorText: '#FFFFFF', colorName: '#FFFFFF', colorEdge: '#111111',
  },
  sections: [
    { title: 'Frase del club', items: [
      { key: 'line1', type: 'text', label: 'Frase', maxLength: 22, placeholder: 'Kicker Klub Haus' },
      { key: 'font', type: 'font', label: 'Tipografía de la frase' },
      { key: 'phrasePos', type: 'cards', label: 'Dónde va la frase', options: [
        { value: 'inside', label: 'Dentro de la pelota', hint: 'Una palabra por renglón' },
        { value: 'outside', label: 'Afuera', hint: 'Sobre la placa negra' },
      ] },
    ] },
    { title: 'Nombre de la persona', items: [
      { key: 'name', type: 'text', label: 'Nombre', maxLength: 16, placeholder: 'Nombre' },
      { key: 'nameFont', type: 'font', label: 'Tipografía del nombre' },
      { key: 'namePos', type: 'cards', label: 'Dónde va el nombre', options: [
        { value: 'outside', label: 'Afuera', hint: 'Sobre la placa negra' },
        { value: 'inside', label: 'Dentro de la pelota', hint: 'Con borde negro' },
      ] },
    ] },
    { title: 'Forma', items: [
      { key: 'layout', type: 'cards', label: 'Disposición', options: [
        { value: 'vertical', label: 'Vertical', hint: 'Pelota arriba, texto abajo' },
        { value: 'horizontal', label: 'Horizontal', hint: 'Pelota a la izquierda' },
      ] },
      { key: 'seams', type: 'toggle', label: 'Costuras de la pelota' },
    ] },
    { title: 'Medidas', items: [
      { key: 'size', type: 'range', label: 'Tamaño de la pelota (el texto se ajusta)', min: 26, max: 55, step: 1, unit: 'mm' },
      { key: 'thickness', type: 'range', label: 'Grosor de la placa', min: 2, max: 4, step: 0.1, unit: 'mm' },
      { key: 'relief', type: 'range', label: 'Altura de pelota y letras', min: 0.4, max: 1.6, step: 0.1, unit: 'mm' },
      { key: 'border', type: 'range', label: 'Borde de la placa', min: 1, max: 3.5, step: 0.1, unit: 'mm' },
      { key: 'edge', type: 'range', label: 'Borde negro de las letras', min: 0.5, max: 1.6, step: 0.1, unit: 'mm' },
    ] },
    { title: 'Colores', items: [
      { key: 'colorBase', type: 'color', label: 'Placa' },
      { key: 'colorBall', type: 'color', label: 'Pelota' },
      { key: 'colorText', type: 'color', label: 'Frase y costuras' },
      { key: 'colorName', type: 'color', label: 'Nombre' },
      { key: 'colorEdge', type: 'color', label: 'Borde de las letras' },
    ] },
  ],
  orientations: [{ id: 'flat', label: 'Plano sobre la cama' }],

  build(p) {
    const issues = [];
    const D = p.size, Rb = D / 2, T = p.thickness, H = p.relief, B = p.border, E = p.edge;
    const vertical = p.layout !== 'horizontal';
    const phraseIn = p.phrasePos !== 'outside', nameIn = p.namePos === 'inside';

    const phraseStr = (p.line1 || '').trim();
    const nameStr = (p.name || '').trim();
    const mk = (str, font, cap, opts) => {
      if (!str) return { region: [], missing: [] };
      return textRegion(str, font, cap, opts);
    };
    const phraseT = phraseIn
      ? mk(phraseStr.split(/\s+/).join('\n'), p.font, D * (nameIn ? 0.13 : 0.16), { lineGap: 0.4 })
      : mk(phraseStr, p.font, D * 0.2);
    const nameT = mk(nameStr, p.nameFont, D * (nameIn ? 0.26 : 0.42));
    for (const t of [phraseT, nameT]) if (t.missing?.length) issues.push({ level: 'warning', msg: `La tipografía no tiene estos caracteres y se omitieron: ${t.missing.join(' ')}` });
    const hasPhrase = phraseT.region.length > 0, hasName = nameT.region.length > 0;
    if (!hasPhrase && !hasName) return { parts: [], issues: [{ level: 'error', msg: 'Escribí la frase o el nombre.' }] };

    const items = [];
    if (hasPhrase) items.push({ key: 'phrase', inside: phraseIn, region: phraseT.region });
    if (hasName) items.push({ key: 'name', inside: nameIn, region: nameT.region });
    const ins = items.filter((i) => i.inside), out = items.filter((i) => !i.inside);

    // Dentro de la pelota: apilado y centrado, achicado hasta que entre
    let inside = [];
    if (ins.length) {
      const st = stack(ins, D * 0.04, 'center');
      const all = bbox(union(...st.map((i) => i.region)));
      const sc = Math.min(1, (Rb * 0.8) / Math.hypot(all.w / 2, all.h / 2));
      inside = st.map((i) => ({ ...i, region: scale(i.region, sc) }));
      if (sc < 0.6) issues.push({ level: 'info', msg: 'El texto de adentro quedó muy chico: acortalo o agrandá la pelota.' });
    }
    // Afuera: debajo de la pelota (vertical) o a su derecha (horizontal)
    let outside = [];
    if (out.length) {
      const st = stack(out, D * 0.09, vertical ? 'center' : 'left');
      const h = bbox(union(...st.map((i) => i.region))).h;
      const dx = vertical ? 0 : Rb + D * 0.18, dy = vertical ? -(Rb + D * 0.07 + h / 2) : 0;
      outside = st.map((i) => ({ ...i, region: translate(i.region, dx, dy) }));
    }
    const regionOf = (list, key) => list.filter((i) => i.key === key).map((i) => i.region);
    const phraseR = union(...regionOf(inside, 'phrase'), ...regionOf(outside, 'phrase'));
    const nameR = union(...regionOf(inside, 'name'), ...regionOf(outside, 'name'));
    const insideR = inside.length ? union(...inside.map((i) => i.region)) : [];
    const outsideR = outside.length ? union(...outside.map((i) => i.region)) : [];

    const ball = circle(0, 0, Rb, 96);
    // Placa: contorno de todo, cerrando huecos entre letras para que quede una sola pieza lisa y unida a la pelota
    // Un puente entre la pelota y el texto de afuera evita que se vean como dos piezas separadas
    let bridge = [];
    if (outsideR.length) {
      const ob = bbox(outsideR);
      bridge = vertical
        ? rect(0, (-Rb * 0.6 + ob.maxY) / 2, Math.min(Rb * 1.1, Math.max(ob.w * 0.5, D * 0.3)), Rb * 0.6 + ob.maxY + Rb * 0.2 > 0 ? Math.abs(Rb * 0.6 + ob.maxY) + Rb * 0.2 : 1)
        : rect((Rb * 0.6 + ob.minX) / 2, 0, Math.abs(ob.minX - Rb * 0.6) + Rb * 0.2, Math.min(Rb * 1.1, Math.max(ob.h * 0.5, D * 0.3)));
    }
    const solid = union(ball, ...(outsideR.length ? [outsideR] : []), ...(bridge.length ? [bridge] : []));
    const closeR = Math.max(3, D * 0.12);
    let plate = union(offset(offset(solid, B + closeR), -closeR), offset(solid, B));
    // Argolla: arriba (vertical) o abajo a la izquierda (horizontal)
    const holeR = 2.4, ringR = holeR + 2.2, ang = ((vertical ? 90 : 225) * Math.PI) / 180, dist = Rb + B * 0.4 + ringR * 0.55;
    const rx = Math.cos(ang) * dist, ry = Math.sin(ang) * dist;
    const base = difference(union(plate, circle(rx, ry, ringR, 48)), circle(rx, ry, holeR, 40));
    if (islandCount(base) > 1) issues.push({ level: 'error', msg: 'La placa quedó partida.' });

    // Pelota: amarilla, con borde negro alrededor de las letras de adentro y costuras blancas
    const edgeZone = insideR.length ? offset(insideR, E) : [];
    let seamR = [];
    if (p.seams) {
      const d = Rb * 1.75, w = Math.max(0.8, D * 0.03);
      const raw = intersection(union(arc(-d, Rb, -70, 70, w), arc(d, Rb, 110, 250, w)), offset(ball, -0.5));
      seamR = edgeZone.length ? difference(raw, offset(edgeZone, 1.2)) : raw;
    }
    let yellow = ball;
    if (seamR.length) yellow = difference(yellow, seamR);
    if (edgeZone.length) yellow = difference(yellow, edgeZone);
    const edgeR = edgeZone.length ? difference(intersection(edgeZone, offset(ball, -0.3)), insideR) : [];

    const total = bbox(base);
    if (total.w > 120 || total.h > 160) issues.push({ level: 'info', msg: `Mide ${total.w.toFixed(0)} × ${total.h.toFixed(0)} mm: con nombres largos conviene bajar el tamaño de la pelota.` });
    issues.push({ level: 'info', msg: `Colores: placa negra hasta ${T.toFixed(1)} mm; ahí cambiá de filamento. Pelota, borde, costuras y letras van en la misma capa (${H.toFixed(1)} mm), cada una en su color.` });

    const whiteR = union(...[phraseR, seamR].filter((r) => r.length));
    const ext = (r, color) => (r.length ? extrudeRegion(r, T, T + H) : null);
    return {
      parts: [
        part('base', 'Placa', p.colorBase, extrudeRegion(base, 0, T)),
        part('ball', 'Pelota', p.colorBall, extrudeRegion(yellow, T, T + H)),
        part('edge', 'Borde de las letras', p.colorEdge, ext(edgeR)),
        part('text', 'Frase y costuras', p.colorText, ext(whiteR), { focus: true }),
        part('name', 'Nombre', p.colorName, ext(nameR)),
      ].filter(Boolean),
      issues,
      ring: { x: rx, y: ry, z: T / 2, dx: Math.cos(ang), dy: Math.sin(ang) },
    };
  },
};
