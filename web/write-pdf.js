// Writes a PDF of a CV or a letter: A4, real text that can be selected and read by the systems of employers. Needs no library.
// Uses the two fonts every PDF reader has, Helvetica and its bold, with their official widths for the characters 32 to 255.
const WIDTHS = [`278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584 350 556 350 222 556 333 1000 556 556 333 1000 667 333 1000 350 611 350 350 222 222 333 333 350 556 1000 333 1000 500 333 944 350 500 667 278 333 556 556 556 556 260 556 333 737 370 556 584 333 737 333 400 584 333 333 333 556 537 278 333 333 365 556 834 834 834 611 667 667 667 667 667 667 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 500 556 556 556 556 278 278 278 278 556 556 556 556 556 556 556 584 611 556 556 556 556 500 556 500`, `278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584 350 556 350 278 556 500 1000 556 556 333 1000 667 333 1000 350 611 350 350 278 278 500 500 350 556 1000 333 1000 556 333 944 350 500 667 278 333 556 556 556 556 280 556 333 737 370 556 584 333 737 333 400 584 333 333 333 611 556 278 333 333 365 556 834 834 834 611 722 722 722 722 722 722 1000 722 667 667 667 667 278 278 278 278 722 722 778 778 778 778 778 584 778 722 722 722 722 667 667 611 556 556 556 556 556 556 889 556 556 556 556 556 278 278 278 278 611 611 611 611 611 611 611 584 611 611 611 611 611 556 611 556`].map(w => w.split(' ').map(Number));
const EXTRA = {'€': 128, '‚': 130, '„': 132, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, 'Š': 138, 'š': 154, 'Ž': 142, 'ž': 158, 'œ': 156};
const LIKE = {'Ł': 'L', 'ł': 'l', 'Đ': 'D', 'đ': 'd', '→': '>', '⇒': '>', '−': '-', '‐': '-', '‑': '-', '―': '–', '●': '•', '▪': '•', '✓': '•', '\u200b': '', '\u00ad': ''};
const PAGE = [595.28, 841.89], BLUE = '0.11 0.36 0.85', INK = '0.09 0.12 0.18', SOFT = '0.33 0.38 0.46';

/** A text as the bytes of the font. A letter it does not have loses its accent, or becomes a "?". */
const bytes = text => [...String(text).normalize('NFC')].flatMap(c => {
  const n = c.codePointAt(0);
  if (c in LIKE) return bytes(LIKE[c]);
  if (EXTRA[c]) return EXTRA[c];
  if ((n >= 32 && n < 127) || (n >= 160 && n < 256)) return n;
  if (/\s/.test(c)) return 32;
  const plain = c.normalize('NFKD').replace(/\p{M}/gu, '');
  return plain && plain !== c ? bytes(plain) : 63;
});
const wide = (text, size, bold) => bytes(text).reduce((sum, b) => sum + WIDTHS[bold ? 1 : 0][b - 32], 0) * size / 1000;
const literal = text => `(${bytes(text).map(b => b === 40 || b === 41 || b === 92 ? '\\' + String.fromCharCode(b) : b < 127 ? String.fromCharCode(b) : '\\' + b.toString(8)).join('')})`;

