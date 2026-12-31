// The number on the page. The ranking calculates a fit, and the comparison by the Advisor can come to another result. Then the number follows the assessment, so both say the same.
/** Assessment -> the range its number lies in. Within it, the calculated fit decides. */
const RANGE = {first: [85, 100], good: [65, 85], maybe: [40, 65], skip: [0, 35]};
const raw = job => job.fits ?? job.match?.score ?? null;
/** 0 to 100, or null without a ranking. */
export function fitOf(job){
  const fit = raw(job), range = RANGE[job.judge?.verdict];
  return fit == null || !range || job.match?.verdict === 'sunk' ? fit : Math.round(range[0] + (range[1] - range[0]) * Math.min(100, fit) / 100);
}
/** What "Best match" sorts by: the order of the ranking, where the age of the ad counts too, changed by as much as the number. */
export const orderOf = job => job.match?.score == null ? -1 : raw(job) ? job.match.score * fitOf(job) / raw(job) : job.match.score;
