// The Knowledge card of the profile: how well each topic is known, and the courses behind it. The knowledge check of every job reads it (topics.js).
// Stored in the profile as knowledge: {levels: {topic: 0 to 3}, courses: text}. A topic without a level is read from the rest of the profile.
import {AREAS, LEVELS, TOPICS, knownFrom, levelOf} from '/topics.js';

/** tools: {box, make, profile(), save()}. Returns draw(). */
export function knowledge({box, make, profile, save}){
  const own = () => { const p = profile(); return p.knowledge ||= {levels: {}, courses: ''} }, FROM = {skills: 'read from the skills', work: 'read from work and projects', courses: 'read from the courses'};
  let open = new Set();
  function draw(){
    const k = own(), me = knownFrom(profile()), courses = make('textarea', {value: k.courses || '', rows: 6, maxLength: 6000, placeholder: 'Database Systems: SQL, normal forms, transactions, indexes\nMachine Learning: regression, trees, evaluation\nComputer Networks: TCP/IP, routing, DNS'}), sum = make('p', {className: 'hint', role: 'status'});
    k.levels ||= {}; courses.setAttribute('aria-label', 'Courses and their topics');
    courses.addEventListener('change', () => { k.courses = courses.value.trim(); save(); draw() });
    const count = () => { const set = TOPICS.filter(t => k.levels[t.id] != null).length; sum.textContent = `${set} of ${TOPICS.length} topics have a level. The others are estimated from the profile.` };
    const areas = AREAS.map(area => {
      const topics = TOPICS.filter(t => t.area === area), solid = topics.filter(t => levelOf(t, me).level > 1).length, part = make('details', {className: 'karea', open: open.has(area)}, make('summary', {}, make('b', {}, area), make('span', {}, `${solid} of ${topics.length} solid`)));
      part.addEventListener('toggle', () => { if (part.open) open.add(area); else open.delete(area) });
      part.append(...topics.map(t => {
        const now = levelOf(t, me), row = make('div', {className: 'krate'}, make('div', {}, make('b', {}, t.name), make('small', {}, now.from && now.from !== 'pool' ? `${LEVELS[now.level]}, ${FROM[now.from]}` : t.learn.slice(0, 3).join(', '))), make('div', {className: 'klevels', role: 'radiogroup', ariaLabel: `Level: ${t.name}`}));
        LEVELS.forEach((name, i) => { const b = make('button', {type: 'button', role: 'radio'}, name); b.setAttribute('aria-checked', k.levels[t.id] === i); b.classList.toggle('guess', k.levels[t.id] == null && now.from !== null && now.level === i); b.addEventListener('click', () => { if (k.levels[t.id] === i) delete k.levels[t.id]; else k.levels[t.id] = i; save(); draw() }); row.lastChild.append(b) });
        return row;
      }));
      return part;
    });
    count();
    box.replaceChildren(make('label', {className: 'kcourses'}, make('b', {}, 'Courses'), make('span', {className: 'hint'}, 'One course per line, with its topics. University, online courses, own reading.'), courses), make('div', {className: 'kareas'}, ...areas), sum);
  }
  return draw;
}
