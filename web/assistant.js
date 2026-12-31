// The Assistant on the board: a chat in a panel on the side. The answers come from /api/ask (server/assistant.js).
// It never changes or sends anything. It offers buttons, and you press them.
const START = {
  board: ['Where should I apply first?', 'Which jobs could I do with little German?', 'What do I need to follow up on?'],
  job: ['Do I meet the requirements for this job?', 'Draft an application', 'What should I ask the employer?']
};
const DO = {save: ['saved', 'Save', 'Saved'], applied: ['applied', 'Mark as Applied', 'Applied'], hide: ['hidden', 'Hide', 'Hidden']};
const KEPT = 'jobx-chat'; // only in this tab, and gone when it is closed

const style = `
#ask{position:fixed;z-index:6;right:20px;bottom:20px;width:56px;height:56px;padding:0;display:grid;place-items:center;border:0;border-radius:50%;background:var(--blue);color:var(--onblue);box-shadow:0 6px 20px #0005}
#ask svg,#chat .top svg,#jobbox .askjob svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#ask svg{width:26px;height:26px}
#chat{position:fixed;z-index:7;inset:0 0 0 auto;width:min(420px,100%);display:flex;flex-direction:column;background:var(--panel);color:var(--ink);border-left:1px solid var(--rule);box-shadow:-12px 0 40px #0003;animation:slide .2s ease-out;cursor:auto;outline:0}
#chat[hidden],#ask[hidden]{display:none}
@keyframes slide{from{transform:translateX(40px);opacity:0}}
#chat .top{display:flex;gap:8px;align-items:center;padding:10px 12px 10px 18px;border-bottom:1px solid var(--rule)}
#chat .top h2{flex:1;margin:0;font-size:18px}
#chat .top .round{flex:none;width:40px;min-height:40px;padding:0;display:grid;place-items:center;border:0;border-radius:50%;background:light-dark(#e9ecf1,#2a2f39)}
#chat .top .fresh{min-height:36px;border:0;background:none;padding:0 8px;font-size:14.5px;color:var(--blue)}
#talk{flex:1;overflow:auto;overscroll-behavior:contain;padding:16px 18px;display:flex;flex-direction:column;gap:14px}
#talk>*{overflow-wrap:anywhere}
#talk p{margin:0 0 8px;max-width:none}#talk p:last-child,#talk ul:last-child{margin-bottom:0}
#talk ul{margin:0 0 8px;padding-left:20px}#talk li+li{margin-top:5px}
#talk .you{align-self:flex-end;max-width:88%;padding:9px 14px;border-radius:16px 16px 4px 16px;background:light-dark(#dfe8fd,#1c2f57);white-space:pre-wrap}
#talk .job{color:var(--blue);font-weight:500;text-underline-offset:3px}
#talk .wrong{color:light-dark(#a80f17,#ffb1ac)}
#talk .hello{color:var(--soft)}
#talk .first{display:flex;flex-direction:column;gap:8px;align-items:flex-start}
#talk .first button{border-radius:18px;min-height:38px;padding:6px 14px;text-align:start;font-size:15px}
#talk .acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
#talk .acts button{min-height:38px;font-size:15px;padding:0 14px}
#talk .draft{margin-top:10px;border:1px solid var(--rule);border-radius:10px;overflow:hidden}
#talk .draft>div{padding:12px 14px;white-space:pre-wrap;font-size:15px}
#talk .draft>div+div{border-top:1px solid var(--rule);background:light-dark(#f7f9fc,#171a20);color:var(--soft)}
#talk .draft b{display:block;margin-bottom:6px}
#talk .draft .copy{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:6px 6px 6px 14px;border-bottom:1px solid var(--rule);font-size:14px;color:var(--soft)}
#talk .draft .copy button{min-height:34px;font-size:14px;padding:0 12px}
#talk .draft .missing{padding:10px 14px;margin:0;border-bottom:1px solid var(--rule);font-size:14px;background:light-dark(#fff8e3,#2d2713)}#talk .draft .missing b{display:inline;font-weight:600}
#talk .wait{display:flex;gap:5px;padding:8px 0}
#talk .wait i{width:8px;height:8px;border-radius:50%;background:var(--soft);animation:wait 1s infinite alternate}
#talk .wait i:nth-child(2){animation-delay:.2s}#talk .wait i:nth-child(3){animation-delay:.4s}
@keyframes wait{from{opacity:.2}}
#chat form{padding:10px 12px 14px;border-top:1px solid var(--rule)}
#chat .about{display:flex;gap:6px;align-items:center;margin:0 0 8px;font-size:14px;color:var(--soft);max-width:none}
#chat .about span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#chat .about button{min-height:30px;border:0;background:none;padding:0 6px;font-size:14px;color:var(--blue)}
#chat .write{display:flex;gap:8px;align-items:flex-end}
#chat textarea{flex:1;min-width:0;min-height:46px;max-height:180px;resize:none;field-sizing:content;padding:10px 14px;border:1px solid var(--rule);border-radius:12px;background:var(--bg);color:var(--ink);font:inherit;font-size:16px;line-height:1.45}
#chat .send{flex:none;width:46px;min-height:46px;padding:0;display:grid;place-items:center;border:0;border-radius:50%;background:var(--blue);color:var(--onblue)}
#chat .send:disabled{opacity:.45}
#chat .send svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
@media(min-width:1100px){html:has(#chat:not([hidden])) body{padding-right:420px}html:has(#chat:not([hidden])) #jobbox{width:min(980px,100vw - 468px);margin-right:444px}}
@media(max-width:520px){#chat{border:0}#ask{right:14px;bottom:14px}}
@media(prefers-reduced-motion:reduce){#chat,#talk .wait i{animation:none}}`;

