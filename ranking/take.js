// What to take from a source: the filter that is set for it on the Manage page. {kinds, students, groups, german, km, only, never, abroad}, all optional.
// abroad: false is for companies that list their jobs of all countries. The page connector writes the country behind a town that is not in Germany.
// For the large sites there are two more, only in the database. tech_hours: jobs of the own field are taken up to so many hours by train, even if the ad doesn't say how often the office is needed. The ranking then says how far it is.
// located: a job in a town that isn't on the map yet waits until it is. Their ads come from all of Germany, and an unknown distance would let everything in.
// placed: a job that names no place and is not remote is left out. For boards that often only know the country.
// What an ad doesn't say is no reason to leave it out. Only "for students" needs a clear sign.
import {reach, trainHours} from './gold/reach.js';
import {LEVELS} from './silver/levels.js';

const KIND = {werkstudent: 'werkstudent', internship: 'internship', mini: 'mini', part: 'part', full: 'full', shifts: 'shifts', short: 'holiday'};
const NAME = {free: 'freelance', werkstudent: 'Werkstudent', internship: 'internship', mini: 'mini-job', part: 'part-time', full: 'full-time', shifts: 'single shifts', short: 'semester break job', phd: 'PhD position'}, GROUP = {service: 'service', tech: 'tech', other: 'for another field of study'};
/** "promoter" finds "Promoterin" too, but "hr" does not find "Lehrer". */
export const wordIn = (text, words) => (words || []).find(w => w.trim() && new RegExp(`(?<![\\p{L}\\d])${w.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'iu').test(text));

export const NOT_YET = 'The distance is not known yet';
const THESIS = /stud(?:ent|ierende)|abschlussarbeit|(?:master|bachelor)[\s-]?arbeit|\bthesis\b/i;
/** The part of the filter that only needs the title and the company, so the ad doesn't have to be opened. Returns the reason, or null. */
export function byWords({title, company}, take){
  if (!title || !take) return null;
  const never = wordIn(`${title}\n${company || ''}`, take.never);
  return never ? `Contains “${never}”` : take.only?.some(w => w.trim()) && !wordIn(title, take.only) ? 'None of the selected words is in the title' : null;
}
/** Why a job is not taken, or null. job: a job of silver with km. */
export function leftOut(job, take){
  if (job.unseen) return 'Offline before its source was shown';
  if (!take) return null;
  const words = byWords(job, take), kinds = job.kinds || [], level = l => LEVELS.indexOf(l);
  if (words) return words;
  if (take.kinds?.length && kinds.length && !kinds.some(k => take.kinds.includes(KIND[k]))) return `Is ${kinds.map(k => NAME[k] || k).join(', ')}`;
  if (take.students && /schüler|pupils/i.test(job.title || '') && !/stud/i.test(job.title)) return 'For school pupils only';
  if (take.students && !['werkstudent', 'internship'].some(k => kinds.includes(k)) && !job.enrolled && !THESIS.test(job.title || '')) return 'Not a student position';
  if (take.groups?.length && job.track && !take.groups.includes(job.track)) return `Is ${GROUP[job.track]}`;
  if (take.abroad === false && /, \p{Lu}/u.test(job.town || '')) return `Is in ${job.town}`;
  if (take.german && level(job.german) > level(take.german)) return `German above ${take.german}: ${job.german}`;
  if (take.placed && !job.town && job.workplace !== 'remote') return 'No place is stated';
  if (take.located && job.town && job.km == null && job.workplace !== 'remote') return NOT_YET;
  if (take.tech_hours && job.track === 'tech' && trainHours(job) != null && trainHours(job) <= +take.tech_hours) return null;
  if (reach(job, take.km).far) return `Farther than ${take.km} km`;
  return null;
}
