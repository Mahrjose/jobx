// The preparation for one job, in three steps: what is known and what is missing (before applying), what to study (after applying), and the day itself (once there is a date).
// Most of it comes from topics.js and costs nothing. Only the personal guide is written by a model, or by Claude for free while the pause of the automatic AI lasts.
import {CODING, LEVELS, PHRASES, PRACTICE, SQL_TASKS, gapsOf, knownFrom, planOf} from '/topics.js';
import {shortCompany} from '/apply.js';
import {abilities, feedback, listen, quiet, speak} from '/mock.js';
import {and, checklistOf, shortOf, verdictOf} from '/verdict.js';

export const STEPS = [['gaps', 'Knowledge Check', 'M12 3l9 5-9 5-9-5zM6 11v5c3 3 9 3 12 0v-5M21 8v6'], ['study', 'Study Plan', 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12M9 8h6'], ['day', 'Interview Day', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4']];
const KINDS_OF = {about: 'About the Applicant', experience: 'Experience', technical: 'Technical', situation: 'Situation', practical: 'Practical', personal: 'Personal'};
const HARD = ['', 'Easy', 'Medium'], leet = slug => `https://leetcode.com/problems/${slug}/`;
const list = v => Array.isArray(v) ? v : [];
const clock = date => date.toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'}), long = min => min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`;
const RIDES = {WALK: 'Walk', BUS: 'Bus', TRAM: 'Tram', SUBWAY: 'U-Bahn', SUBURBAN: 'S-Bahn', REGIONAL_RAIL: 'Train', REGIONAL_FAST_RAIL: 'Train', FERRY: 'Ferry', COACH: 'Coach'};

