// Where a job is, for somebody who does not know every small town: next to it stands the city everybody knows.
import {townOf} from '../silver/town.js';

/** The big cities, and what the board calls them if not the same. lake.cities knows where they are, both lists have to match. */
export const CITIES = {'Koblenz': '', 'Bonn': '', 'Köln': 'Cologne', 'Düsseldorf': '', 'Mainz': '', 'Wiesbaden': '', 'Frankfurt am Main': 'Frankfurt', 'Darmstadt': '', 'Trier': '', 'Aachen': '', 'Dortmund': '', 'Essen': '', 'Duisburg': '', 'Bochum': '', 'Wuppertal': '', 'Münster': '', 'Bielefeld': '', 'Kassel': '', 'Saarbrücken': '', 'Mannheim': '', 'Heidelberg': '', 'Karlsruhe': '', 'Stuttgart': '', 'Freiburg im Breisgau': 'Freiburg', 'Ulm': '', 'Augsburg': '', 'München': 'Munich', 'Regensburg': '', 'Nürnberg': 'Nuremberg', 'Würzburg': '', 'Hannover': 'Hanover', 'Braunschweig': '', 'Bremen': '', 'Hamburg': '', 'Kiel': '', 'Lübeck': '', 'Rostock': '', 'Magdeburg': '', 'Berlin': '', 'Leipzig': '', 'Dresden': '', 'Erfurt': ''};

/** {place, city}: the town as the board shows it, and the big city it is close to (nearest comes from the database). city is null if the town is one itself, or if none is close. */
export function whereIs(town, nearest){
  const name = townOf(town) || '';
  if (Object.hasOwn(CITIES, name)) return {place: CITIES[name] || name, city: null};
  if (!name || !nearest || Object.keys(CITIES).some(c => name.startsWith(c + '-'))) return {place: name, city: null};
  return {place: name, city: CITIES[nearest] || nearest};
}
/** Does a text name one of the big cities? */
export const namesCity = text => Object.keys(CITIES).some(c => new RegExp(`(?<!\\p{L})${c.split(' ')[0]}(?!\\p{L})`, 'u').test(text));
