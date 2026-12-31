// Rough monthly pay and take-home for a single student without children, tax class 1.
// Not a payslip. Church tax, holiday bonuses and other jobs are left out. The income tax
// table is the one for 2026; the one for 2027 was still a draft in December 2026.
const WEEKS_PER_MONTH = 13 / 3, MIDI_LIMIT = 2000, PENSION = 0.093, MINI_PENSION = 0.036;
const STUDENT_HOURS = 20; // up to here, students only pay into the pension fund
// Employee share: pension, health (with the average extra rate), care, unemployment.
export const FULL_SHARE = {2026: 0.093 + 0.073 + 0.0145 + 0.024 + 0.013};
const MINI_LIMIT = {2026: 603, 2027: 633};
const forYear = (table, year) => { const known = Object.keys(table).map(Number), past = known.filter(y => y <= year); return table[past.length ? Math.max(...past) : Math.min(...known)] };

/** Yearly income tax, § 32a EStG, table for 2026. */
export function incomeTax(taxable){
  const x = Math.trunc(Math.max(0, taxable));
  if (x <= 12348) return 0;
  if (x <= 17799){ const y = (x - 12348) / 10000; return Math.trunc((914.51 * y + 1400) * y) }
  if (x <= 69878){ const z = (x - 17799) / 10000; return Math.trunc((173.10 * z + 2397) * z + 1034.87) }
  return Math.trunc(0.42 * x - 11135.63);
}
/** Social insurance. Between the mini-job limit and 2,000 € only a part of the pay counts. */
export function contributions(gross, rate, year){
  const low = forYear(MINI_LIMIT, year);
  if (gross <= MIDI_LIMIT) gross = MIDI_LIMIT / (MIDI_LIMIT - low) * Math.max(0, gross - low);
  return gross * rate;
}
function takeHome(gross, mini, student, year){
  if (mini) return gross * (1 - MINI_PENSION);
  const social = contributions(gross, student ? PENSION : forYear(FULL_SHARE, year), year);
  return gross - social - incomeTax(12 * (gross - social) - 1230 - 36) / 12;
}
/** {gross, net, stated, why}, or null when pay or hours are missing. gross and net are [low, high] in whole euros per month. gross is null if the ad states net pay. */
export function estimate(job, year){
  const {pay, hours} = job, month = pay?.unit === 'month' ? pay : job.pay_month, stated = !!month;
  let amounts;
  if (month) amounts = [month.min, month.max];
  else if (pay?.unit === 'hour' && hours) amounts = [pay.min * hours.min * WEEKS_PER_MONTH, pay.max * hours.max * WEEKS_PER_MONTH];
  else return null;
  const limit = forYear(MINI_LIMIT, year), mini = job.mini || Math.max(...amounts) <= limit, notes = [];
  if (!stated) notes.push('Hourly pay × weekly hours × 4.33 weeks.');
  if (mini && Math.max(...amounts) > limit){
    amounts = amounts.map(a => Math.min(a, limit));
    notes.push(`Cut to the mini-job limit of ${limit} € a month.`);
  }
  if (pay?.net && !stated) return {gross: null, net: amounts.map(a => Math.round(a)), stated: false, why: [...notes, 'The ad states net pay, so no deductions apply.'].join(' ')};
  const student = !hours || hours.max <= STUDENT_HOURS, net = amounts.map(a => takeHome(a, mini, student, year));
  notes.push(mini ? 'Up to the mini-job limit: only the pension contribution of 3.6% is deducted, and an exemption is possible.'
    : student ? 'Calculated as a student working up to 20 hours a week: pension contribution and income tax are deducted. Student health insurance is not included.'
    : 'Over 20 hours a week: full social insurance and income tax are deducted.', 'Tax class 1, no church tax. This is an estimate.');
  return {gross: amounts.map(a => Math.round(a)), net: net.map(a => Math.round(a)), stated, why: notes.join(' ')};
}
