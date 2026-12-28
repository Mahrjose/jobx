// Splits the text of an ad into sections: facts, tasks, wants, offers, contact and about.
// The words stay the employer's own. Only the order and the layout change. A section is {kind, items},
// and an item is ["li", text], ["p", text] or ["h", text] for a sub-heading.
import {unescape} from '../html.js';
import {length, part, rx} from '../silver/text.js';

const r = String.raw;
const KINDS = [
  ['facts', r`^(?:(?:wochen|kern)?arbeitszeit(?:en|modell)?|(?:arbeits|einsatz)(?:ort|tage|zeit(?:en)?|beginn)|start(?:termin|datum)?|entgelt|vergütung|gehalt|stundenlohn|lohn|vertragsart|standort|befristung|beginn|eintrittstermin|eintrittsdatum`
    + r`|beschäftigungsdauer|umfang|stunden|wann|wo)\s*\??$`],
  ['offers', r`wir\s+(?:dir|ihnen|euch)?\s*bieten|bieten\s+(?:wir|dir|ihnen)|\bbieten$|von\s+uns\s+erwarten|dürfen\s+\w+\s+sich\s+freuen|benefits|vorteile|leistungen|unser\s+angebot|goodies`
    + r`|darauf\s+(?:kannst|können|darfst)|freu\w*\s+dich\s+auf|gute\s+gründe|warum\s+(?:wir|zu\s+uns)|we\s+offer|what\s+you(?:'ll|\s+will|\s+can)?\s+(?:get|expect)|das\s+gibt'?s`],
  ['wants', r`profil\b|anforderung|qualifikation|voraussetzung|bring(?:st|en|t)\s+(?:du|sie|ihr)|mitbring|das\s+(?:hast|bist)\s+du`
    + r`|wir\s+(?:erwarten|wünschen)|wünschen\s+wir|(?:du|sie)\s+bring\w+\s+mit|erfahrungsschatz|fähigkeiten|passt\s+(?:du\s+)?zu\s+uns|im\s+gepäck|[üu]berzeug|zeichnet\s+(?:dich|sie)\s+aus`
    + r`|wen\s+wir\s+suchen|requirements|your\s+profile|(?:what\s+)?you(?:'ll|\s+will)?\s+bring|who\s+you\s+are|kenntnisse`],
  ['tasks', r`aufgabe|tätigkeit|erwartet\s+(?:dich|sie|euch)|(?:dein|ihr)e?\s+(?:job|rolle|einsatz|arbeit)\b|das\s+machst\s+du|beweg(?:st|en)|dein\s+(?:beitrag|impact)`
    + r`|yours\s+to\s+own|was\s+(?:du|sie)\s+(?:machst|machen|tust|tun)|verantwortung|responsibilities|your\s+(?:tasks|role)|what\s+you(?:'ll|\s+will)?\s+(?:be\s+)?do|stellenbeschreibung`],
  ['contact', r`kontakt|bewerb|bewirb|ansprechpartner|interesse\b|interessiert|neugierig|klingt\s+(?:gut|spannend)|apply`],
  ['about', r`[üu]ber\s+uns|wer\s+wir\s+sind|wir\s+sind|arbeitgeber|unternehmen|about\s+us|firmenprofil`]].map(([kind, pattern]) => [kind, rx(pattern)]);
const ORDER = ['facts', 'tasks', 'wants', 'offers', 'contact', 'about'];
const REACH = rx(r`https?:\/\/|www\.|online-formular|\bbewerbung(?:en)?\b|[\w.+\-]+@[\w\-]+\.\w|bewerben\s+sie\s+sich|bewirb\s+dich|(?:ihre|deine)\s+bewerbung|(?:tel|telefon|mobil|whatsapp)\b[^\n]{0,12}\d{3}`);
const MARKS = '\u2022\u00b7\u25aa\u25ab\u25a0\u25cf\u25ba\u25b6\u27a4\u2713\u2714\u2705\u2611\u203a\u00bb\uf0b7';
const EMOJI = r`[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\u2190-\u21FF\uFE0F\u200D\u20E3]`, EMOJIS = new RegExp(EMOJI, 'gu');
const BULLET = new RegExp(`^\\s*(?:[-\u2013\u2014*>${MARKS}]+|${EMOJI}+|o\\s|\\d{1,2}[.)]\\s)\\s*(?=\\S)`, 'u');
const ABOUT_LIMIT = 1200;

