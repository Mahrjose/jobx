// Getting text out of files, and putting what the LLM found in a CV into the profile.
let reader;
/** The text of a PDF (base64). Runs in the browser. A scanned PDF has no text and gives ''. */
export async function pdfText(data){
  reader ||= import('/pdf.js').then(lib => { lib.GlobalWorkerOptions.workerSrc = '/pdf-worker.js'; return lib });
  const lib = await reader, task = lib.getDocument({data: Uint8Array.from(atob(data), c => c.charCodeAt(0)), isEvalSupported: false, disableFontFace: true, useSystemFonts: false});
  try {
    const pdf = await task.promise, pages = [];
    for (let n = 1; n <= Math.min(pdf.numPages, 30); n++){
      const page = await pdf.getPage(n), {items} = await page.getTextContent();
      const links = (await page.getAnnotations()).map(a => a.url).filter(u => /^https?:/.test(u || '')); // links behind words like "GitHub"
      pages.push(items.map(i => i.str + (i.hasEOL ? '\n' : '')).join('') + (links.length ? '\nLinks: ' + [...new Set(links)].join(' ') : ''));
    }
    return pages.join('\n\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  } finally { task.destroy() }
}
/** The words of a saved web page or a plain text file. */
export function plainText(text, name){
  if (!/\.html?$/i.test(name)) return text.trim();
  const page = new DOMParser().parseFromString(text, 'text/html');
  for (const e of page.querySelectorAll('script,style,nav,footer,noscript')) e.remove();
  for (const e of page.querySelectorAll('p,li,br,div,h1,h2,h3,h4,tr')) e.append('\n');
  return page.body.textContent.replace(/[ \t]+/g, ' ').replace(/\s*\n\s*\n\s*/g, '\n\n').trim();
}

const flat = v => String(v ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const SAME = { // which fields say that it is the same entry
  experience: (a, b) => flat(a.company) === flat(b.company) && (flat(a.role) === flat(b.role) || (a.from && a.from === b.from)),
  education: (a, b) => flat(a.school) === flat(b.school) && (a.degree === b.degree || flat(a.field) === flat(b.field)),
  projects: (a, b) => flat(a.name) === flat(b.name), languages: (a, b) => flat(a.name) === flat(b.name), certificates: (a, b) => flat(a.name) === flat(b.name)
};
const NAMES = {experience: ['job', 'jobs'], education: ['education entry', 'education entries'], projects: ['project', 'projects'], languages: ['language', 'languages'], certificates: ['certificate', 'certificates'], skills: ['skill', 'skills']};
/** Adds what is new and fills empty fields. What you typed yourself always stays. Returns short texts about what was added. */
export function fillProfile(profile, found, newId){
  const said = [], count = (kind, n) => n && said.push(`${n} ${NAMES[kind][n === 1 ? 0 : 1]}`);
  const text = v => typeof v === 'string' ? v.trim() : v;
  const date = v => /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(v) ? v : '';
  for (const kind of Object.keys(SAME)){
    let added = 0;
    for (const raw of found[kind] || []){
      const entry = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, ['from', 'to', 'when', 'until'].includes(k) ? date(text(v)) : text(v)]).filter(([, v]) => v !== '' && v !== false && v != null));
      if (entry.now) delete entry[kind === 'experience' ? 'to' : ''];
      if (!(entry.company || entry.role || entry.school || entry.field || entry.name)) continue;
      const old = profile[kind].find(e => SAME[kind](e, entry));
      if (old){ for (const [k, v] of Object.entries(entry)) if (!old[k] && !(k === 'to' && old.now) && !(k === 'now' && old.to)) old[k] = v }
      else { profile[kind].push({id: newId(), ...entry}); added++ }
    }
    count(kind, added);
  }
  const skills = (found.skills || []).map(text).filter(s => s && s.length <= 60), have = new Set(profile.skills.map(flat)), fresh = [];
  for (const s of skills) if (!have.has(flat(s))){ have.add(flat(s)); fresh.push(s) }
  profile.skills.push(...fresh);
  count('skills', fresh.length);
  const links = (found.links || []).map(text).filter(l => /^(https?:\/\/|[\w-]+\.[\w.-]+\/)/i.test(l) && !flat(profile.links).includes(flat(l.replace(/^https?:\/\/(www\.)?/i, ''))));
  if (links.length){ profile.links = [profile.links.trim(), ...links].filter(Boolean).join('\n'); said.push(links.length === 1 ? '1 link' : `${links.length} links`) }
  for (const [key, name] of [['about', 'Summary'], ['extra', 'Additional Information']]) if (!profile[key].trim() && text(found[key])){ profile[key] = text(found[key]); said.push(name) }
  return said;
}