/** kit: what the window around it offers, see kit.js. Returns {view(step), foot(step)}. */
export function preparation(kit){
  const {make, pic, button, link, field, mark} = kit;
  let route = null, asking = false, drill = null, openTopic = null, free = null; // free: until when Claude writes the guide without a cost
  const data = () => { const d = kit.draft() || kit.start({}); d.progress ||= {}; for (const k of ['done', 'known', 'answers']) d.progress[k] ||= {}; return d };
  const mine = () => kit.draft()?.progress || {}, done = key => !!mine().done?.[key], doc = () => kit.draft()?.doc || null;
  const save = change => { change(data().progress); kit.keep() };
  const job = () => kit.job(), card = (cls, ...kids) => make('section', {className: `pcard ${cls}`}, ...kids);
  const head = (name, note) => { const keys = Array.isArray(note) && note, e = make('div', {className: 'phead'}, make('h3', {}, name), note && make('span', {}, keys ? countOf(keys) : note)); if (keys) e.lastChild.dataset.count = keys.join(' '); return e };
  const out = ([name, href, note]) => { const a = make('a', {href, target: '_blank', rel: 'noopener', className: 'pout'}, make('span', {}, name, note && make('small', {}, note)), pic(kit.paths.open)); return a };
  /** A line that can be ticked off. */
  function tick(key, text, more){
    const box = make('input', {type: 'checkbox', checked: done(key)}), row = make('label', {className: 'ptick'}, box, make('span', {}, text), more);
    box.addEventListener('change', () => { save(p => { if (box.checked) p.done[key] = true; else delete p.done[key] }); refresh() });
    return row;
  }
  /** Only the numbers change after a tick, so nothing jumps. */
  const refresh = () => { for (const e of kit.root().querySelectorAll('[data-ring]')) paint(e); for (const e of kit.root().querySelectorAll('[data-count]')) e.textContent = countOf(e.dataset.count.split(' ')) };
  const countOf = keys => { const real = keys.filter(Boolean); return `${real.filter(done).length} / ${real.length}` };
  function paint(e){ const keys = e.dataset.ring.split(' ').filter(Boolean), part = keys.length ? keys.filter(done).length / keys.length : 0; e.style.setProperty('--part', part); e.firstChild.textContent = `${Math.round(part * 100)}%`; e.setAttribute('aria-label', `${e.lastChild.textContent}: ${e.firstChild.textContent}`) }
  function ringOf(keys, name){ const e = make('div', {className: 'pring', role: 'img'}, make('b', {}), make('small', {}, name)); e.dataset.ring = keys.join(' '); paint(e); return e }
  function partRing(part, text, name){ const e = make('div', {className: 'pring', role: 'img', ariaLabel: `${name}: ${text}`}, make('b', {}, text), make('small', {}, name)); e.style.setProperty('--part', part); return e }
  const hero = (tone, kicker, title, text, right, ...more) => make('header', {className: `phero ${tone}`}, make('div', {}, make('p', {className: 'pkick'}, kicker), make('h3', {}, title), make('p', {}, text), ...more), right);

  // ---- 1. The knowledge check ----
  const FROM = {pool: 'set in the profile', skills: 'from the skills in the profile', work: 'from work and projects', courses: 'from courses'};
  /** Four small steps. What is chosen goes into the knowledge of the profile and counts for every job. */
  function levels(r){
    const box = make('div', {className: 'plevel', role: 'radiogroup'}); box.setAttribute('aria-label', `Level: ${r.topic.name}`);
    LEVELS.forEach((name, i) => { const b = make('button', {type: 'button', role: 'radio', title: name}, make('span', {}, name)); b.setAttribute('aria-checked', r.from === 'pool' && r.level === i); b.classList.toggle('guess', r.from !== 'pool' && r.level === i); b.addEventListener('click', () => { kit.know(r.topic.id, i); kit.draw() }); box.append(b) });
    return box;
  }
  function topicRow(r){
    const t = r.topic, open = openTopic === t.id, need = r.extra ? 'Usual for this work' : r.need > 1 ? 'Required' : 'A plus', b = make('button', {type: 'button', className: 'ptopic'}, make('i', {className: r.state, ariaHidden: 'true'}), make('span', {}, make('b', {}, t.name), make('small', {}, [need, r.state === 'ready' ? FROM[r.from] : `about ${r.hours} h`].filter(Boolean).join(' · '))), pic(kit.paths.down));
    b.setAttribute('aria-expanded', open); b.addEventListener('click', () => { openTopic = open ? null : t.id; kit.draw() });
    return make('li', {className: open ? 'open' : ''}, make('div', {className: 'prow'}, b, levels(r)), open && make('div', {className: 'pmore'}, make('div', {}, make('h4', {}, 'What It Covers'), make('ul', {}, ...t.learn.map(x => make('li', {}, x)))), make('div', {}, make('h4', {}, 'Where to Learn It'), ...t.links.map(out))));
  }
  function gapsView(){
    const rows = gapsOf(job(), kit.profile()), v = verdictOf(rows), real = rows.filter(r => !r.extra), ready = real.filter(r => r.state === 'ready').length, me = knownFrom(kit.profile()), empty = !Object.keys(me.levels).length;
    const group = (name, state, note) => { const some = rows.filter(r => r.state === state); return some.length > 0 && card('', head(name, note), make('ul', {className: 'ptopics'}, ...some.map(topicRow))) };
    const m = job().match || {}, other = [...list(m.bad).map(t => ['warn', t]), ...list(m.good).map(t => ['ok', t])].slice(0, 8);
    return make('div', {className: 'prep'},
      hero(v.tone, 'Before Applying', v.title, v.text, real.length > 0 && partRing(ready / real.length, `${ready}/${real.length}`, 'covered')),
      empty && real.length > 0 && make('p', {className: 'pnote'}, 'The levels are read from the profile and can be off. One click on a level corrects it for every job. The full list is under ', make('a', {href: '/manage#knowledge'}, 'Manage → Profile → Knowledge'), '.'),
      group('Missing', 'gap', 'Not in the profile yet'), group('Worth a Second Look', 'review', 'Known, but below what the ad needs'), group('Covered', 'ready', 'Good enough for this job'),
      other.length > 0 && card('', head('Everything Else', 'From the ranking'), make('ul', {className: 'pfacts'}, ...other.map(([k, t]) => make('li', {className: k}, t)))));
  }

  // ---- 2. The study plan ----
  const locked = (step, title, text, items) => make('div', {className: 'prep'}, make('div', {className: 'plock'}, make('span', {className: 'kicon'}, pic(kit.paths.lock)), make('h3', {}, title), make('p', {}, text), make('ul', {}, ...items.map(t => make('li', {}, t))), kit.unlock(step)));
  const keysOf = plan => [...plan.study.filter(r => r.state !== 'ready' || r.need > 1).flatMap(r => r.topic.learn.map((_, i) => `${r.topic.id}.${i}`)), ...(plan.coding ? CODING.flatMap(c => c[2].filter(x => x[2] === 1).map(x => x[0])) : []), ...(plan.sql ? SQL_TASKS.map(x => x[0]) : [])];
  function questions(items){
    return make('div', {className: 'pasks'}, ...items.map(x => { const d = make('details', {}, make('summary', {}, x.q), make('p', {}, x.a)); return d }));
  }
  function studyTopic(r, first){
    const t = r.topic, keys = t.learn.map((_, i) => `${t.id}.${i}`), d = make('details', {className: 'pstudy', open: first}, make('summary', {}, make('i', {className: r.state, ariaHidden: 'true'}), make('span', {}, make('b', {}, t.name), make('small', {}, r.state === 'ready' ? 'Known. Read the questions, then move on.' : `${r.extra ? 'Usual for this work' : r.need > 1 ? 'Required' : 'A plus'} · about ${r.hours} h`)), make('em', {}, countOf(keys)), pic(kit.paths.down)));
    d.querySelector('em').dataset.count = keys.join(' ');
    d.append(make('div', {className: 'pmore'}, make('div', {}, make('h4', {}, 'Review'), ...t.learn.map((x, i) => tick(keys[i], x))), make('div', {}, make('h4', {}, 'Material'), ...t.links.map(out)), make('div', {className: 'wide'}, make('h4', {}, 'Asked About This'), questions(t.ask))));
    return d;
  }
  const task = ([slug, name, level]) => tick(slug, make('a', {href: leet(slug), target: '_blank', rel: 'noopener'}, name), make('small', {className: level > 1 ? 'mid' : ''}, HARD[level]));
  function introOf(plan){
    const open = plan.study.filter(r => r.state !== 'ready' && !r.extra), hours = open.filter(r => r.need > 1).reduce((n, r) => n + Math.min(r.hours, 15), 0), known = plan.study.filter(r => r.state === 'ready' && !r.extra).map(r => shortOf(r.topic));
    if (!plan.tech) return 'For this job the conversation is short. Know the free hours by heart, have one example of reliable work, and practise the first four sentences.';
    if (!open.length) return `${known.length ? `The technical part rests on ${and(known.slice(0, 2))}. ` : ''}Spend the time on the own projects: what was built, why like that, and what would be done differently today.`;
    return `Start with ${shortOf(open[0].topic)}${open[1] ? `, then ${shortOf(open[1].topic)}` : ''}. ${hours > 0 ? `About ${hours} hours bring the required topics to a level that holds in a conversation. ` : ''}${known.length ? `The strong side is ${and(known.slice(0, 2))}, so lead the talk there.` : ''}`;
  }
  function stories(plan){
    return plan.personal.map((x, i) => { const key = `p${i}`, d = make('details', {className: 'pstory'}, make('summary', {}, make('span', {}, make('b', {}, x.q), make('small', {}, x.a)), mine().answers?.[key] && make('em', {}, 'Written'), pic(kit.paths.down))), area = make('textarea', {value: mine().answers?.[key] || '', rows: x.star ? 5 : 3, maxLength: 3000, placeholder: x.star ? 'Situation: …\nTask: …\nAction: …\nResult: …' : 'Key words are enough'}); area.setAttribute('aria-label', x.q); area.addEventListener('input', () => save(p => { p.answers[key] = area.value })); d.append(area); return d });
  }
  function ownProjects(plan){
    const ids = new Set(plan.rows.map(r => r.topic.id)), all = [...list(kit.profile().projects).map(p => [p.name, [p.text, p.tools].join(' ')]), ...list(kit.profile().experience).map(p => [[p.role, p.company].filter(Boolean).join(', '), [p.text, list(p.skills).join(' ')].join(' ')])];
    return all.map(([name, text]) => ({name, hits: plan.rows.filter(r => ids.has(r.topic.id) && r.topic.words.test(text)).map(r => shortOf(r.topic))})).filter(p => p.name && p.hits.length).sort((a, b) => b.hits.length - a.hits.length).slice(0, 3);
  }
  function guide(){
    const d = kit.draft(), g = doc();
    if (g) return [...guideParts(d)];
    if (kit.busy()) return [card('pguide', kit.generating())];
    const waits = d?.requested;
    return [card('pguide', make('div', {}, make('h3', {}, waits ? 'The Personal Guide Is on Its Way' : 'Personal Guide'), make('p', {}, waits ? 'It is written with the next review, within about two hours, and appears here by itself. Everything else on this page can be used meanwhile.' : 'Written for this job and this profile: what decides the interview, the questions this employer is likely to ask with points from the own experience, honest answers for the gaps, and a project worth starting.')),
      make('div', {className: 'pdo'}, !waits && free && button('Request for Free', 'make', () => { kit.start({...data(), requested: new Date().toISOString()}); kit.keep(); kit.draw() }, {className: 'main'}), button(waits ? 'Create Now Instead' : 'Create Now', waits || free ? null : 'make', kit.create, {className: waits || free ? '' : 'main'}), make('small', {}, kit.price())), kit.options())];
  }
  function guideParts(d){
    const g = d.doc, points = path => make('ul', {}, ...path.reduce((o, k) => o?.[k], g).map((p, i) => mark(field([...path, i], 'li'), p, {unsure: d.unsure})));
    return [g.focus && card('pfocus', make('h4', {}, 'What Decides This Interview'), field(['focus'], 'p')),
      list(g.questions).length > 0 && card('', head('Likely Questions', shortCompany(job().company) || ''), ...g.questions.map((q, i) => make('div', {className: 'pq'}, make('small', {}, KINDS_OF[q.kind] || 'Question'), field(['questions', i, 'question'], 'b'), q.english && make('p', {className: 'ksay'}, q.english), points(['questions', i, 'points'])))),
      list(g.gaps).length > 0 && card('', head('Honest Answers for the Gaps'), ...g.gaps.map((x, i) => make('div', {className: 'pq warn'}, make('b', {}, x.topic), field(['gaps', i, 'say'], 'p', {ariaLabel: `Answer about ${x.topic}`})))),
      g.project?.title && card('', head('A Project Worth Starting', g.project.days || ''), make('b', {className: 'ptitle'}, g.project.title), make('p', {}, g.project.why || ''), ...list(g.project.steps).map((s, i) => tick(`own.${i}`, s))),
      list(g.refresh).length > 0 && card('', head('Read Again'), points(['refresh']))].filter(Boolean);
  }
  function studyView(){
    if (!kit.reached('study')) return locked('study', 'The Study Plan Opens After Applying', 'Apply first, study second: most answers take one to three weeks, and that is the time to prepare.', ['Topics of this ad as a checklist, with material and questions', 'Coding and SQL tasks by pattern, if the job needs them', 'A small project that gives something to talk about', 'Stories for the personal questions']);
    const plan = planOf(job(), kit.profile()), firm = kit.firm(), name = shortCompany(job().company), search = words => `https://www.google.com/search?q=${encodeURIComponent(words)}`, own = ownProjects(plan), keys = keysOf(plan), firstOpen = plan.study.find(r => r.state !== 'ready')?.topic.id;
    return make('div', {className: 'prep'},
      hero('plain', 'After Applying', plan.tech ? 'From Now to the First Call' : 'Short and Well Prepared', introOf(plan), keys.length > 0 && ringOf(keys, 'done')),
      card('', head('What Usually Happens', 'Differs by company'), make('ol', {className: 'prounds'}, ...plan.rounds.map(([n, time, what]) => make('li', {}, make('b', {}, n), make('small', {}, time), make('p', {}, what))))),
      plan.study.length > 0 && card('flush', head('Topics', 'The most important first'), ...plan.study.map(r => studyTopic(r, r.topic.id === firstOpen))),
      (plan.coding || plan.sql) && card('', head('Coding Tasks', 'Easy ones first, 25 minutes each'), make('p', {className: 'psoft'}, 'Say every thought out loud, start with the slow solution, then make it faster. That is what is graded.'), make('div', {className: 'ppatterns'}, ...(plan.sql ? [make('div', {}, make('h4', {}, 'SQL'), ...SQL_TASKS.map(task))] : []), ...(plan.coding ? CODING.map(([n, hint, items]) => make('div', {}, make('h4', {}, n), make('p', {}, hint), ...items.map(task))) : []))),
      own.length > 0 && card('', head('Own Work to Lead With'), ...own.map(p => make('div', {className: 'pq'}, make('b', {}, p.name), make('p', {}, `Fits ${and(p.hits.slice(0, 4))}. Be ready for: why this way, what went wrong, what the numbers were.`)))),
      plan.projects.length > 0 && card('', head('Projects to Build', 'One is enough'), make('div', {className: 'pcols'}, ...plan.projects.map(p => make('div', {}, make('b', {className: 'ptitle'}, p.title), make('small', {}, p.days), make('p', {}, p.why), ...p.steps.map((s, i) => tick(`${p.id}.${i}`, s)))))),
      plan.design.length > 0 && card('', head('Architecture to Think Through', '20 minutes with pen and paper'), make('div', {className: 'pcols'}, ...plan.design.map(p => make('div', {}, make('b', {className: 'ptitle'}, p.title), make('ul', {}, ...p.look.map(l => make('li', {}, l))))))),
      card('flush', head('Personal Questions', 'Write the answers down once'), ...stories(plan)),
      name && card('', head(`About ${name}`), firm.about && make('p', {}, [firm.about, ...list(firm.facts)].map(t => t.replace(/\.?\s*$/, '.')).join(' ')), make('div', {className: 'pouts'}, ...[firm.website && ['Website', /^https?:/.test(firm.website) ? firm.website : `https://${firm.website}`, 'Products, customers, last news'], ['What others were asked', search(`"${name}" Vorstellungsgespräch OR interview questions kununu glassdoor`), 'Reports on kununu and Glassdoor'], ['Latest news', `https://news.google.com/search?q=${encodeURIComponent(name)}`, 'One fact for "Why this company?"']].filter(Boolean).map(out))),
      ...guide());
  }

  // ---- 3. The day ----
  function countdown(when){
    if (!when) return null;
    const hours = (when - Date.now()) / 36e5, days = Math.round((new Date(when).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);
    return hours < 0 ? ['Past', 'the date'] : days === 0 ? [hours < 1 ? `${Math.max(1, Math.round(hours * 60))}` : `${Math.floor(hours)}`, hours < 1 ? 'minutes' : 'hours'] : [`${days}`, days === 1 ? 'day' : 'days'];
  }
  async function askRoute(to, early){
    const about = job().id;
    asking = true; route = null; kit.draw();
    let found;
    try { found = await kit.api('route', {to, at: kit.when() ? new Date(kit.when() - early * 6e4).toISOString() : null}); } catch (error){ found = {error: error.message} }
    if (job().id !== about) return; // another job is open by now
    route = found; if (route.legs) save(p => { p.route = {...route, to, early} });
    asking = false; kit.draw();
  }
  function way(){
    const kept = route || mine().route, place = kept?.to || kit.address() || (job().remote ? '' : job().place), to = make('input', {type: 'text', value: place || '', placeholder: 'Street and town of the interview', maxLength: 200, autocomplete: 'off'}), early = make('select', {}, ...[10, 15, 20, 30].map(n => new Option(`${n} min early`, n))); early.value = kept?.early || 15;
    to.setAttribute('aria-label', 'Destination'); early.setAttribute('aria-label', 'Arrival');
    const maps = link('Google Maps', 'open', () => `https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=${encodeURIComponent(to.value)}`, ''), bahn = link('bahn.de', 'open', () => `https://www.bahn.de/buchung/fahrplan/suche#zo=${encodeURIComponent(to.value)}`, '');
    const form = make('form', {className: 'pway'}, to, early, button(asking ? 'Searching…' : 'Show Connection', null, () => {}, {type: 'submit', className: 'main', disabled: asking})); form.addEventListener('submit', e => { e.preventDefault(); if (to.value.trim()) askRoute(to.value.trim(), +early.value) });
    const legs = list(kept?.legs), rides = legs.filter(l => l.mode !== 'WALK'), start = kept?.start && new Date(kept.start), end = kept?.end && new Date(kept.end);
    return card('', head('Getting There', legs.length ? `${long(Math.round((end - start) / 6e4))} · ${rides.length < 2 ? 'direct' : `${rides.length - 1} ${rides.length > 2 ? 'changes' : 'change'}`}` : 'From home by bus and regional train'), form, kept?.error && make('p', {className: 'pbad'}, kept.error), !legs.length && !kept?.error && make('p', {className: 'psoft pgap'}, 'Starts at the home address of the profile. Its coordinates go to the free timetable service Transitous, nothing else.'),
      legs.length > 0 && make('ol', {className: 'proute'}, ...legs.map((l, i) => make('li', {className: l.mode === 'WALK' ? 'walk' : ''}, make('time', {}, clock(new Date(l.start))), make('div', {}, make('b', {}, l.mode === 'WALK' ? `Walk ${long(l.minutes)}` : [RIDES[l.mode] || 'Ride', l.line].filter(Boolean).join(' ').replace(/^(?:Train|S-Bahn) (?=(?:RE|RB|S|RS)\s?\d)/, '')), make('p', {}, l.mode === 'WALK' ? (i === legs.length - 1 ? `to ${kept.to}` : `to ${l.to}`) : `${l.from}${l.track ? `, platform ${l.track}` : ''} → ${l.to}${l.towards ? ` (towards ${l.towards})` : ''}, ${long(l.minutes)}`)))), make('li', {className: 'end'}, make('time', {}, clock(end)), make('div', {}, make('b', {}, 'Arrival')))),
      legs.length > 0 && (start.getHours() < 5 || start.toDateString() !== end.toDateString()) && make('p', {className: 'pwarn'}, 'With regional trains this only works through the night. Ask for a start around noon or a video call first, or compare the ICE on bahn.de.'),
      legs.length > 0 && make('p', {className: 'psoft'}, `${kit.when() ? `Arrives ${kept.early || 15} minutes before the start or earlier.` : 'An example for next Tuesday at 11:00, because the date is not set yet.'} Covered by the Deutschlandticket. Check it again the evening before, because of construction work. Timetable: Transitous.`),
      make('div', {className: 'pdo'}, maps, bahn));
  }
  /** All questions there are for this job, with the ones of the guide first. */
  function bank(){
    const plan = planOf(job(), kit.profile()), g = doc();
    return [...list(g?.questions).map((q, i) => ({key: `g${i}`, kind: q.kind === 'technical' ? 'technical' : 'personal', name: KINDS_OF[q.kind], q: q.question, english: q.english, a: q.points})), ...plan.personal.map((x, i) => ({key: `p${i}`, kind: 'personal', name: 'Personal', q: x.q, a: [x.a]})), ...plan.questions.map(x => ({key: x.key, kind: 'technical', name: x.topic, q: x.q, a: [x.a]}))];
  }
  function begin(which){
    const all = bank(), known = mine().known || {}, pool = all.filter(x => which === 'open' ? known[x.key] === false : which === 'mix' ? true : x.kind === which), fresh = [...pool].sort((a, b) => (known[a.key] === true) - (known[b.key] === true) || a.key.startsWith('p') - b.key.startsWith('p') || Math.random() - .5);
    drill = {items: fresh.slice(0, which === 'open' ? 20 : 8), i: 0, shown: false, right: 0, started: Date.now()}; kit.draw(); kit.show();
  }
  // ---- The mock interview: questions are asked aloud and answered aloud ----
  let talk = null; // {items, i, step: 'ask' | 'listen' | 'result', mic, result, all, error}
  const stopTalk = () => { quiet(); talk?.mic?.stop().catch(() => {}); for (const r of talk?.all || []) if (r.audio) URL.revokeObjectURL(r.audio); talk = null };
  kit.root().addEventListener('close', () => { if (talk) stopTalk() });
  function beginTalk(){
    const known = mine().known || {}, all = bank(), pick = (kind, n) => [...all.filter(x => x.kind === kind)].sort((a, b) => b.key.startsWith('g') - a.key.startsWith('g') || (known[a.key] === true) - (known[b.key] === true) || Math.random() - .5).slice(0, n);
    const personal = pick('personal', 4), technical = pick('technical', 2);
    talk = {items: [...personal.slice(0, 2), ...technical, ...personal.slice(2)], i: 0, step: 'ask', all: []}; kit.draw(); kit.show(); askAloud();
  }
  // Questions of a German guide have a translation. The others are always in English.
  const langOf = x => x?.english ? 'de' : 'en';
  function askAloud(){ const x = talk?.items[talk.i]; if (x) speak(x.q, langOf(x)) }
  async function startAnswer(){
    const mine_ = talk, x = talk.items[talk.i]; quiet(); talk.error = '';
    try {
      const mic = await listen(langOf(x), text => { const e = kit.root().querySelector('.pheard'); if (e) e.textContent = text });
      if (talk !== mine_) return void mic.stop();
      talk.mic = mic; talk.step = 'listen'; talk.began = Date.now();
    } catch { if (talk !== mine_) return; talk.error = 'The microphone is not available. Allow it in the browser, or type the answer.'; talk.typed = true; talk.step = 'listen'; talk.began = Date.now() }
    kit.draw();
  }
  async function endAnswer(typed = ''){
    const mine_ = talk, x = talk.items[talk.i], byHand = !talk.mic, {audio = null, text = '', seconds} = talk.mic ? await talk.mic.stop() : {text: typed, seconds: (Date.now() - talk.began) / 1000};
    if (talk !== mine_) return;
    talk.mic = null; talk.typed = false; talk.step = 'result'; talk.result = {x, audio, text, seconds, ...feedback({text, seconds, typed: byHand, points: list(x.a), lang: langOf(x), kind: x.kind})}; kit.draw(); kit.show();
  }
  const factsLine = facts => make('ul', {className: 'pmeters'}, ...facts.map(([name, value, look]) => make('li', {className: look}, make('small', {}, name), make('b', {}, value))));
  function talkView(){
    const x = talk.items[talk.i], end = () => { stopTalk(); kit.draw() }, bar = make('div', {className: 'pbar', ariaHidden: 'true'}, make('i')); bar.firstChild.style.width = `${talk.i / talk.items.length * 100}%`;
    if (!x){
      const n = talk.all.length, sum = talk.all.reduce((s, r) => s + r.seconds, 0), warn = name => talk.all.filter(r => r.facts.find(f => f[0].startsWith(name))?.[2] === 'warn').length, heard = talk.all.some(r => r.text), missed = talk.all.flatMap(r => r.points.filter(p => p[1] === false)).length;
      const notes = [warn('Length') && `${warn('Length')} of ${n} answers were too short or too long.`, warn('Speed') && `The speed was off in ${warn('Speed')} ${warn('Speed') === 1 ? 'answer' : 'answers'}.`, warn('Filler words') && `Filler words stood out in ${warn('Filler words')} ${warn('Filler words') === 1 ? 'answer' : 'answers'}.`, heard && missed > 0 && `${missed} ${missed === 1 ? 'point of the sample answers was' : 'points of the sample answers were'} not heard.`].filter(Boolean);
      return make('div', {className: 'prep'}, card('kdrill', make('small', {}, 'Mock Interview'), make('b', {}, n ? `${n} ${n === 1 ? 'answer' : 'answers'}, ${long(Math.max(1, Math.round(sum / 60)))} of speaking` : 'No answers were given'), notes.length ? make('ul', {className: 'ptips'}, ...notes.map(t => make('li', {}, t))) : n > 0 && make('p', {}, 'Length, speed and wording were fine in every answer.'),
        ...talk.all.map(r => make('details', {className: 'ptalked'}, make('summary', {}, r.x.q), factsLine(r.facts), r.audio && make('audio', {controls: true, src: r.audio}), r.text && make('p', {className: 'ksay'}, r.text))), make('p', {className: 'psoft'}, 'The recordings are deleted when this page is closed.'), make('div', {className: 'kdo'}, button('New Interview', 'again', () => { stopTalk(); beginTalk() }, {className: 'main'}), button('Back to Interview Day', null, end))));
    }
    const can = abilities(), next = known => { if (known != null) save(p => { p.known[x.key] = known }); if (talk.result) talk.all.push(talk.result); Object.assign(talk, {i: talk.i + 1, step: 'ask', result: null, error: ''}); kit.draw(); kit.show(); askAloud() };
    const top = [bar, make('small', {}, `Question ${talk.i + 1} of ${talk.items.length} · ${x.name}`), make('b', {lang: langOf(x)}, x.q), x.english && make('p', {className: 'ksay'}, x.english)];
    if (talk.step === 'listen'){
      const time = make('b', {}, '0:00'), count = setInterval(() => { if (!time.isConnected && Date.now() - talk?.began > 900) return clearInterval(count); const s = talk?.began ? Math.floor((Date.now() - talk.began) / 1000) : 0; time.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }, 250);
      const typed = (talk.typed || !talk.mic) && make('textarea', {rows: 6, maxLength: 4000, ariaLabel: 'Answer', placeholder: 'The answer in full sentences'});
      return make('div', {className: 'prep'}, card('kdrill', ...top, talk.error && make('p', {className: 'pbad'}, talk.error), typed || make('div', {className: 'prec', role: 'status'}, make('i', {ariaHidden: 'true'}), time, make('span', {}, 'Recording')), !typed && can.listen && make('p', {className: 'pheard'}), make('div', {className: 'kdo'}, button('Finish Answer', null, () => endAnswer(typed ? typed.value : ''), {className: 'main'}), button('End Interview', null, end))));
    }
    if (talk.step === 'result'){
      const r = talk.result;
      return make('div', {className: 'prep'}, card('kdrill', ...top, factsLine(r.facts), r.tips.length > 0 && make('ul', {className: 'ptips'}, ...r.tips.map(t => make('li', {}, t))), make('div', {className: 'panswer'}, make('h4', {}, 'A Good Answer Has'), make('ul', {}, ...r.points.map(([p, said]) => make('li', {className: said == null ? '' : said ? 'said' : 'not'}, p, said != null && make('small', {}, said ? 'mentioned' : 'not heard'))))),
        r.audio && make('audio', {controls: true, src: r.audio}), r.text ? make('details', {className: 'ptalked'}, make('summary', {}, 'What Was Heard'), make('p', {className: 'ksay'}, r.text)) : r.audio && make('p', {className: 'psoft'}, 'This browser cannot turn speech into text, so only the length is measured. Chrome can.'),
        make('div', {className: 'kdo'}, button('Next Question', null, () => next(true), {className: 'main'}), button('Try Again', 'again', () => { if (r.audio) URL.revokeObjectURL(r.audio); talk.step = 'ask'; talk.result = null; kit.draw(); askAloud() }), button('Repeat Later', null, () => next(false)))));
    }
    return make('div', {className: 'prep'}, card('kdrill', ...top, make('div', {className: 'kdo'}, button(can.record || can.listen ? 'Start Answer' : 'Type Answer', null, startAnswer, {className: 'main'}), can.speak && button('Hear Again', 'again', askAloud), button('Skip', null, () => next(null)), button('End Interview', null, end))));
  }
  function drillView(){
    const x = drill.items[drill.i], end = () => { drill = null; kit.draw() };
    if (!x){
      const n = drill.items.length, open = drill.items.filter(q => mine().known?.[q.key] === false).length, minutes = Math.max(1, Math.round((Date.now() - drill.started) / 6e4));
      return make('div', {className: 'prep'}, card('kdrill', make('small', {}, `${n} questions in ${minutes} min`), make('b', {}, open ? `${n - open} of ${n} are ready` : 'All questions are ready'), make('p', {}, open ? 'The others come back with one click. Two rounds on two different days beat four in a row.' : 'Good. Do it once more tomorrow, out loud and standing.'), make('div', {className: 'kdo'}, open > 0 && button(`Repeat ${open} ${open === 1 ? 'Question' : 'Questions'}`, 'again', () => begin('open'), {className: 'main'}), button('Back to Interview Day', null, end))));
    }
    const next = known => { save(p => { p.known[x.key] = known }); drill = {...drill, i: drill.i + 1, shown: false}; kit.draw(); kit.show() }, own = make('textarea', {value: mine().answers?.[x.key] || '', rows: 4, maxLength: 3000, placeholder: 'Say it out loud first. Key words can go here.'});
    own.setAttribute('aria-label', 'Own answer'); own.addEventListener('input', () => save(p => { p.answers[x.key] = own.value }));
    const bar = make('div', {className: 'pbar', ariaHidden: 'true'}, make('i')); bar.firstChild.style.width = `${drill.i / drill.items.length * 100}%`;
    return make('div', {className: 'prep'}, card('kdrill', bar, make('small', {}, `Question ${drill.i + 1} of ${drill.items.length} · ${x.name}`), make('b', {}, x.q), x.english && make('p', {className: 'ksay'}, x.english), own, drill.shown && make('div', {className: 'panswer'}, make('h4', {}, 'A Good Answer Has'), make('ul', {}, ...list(x.a).map(p => make('li', {}, p)))),
      make('div', {className: 'kdo'}, ...(drill.shown ? [button('Ready', null, () => next(true), {className: 'main'}), button('Repeat Later', 'again', () => next(false))] : [button('Show Answer', null, () => { drill.shown = true; kit.draw() }, {className: 'main'})]), button('End Practice', null, end))));
  }
  function dayView(){
    if (!kit.reached('day')) return locked('day', 'Opens With the Interview', 'Once the interview is noted on the board, this page turns into the plan for the day.', ['The way from home, with bus and train', 'What to bring and what to remember', 'Practice with the questions of this job', 'Tests and mock interviews elsewhere', 'One page to read right before']);
    if (talk) return talkView();
    if (drill) return drillView();
    const when = kit.when(), left = countdown(when), g = doc(), plan = planOf(job(), kit.profile()), remote = !!job().remote, person = kit.person(), low = !/^(?:B2|C|native)/i.test(list(kit.profile().languages).find(l => /german|deutsch/i.test(l.name))?.level || ''), german = low && (kit.german() || !plan.tech);
    const items = checklistOf({remote, tech: plan.tech, german, food: !plan.tech && /küche|bäcker|bakery|food|restaurant|gastro|lebensmittel|imbiss|fleisch/i.test([job().title, job().company, job().text].join(' '))}), known = mine().known || {}, all = bank(), ready = all.filter(x => known[x.key]).length, open = all.filter(x => known[x.key] === false).length;
    const facts = [['Time', when ? `${when.toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long'})}, ${clock(when)}` : 'Not set yet. Add it in the job details.'], ['Place', remote ? 'Online' : mine().route?.to || kit.address() || job().place], ['Contact', person], ['Company', [kit.firm().about].filter(Boolean).join('')]].filter(([, v]) => v);
    const intro = !when ? 'The date is still missing. Everything else can be prepared already.' : left[0] === 'Past' ? 'The date has passed. Note the outcome on the board while it is fresh, and write down the questions that were asked.' : when - Date.now() < 36e5 * 30 ? 'No new topics now. Read the last page, check the way, sleep.' : when - Date.now() < 864e5 * 4 ? 'Two rounds of practice, one look at the own projects, and the way there. That is enough.' : 'Enough time to close one more gap. Practise a little every day instead of everything on the last one.';
    const last = [g?.gaps?.length > 0 && ['Honest Answers', g.gaps.filter(x => x.say).map(x => `${x.topic}: ${x.say}`)], ['Questions to Ask', [...list(g?.ask), ...plan.ask].slice(0, 6)]].filter(x => x && x[1].length);
    return make('div', {className: 'prep'},
      hero('day', 'Interview', shortCompany(job().company) || 'The Day', intro, left && partRing(1, left[0], left[1]), make('dl', {className: 'pdl'}, ...facts.flatMap(([n, v]) => [make('dt', {}, n), make('dd', {}, v)]))),
      !remote && way(),
      card('', head('To Bring and to Remember', items.map(i => `day.${i[0]}`)), ...items.map(([k, t]) => tick(`day.${k}`, t))),
      card('', head('Practice', `${ready} of ${all.length} questions ready`), make('p', {className: 'psoft'}, 'Eight questions a round, about ten minutes. Answer out loud, then compare. In the mock interview, six questions are read aloud and the answers are recorded. The recording stays on this device. Chrome sends the sound to Google to write it down.'), make('div', {className: 'pdo'}, button('Mixed Round', 'make', () => begin('mix'), {className: 'main'}), button('Mock Interview', null, beginTalk), plan.questions.length > 0 && button('Technical', null, () => begin('technical')), button('Personal', null, () => begin('personal')), open > 0 && button(`Repeat ${open}`, 'again', () => begin('open')))),
      card('', head('Tests and Mock Interviews', 'Other websites'), make('div', {className: 'pouts'}, ...[...(plan.coding ? PRACTICE.coding : []), ...(plan.tech && plan.study.some(r => /Data/.test(r.topic.area)) ? PRACTICE.data : []), ...PRACTICE.talk, ...(german ? PRACTICE.german : [])].map(out))),
      card('plast', head('The Last Page', 'To read on the way'), g?.focus && make('p', {className: 'pbig'}, g.focus), ...last.map(([n, l]) => make('div', {}, make('h4', {}, n), make('ul', {}, ...l.map(t => make('li', {}, t))))), german && make('div', {}, make('h4', {}, 'German Sentences'), make('dl', {className: 'pdl phrases'}, ...[...list(g?.phrases).map(p => [p.german, p.english]), ...PHRASES].slice(0, 10).flatMap(([de, en]) => [make('dt', {lang: 'de'}, de), make('dd', {}, en)])))));
  }
  return {
    view: step => ({gaps: gapsView, study: studyView, day: dayView})[step](),
    reset: () => { stopTalk(); route = null; asking = false; drill = null; openTopic = null },
    async open(){ if (free === null){ free = false; const until = (await kit.api('by-claude').catch(() => null))?.until; free = until && new Date(until) > new Date() ? until : false; if (free) kit.draw() } },
    /** For "Copy": the guide as text. */
    text(){ const g = doc(); return g && [g.focus, 'LIKELY QUESTIONS', ...list(g.questions).map(q => [q.question, q.english && `(${q.english})`, ...list(q.points).map(p => `- ${p}`)].filter(Boolean).join('\n')), list(g.gaps).length && ['GAPS', ...g.gaps.map(x => `- ${x.topic}: ${x.say}`)].join('\n'), list(g.ask).length && ['QUESTIONS TO ASK', ...g.ask.map(a => `- ${a}`)].join('\n')].filter(Boolean).join('\n\n') }
  };
}