const kindOf = heading => KINDS.find(([, pattern]) => pattern.test(heading))?.[0];
const clean = line => unescape(line.replace(/&(\d+;)/g, '&#$1')).replaceAll('\\', '').replace(EMOJIS, ' ')
  .replace(/[*#_`]+(?=\S)|(?<=\S)[*#_`]+(?=\s|$|:)/g, '').replace(/\s[*\\]+$/, '').replace(/\s+/g, ' ').trim();
const lower = line => /^\p{Ll}/u.test(line);
const words = text => text.trim().split(/\s+/).length;

const INLINE = rx(r`(?<=[.!?\s])((?:Über uns|Deine?|Ihre?|Das|Was|Wir|Unser\w*|Dein|Darauf|Kontakt\w*|Bewerbung\w*|Anforderung\w*|Aufgaben\w*|Voraussetzung\w*)\b[^.:!?\n]{0,60}):(?=\s*\S)`, 'g');
const CAPITALS = rx(r`(?<=[\w.!?)]) ((?:[A-ZÄÖÜ]{2,}[ &]+){1,5}[A-ZÄÖÜ]{2,})(?= [A-ZÄÖÜ][a-zäöü])`, 'g');
const DU = rx(r`(?<!dass)(?<!wenn)(?<!damit)(?<!weil)(?<!was)(?<!und)(?<!oder)(?<=[a-zäöüß]) (?=Du \w*st\b)`, 'g');
/** Gives inline headings and inline bullets a line of their own. */
function prepare(text){
  text = text.replace(INLINE, (all, heading) => kindOf(heading) ? `\n${heading}:\n` : all);
  // Some employers send one long block, with headings in capitals and no full stops.
  text = text.split('\n').map(line => length(line) <= 700 ? line : line.replace(CAPITALS, (all, heading) => heading.length >= 10 ? `\n${heading}:\n` : all).replace(DU, '\n- ')).join('\n');
  for (const mark of MARKS) if (text.split(mark).length > 2) text = text.replace(new RegExp(`\\s*${mark}\\s*`, 'g'), `\n${mark} `);
  return text;
}
const NEW_SENTENCE = rx(r`[.!?]\s+\w`), LABEL = rx(r`^([\w \/\-]{3,24}\??):\s*\S`), ANY_WORD = rx(r`\w`);
/** The heading in this line, or null. A heading is short and is not a sentence. */
function headingOf(raw, line){
  const marked = /^\s*(?:#{1,6}\s|\*\*.+\*\*\s*:?\s*$|__.+__\s*:?\s*$)/.test(raw), count = words(line), bare = line.replace(/[: ]+$/, '');
  if (!line || length(line) > 90 || /[.,;]$/.test(line)) return null;
  if (BULLET.test(raw) && !marked && !/[:?]$/.test(line)) return null;
  if (/:\s*\S/.test(line)) return null; // "Start: ab sofort" is a fact, not a heading
  if (!marked && (lower(line) || NEW_SENTENCE.test(line))) return null; // part of a sentence, or several of them
  return (line.endsWith(':') && count <= 10) || (marked && count <= 12) || (kindOf(line) && count <= 7) ? bare : null;
}

function split(text, title = ''){
  const found = {about: []}, same = clean(title).toLowerCase();
  let kind = 'about', open = false;
  for (const raw of prepare(text).split('\n')){
    const bullet = BULLET.test(raw), line = clean(bullet ? raw.replace(BULLET, '') : raw);
    if (!ANY_WORD.test(line)){ open = false; continue }
    if (line.toLowerCase() === same) continue;
    const heading = headingOf(raw, line);
    if (heading){
      const next = kindOf(heading);
      if (next){
        kind = next;
        found[kind] ||= [];
        // "Bewerbung an Frau M." is a heading and the information itself.
        if (kind === 'contact' && (words(heading) > 3 || (REACH.test(heading) && heading.includes('@')))) found[kind].push(['p', line]);
      } else found[kind].push(['h', heading]);
      open = false;
      continue;
    }
    if (kind === 'facts' && (length(line) > 140 || line.endsWith('?'))) kind = 'about'; // back to ordinary text
    const label = line.match(LABEL);
    if (label && kindOf(label[1]) === 'facts'){
      (found.facts ||= []).push(['li', line]);
      open = false;
      continue;
    }
    const items = found[kind], last = items.at(-1);
    if (last?.[0] === 'li' && words(last[1]) === 1 && !bullet && length(last[1]) < 12) last[1] += ' ' + line; // a bullet that broke after its first word
    else if (bullet) items.push(['li', line]);
    else if (open && last && last[0] !== 'h' && (lower(line) || (!/[.!?:]$/.test(last[1]) && length(last[1]) > 70))) last[1] += ' ' + line; // the sentence only wrapped onto a new line
    else items.push(['p', line]);
    open = true;
  }
  return found;
}

/** Drops repeats and empty sub-headings, and turns runs of short lines into bullets. */
function tidyItems(items, listy){
  const seen = new Set();
  let kept = items.filter(([, text]) => { const key = text.toLowerCase(); return !seen.has(key) && seen.add(key) }).map(item => [...item]);
  kept = kept.filter((item, i) => item[0] !== 'h' || (i + 1 < kept.length && kept[i + 1][0] !== 'h'));
  if (listy){
    const short = kept.map(([kind, text]) => kind === 'p' && length(text) < 130 && !/[.!?:]$/.test(text));
    kept.forEach((item, i) => { if (short[i] && (short[i - 1] || short[i + 1])) item[0] = 'li' });
  }
  return kept;
}
/** Breaks very long paragraphs after every few sentences. */
function readable(items){
  const result = [];
  for (const [kind, text] of items){
    if (kind !== 'p' || length(text) < 500){ result.push([kind, text]); continue }
    let now = '';
    for (const sentence of text.split(/(?<=[a-zäöüß)][.!?])\s+(?=[A-ZÄÖÜ])/)){
      if (now && length(now) + length(sentence) > 320){ result.push(['p', now]); now = '' }
      now = `${now} ${sentence}`.trim();
    }
    result.push(['p', now]);
  }
  return result;
}
function shorten(items, limit){
  const kept = [];
  let left = limit;
  for (let [kind, text] of items){
    if (left <= 0) break;
    if (length(text) > left){ const cut = part(text, 0, left), space = cut.lastIndexOf(' '); text = (space < 0 ? cut : cut.slice(0, space)) + '…' }
    kept.push([kind, text]);
    left -= length(text);
  }
  return kept;
}

export function sections(job){
  const found = split(job.text, job.title);
  // How to apply must not get lost at the end of the introduction.
  if (!found.contact?.length){
    const reach = ([kind, text]) => kind !== 'h' && length(text) < 400 && REACH.test(text);
    found.contact = found.about.filter(reach);
    found.about = found.about.filter(item => !reach(item));
  }
  const result = ORDER.map(kind => ({kind, items: tidyItems(found[kind] || [], ['facts', 'tasks', 'wants', 'offers'].includes(kind))})).filter(s => s.items.length).map(s => ({...s, items: readable(s.items)}));
  if (result.length > 1 && result.at(-1).kind === 'about') result.at(-1).items = shorten(result.at(-1).items, ABOUT_LIMIT);
  return result;
}
