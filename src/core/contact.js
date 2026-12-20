// Normaliza un contacto (WhatsApp o Instagram) para armar enlaces y códigos QR.

/** Devuelve { ok, value?, error? } con el contacto normalizado. */
export function normalizeContact(type, raw) {
  const s = String(raw ?? '').trim();
  if (!s) return { ok: false, error: 'Completá este dato para que podamos avisarte si ganás.' };
  if (type === 'whatsapp') {
    const international = s.startsWith('+') || s.startsWith('00');
    let d = s.replace(/\D/g, '');
    if (s.startsWith('00')) d = d.slice(2);
    if (international && !d.startsWith('54')) {
      if (d.length < 8 || d.length > 15) return { ok: false, error: 'El número internacional no parece válido.' };
      return { ok: true, value: '+' + d };
    }
    // Argentina: +54 9 <área><número> (10 dígitos sin 0 ni 15)
    if (d.startsWith('54')) d = d.slice(2);
    if (d.startsWith('9') && d.length === 11) d = d.slice(1);
    if (d.startsWith('0')) d = d.slice(1);
    if (d.length === 12 && /^\d{2,4}15/.test(d)) {
      return { ok: false, error: 'Sacá el 15 del número. Ej.: 11 5466 1930.' };
    }
    if (d.length !== 10) return { ok: false, error: 'Escribí el código de área sin 0 y el número sin 15 (10 dígitos). Ej.: 11 5466 1930.' };
    return { ok: true, value: '+549' + d };
  }
  if (type === 'email') {
    const e = s.toLowerCase();
    if (e.length > 120 || !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e)) return { ok: false, error: 'Revisá el email, parece incompleto.' };
    return { ok: true, value: e };
  }
  if (type === 'instagram') {
    let u = s.replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '').toLowerCase();
    if (!/^[a-z0-9._]{1,30}$/.test(u)) return { ok: false, error: 'El usuario de Instagram solo puede tener letras, números, puntos y guiones bajos.' };
    return { ok: true, value: '@' + u };
  }
  return { ok: false, error: 'Elegí cómo querés que te contactemos.' };
}
