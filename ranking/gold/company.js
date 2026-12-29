// The name of a company as people know it. Ads carry the one from the commercial register: "ALDI SÜD Dienstleistungs- SE & Co. oHG" is ALDI SÜD.
// The full name stays in silver and in the details of a job. A "+" or "&" inside a name belongs to it.
import {namesCity} from './where.js';

// Chains whose official names are of no use to anybody.
const BRANDS = [[/^dm[- ]drogerie/i, 'dm'], [/^aldi süd\b/i, 'ALDI SÜD'], [/^aldi nord\b/i, 'ALDI Nord'], [/^rewe[- ]markt\b|^rewe$|^rewe group$/i, 'REWE'], [/^penny\b/i, 'PENNY'], [/^lidl\b/i, 'Lidl'], [/^kaufland\b/i, 'Kaufland'], [/^netto marken/i, 'Netto'], [/^norma lebensmittel/i, 'NORMA'], [/^ikea\b/i, 'IKEA'],
  [/^amazon\b/i, 'Amazon'], [/^dhl\b/i, 'DHL'], [/^dpd\b/i, 'DPD'], [/^ups\b/i, 'UPS'], [/^wolt\b/i, 'Wolt'], [/^randstad\b/i, 'Randstad'], [/^timepartner\b/i, 'TimePartner'], [/^ferchau\b/i, 'FERCHAU'], [/^motel one\b/i, 'Motel One'], [/^fraunhofer-gesellschaft\b/i, 'Fraunhofer'], [/^otto gmbh/i, 'OTTO'], [/^wisag\b/i, 'WISAG'], [/^xxxl\b/i, 'XXXLutz']];
const ONE = String.raw`(?:(?<!\p{L})(?:gem\.\s?|gemeinnützige\s|Gemeinn\.?\s))?GmbH|(?<!\p{L})(?:gGmbH|mbH|mbB|PartG|UG|SE|AG|KGaA|KG(?:\s?aA)?|Kg|o?OHG|oHG|GbR|eG|e\.\s?G\.|e\.\s?V\.?|a\.\s?G\.|VVaG|B\.\s?V\.|Ltd\.?|S\.à\.r\.l\.|e\.\s?K\.|e\.\s?Kfm\.?|i\.\s?G\.|WPG)(?!\p{L})`;
const LEGAL = new RegExp(String.raw`(?:(?<!\p{L})Stiftung\s(?=&\sCo))?(?:${ONE}|&\s?Co\b\.?)(?:\s*\(haftungsbeschränkt\))?(?:\s*(?:&|\+|u\.|und)?\s*(?:Co\b\.?)?\s*(?:${ONE}))*`, 'iu');
const OFFICE = /(?<!\p{L})(?:Zentrale|Hauptverwaltung|Unternehmenszentrale|Zweigniederlassung|Niederlassung|NL|GB|Abteilung|Abrechnungsstelle|Standort|Arbeitsstätte|Depot|German Branch|MH)(?!\p{L})/u;
const words = t => t.toLowerCase().match(/[\p{L}\d]+/gu) || [], tidy = t => t.replace(/\s+/g, ' ').replace(/^[\s,;:|–-]+|[\s,;:|–-]+$/g, '').replace(/\s+(?:und|&|\+|für|der|des)$/i, '').trim();
/** Is what follows the legal form only an office, a town, or the name once more? */
const idle = (tail, head) => OFFICE.test(tail) || namesCity(tail) || words(tail).every(w => words(head).some(h => w.startsWith(h) || h.startsWith(w)) || /^personaldienst/.test(w));

/** The short name. town: the one of the job, it says nothing about the company. */
export function companyOf(name, town){
  const full = (name || '').replace(/\s+/g, ' ').trim();
  if (!full) return '';
  const brand = BRANDS.find(([pattern]) => pattern.test(full));
  if (brand) return brand[1];
  let out = full.replace(/,?\s*\bInh(?:aber(?:in)?)?\b\s?[.:]*.*$/, '').replace(/^["„“»](.+?)["“”«].*$/, '$1').replace(/\s*\((?!haftung)[^)]*\)/g, '').replace(/(\p{L}{2,})GmbH/u, '$1 GmbH');
  const legal = out.match(LEGAL);
  if (legal && legal.index){
    // "Loh & Co. KG": here the "& Co." is part of the name
    const co = legal[0].match(/^&\s?Co\b\.?/i)?.[0] || '';
    let head = tidy(out.slice(0, legal.index)) + co, tail = tidy(out.slice(legal.index + legal[0].length).replace(LEGAL, ''));
    if (tail && (idle(tail, head) || (town && tail.includes(town)))) tail = '';
    head = head.replace(/(\p{L}{3,}|\d)[ -]\p{Lu}?\p{L}*(?:triebs|waltungs|leistungs|duktions|urations|anwalts)-?$|(.{2,}) Dienstleistung(?:en|sgruppe)?$/u, '$1$2');
    if (!/ (?:für|in|aus) \p{L}+$/u.test(head)) head = head.replace(/(.{2,}?)(?: (?:Deutschland|Germany|International|Holding))+$/, '$1');
    out = tidy(`${tidy(head)} ${tail}`);
  }
  // "Swizöl - Aachen", "Seniorenzentrum St. Josef | Koblenz"
  const [, first, last] = out.match(/^(.{2,}?)\s+[|–-]\s+(.+)$/) || [];
  if (last && (OFFICE.test(last) || namesCity(last) || last === town)) out = tidy(first);
  return tidy(out) || full;
}
