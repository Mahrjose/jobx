// The Notifications tab: channels, messages, quiet hours, history, and the window with every email as it arrives.
// What a message is and how its email looks is in notify.js. manage.html gives this its helpers and keeps the settings.
import {press, waiting} from '/busy.js';
import {FROM, MAILS, SENDER, notifyOf, render} from '/notify.js';

const PATHS = {mail: 'M3 6h18v13H3zM3 7l9 7 9-7', chat: 'M4 5h16v11H9l-5 4z', phone: 'M7 3h10v18H7zM11 18h2', plane: 'M21 4L3 11l6 2 2 6 3-4 5 4z', hash: 'M9 4L7 20M17 4l-2 16M4 9h16M3 15h16'};
// Only email is connected. The others are behind “Add Channel” and show what they will need.
const CHANNELS = [['Email', 'mail', 215], ['Discord', 'chat', 245, 'Private server', ['Webhook URL']], ['WhatsApp', 'phone', 145, 'Phone number', ['Phone Number', 'Access Token']], ['Telegram', 'plane', 200, 'Bot chat', ['Bot Token', 'Chat ID']],
  ['Signal', 'chat', 225, 'Phone number', ['Phone Number']], ['Messenger', 'chat', 265, 'Facebook page', ['Page Access Token']], ['Slack', 'hash', 330, 'Workspace channel', ['Webhook URL']]];
const PAUSES = [['on', 'Active'], ['1', 'Pause for 24 Hours'], ['7', 'Pause for 7 Days'], ['off', 'Pause Indefinitely']];
const HOURS = [...Array(24)].map((_, h) => [h, `${h}:00`]);

