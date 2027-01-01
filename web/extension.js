// The Extension tab: keys for the browser extension, how to install it, and the answers it may put into application forms.
// The settings key "forms" holds {values: {…}, own: [{question, answer}]}. An empty field is never filled in by the extension.
import {press} from '/busy.js';

export const REPO = 'https://github.com/Mahrjose/jobx-extension';
/** The page in the Chrome Web Store, which Brave uses too. Empty until it is published, then the ZIP file is no longer offered. */
const STORE = '';
const YES = [['', '–'], ['yes', 'Yes'], ['no', 'No']];
/** [title, note, fields]. A field: [key, label, type or list, hint in the field]. The extension knows the same keys (src/match.js there). */
export const GROUPS = [
  ['Personal Details', 'Name and address as they should appear in applications.', [['first', 'First Name'], ['last', 'Last Name'], ['email', 'Email', 'email'], ['phone', 'Phone', 'tel'], ['street', 'Street and Number'], ['postcode', 'Postcode'], ['town', 'City'], ['country', 'Country', 'text', 'Germany']]],
  ['Links', '', [['linkedin', 'LinkedIn', 'url'], ['github', 'GitHub', 'url'], ['website', 'Website', 'url']]],
  ['Availability', '', [['start', 'Earliest Start Date', 'date'], ['hours', 'Hours per Week', 'number'], ['notice', 'Notice Period'], ['relocate', 'Willing to Relocate', YES], ['travel', 'Willing to Travel', YES], ['source', 'How the Job Was Found']]],
  ['Studies', 'School, degree and field are taken from the profile.', [['semester', 'Current Semester', 'number'], ['graduation', 'Expected Graduation', 'text', '2028-09 or 2028'], ['matriculation', 'Student ID Number'], ['enrolled', 'Enrolled at a University', YES]]],
  ['Sensitive Questions', 'Only filled in if an answer is saved here. Otherwise the field stays empty and is highlighted.', [['salutation', 'Salutation', [['', '–'], ['mr', 'Mr / Herr'], ['ms', 'Ms / Frau'], ['none', 'Not specified']]], ['birth', 'Date of Birth', 'date'], ['nationality', 'Nationality'], ['permit', 'Permitted to Work in Germany', YES], ['sponsorship', 'Visa Sponsorship Needed', YES], ['salary', 'Salary Expectation'], ['disability', 'Severe Disability', YES]]]
];
/** "09/2028" as the extension needs it: 2028-09. A month picker is missing in Firefox, and a year alone is an answer too. */
const tidy = (key, v) => { const [, m, y] = key === 'graduation' && v.match(/^(\d{1,2})\s*[./-]\s*(\d{4})$/) || []; return y && m >= 1 && m <= 12 ? `${y}-${m.padStart(2, '0')}` : v };
const day = at => new Date(at).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});

