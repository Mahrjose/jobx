// How often somebody has to be in the office, if the ad says so. "Hybrid" alone says nothing: most of the time that is two or three days a week.
import {quote} from './text.js';

const NUMBER = {a: 1, an: 1, one: 1, once: 1, ein: 1, eine: 1, einen: 1, einem: 1, einmal: 1, two: 2, twice: 2, zwei: 2, zweimal: 2, three: 3, drei: 3, dreimal: 3, four: 4, vier: 4, five: 5, fünf: 5}, N = `\\d{1,2}|${Object.keys(NUMBER).filter(w => w.length > 2).join('|')}`;
const DAYS = new RegExp(`(?<![\\p{L}\\d])(?:(${N})\\s*(?:-|–|to|bis|or|oder)\\s*)?(${N})[\\s-]*(x\\s|mal|times|\\p{L}*(?:tage?n?|days?)(?!\\p{L}))?[^.,;\\d\\n]{0,45}?(?:(?:\\b(?:a|per|each|every)|(?<!\\p{L})(?:pro|die|im|in der|jede[nr]?))\\s+|/\\s?)(week|woche|month|monat)`, 'giu');
const OFFICE = /office|büro|präsenz|vor[\s-]ort|on-?\s?site|in person|in-person|attendance/i, HOME = /home[\s-]?office|mobile office|(?:from|at) home|zu hause|remote|mobil\p{L}*\s+(?:arbeit|work)\p{L}*/giu;
const SELDOM = /(?<!\p{L})(?:occasional|gelegentlich|sporadi|selten|rare)\p{L}*\s[^.;\n]{0,40}/giu, SHARE = /(\d{2,3})\s*%[\s-]*(?:home[\s-]?office|remote|mobil)/giu;
// "Bereitschaft zur regelmäßigen Arbeit vor Ort": no number, but more than now and then. Meetings and team days are not meant.
const OFTEN = /(?<!\p{L})(?:regelmäßig|überwiegend|hauptsächlich|regular|mainly|mostly)\p{L}*\s(?:(?!treff|meeting|team|event|workshop|home|remote|nicht|not\b)[^.,;:\d\n]){0,30}?(?:vor[\s-]ort|im büro|in präsenz|on-?\s?site|in (?:the|our) office)/giu;
// "Montags und donnerstags treffen wir uns vor Ort": the named days are the days in the office.
const NAMED = /(?:montag|dienstag|mittwoch|donnerstag|freitag|monday|tuesday|wednesday|thursday|friday)/giu;
const number = w => /^\d/.test(w) ? +w : NUMBER[w.toLowerCase()];

/** {days, share, quote}: the days a month in the office, share if it only names a part of the time ("80 % remote", then the days are those of a full week), or null if the ad doesn't say. If it says so more than once, the most counts. */
export function officeDays(text){
  const found = [], add = (days, m, share = false) => found.push({days, share, quote: quote(text, m)});
  for (const m of (text || '').matchAll(DAYS)){
    if (!m[3] && !/^(?:once|twice|\p{L}+mal)$/iu.test(m[2])) continue; // "20 hours in the office a week" are no days
    // Only the part of the sentence with the number: "3 days in the office & 2 days at home".
    const before = text.slice(Math.max(0, m.index - 60), m.index).split(/[.,;:&(\n]|\s(?:und|and)\s/).at(-1), after = text.slice(m.index + m[0].length, m.index + m[0].length + 60).split(/[.,;:&)\n]|\s(?:und|and)\s/)[0], clause = before + m[0] + after;
    if (!OFFICE.test(clause.replace(HOME, ' ')) || clause.replace(HOME, '\0').includes('\0')) continue;
    add(number(m[2]) * (/week|woche/i.test(m[4]) ? 4.35 : 1), m);
  }
  for (const m of (text || '').matchAll(SELDOM)) if (OFFICE.test(m[0].replace(HOME, ' '))) add(2, m);
  for (const m of (text || '').matchAll(SHARE)) if (+m[1] < 100) add((100 - m[1]) / 100 * 21.75, m, true);
  for (const m of (text || '').matchAll(OFTEN)) add(2 * 4.35, m); // two days a week at least
  for (const m of (text || '').matchAll(/[^.!?;\n]+/g)){
    const days = new Set((m[0].match(NAMED) || []).map(d => d.toLowerCase())).size, home = m[0].replace(HOME, '\0').includes('\0');
    if (days && !home && OFFICE.test(m[0]) && !/\d\s*(?:uhr|:\d\d)|telefon|erreichbar|interview|gespräch/i.test(m[0])) add((/(?:montag|monday)\w*\s*(?:bis|-|–|to)\s*(?:freitag|friday)/i.test(m[0]) ? 5 : days) * 4.35, m);
  }
  return found.sort((a, b) => b.days - a.days)[0] || null;
}