/** tools: {$, make, sketch, say, foot, closed, get(), set(notify), api or null}. Returns {draw, load}. */
export function notifications({$, make, sketch, say, foot, closed, get, set, api}){
  let state = null, open = null, clock = 0, asked = 0, adding = false, picked = null, box = {kind: 'job', channel: 'Email', edit: false};
  const now = () => notifyOf(get());
  /** Changes a copy of the settings and saves it. */
  const change = edit => { const s = now(); edit(s); for (const [kind, m] of Object.entries(s.mails)) for (const f of ['subject', 'heading', 'text']) if (m[f] === MAILS[kind][f]) delete m[f]; set(s) }; // a text nobody changed is not saved, so better start values reach everybody
  const known = address => state?.addresses?.find(a => a.email.toLowerCase() === address), anyVerified = () => now().to.some(a => known(a)?.verified);
  const button = (text, run, props) => { const b = make('button', {type: 'button', ...props}, text); b.addEventListener('click', () => run(b)); return b };
  const select = (label, list, value, pick) => {
    const e = make('select', {}, ...list.map(([v, text]) => new Option(text, String(v))));
    e.value = String(value);
    e.addEventListener('change', () => pick(list.find(([v]) => String(v) === e.value)[0]));
    return make('label', {}, label, e);
  };
  const labelOf = (kind, field, value) => MAILS[kind].fields.find(([f]) => f === field)?.[2].find(([v]) => v === value)?.[1];
  const summary = (kind, m) => [kind === 'budget' ? 'Immediately' : labelOf(kind, 'when', m.when), MAILS[kind].fields.some(([f]) => f === 'limit') && labelOf(kind, 'limit', m.limit)].filter(Boolean).join(' · ');

  // ---- The rows ----
  function row(id, first, title, badge, lines, panel, view){
    const isOpen = open === id, edit = button(isOpen ? 'Close' : 'Edit', () => { open = isOpen ? null : id; draw(); const e = document.querySelector(`[data-n="${id}"]`); if (isOpen) closed(e); e.querySelector('[data-edit]')?.focus({preventScroll: true}) });
    edit.dataset.edit = ''; edit.setAttribute('aria-expanded', isOpen); edit.setAttribute('aria-label', `Edit ${title}`);
    const look = button('Preview', view, {ariaLabel: `Preview ${title}`}); look.setAttribute('aria-haspopup', 'dialog');
    const e = make('div', {className: 'entry'}, make('div', {className: 'nrow'}, first, make('div', {className: 'who'}, make('b', {}, title), badge, ...lines.map(l => make('small', {}, l))), make('div', {className: 'acts'}, look, edit)), isOpen && panel());
    e.dataset.n = id;
    return e;
  }
  const shut = () => { const id = open; open = null; draw(); closed(document.querySelector(`[data-n="${id}"]`)) };
  const badge = (text, kind = '') => make('span', {className: 'state ' + kind}, text);
  const sign = (path, hue) => { const e = make('span', {className: 'sign'}, sketch(PATHS[path])); e.style.setProperty('--h', hue); return e };

  /** One receiving address: not verified, link sent, or verified, and what can be done now. */
  function addressRow(address, said){
    const a = known(address), act = (what, busy, done) => async b => {
      said.textContent = ''; said.classList.remove('bad');
      try { await press(b, busy, async () => { await api('notify/address', {email: address, what}); if (what === 'remove') change(x => { x.to = x.to.filter(t => t !== address) }) }); asked = 0; await load(); say(done) } catch (error){ said.textContent = error.message; said.classList.add('bad') }
    };
    const remove = button('Remove', act('remove', 'Removing', `${address} removed`), {ariaLabel: `Remove ${address}`}), row = (...rest) => make('div', {className: 'addr'}, make('b', {}, address), ...rest);
    if (!api) return row(badge('Available online only'));
    if (!state) return row(waiting('Checking'));
    if (a?.verified) return row(badge('Verified', 'on'), button('Send Test Email', b => sendTest(b, 'job', said, [address])), remove);
    if (a) return row(badge('Verification Pending', 'warn'), button('Resend Link', act('verify', 'Sending Link', `New verification link sent to ${address}`)), remove,
      make('p', {className: 'hint'}, `A verification link was sent to ${address}. To confirm the address, open the email from Cloudflare and select “Verify email address”. This page updates automatically. If the email does not arrive within a few minutes, check the spam folder.`));
    return row(badge('Not Verified', 'warn'), button('Send Verification Link', act('verify', 'Sending Link', `Verification link sent to ${address}`), {className: 'main'}), remove);
  }
  function emailPanel(){
    const s = now(), said = make('p', {className: 'hint', role: 'status'}), wrong = text => { said.textContent = text; said.classList.add('bad') };
    const field = make('input', {type: 'email', autocomplete: 'off', placeholder: 'name@example.com', name: 'receiver', required: true, disabled: !api}), add = make('button', {disabled: !api}, 'Add Recipient'), form = make('form', {className: 'add'}, field, add);
    field.setAttribute('aria-label', 'Recipient email address');
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const email = field.value.trim().toLowerCase();
      said.textContent = ''; said.classList.remove('bad');
      if (now().to.includes(email)) return wrong('This recipient has already been added.');
      if (now().to.length >= 5) return wrong('The maximum of five recipients has been reached.');
      try { await press(add, 'Sending Link', () => api('notify/address', {email, what: 'verify'})); change(x => { x.to = [...x.to, email] }); asked = 0; await load(); say(`Verification link sent to ${email}`) } catch (error){ wrong(error.message) }
    });
    if (state?.wrong) wrong(state.wrong);
    return make('div', {className: 'npanel'}, make('h3', {}, 'Recipients'), make('p', {className: 'hint'}, 'New recipients confirm their address through a verification link sent by email.'), make('div', {}, ...s.to.map(a => addressRow(a, said))), form, said, foot(shut));
  }
  /** “Add Channel”: closed it is one button. Open it shows what can be added, and what the chosen one will need. */
  function drawMore(){
    const redo = focus => { drawMore(); $('nmore').querySelector(focus)?.focus() };
    const toggle = button(adding ? 'Close' : 'Add Channel', () => { adding = !adding; picked = null; redo('[data-more]') }); toggle.dataset.more = ''; toggle.setAttribute('aria-expanded', adding);
    if (!adding) return $('nmore').replaceChildren(toggle);
    const others = CHANNELS.filter(([name]) => name !== 'Email'), chosen = others.find(([name]) => name === picked);
    $('nmore').replaceChildren(make('div', {className: 'npanel'}, make('h3', {}, 'Add Channel'), make('p', {className: 'hint'}, 'Additional channels are in preparation.'),
      make('div', {className: 'tiles'}, ...others.map(([name, path, hue, about]) => { const b = button('', () => { picked = picked === name ? null : name; redo(`[data-tile="${name}"]`) }); b.dataset.tile = name; b.setAttribute('aria-pressed', picked === name); b.append(sign(path, hue), make('span', {}, make('b', {}, name), make('small', {}, about))); return b })),
      chosen && make('div', {className: 'setup'}, make('div', {className: 'nrow'}, make('div', {className: 'who'}, make('b', {}, `${picked} Setup`), badge('Coming Soon')), make('div', {className: 'acts'}, button('Preview', () => show(picked, 'job'), {ariaLabel: `Preview ${picked}`}))),
        make('div', {className: 'nfields'}, ...chosen[4].map(f => make('label', {}, f, make('input', {type: 'text', disabled: true}))))),
      make('div', {className: 'foot'}, make('span', {className: 'auto'}), toggle)));
  }
  const messagePanel = kind => make('div', {className: 'npanel'}, make('div', {className: 'nfields'}, ...MAILS[kind].fields.map(([field, label, list]) => select(label, list, now().messages[kind][field], v => { change(s => { s.messages[kind][field] = v }); draw() }))), MAILS[kind].fields.length === 0 && make('p', {className: 'hint'}, 'Delivered as soon as a limit is reached. The limits are set under LLM → Budget.'), foot(shut));

  function draw(){
    const s = now(), paused = s.until && new Date(s.until) > new Date();
    $('nstate').textContent = !s.on ? 'Paused indefinitely' : paused ? `Paused until ${new Date(s.until).toLocaleString('en-GB', {weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'})}` : `Active${state ? ` · ${state.today || 'No'} email${state.today === 1 ? '' : 's'} sent today` : ''}`;
    $('npause').replaceChildren(...PAUSES.map(([v, text]) => new Option(text, v)));
    if (paused && s.on) $('npause').prepend(new Option('Paused', 'paused'));
    $('npause').value = !s.on ? 'off' : paused ? 'paused' : 'on';
    $('nchannels').replaceChildren(row('c-Email', sign('mail', 215), 'Email', !s.on || paused ? badge('Paused') : !s.to.length ? badge('Setup Required', 'warn') : !state?.addresses ? '' : anyVerified() ? badge('Active', 'on') : badge('Verification Pending', 'warn'),
      [s.to.length ? `Recipient${s.to.length > 1 ? 's' : ''}: ${s.to.join(', ')}` : 'No recipient', `Sender: ${FROM}`], emailPanel, () => show('Email', box.kind)));
    drawMore();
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
    $('nquiethours').replaceChildren(select('Start', HOURS, s.quiet.from, v => change(x => { x.quiet.from = v })), select('End', HOURS, s.quiet.to, v => change(x => { x.quiet.to = v })));
    drawHistory();
  }
  function drawHistory(){
    const list = state?.history || [], day = d => new Date(d).toLocaleDateString('en-GB', {timeZone: 'Europe/Berlin'}), today = day(Date.now()), before = day(Date.now() - 864e5);
    const when = at => `${day(at) === today ? 'Today' : day(at) === before ? 'Yesterday' : new Date(at).toLocaleDateString('en-GB', {timeZone: 'Europe/Berlin', day: 'numeric', month: 'short'})}, ${new Date(at).toLocaleTimeString('en-GB', {timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit'})}`;
    const rows = list.map(h => make('div', {className: 'nhist'}, make('time', {dateTime: h.at}, when(h.at)), make('div', {}, make('b', {}, h.subject), make('small', {className: 'hint'}, h.kind === 'test' ? ' Test Email' : '')), badge(h.error ? 'Failed' : 'Sent', h.error ? 'bad' : 'on'), h.error && make('small', {className: 'hint bad', style: 'grid-column:1/-1;margin:0'}, h.error)));
    const more = rows.length > 10 && button(`Show All (${rows.length})`, () => $('nhistory').replaceChildren(...rows));
    $('nhistory').replaceChildren(...rows.slice(0, 10), ...(more ? [more] : []), ...(rows.length ? [] : [!api ? make('p', {className: 'hint'}, 'Available online only') : state ? make('p', {className: 'hint'}, state.error || 'No notifications sent yet.') : waiting('Loading')]));
  }

  // ---- The window with the emails ----
  async function sendTest(b, kind, said, to = now().to){
    said.textContent = ''; said.classList.remove('bad');
    try { const {to: sent} = await press(b, 'Sending', () => api('notify/test', {kind, notify: {...now(), to}})); said.textContent = `Test email sent to ${sent.join(', ')}.`; say('Test email sent'); load(true) } catch (error){ said.textContent = error.message; said.classList.add('bad') }
  }
  function show(channel, kind){ box = {kind, channel, edit: false}; drawBox(); if (!$('mailbox').open) $('mailbox').showModal() }
  function drawBox(){
    const {kind, channel, edit} = box, m = MAILS[kind], email = channel === 'Email', said = make('p', {className: 'hint said', role: 'status'}), out = make('div', {});
    const paint = () => {
      const s = now(), mail = render(kind, m.sample, s.mails[kind]);
      if (!email) return out.replaceChildren(make('div', {className: 'bubble'}, make('b', {}, mail.subject), '\n\n' + mail.text));
      const body = make('div', {}); body.attachShadow({mode: 'open'}).innerHTML = mail.html; // everything in it was escaped by notify.js, and its style stays in there
      body.addEventListener('click', event => { if (event.composedPath().some(x => x.tagName === 'A')) event.preventDefault() }); // the links of the made-up job lead nowhere
      out.replaceChildren(make('div', {className: 'letter'}, make('div', {className: 'lhead'}, make('p', {className: 'lsubject'}, mail.subject), make('div', {className: 'lfrom'}, make('span', {className: 'face', ariaHidden: 'true'}, SENDER[0]), make('div', {}, make('b', {}, SENDER), ` <${FROM}>`, make('br'), `to ${s.to.join(', ') || 'recipient'}`))), body));
    };
    const redo = focus => { drawBox(); $('mailbox').querySelector(focus)?.focus() };
    const editing = edit && email, toggle = button(editing ? 'Close Editor' : 'Edit', () => { box.edit = !editing; redo(editing ? '[data-toggle]' : '.nedit input') }); toggle.dataset.toggle = '';
    const x = button('Close', () => $('mailbox').close());
    const list = make('div', {className: 'mlist'}, ...Object.entries(MAILS).map(([k, v]) => { const b = button(v.name, () => { box.kind = k; redo(`[data-kind="${k}"]`) }); b.dataset.kind = k; if (k === kind) b.setAttribute('aria-current', 'true'); return b }));
    $('mailbox').replaceChildren(make('div', {className: 'mbox'}, make('div', {className: 'mhead'}, make('h2', {}, `${channel} Preview`), x), list, make('div', {className: 'mview'},
      make('div', {className: 'mtools'}, make('p', {className: 'hint'}, email ? summary(kind, now().messages[kind]) : 'Sample notification'), ...(email ? [toggle, button('Send Test Email', b => sendTest(b, kind, said), {disabled: !api})] : [badge('Coming Soon')]), said),
      make('div', {className: editing ? 'duo' : ''}, editing && editor(kind, paint, redo), out))));
    paint();
  }
  function editor(kind, paint, redo){
    const m = MAILS[kind], own = now().mails[kind], put = (field, value) => { change(s => { s.mails[kind][field] = value }); paint() };
    const fields = [['subject', 'Subject', 'input'], ['heading', 'Heading', 'input'], ['text', 'Introduction', 'textarea']].map(([key, label, tag]) => { const e = make(tag, {name: 'mail-' + key, value: own[key], maxLength: 1000}); e.addEventListener('input', () => put(key, e.value)); e.addEventListener('focus', () => { last = e }); return [label, e] });
    let last = fields[2][1];
    const chips = Object.entries(m.values).map(([key, label]) => button(label, () => { last.setRangeText(`{${key}}`, last.selectionStart, last.selectionEnd, 'end'); last.dispatchEvent(new Event('input')); last.focus() }));
    const parts = m.parts.map(([key, label]) => { const e = make('input', {type: 'checkbox', checked: !own.hide.includes(key)}); e.addEventListener('change', () => put('hide', e.checked ? now().mails[kind].hide.filter(p => p !== key) : [...now().mails[kind].hide, key])); return make('label', {}, e, label) });
    return make('div', {className: 'nedit'}, ...fields.map(([label, e]) => make('label', {}, label, e)), make('fieldset', {}, make('legend', {}, 'Insert Placeholder'), make('div', {className: 'chips'}, ...chips)), parts.length > 0 && make('fieldset', {}, make('legend', {}, 'Included Details'), make('div', {className: 'shown'}, ...parts)),
      make('div', {className: 'ends'}, button('Reset to Default', () => { change(s => { s.mails[kind] = {subject: m.subject, heading: m.heading, text: m.text, hide: []} }); redo('.nedit input') }), button('Done', () => { box.edit = false; redo('[data-toggle]') }, {className: 'main'})));
  }
  $('mailbox').addEventListener('click', event => { if (event.target === $('mailbox')) $('mailbox').close() }); // a click beside it
  $('npause').addEventListener('change', () => { const v = $('npause').value; change(s => { s.on = v !== 'off'; s.until = +v ? new Date(Date.now() + v * 864e5).toISOString() : null }); draw() });

  /** Asks the backend for the history and the addresses. quietly: keeps what is being typed, unless an address was verified. */
  async function load(quietly = false){
    if (!api) return;
    const before = JSON.stringify(state?.addresses);
    try { state = await api('notify') } catch (error){ state = {...state, error: error.message} }
    if (quietly && before === JSON.stringify(state.addresses)) drawHistory(); else draw();
    clearTimeout(clock); // while a link waits for its click, it looks again for ten minutes
    if (now().to.some(a => known(a) && !known(a).verified) && !$('notifications').hidden && asked++ < 100) clock = setTimeout(() => load(true), 6000);
  }
  return {draw, load};
}