/** tools: {$, make, say, get(), set(forms), cloud: jobx.extension or null, contact: the head of the documents, home(): the address in the profile}. Returns {draw, load}. */
export function extension({$, make, say, get, set, cloud, contact, home}){
  let state = null, secret = '', head = null;
  const forms = () => ({values: {}, own: [], ...get()});
  const change = edit => { const f = structuredClone(forms()); edit(f); set(f) };
  const button = (text, run, props) => { const b = make('button', {type: 'button', ...props}, text); b.addEventListener('click', () => run(b)); return b };

  // ---- Access ----
  function drawKeys(){
    if (!cloud) return $('xkeys').replaceChildren(make('p', {className: 'hint'}, 'Available online only.'));
    const said = make('p', {className: 'hint', role: 'status'}), wrong = text => { said.textContent = text; said.classList.add('bad') };
    const rows = (state?.keys || []).map(k => make('div', {className: 'addr'}, make('b', {}, k.name, make('small', {}, `Ends in ${k.ends} · Created ${day(k.created_at)} · ${k.used_at ? `Last used ${day(k.used_at)}` : 'Not used yet'}`)),
      button('Remove', b => press(b, 'Removing', async () => { await cloud.remove(k.id); secret = ''; say(`${k.name} no longer has access`); await load() }).catch(e => wrong(e.message)), {ariaLabel: `Remove the key ${k.name}`})));
    const name = make('input', {type: 'text', maxLength: 60, placeholder: 'Firefox', autocomplete: 'off'}), create = make('button', {className: 'main'}, 'Create Key'), form = make('form', {className: 'row'}, make('label', {}, 'Name of the browser', name), create);
    form.addEventListener('submit', event => { event.preventDefault(); press(create, 'Creating', async () => { secret = (await cloud.create(name.value.trim() || 'Firefox')).key; await cloud.files(); await load() }).catch(e => wrong(e.message)) });
    const shown = secret && make('div', {className: 'xsecret'}, make('p', {}, 'The new key is shown only once. Enter it in the extension.'), make('code', {}, secret), button('Copy', async b => { try { await navigator.clipboard.writeText(secret); b.textContent = 'Copied' } catch { wrong('Copying is blocked by the browser. The key can be selected and copied by hand') } }));
    $('xkeys').replaceChildren(...[...rows, shown, form, said].filter(Boolean));
  }

  // ---- Answers ----
  function field([key, label, type = 'text', hint = '']){
    const value = forms().values[key] ?? '', e = Array.isArray(type) ? make('select', {}, ...type.map(([v, text]) => new Option(text, v))) : make('input', {type, placeholder: hint || fallback(key), autocomplete: 'off', maxLength: 300, ...(type === 'number' && {min: 1, max: 60})});
    e.value = value; e.name = key;
    e.addEventListener('change', () => change(f => { const v = e.value = tidy(key, e.value.trim()); if (v) f.values[key] = v; else delete f.values[key] }));
    return make('label', {}, label, e);
  }
  /** What the extension uses while a field is empty: the head of the CVs. It is shown in grey. */
  const fallback = key => ({email: head?.email, phone: head?.phone, town: head?.town, linkedin: head?.links?.find(l => /linkedin/.test(l)), github: head?.links?.find(l => /github/.test(l)), website: head?.links?.find(l => !/linkedin|github/.test(l))})[key] || '';
  function drawForms(){
    $('xforms').replaceChildren(...GROUPS.flatMap(([title, note, fields], n) => [make('h3', {}, title), note && make('p', {className: 'hint'}, note), make('div', {className: 'nfields'}, ...fields.map(field)), !n && home()?.street && !forms().values.street && make('div', {className: 'row'}, button('Use Home Address', () => { const h = home(); change(f => Object.assign(f.values, {street: h.street, postcode: h.zip || '', town: h.city || '', country: 'Germany'})); drawForms() }))].filter(Boolean)));
    const own = forms().own, rows = own.map((o, i) => {
      const question = make('input', {type: 'text', value: o.question, maxLength: 300, placeholder: 'Question'}), answer = make('textarea', {value: o.answer, rows: 2, maxLength: 3000, placeholder: 'Answer'});
      question.setAttribute('aria-label', `Question ${i + 1}`); answer.setAttribute('aria-label', `Answer ${i + 1}`);
      question.addEventListener('change', () => change(f => { f.own[i].question = question.value.trim() })); answer.addEventListener('change', () => change(f => { f.own[i].answer = answer.value.trim() }));
      return make('div', {className: 'entry xown'}, question, answer, button('Remove', () => { const old = structuredClone(own); change(f => { f.own.splice(i, 1) }); drawForms(); say('Question removed', false, () => { change(f => { f.own = old }); drawForms() }) }, {ariaLabel: `Remove question ${i + 1}`}));
    });
    $('xown').replaceChildren(...rows);
  }
  $('xadd').addEventListener('click', () => { change(f => { f.own.push({question: '', answer: ''}) }); drawForms(); $('xown').lastElementChild.querySelector('input').focus() });

  async function load(){
    if (!cloud) return;
    if (cloud.local){ // the public version: no key, the extension takes everything from this page
      $('xaccess').hidden = true;
      $('xstep').replaceChildren(make('b', {}, 'Import the profile:'), ' click the jobx icon on this page. CVs, answers and saved jobs are included. No key is required, and all data remains in this browser.');
      return;
    }
    try {
      [state, head] = await Promise.all([cloud.state(), head || contact().catch(() => null)]);
      drawKeys();
      if (!$('xforms').contains(document.activeElement)) drawForms();
      $('xfiles').textContent = state.keys.length ? (state.files.length ? `Available to the extension: ${state.files.map(f => f.name).join(', ')}. CVs and letters written for a job are available as well.` : 'No CV is stored in the profile yet.') : 'The CVs of the profile are available to the extension as soon as a key exists.';
    }
    catch { $('xkeys').replaceChildren(make('p', {className: 'hint bad'}, 'The keys could not be loaded. Please try again later.')) }
  }
  /** The signed file and its version lie next to the pages. */
  async function drawInstall(){
    const list = await fetch('/extension/updates.json').then(r => r.ok ? r.json() : null).catch(() => null), last = Object.values(list?.addons || {})[0]?.updates?.at(-1);
    $('xinstall').replaceChildren(last ? make('a', {className: 'main', href: new URL(last.update_link).pathname}, 'Install in Firefox') : make('p', {className: 'hint'}, 'The installation file is not available yet.'), ...last ? [make('span', {className: 'hint'}, `Version ${last.version}. Updates are installed automatically.`), STORE ? make('a', {className: 'main', href: STORE, target: '_blank', rel: 'noopener'}, 'Install in Brave or Chrome') : make('p', {className: 'hint'}, 'For Brave and Chrome: ', make('a', {href: '/extension/jobx.zip'}, 'download the ZIP file'), ', unpack it, switch on developer mode on the extensions page and select “Load unpacked”.')] : []);
  }
  return {draw(){ drawKeys(); drawForms() }, load(){ drawInstall(); return load() }};
}
