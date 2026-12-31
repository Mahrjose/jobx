// How far is too far. Every day only as far as the limit in the Matching tab. If the office is only needed on a few days, up to three hours by train. The same for a job of his own field that doesn't say how often: then he has to ask.
import {officeDays} from '../silver/office.js';
import {townOf} from '../silver/town.js';

const FEW = 5, HOURS = 3; // days a month, and hours one way
/** About how long the train from Koblenz takes, in hours. Estimates, enough to tell Düsseldorf from Munich. */
const TRAIN = {'Koblenz': 0, 'Bonn': .6, 'Köln': 1, 'Mainz': 1, 'Wiesbaden': 1.3, 'Frankfurt am Main': 1.5, 'Trier': 1.5, 'Düsseldorf': 1.7, 'Wuppertal': 1.8, 'Duisburg': 1.9, 'Darmstadt': 1.9, 'Mannheim': 1.8, 'Aachen': 2, 'Essen': 2, 'Bochum': 2.2, 'Heidelberg': 2.1, 'Dortmund': 2.4, 'Karlsruhe': 2.4, 'Stuttgart': 2.6, 'Saarbrücken': 2.7, 'Münster': 2.8, 'Würzburg': 3, 'Freiburg im Breisgau': 3.2, 'Bielefeld': 3.3, 'Kassel': 3.3, 'Ulm': 3.6, 'Hannover': 3.9, 'Nürnberg': 4, 'Braunschweig': 4.5, 'Bremen': 4.2, 'Augsburg': 4.3, 'Erfurt': 4, 'Hamburg': 4.8, 'München': 4.9, 'Regensburg': 5, 'Magdeburg': 5.3, 'Leipzig': 5, 'Berlin': 5.6, 'Lübeck': 5.7, 'Kiel': 6.2, 'Dresden': 6.3, 'Rostock': 7};
/** city: the closest big city, from the database. A town next to it takes longer, because of the change. */
export function trainHours({town, city, km}){
  const name = townOf(town) || '';
  return Object.hasOwn(TRAIN, name) ? TRAIN[name] : Object.hasOwn(TRAIN, city || '') ? Math.max(TRAIN[city] + .7, km ? km / 90 : 0) : km == null ? null : .5 + km / 60;
}
const hours = h => `${Math.max(.5, Math.round(h * 2) / 2)} h by train`, often = days => days >= 4 ? 'about 1 day a week' : days < 2 ? 'about 1 day a month' : `about ${Math.round(days)} days a month`;
/** {far, why, few, ask}. ask: far, his own field, and the ad says nothing about the days in the office. far: he would never get there as often as needed. few: far, but only on a few days, so it works. Only for work that is done at home for the rest: a job of one day a week in a shop is not worth three hours. */
export function reach(job, limit){
  const {workplace: at, km} = job, told = officeDays(job.office || job.proof?.office), office = ['hybrid', 'remote'].includes(at) ? told : null, days = office && office.days * (office.share && job.kinds?.includes('werkstudent') ? .5 : 1); // a Werkstudent works half a week
  if (!+limit || km == null || +km <= +limit || (at === 'remote' && !office)) return {far: false};
  if (!told && job.track === 'tech' && at !== 'onsite' && trainHours(job) <= HOURS) return {far: false, ask: `Ask about office days: not stated, about ${hours(trainHours(job))}`};
  if (!office || days > FEW) return {far: true, why: `${km < +limit + 1 ? (+km).toFixed(1) : Math.round(km)} km away, the limit is ${limit}`};
  const h = trainHours(job);
  return h <= HOURS ? {far: false, few: `Office only ${often(days)}, about ${hours(h)}`} : {far: true, why: `${Math.round(km)} km away, the limit is ${HOURS} h by train`};
}
