// The Notifications tab: channels, messages, quiet hours, history, and the window with every email as it arrives.
// What a message is and how its email looks is in notify.js. manage.html gives this its helpers and keeps the settings.
import {press, waiting} from '/busy.js';
import {FROM, MAILS, notifyOf, render} from '/notify.js';

const PATHS = {mail: 'M3 6h18v13H3zM3 7l9 7 9-7', chat: 'M4 5h16v11H9l-5 4z', phone: 'M7 3h10v18H7zM11 18h2', plane: 'M21 4L3 11l6 2 2 6 3-4 5 4z', hash: 'M9 4L7 20M17 4l-2 16M4 9h16M3 15h16'};
// Only email is connected. The others show what they will need.
const CHANNELS = [['Email', 'mail', 215], ['Discord', 'chat', 245, 'Messages in a private server', ['Webhook Address']], ['WhatsApp', 'phone', 145, 'Messages to a phone number', ['Phone Number', 'Access Token']], ['Telegram', 'plane', 200, 'Messages from a bot', ['Bot Token', 'Chat ID']],
  ['Signal', 'chat', 225, 'Messages to a phone number', ['Phone Number']], ['Messenger', 'chat', 265, 'Messages from a Facebook page', ['Page Access Token']], ['Slack', 'hash', 330, 'Messages in a channel', ['Webhook Address']]];
const PAUSES = [['on', 'All Messages On'], ['1', 'Pause for 1 Day'], ['7', 'Pause for 1 Week'], ['off', 'Pause Until Switched On']];
const HOURS = [...Array(24)].map((_, h) => [h, `${h}:00`]);

