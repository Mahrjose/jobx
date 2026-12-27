// Getting data out of web pages.
const NAMES = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', euro: '€', ndash: '–', mdash: '—', bull: '•', hellip: '…', bdquo: '„', ldquo: '“', rdquo: '”', sbquo: '‚', lsquo: '‘', rsquo: '’', laquo: '«', raquo: '»', middot: '·', shy: '', copy: '©', reg: '®', deg: '°', sect: '§',
  auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç'};
export const unescape = text => text.replace(/&(?:#(\d{1,7})|#[xX]([\da-fA-F]{1,6})|(\w{2,8}));/g, (all, number, hex, name) => {
  if (name) return Object.hasOwn(NAMES, name) ? NAMES[name] : all;
  const code = number ? +number : parseInt(hex, 16);
  return code > 31 && code < 0x110000 && !(code >= 0xd800 && code < 0xe000) ? String.fromCodePoint(code) : ' ';
});
/** HTML as plain text: one line per heading and paragraph, "- " for list items. */
export function plain(html){
  const lines = [''];
  html = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1\s*>/gi, '');
  for (const piece of html.split(/(<\/?[a-zA-Z][^>]*>)/)){
    const tag = piece.match(/^<(\/?)([a-zA-Z][a-zA-Z0-9]*)/);
    if (!tag) lines[lines.length - 1] += unescape(piece.replace(/\s+/g, ' '));
    else if (/^(p|div|br|ul|ol|li|h[1-6]|tr|section|article)$/i.test(tag[2])){
      const item = !tag[1] && tag[2].toLowerCase() === 'li';
      if (tag[1] || item || lines.at(-1).trim() !== '-') lines.push(item ? '- ' : '');
    }
  }
  return lines.map(l => l.replace(/\s+/g, ' ').trim()).filter(l => l && l !== '-').join('\n');
}
/** Every link of a page with the lines of text inside it. */
export function links(html, base){
  return [...html.matchAll(/<a\s[^>]*?href\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/a\s*>/gi)].flatMap(([, a, b, inside]) => {
    try { return [{url: new URL(unescape((a ?? b).trim()), base), lines: unescape(inside.replace(/<!--[\s\S]*?-->/g, '').replace(/<(svg|script|style)\b[\s\S]*?<\/\1\s*>/gi, '').replace(/<[^>]*>/g, '\n')).split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean)}] } catch { return [] }
  });
}
/** The data about a job that many sites hide in their pages for search engines (schema.org JobPosting). */
export function posting(html){
  const walk = v => !v || typeof v !== 'object' ? null : Array.isArray(v) ? v.map(walk).find(Boolean) || null : [v['@type']].flat().includes('JobPosting') ? v : walk(v['@graph']) || walk(v.mainEntity);
  for (const [, text] of html.matchAll(/<script[^>]*type\s*=\s*["']?application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) try { const found = walk(JSON.parse(text.replace(/[\u0000-\u001f]+/g, ' '))); if (found) return found } catch { /* the next one, then */ }
  return null;
}
/** Reads a piece of JavaScript data that starts at a position in a page, like {a:1,"b c":[void 0,"\u003Cp>"]}. Only data: it never runs anything. */
export function literal(code, at = 0){
  let i = at;
  const fail = () => { throw new Error(`unreadable data at letter ${i - at}`) }, space = () => { while (/\s/.test(code[i])) i++ };
  const word = pattern => { pattern.lastIndex = i; const m = pattern.exec(code); if (m) i = pattern.lastIndex; return m?.[0] };
  const string = () => { const raw = word(/"(?:[^"\\]|\\[\s\S])*"/y) ?? fail(); return JSON.parse(raw.replace(/\\(?:x([\da-fA-F]{2})|([^"\\/bfnrtu]))/g, (_, hex, c) => hex ? '\\u00' + hex : c).replace(/[\u0000-\u001f]/g, ' ')) };
  const value = depth => {
    space();
    if (depth > 40) fail();
    if (code[i] === '"') return string();
    if (code[i] === '{' || code[i] === '['){
      const list = code[i] === '[', end = list ? ']' : '}', out = list ? [] : {};
      i++;
      for (space(); code[i] !== end; space()){
        if (list) out.push(value(depth + 1));
        else {
          const key = code[i] === '"' ? string() : word(/[\w$]+/y) ?? fail();
          space();
          if (code[i++] !== ':') fail();
          Object.defineProperty(out, key, {value: value(depth + 1), enumerable: true, configurable: true, writable: true});
        }
        space();
        if (code[i] === ',') i++; else if (code[i] !== end) fail();
      }
      i++;
      return out;
    }
    if (word(/void 0|undefined|null/y)) return null;
    const bool = word(/true|false/y);
    if (bool) return bool === 'true';
    const date = word(/new Date\(\s*("[^"]*"|-?\d+)\s*\)/y);
    if (date) return new Date(JSON.parse(date.slice(date.indexOf('(') + 1, -1))).toISOString();
    return +(word(/-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/iy) ?? fail());
  };
  return value(0);
}
