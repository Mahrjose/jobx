// Towns and streets the way people write them. Sites add rivers, districts and countries: "Bendorf, Rhein", "Kettig bei Koblenz am Rhein", "Berlin, Germany".
import {quote} from './text.js';

const ABROAD = /,\s*(?:Netherlands|Belgium|Luxembourg|France|Austria|Switzerland|Poland|Denmark|Czechia|Italy|Spain|Portugal|Sweden|Norway|Finland|Ireland|United Kingdom|Canada|United States|Israel)$/i, SMALL = /^(?:am|an|auf|bei|der|dem|den|im|in|ob|vor|und)$/;
const HALVES = {'Ransbach Baumbach': 'Ransbach-Baumbach', 'Walldor': 'Walldorf' /* the career pages of SAP cut it off */};

/** The town without what only the site needs. What lies abroad keeps its country. null if there is none. */
export function townOf(name){
  let town = (name || '').replace(/\s+/g, ' ').trim();
  if (!town || /^(?:bundesweit|deutschlandweit|diverse|verschiedene)\b/i.test(town)) return null;
  if (!ABROAD.test(town)) town = town.replace(/,.*$/, '').replace(/ bei .*$/, '').replace(/ am Rhein$/, '').replace(/ \((?!Saale\)).*$/, '').replace(/ \/ .*$/, '').trim() || town;
  town = town.replace(/(^|-)(\p{Ll}+)/gu, (all, before, word) => SMALL.test(word) ? all : before + word[0].toUpperCase() + word.slice(1));
  return HALVES[town] || town;
}

/** "Reinigungskraft (m/w/d) in Löf gesucht": some agencies give the address of their office, and the place of the job only in the title. null if the title names no other town. */
export function townInTitle(title, town, text = ''){
  const place = text.match(/(?<!\p{L})(?:Arbeits|Einsatz)ort\s*:?[ \t]+((?:Bad |Sankt |St\. )?\p{Lu}[\p{L}-]{3,})/u)?.[1]; // the text says it, and the title too: then there is no doubt
  const named = place && (title || '').includes(place) ? place : (title || '').match(/\sin\s+(\p{Lu}[\p{L}-]+(?:[ /](?:am |an der |bei )?\p{Lu}[\p{L}-]+)?)\s+gesucht\W*$/u)?.[1], own = townOf(town);
  return named && !/^(?:Teilzeit|Vollzeit|Festanstellung|Minijob|Dauerstellung)/i.test(named) && own && !named.includes(own) && !own.includes(named) ? named : null;
}

const NO_STREET = /^(?:deutschland|germany|ortsteil\b.*|bundesweit)$/i;
/** The street of the ad, if it is one. */
export const streetOf = street => street && !NO_STREET.test(street.trim()) ? street.trim() : null;

const KIND = '(?:[Ss]traße|[Ss]trasse|[Ss]tr\\.|[Ww]eg|[Pp]latz|[Aa]llee|[Rr]ing|[Gg]asse|[Uu]fer|[Dd]amm)', NUMBER = '\\d{1,4}\\s?[a-z]?(?:\\s?[-–/]\\s?\\d{1,4}\\s?[a-z]?)?(?![\\d])';
// "Hauptstraße", "Obere Gartenstraße", "Moselweißer Str.", "Am Wall"
const STREET = `(?:(?:Obere|Untere|Alte|Neue|Große|Kleine|\\p{Lu}\\p{L}+er) )?\\p{Lu}[\\p{L}-]*${KIND}|\\p{Lu}[\\p{L}-]+ ${KIND}|(?:Am|Im|An der|An den|Auf der|Auf dem|In der|In den|Zum|Zur) \\p{Lu}[\\p{L}-]+`;
/** The street in the text of an ad, but only right in front of the postcode the ad gives for the job. Other addresses are head offices. {street, quote} or null. */
export function streetIn(text, postcode){
  if (!/^\d{5}$/.test(postcode || '')) return null;
  const m = text.match(new RegExp(`(?<![\\p{L}-])(${STREET})\\s*(${NUMBER})\\s*[,|·]?\\s*(?:D-)?${postcode}(?!\\d)`, 'u'));
  return m && {street: `${m[1]} ${m[2].trim()}`, quote: quote(text, m)};
}
