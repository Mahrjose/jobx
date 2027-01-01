// How far is too far. Every day only as far as the limit in the Matching tab. If the office is only needed on a few days, up to three hours by regional train. The same for a job of the own field that doesn't say how often: then it has to be asked.
import {officeDays} from '../silver/office.js';
import {townOf} from '../silver/town.js';

const FEW = 5, HOURS = 3; // days a month, and hours one way
/** Minutes from Koblenz Hbf to the main station with regional trains, S-Bahn and tram only, so with the Deutschlandticket. The fastest connection between 7 and 8:15 on a Tuesday, from the timetables of Transitous, for January and February 2027. While there is construction work it takes longer. */
const MINUTES = {'Koblenz': 0, 'Cochem': 47, 'Bonn': 58, 'Bingen am Rhein': 67, 'Bad Kreuznach': 68, 'Limburg an der Lahn': 80, 'Mainz': 83, 'Köln': 84, 'Trier': 96, 'Siegburg': 97, 'Leverkusen': 105, 'Wiesbaden': 109, 'Darmstadt': 114, 'Euskirchen': 114, 'Düsseldorf': 115, 'Kaiserslautern': 117, 'Neuss': 119, 'Rüsselsheim am Main': 122, 'Düren': 128, 'Frankfurt am Main': 129, 'Duisburg': 131, 'Solingen': 133, 'Mönchengladbach': 139, 'Oberhausen': 139, 'Worms': 139, 'Bensheim': 141, 'Wuppertal': 144, 'Luxembourg': 149, 'Luxemburg': 149, 'Essen': 150, 'Wetzlar': 150, 'Hanau': 153, 'Aachen': 155, 'Offenbach am Main': 155, 'Eschborn': 160, 'Gießen': 160, 'Gelsenkirchen': 162, 'Bad Homburg vor der Höhe': 164, 'Mannheim': 165, 'Saarbrücken': 167, 'Hagen': 169, 'Bochum': 171, 'Krefeld': 171, 'Ludwigshafen am Rhein': 171, 'Aschaffenburg': 172, 'Heidelberg': 186, 'Dortmund': 187, 'Speyer': 189, 'Marburg': 197, 'Walldorf': 204, 'Hamm': 207, 'Karlsruhe': 226, 'Siegen': 235, 'Fulda': 235, 'Münster': 245, 'Bielefeld': 266, 'Würzburg': 267};
/** More than four and a half hours with these trains. */
const FAR = ['Kassel', 'Stuttgart', 'Freiburg im Breisgau', 'Ulm', 'Hannover', 'Nürnberg', 'Braunschweig', 'Bremen', 'Augsburg', 'Erfurt', 'Hamburg', 'München', 'Regensburg', 'Magdeburg', 'Leipzig', 'Berlin', 'Lübeck', 'Kiel', 'Dresden', 'Rostock'];
/** "Limburg an der Lahn" and "Limburg" are one place. */
const base = name => /\bOder\b/.test(name) ? name : name.replace(/,.*$| (?:am|an der|vor der|im) .+$/, '');
const TRAIN = Object.fromEntries([...Object.entries(MINUTES).map(([n, m]) => [base(n), m / 60]), ...FAR.map(n => [base(n), 5])]);
/** city: the closest big city, from the database. A town next to it takes longer, because of the change. */
export function trainHours({town, city, km}){
  const name = base(townOf(town) || ''), next = base(city || '');
  return Object.hasOwn(TRAIN, name) ? TRAIN[name] : Object.hasOwn(TRAIN, next) ? Math.max(TRAIN[next] + .5, km ? km / 90 : 0) : km == null ? null : .5 + km / 60;
}
const hours = h => `${Math.max(.5, Math.round(h * 2) / 2)} h by train`, often = days => days >= 4 ? 'about 1 day a week' : days < 2 ? 'about 1 day a month' : `about ${Math.round(days)} days a month`;
/** {far, why, few, ask}. ask: far, the own field, and the ad says nothing about the days in the office. far: the way is too long for how often it is needed. few: far, but only on a few days, so it works. Only for work that is done at home for the rest: a job of one day a week in a shop is not worth three hours. */
export function reach(job, limit){
  const {workplace: at, km} = job, told = officeDays(job.office || job.proof?.office), office = ['hybrid', 'remote'].includes(at) ? told : null, days = office && office.days * (office.share && job.kinds?.includes('werkstudent') ? .5 : 1); // a Werkstudent works half a week
  if (!+limit || km == null || +km <= +limit || (at === 'remote' && !office)) return {far: false};
  if (!told && job.track === 'tech' && at !== 'onsite' && trainHours(job) <= HOURS) return {far: false, ask: `Ask about office days: not stated, about ${hours(trainHours(job))}`};
  if (!office || days > FEW) return {far: true, why: `${km < +limit + 1 ? (+km).toFixed(1) : Math.round(km)} km away${job.track === 'tech' && trainHours(job) <= HOURS ? `, about ${hours(trainHours(job))}` : ''}, the limit is ${limit}`};
  const h = trainHours(job);
  return h <= HOURS ? {far: false, few: `Office only ${often(days)}, about ${hours(h)}`} : {far: true, why: `${Math.round(km)} km away, the limit is ${HOURS} h by train`};
}