function paper({left = 56, right = 56, top = 52, bottom = 50}){
  const pages = [], width = PAGE[0] - left - right;
  let ops, links, y;
  const next = () => { ops = []; links = []; pages.push({ops, links}); y = PAGE[1] - top };
  next();
  const room = h => { if (y - h < bottom) next() };
  const put = (text, x, size, {bold = false, color = INK} = {}) => ops.push(`BT /F${bold ? 2 : 1} ${size} Tf ${color} rg ${x.toFixed(2)} ${y.toFixed(2)} Td ${literal(text)} Tj ET`);
  /** Breaks a text into lines that fit. A word that is too long alone is cut. */
  const lines = (text, size, bold, space) => {
    const out = [];
    let line = '';
    for (let word of String(text).split(/\s+/).filter(Boolean)){
      while (wide(word, size, bold) > space){ let n = word.length - 1; while (n > 1 && wide(word.slice(0, n), size, bold) > space) n--; if (line){ out.push(line); line = '' } out.push(word.slice(0, n)); word = word.slice(n) }
      const more = line ? `${line} ${word}` : word;
      if (wide(more, size, bold) > space){ out.push(line); line = word } else line = more;
    }
    if (line) out.push(line);
    return out;
  };
  const text = (t, {size = 10, bold = false, color = INK, indent = 0, gap = 1.42, less = 0, after = 0} = {}) => { for (const line of lines(t, size, bold, width - indent - less)){ room(size * gap); y -= size * gap; put(line, left + indent, size, {bold, color}) } y -= after };
  return {
    text, room, space: h => { y -= h },
    /** Something on the left, something on the right of the same line. */
    pair(a, b, o = {}){ const size = o.size || 10, w = b ? wide(b, size - .5, false) + 12 : 0, at = lines(a, size, true, width - w); room(size * 1.42 * at.length + 12); at.forEach((line, i) => { y -= size * 1.42; put(line, left, size, {bold: true}); if (!i && b) put(b, left + width - w + 12, size - .5, {color: SOFT}) }) },
    point(t){ const all = lines(t, 10, false, width - 13); all.forEach((line, i) => { room(14); y -= 14; if (!i) put('•', left + 2, 10, {color: BLUE}); put(line, left + 13, 10) }); y -= 1 },
    title(t){ room(52); y -= 25; put(t.toUpperCase(), left, 10.5, {bold: true, color: BLUE}); y -= 5; ops.push(`${BLUE} RG 0.8 w ${left} ${y.toFixed(2)} m ${(left + width).toFixed(2)} ${y.toFixed(2)} l S`); y -= 2 },
    right(t, size = 10){ y -= size * 1.42; put(t, left + width - wide(t, size, false), size) },
    /** Parts in one line, each may be a link: [text, url?]. */
    row(parts, size = 9.5){ let x = left; y -= size * 1.5; parts.forEach(([t, url], i) => { const lead = i ? '  ·  ' : '', w = wide(lead + t, size, false); if (x + w > left + width){ x = left; y -= size * 1.5 } const show = x === left ? t : lead + t, s = wide(show, size, false); put(show, x, size, {color: SOFT}); if (url) links.push([x, y - 2, x + s, y + size, url]); x += s }) },
    /** The finished file. */
    file(title){
      const objects = [], add = body => objects.push(body), kids = pages.map((_, i) => `${6 + i * 2} 0 R`).join(' ');
      const annot = l => `<</Type/Annot/Subtype/Link/Rect[${l.slice(0, 4).map(n => n.toFixed(1)).join(' ')}]/Border[0 0 0]/A<</S/URI/URI ${literal(l[4])}>>>>`;
      add('<</Type/Catalog/Pages 2 0 R>>'); add(`<</Type/Pages/Kids[${kids}]/Count ${pages.length}>>`);
      for (const f of ['Helvetica', 'Helvetica-Bold']) add(`<</Type/Font/Subtype/Type1/BaseFont/${f}/Encoding/WinAnsiEncoding>>`);
      add(`<</Title ${literal(title)}/Creator(jobx)>>`);
      pages.forEach((p, i) => { const body = p.ops.join('\n'); add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${PAGE.join(' ')}]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${7 + i * 2} 0 R/Annots[${p.links.map(annot).join('')}]>>`); add(`<</Length ${body.length}>>\nstream\n${body}\nendstream`) });
      let out = '%PDF-1.4\n';
      const at = objects.map((body, i) => { const here = out.length; out += `${i + 1} 0 obj\n${body}\nendobj\n`; return here }), start = out.length;
      out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map(n => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${objects.length + 1}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${start}\n%%EOF`;
      return Uint8Array.from(out, c => c.charCodeAt(0));
    }
  };
}

export const TITLES = {en: {summary: 'Profile', experience: 'Experience', projects: 'Projects', education: 'Education', skills: 'Skills', languages: 'Languages', certificates: 'Certificates'},
  de: {summary: 'Profil', experience: 'Berufserfahrung', projects: 'Projekte', education: 'Ausbildung', skills: 'Kenntnisse', languages: 'Sprachen', certificates: 'Zertifikate'}};
export const span = (from, to) => [from, to].filter(Boolean).join(' – ');
/** What stands under the name: [text, link?]. */
export const headOf = c => [[c.town], [c.phone], [c.email, c.email && `mailto:${c.email}`], ...(c.links || []).map(l => [l.replace(/^https?:\/\/(?:www\.)?|\/$/g, ''), /^https?:/.test(l) ? l : `https://${l}`])].filter(([t]) => t);

export function cvPdf(doc, contact, language){
  const p = paper({}), t = TITLES[language] || TITLES.en;
  p.text(contact.name || '', {size: 21, bold: true, gap: 1.05});
  if (doc.headline) p.text(doc.headline, {size: 11.5, color: BLUE, gap: 1.6});
  const head = headOf(contact);
  if (head.length) p.row(head);
  if (doc.summary){ p.title(t.summary); p.text(doc.summary) }
  if (doc.experience.length){ p.title(t.experience); doc.experience.forEach((e, i) => { if (i) p.space(6); p.pair(e.role || e.company, span(e.from, e.to)); if (e.role) p.text([e.company, e.place].filter(Boolean).join(', '), {color: SOFT}); e.points.forEach(p.point) }) }
  if (doc.projects.length){ p.title(t.projects); doc.projects.forEach((e, i) => { if (i) p.space(4); p.pair(e.name, ''); if (e.tools) p.text(e.tools, {size: 9.5, color: SOFT}); e.points.forEach(p.point) }) }
  if (doc.education.length){ p.title(t.education); doc.education.forEach((e, i) => { if (i) p.space(4); p.pair(e.degree || e.school, span(e.from, e.to)); if (e.degree) p.text(e.school, {color: SOFT}); if (e.note) p.text(e.note, {size: 9.5}) }) }
  if (doc.skills.length){ p.title(t.skills); for (const s of doc.skills) p.text(`${s.group ? s.group + ': ' : ''}${s.items.join(', ')}`) }
  if (doc.languages.length){ p.title(t.languages); p.text(doc.languages.join(', ')) }
  if (doc.certificates.length){ p.title(t.certificates); doc.certificates.forEach(p.point) }
  return p.file(`CV ${contact.name || ''}`);
}
export function letterPdf(doc, contact, company, date){
  const p = paper({left: 70, right: 62, top: 58}), o = {size: 11, gap: 1.5};
  p.text(contact.name || '', {size: 14, bold: true});
  const head = headOf({...contact, links: []});
  if (head.length) p.row(head);
  p.space(34);
  if (company) p.text(company, o);
  p.space(18); p.right(date, 11); p.space(16);
  if (doc.subject) p.text(doc.subject, {...o, bold: true, after: 12});
  if (doc.greeting) p.text(doc.greeting, {...o, after: 9});
  for (const t of doc.paragraphs) p.text(t, {...o, after: 9});
  p.space(4);
  if (doc.closing) p.text(doc.closing, {...o, after: 24});
  p.text(contact.name || '', o);
  return p.file(doc.subject || 'Letter');
}
/** A CV without what was emptied in the window. */
export const whole = doc => { const c = structuredClone(doc), some = l => l.filter(t => String(t).trim()); for (const k of ['experience', 'projects']) c[k] = c[k].map(e => ({...e, points: some(e.points)})).filter(e => (e.role ?? e.name).trim() || e.points.length); c.education = c.education.filter(e => e.degree.trim() || e.school.trim()); c.certificates = some(c.certificates); return c };