/** board: what the board lends to it: make, icon, findJob(id), titleOf(job), stateOf(job), show(job), mark(job, state). */
export function startAssistant({make, icon, findJob, titleOf, stateOf, show, mark}){
  document.head.append(make('style', {textContent: style}));
  let talk = [], about = null, waiting = false;
  try { ({talk, about} = JSON.parse(sessionStorage.getItem(KEPT)) || {talk, about}) } catch {}
  const keep = () => { try { sessionStorage.setItem(KEPT, JSON.stringify({talk: talk.filter(t => !t.wrong).slice(-30), about})) } catch {} };
  const button = (text, press, className = '') => { const b = make('button', {type:'button', className}, text); b.addEventListener('click', press); return b };
  const round = (name, label, press, className) => { const b = button(icon(name), press, className); b.setAttribute('aria-label', label); return b };

  const list = make('div', {id:'talk'}), area = make('textarea', {rows:1, maxLength:4000, placeholder:'Questions about jobs and applications'}), send = make('button', {className:'send', disabled:true}, icon('send')), topic = make('p', {className:'about'});
  const form = make('form', {}, topic, make('div', {className:'write'}, area, send)), fresh = button('New Chat', () => { talk = []; about = null; keep(); draw(); area.focus() }, 'fresh');
  const panel = make('aside', {id:'chat', hidden:true}, make('div', {className:'top'}, make('h2', {}, 'Assistant'), fresh, round('close', 'Close Assistant', () => open(false), 'round')), list, form);
  const opener = round('language', 'Open Assistant', () => open(true));
  opener.id = 'ask';
  panel.tabIndex = -1;
  panel.setAttribute('aria-label', 'Assistant');
  list.setAttribute('role', 'log');
  area.setAttribute('aria-label', 'Question');
  send.setAttribute('aria-label', 'Send');
  document.body.append(opener, panel);

  const down = () => { list.scrollTop = list.scrollHeight };
  function open(on){
    panel.hidden = !on;
    opener.hidden = on;
    if (on){ draw(); area.focus() } else if (!document.querySelector('dialog[open]')) opener.focus();
  }
  function jobLink(id){
    const job = findJob(id);
    if (!job) return 'a job that is gone';
    const a = make('a', {className:'job', href:'#'}, titleOf(job) + (job.company ? ` (${job.company})` : ''));
    a.addEventListener('click', event => { event.preventDefault(); if (matchMedia('(max-width:1099px)').matches) open(false); show(job) }); // a small screen has no room for both
    return a;
  }
  // Text from the model stays text: only **bold**, lists and links to your own jobs are made from it.
  const inline = text => text.split(/(\[\[[^\]]+\]\]|\*\*[^*]+\*\*)/).filter(Boolean).map(t => t.startsWith('[[') ? jobLink(t.slice(2, -2)) : /^\*\*.+\*\*$/.test(t) ? make('b', {}, t.slice(2, -2)) : t);
  function textOf(text){
    const out = [];
    for (const line of text.split('\n').map(l => l.trim()).filter(Boolean)){
      const point = line.match(/^(?:[-*•]|\d+\.)\s+(.*)/);
      if (!point) out.push(make('p', {}, ...inline(line)));
      else { if (out.at(-1)?.tagName !== 'UL') out.push(make('ul')); out.at(-1).append(make('li', {}, ...inline(point[1]))) }
    }
    return out;
  }
  function draftOf({subject, german, english, missing = []}){
    const copy = button('Copy', async () => {
      try { await navigator.clipboard.writeText(german); copy.textContent = 'Copied' } catch { getSelection().selectAllChildren(text); copy.textContent = 'Press Ctrl+C' }
      setTimeout(() => { copy.textContent = 'Copy' }, 2000);
    }), text = make('span', {}, german);
    return make('div', {className:'draft'}, make('div', {className:'copy'}, make('span', {}, 'To send'), copy), missing.length > 0 && make('p', {className:'missing'}, make('b', {}, 'Required, but not in the profile: '), missing.join(', ')), make('div', {}, subject && make('b', {}, subject), text), english && make('div', {}, make('b', {}, 'Translation'), english));
  }
  function offer({do: what, job: id}){
    const job = findJob(id), [state, name, done] = DO[what] || [];
    if (!job || !state) return null;
    const b = button('', async () => { await mark(job, state); draw() });
    b.disabled = stateOf(job) === state;
    b.textContent = `${b.disabled ? done : name}: ${titleOf(job)}`;
    return b;
  }
  function draw(){
    const job = about && findJob(about), offers = t => (t.actions || []).map(offer).filter(Boolean);
    fresh.hidden = !talk.length;
    topic.hidden = !job;
    if (job) topic.replaceChildren(make('span', {}, 'About: ' + titleOf(job)), button('All Jobs', () => { about = null; keep(); draw(); area.focus() }));
    list.replaceChildren(...talk.length ? talk.map(t => t.role === 'you' ? make('div', {className:'you'}, t.text) : make('div', {className: t.wrong ? 'wrong' : ''}, ...textOf(t.text), t.draft && draftOf(t.draft), offers(t).length > 0 && make('div', {className:'acts'}, ...offers(t))))
      : [make('p', {className:'hello'}, job ? 'Based on this ad, the profile and the applications.' : 'Based on the jobs on the board, the profile and the applications. Nothing is sent or changed automatically.'), make('div', {className:'first'}, ...START[job ? 'job' : 'board'].map(q => button(q, () => ask(q))))]);
    if (waiting) list.append(make('div', {className:'wait'}, make('i'), make('i'), make('i')));
    down();
  }
  async function ask(text){
    if (waiting || !(text = text.trim())) return;
    talk = [...talk.filter(t => !t.wrong), {role:'you', text}];
    waiting = true;
    area.value = '';
    send.disabled = true;
    draw();
    if (!panel.contains(document.activeElement)) panel.focus({preventScroll:true}); // the button that was pressed is gone, Escape should still work
    const mine = talk;
    let answer;
    try {
      // What it wrote for you belongs to the conversation, so "make it shorter" works.
      answer = {role:'assistant', ...await window.jobx.api('ask', {job: about, messages: talk.slice(-12).map(t => ({role: t.role, text: t.text + (t.draft ? `\n\nDRAFT\n${t.draft.subject}\n${t.draft.german}` : '')}))})};
    } catch (error){ answer = {role:'assistant', wrong:true, text: error.message} }
    waiting = false;
    if (talk === mine){ talk = [...talk, answer]; if (answer.wrong) area.value ||= text; keep() } // unless a new chat was started meanwhile
    send.disabled = !area.value.trim();
    draw();
  }
  area.addEventListener('input', () => { send.disabled = waiting || !area.value.trim() });
  area.addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing){ event.preventDefault(); ask(area.value) } });
  form.addEventListener('submit', event => { event.preventDefault(); ask(area.value) });
  panel.addEventListener('keydown', event => { if (event.key === 'Escape'){ event.preventDefault(); event.stopPropagation(); open(false) } }); // the job window behind it stays
  draw();
  return {
    panel,
    /** Starts with this job already open. Another job begins a new chat. */
    about(job){ if (about !== job.id){ about = job.id; talk = []; keep() } open(true) },
    /** The panel was moved into or out of the job window. */
    moved(typing){ down(); if (typing) area.focus({preventScroll:true}) }
  };
}