/** tools: {$, make, sketch, say, foot, closed, get(), set(notify), api or null}. Returns {draw, load}. */
export function notifications({$, make, sketch, say, foot, closed, get, set, api}){
  let state = null, open = null, box = {kind: 'job', channel: 'Email', edit: false};
  const now = () => notifyOf(get());
  /** Changes a copy of the settings and saves it. */
  const change = edit => { const s = now(); edit(s); set(s) };
  const owner = () => state?.owner || '', receivers = s => s.to?.length ? s.to : [owner()].filter(Boolean);
  const button = (text, run, props) => { const b = make('button', {type: 'button', ...props}, text); b.addEventListener('click', () => run(b)); return b };
  const select = (label, list, value, pick) => {
    const e = make('select', {}, ...list.map(([v, text]) => new Option(text, String(v))));
    e.value = String(value);
    e.addEventListener('change', () => pick(list.find(([v]) => String(v) === e.value)[0]));
    return make('label', {}, label, e);
  };
  const labelOf = (kind, field, value) => MAILS[kind].fields.find(([f]) => f === field)?.[2].find(([v]) => v === value)?.[1];
  const summary = (kind, m) => [kind === 'budget' ? 'Right Away' : labelOf(kind, 'when', m.when), kind === 'summary' ? '' : m.limit ? labelOf(kind, 'limit', m.limit) : 'No Limit', 'Email'].filter(Boolean).join(' · ');

  // ---- The rows ----
  function row(id, first, title, badge, lines, panel, view, later){
    const isOpen = open === id, edit = button(isOpen ? 'Close' : 'Edit', () => { open = isOpen ? null : id; draw(); const e = document.querySelector(`[data-n="${id}"]`); if (isOpen) closed(e); e.querySelector('[data-edit]')?.focus({preventScroll: true}) });
    edit.dataset.edit = ''; edit.setAttribute('aria-expanded', isOpen); edit.setAttribute('aria-label', `Edit ${title}`);
    const look = button('Preview', view, {ariaLabel: `Preview ${title}`}); look.setAttribute('aria-haspopup', 'dialog');
    const e = make('div', {className: 'entry'}, make('div', {className: 'nrow' + (later ? ' later' : '')}, first, make('div', {className: 'who'}, make('b', {}, title), badge, ...lines.map(l => make('small', {}, l))), make('div', {className: 'acts'}, look, edit)), isOpen && panel());
    e.dataset.n = id;
    return e;
  }
  const shut = () => { const id = open; open = null; draw(); closed(document.querySelector(`[data-n="${id}"]`)) };
  const badge = (text, kind = '') => make('span', {className: 'state ' + kind}, text);
  const sign = (path, hue) => { const e = make('span', {className: 'sign'}, sketch(PATHS[path])); e.style.setProperty('--h', hue); return e };

  /** An address and whether Cloudflare delivers to it. Without the token that is only known from the last email. */
  function addressState(address){
    if (!api) return badge('Available online only');
    if (!state) return waiting('Checking');
    const known = state.addresses?.find(a => a.email.toLowerCase() === address.toLowerCase());
    if (known) return known.verified ? badge('Verified', 'on') : badge('Link Sent', 'warn');
    if (state.addresses) return badge('Not Verified', 'warn');
    return state.history?.some(h => !h.error && h.to.includes(address)) ? badge('Verified', 'on') : badge('Not Checked');
  }
  function emailPanel(){
    const s = now(), said = make('p', {className: 'hint', role: 'status'}), wrong = error => { said.textContent = error.message; said.classList.add('bad') };
    const list = make('div', {}, ...receivers(s).map(address => make('div', {className: 'addr'}, make('b', {}, address), addressState(address),
      state?.addresses && !state.addresses.some(a => a.verified && a.email.toLowerCase() === address.toLowerCase()) && button('Check Again', b => press(b, 'Checking', load)),
      receivers(s).length > 1 && button('Remove', () => { change(x => { x.to = receivers(x).filter(a => a !== address) }); draw() }))));
    const field = make('input', {type: 'email', autocomplete: 'off', placeholder: 'name@example.com', name: 'receiver', required: true, disabled: !api}), add = make('button', {disabled: !api}, 'Add Address'), form = make('form', {className: 'add'}, field, add);
    field.setAttribute('aria-label', 'New receiving address');
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const email = field.value.trim().toLowerCase();
      said.textContent = ''; said.classList.remove('bad');
      if (receivers(now()).includes(email)) return void (said.textContent = 'This address is already in the list.');
      if (receivers(now()).length >= 5) return wrong({message: 'Five addresses are the limit.'});
      try {
        const {address} = await press(add, 'Sending Link', () => api('notify/address', {email}));
        change(x => { x.to = [...receivers(x), email] });
        await load();
        say(address.verified ? 'Address added' : `Verification link sent to ${email}`);
      } catch (error){ wrong(error) }
    });
    const name = make('input', {type: 'text', value: s.name, maxLength: 60, name: 'sender', autocomplete: 'off'}); name.addEventListener('change', () => change(x => { x.name = name.value }));
    const from = make('input', {type: 'text', value: FROM, readOnly: true}), test = button('Send Test Email', b => sendTest(b, 'job', said), {disabled: !api});
    return make('div', {className: 'npanel'},
      make('div', {className: 'part'}, make('h3', {}, 'Receiving Addresses'), make('p', {className: 'hint'}, 'Each new address gets a verification link by email. Messages arrive once it is opened.'), list, form, said),
      make('div', {className: 'part'}, make('h3', {}, 'Sender'), make('div', {className: 'nfields'}, make('label', {}, 'Name', name), make('label', {}, 'Address', from))),
      make('div', {className: 'part'}, ...tokenForm()), foot(shut, test));
  }
  function tokenForm(){
    const key = state?.key, field = make('input', {type: 'password', name: 'cftoken', autocomplete: 'off', placeholder: key ? 'Paste a new token to replace it' : 'Paste the token', disabled: !api}), save = make('button', {className: 'main', disabled: !api}, key ? 'Replace Token' : 'Save Token'), said = make('p', {className: 'hint', role: 'status'});
    field.setAttribute('aria-label', 'Cloudflare token'); field.dataset.lpignore = 'true';
    const send = async (value, b) => {
      said.textContent = ''; said.classList.remove('bad');
      try { await press(b, value ? 'Verifying' : 'Removing', () => api('notify/key', {key: value})); await load(); say(value ? 'Token verified and saved' : 'Token removed') } catch (error){ said.textContent = error.message; said.classList.add('bad') }
    };
    const form = make('form', {className: 'add'}, field, save, key && button('Remove', b => send(null, b)));
    form.addEventListener('submit', event => { event.preventDefault(); if (field.value.trim()) send(field.value.trim(), save) });
    const guide = make('a', {href: 'https://dash.cloudflare.com/profile/api-tokens', target: '_blank', rel: 'noopener'}, 'Create one at Cloudflare');
    return [make('h3', {}, 'Cloudflare Token'), make('p', {className: 'hint'}, 'Needed once, to send verification links from here. ', guide, ' with the permission Account · Email Routing Addresses · Edit.'),
      key && make('div', {className: 'secret'}, make('code', {}, `••••••••••••${key.ends}`), state.addresses ? badge('Active', 'on') : badge('Not Working', 'off'), make('small', {}, `Added ${new Date(key.saved_at).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'})}`), state.wrong && make('p', {className: 'hint bad', style: 'flex-basis:100%;margin:0'}, state.wrong)),
      form, said, make('p', {className: 'hint'}, 'Stored encrypted and never shown again.')];
  }
  const laterPanel = (name, fields) => make('div', {className: 'npanel'}, make('div', {className: 'nfields'}, ...fields.map(f => make('label', {}, f, make('input', {type: 'text', disabled: true, placeholder: 'Not available yet'})))), make('p', {className: 'hint'}, `${name} is planned for a later version.`), foot(shut));
  const messagePanel = kind => make('div', {className: 'npanel'}, make('div', {className: 'nfields'}, ...MAILS[kind].fields.map(([field, label, list]) => select(label, list, now().messages[kind][field], v => { change(s => { s.messages[kind][field] = v }); draw() })), select('Channel', [['mail', 'Email']], 'mail', () => {})), foot(shut));

  function draw(){
    const s = now(), paused = s.until && new Date(s.until) > new Date();
    $('nstate').textContent = !s.on ? 'Paused. Nothing is sent until messages are switched on again.' : paused ? `Paused until ${new Date(s.until).toLocaleString('en-GB', {weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'})}.` : `Active.${state ? ` ${state.today || 'No'} email${state.today === 1 ? '' : 's'} sent today.` : ''}`;
    $('npause').replaceChildren(...PAUSES.map(([v, text]) => new Option(text, v)));
    if (paused && s.on) $('npause').prepend(new Option('Paused', 'paused'));
    $('npause').value = !s.on ? 'off' : paused ? 'paused' : 'on';
    $('nchannels').replaceChildren(...CHANNELS.map(([name, path, hue, about, fields]) => name === 'Email'
      ? row('c-Email', sign(path, hue), name, badge(s.on && !paused ? 'Active' : 'Paused', s.on && !paused ? 'on' : ''), [[receivers(s).length && `To ${receivers(s).join(', ')}`, `From ${FROM}`].filter(Boolean).join(' · ')], emailPanel, () => show('Email', box.kind))
      : row('c-' + name, sign(path, hue), name, badge('Not Available Yet'), [about], () => laterPanel(name, fields), () => show(name, 'job'), true)));
    $('nmessages').replaceChildren(...Object.entries(MAILS).map(([kind, m]) => {
      const on = make('input', {type: 'checkbox', className: 'switch', checked: s.messages[kind].on});
      on.setAttribute('role', 'switch'); on.setAttribute('aria-label', m.name);
      on.addEventListener('change', () => change(x => { x.messages[kind].on = on.checked }));
      return row('m-' + kind, on, m.name, null, [m.about, summary(kind, s.messages[kind])], () => messagePanel(kind), () => show('Email', kind));
    }));
    const quiet = make('input', {type: 'checkbox', className: 'switch', checked: s.quiet.on, id: 'nquieton'}); quiet.setAttribute('role', 'switch'); quiet.setAttribute('aria-label', 'Quiet hours');
    quiet.addEventListener('change', () => { change(x => { x.quiet.on = quiet.checked }); draw(); $('nquieton').focus() });
    $('nquiet').replaceChildren(quiet);
    $('nquiethours').hidden = !s.quiet.on;
    $('nquiethours').replaceChildren(select('From', HOURS, s.quiet.from, v => change(x => { x.quiet.from = v })), select('Until', HOURS, s.quiet.to, v => change(x => { x.quiet.to = v })));
    drawHistory();
  }
  function drawHistory(){
    const list = state?.history || [], day = d => new Date(d).toLocaleDateString('en-GB', {timeZone: 'Europe/Berlin'}), today = day(Date.now()), before = day(Date.now() - 864e5);
    const when = at => `${day(at) === today ? 'Today' : day(at) === before ? 'Yesterday' : new Date(at).toLocaleDateString('en-GB', {timeZone: 'Europe/Berlin', day: 'numeric', month: 'short'})}, ${new Date(at).toLocaleTimeString('en-GB', {timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit'})}`;
    const rows = list.map(h => make('div', {className: 'nhist'}, make('time', {dateTime: h.at}, when(h.at)), make('div', {}, make('b', {}, h.subject), make('small', {className: 'hint'}, h.kind === 'test' ? ' Test' : '')), badge(h.error ? 'Failed' : 'Sent', h.error ? 'bad' : 'on'), h.error && make('small', {className: 'hint bad', style: 'grid-column:1/-1;margin:0'}, h.error)));
    const more = rows.length > 10 && button(`Show All ${rows.length}`, () => $('nhistory').replaceChildren(...rows));
    $('nhistory').replaceChildren(...rows.slice(0, 10), ...(more ? [more] : []), ...(rows.length ? [] : [!api ? make('p', {className: 'hint'}, 'Available online only.') : state ? make('p', {className: 'hint'}, state.error || 'Nothing sent yet.') : waiting('Loading')]));
  }

  // ---- The window with the emails ----
  async function sendTest(b, kind, said){
    said.textContent = ''; said.classList.remove('bad');
    try { const {to} = await press(b, 'Sending', () => api('notify/test', {kind, notify: now()})); said.textContent = `Test email sent to ${to.join(', ')}.`; say('Test email sent'); load(true) } catch (error){ said.textContent = error.message; said.classList.add('bad') }
  }
  function show(channel, kind){ box = {kind, channel, edit: false}; drawBox(); if (!$('mailbox').open) $('mailbox').showModal() }
  function drawBox(){
    const {kind, channel, edit} = box, m = MAILS[kind], email = channel === 'Email', said = make('p', {className: 'hint said', role: 'status'}), out = make('div', {});
    const paint = () => {
      const s = now(), mail = render(kind, m.sample, s.mails[kind]);
      if (!email) return out.replaceChildren(make('div', {className: 'bubble'}, make('b', {}, mail.subject), '\n\n' + mail.text));
      const body = make('div', {}); body.attachShadow({mode: 'open'}).innerHTML = mail.html; // everything in it was escaped by notify.js, and its style stays in there
      body.addEventListener('click', event => { if (event.composedPath().some(x => x.tagName === 'A')) event.preventDefault() }); // the links of the made-up job lead nowhere
      out.replaceChildren(make('div', {className: 'letter'}, make('div', {className: 'lhead'}, make('p', {className: 'lsubject'}, mail.subject), make('div', {className: 'lfrom'}, make('span', {className: 'face', ariaHidden: 'true'}, s.name[0]), make('div', {}, make('b', {}, s.name), ` <${FROM}>`, make('br'), `to ${receivers(s).join(', ') || 'the receiving address'}`))), body));
    };
    const redo = focus => { drawBox(); $('mailbox').querySelector(focus)?.focus() };
    const editing = edit && email, toggle = button(editing ? 'Close Editor' : 'Edit', () => { box.edit = !editing; redo(editing ? '[data-toggle]' : '.nedit input') }); toggle.dataset.toggle = '';
    const x = button('Close', () => $('mailbox').close());
    const list = make('div', {className: 'mlist'}, ...Object.entries(MAILS).map(([k, v]) => { const b = button(v.name, () => { box.kind = k; redo(`[data-kind="${k}"]`) }); b.dataset.kind = k; if (k === kind) b.setAttribute('aria-current', 'true'); return b }));
    $('mailbox').replaceChildren(make('div', {className: 'mbox'}, make('div', {className: 'mhead'}, make('h2', {}, `${channel} Preview`), x), list, make('div', {className: 'mview'},
      make('div', {className: 'mtools'}, make('p', {className: 'hint'}, email ? summary(kind, now().messages[kind]).replace(' · Email', '') : 'Sample message'), ...(email ? [toggle, button('Send Test Email', b => sendTest(b, kind, said), {disabled: !api})] : [badge('Not Available Yet')]), said),
      make('div', {className: editing ? 'duo' : ''}, editing && editor(kind, paint, redo), out))));
    paint();
  }
  function editor(kind, paint, redo){
    const m = MAILS[kind], own = now().mails[kind], put = (field, value) => { change(s => { s.mails[kind][field] = value }); paint() };
    const fields = [['subject', 'Subject', 'input'], ['heading', 'Heading', 'input'], ['text', 'Text', 'textarea']].map(([key, label, tag]) => { const e = make(tag, {name: 'mail-' + key, value: own[key], maxLength: 1000}); e.addEventListener('input', () => put(key, e.value)); e.addEventListener('focus', () => { last = e }); return [label, e] });
    let last = fields[2][1];
    const chips = Object.entries(m.values).map(([key, label]) => button(label, () => { last.setRangeText(`{${key}}`, last.selectionStart, last.selectionEnd, 'end'); last.dispatchEvent(new Event('input')); last.focus() }));
    const parts = m.parts.map(([key, label]) => { const e = make('input', {type: 'checkbox', checked: !own.hide.includes(key)}); e.addEventListener('change', () => put('hide', e.checked ? now().mails[kind].hide.filter(p => p !== key) : [...now().mails[kind].hide, key])); return make('label', {}, e, label) });
    return make('div', {className: 'nedit'}, ...fields.map(([label, e]) => make('label', {}, label, e)), make('fieldset', {}, make('legend', {}, 'Insert'), make('div', {className: 'chips'}, ...chips)), parts.length > 0 && make('fieldset', {}, make('legend', {}, 'Show'), make('div', {className: 'shown'}, ...parts)),
      make('div', {className: 'ends'}, button('Reset to Default', () => { change(s => { s.mails[kind] = {subject: m.subject, heading: m.heading, text: m.text, hide: []} }); redo('.nedit input') }), button('Done', () => { box.edit = false; redo('[data-toggle]') }, {className: 'main'})));
  }
  $('mailbox').addEventListener('click', event => { if (event.target === $('mailbox')) $('mailbox').close() }); // a click beside it
  $('npause').addEventListener('change', () => { const v = $('npause').value; change(s => { s.on = v !== 'off'; s.until = +v ? new Date(Date.now() + v * 864e5).toISOString() : null }); draw() });

  /** Asks the backend for the history and the addresses. quietly: keeps what is being typed. */
  async function load(quietly = false){
    if (!api) return;
    try { state = await api('notify') } catch (error){ state = {...state, error: error.message} }
    if (quietly) drawHistory(); else draw();
  }
  return {draw, load};
}
