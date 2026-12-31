// What the preparation says about one job: the result of the knowledge check, and the checklist for the day. Data in, words out.
export const and = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
/** "Docker and Kubernetes" in a sentence: "Docker". */
export const shortOf = t => ({cpp: 'C++', cloud: 'cloud'})[t.id] || t.name.split(' and ')[0];

/** What the check says in two sentences: {title, text, tone}. */
export function verdictOf(rows){
  const real = rows.filter(r => !r.extra), must = real.filter(r => r.need > 1), names = (state, from = must) => from.filter(r => r.state === state).map(r => shortOf(r.topic)), good = names('ready'), gaps = names('gap'), rusty = names('review'), hours = real.filter(r => r.need > 1).reduce((n, r) => n + (r.state === 'gap' ? Math.min(r.hours, 12) : r.hours), 0);
  if (!real.length) return {tone: 'plain', title: 'No special knowledge is asked for', text: 'The ad names no topics that need studying. What counts here is reliability, the right hours and a short, friendly conversation.'};
  const strong = good.length ? `Already covered: ${and(good.slice(0, 3))}` : 'Nothing in the ad is covered yet';
  if (!gaps.length && !rusty.length) return {tone: 'good', title: 'Ready to apply', text: `${strong}. Nothing that is required is missing, so send the application first and polish later.`};
  if (!gaps.length) return {tone: 'good', title: 'Ready to apply, with some revision', text: `${strong}. Worth a second look: ${and(rusty.slice(0, 3))}, about ${hours} hours. That fits between the application and the first call.`};
  if (gaps.length <= good.length + rusty.length) return {tone: 'fair', title: 'Worth applying', text: `${strong}. Still open: ${and(gaps.slice(0, 3))}. Be honest about that in the application and start with the basics now. A weekend is enough to talk about them sensibly.`};
  return {tone: 'far', title: 'A stretch', text: `${strong}. Still missing: ${gaps.length > 3 ? `${gaps.slice(0, 3).join(', ')} and ${gaps.length - 3} more` : and(gaps)}. An application costs little, but a job with fewer gaps deserves the time first.`};
}
/** The list for the bag and the head. */
export function checklistOf({remote, tech, german, food}){
  const items = remote ? [['link', 'Open the meeting link once the day before, with camera and microphone'], ['quiet', 'Quiet room, light from the front, neutral background'], ['power', 'Charger plugged in, phone ready as a hotspot'], ['tabs', 'CV, the ad and own projects open in tabs, everything else closed'], ['share', 'Try sharing the screen once']]
    : [['route', 'Save the connection, and know the one before it'], ['ticket', 'Deutschlandticket and student card'], ['papers', 'CV printed twice, enrolment certificate, ID or residence permit'], ['early', 'Be at the door ten minutes early, not thirty'], ['phone', 'Phone charged and silent, the number of the contact saved']];
  if (tech) items.push(['demo', 'One own project that can be shown in two minutes, also without internet'], ['pen', 'Pen and paper: a drawing explains an architecture faster than words']);
  else items.push(['clothes', 'Clean, simple clothes and shoes that would do for a trial shift'], ['hours', 'The weekly timetable with free hours on one page']);
  if (food) items.push(['food', 'Work with open food needs a health instruction by the Gesundheitsamt. Ask who pays for it.']);
  if (german) items.push(['phrases', 'Say the German sentences below out loud three times']);
  return [...items, ['permit', 'Work next to the studies: up to 20 hours a week during lectures. The residence permit names the exact limits.'], ['ask', 'Three own questions in the notebook'], ['thanks', 'A short thank-you message on the same day']];
}
