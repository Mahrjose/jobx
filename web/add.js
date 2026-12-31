// "Add Job" on the board: a job from anywhere, by its link or its text. The backend reads it (server/clip.js), then it goes through the pipeline like every other job and stays in Saved.
const TRIES = 16, PAUSE = 30000;

/** api, one: from sync.js. onJob(job, state): the job is there. say(text, bad): a message. */
export function addJob({make, dialog, api, one, onJob, say}){
  let way = 'link';
  const follow = async (id, state) => {
    for (let n = 0; n < TRIES; n++){
      await new Promise(done => setTimeout(done, PAUSE));
      const job = await one(id).catch(() => null);
      if (job) return onJob(job, state, false);
    }
  };
  async function send(event){
    event.preventDefault();
    const form = event.target, button = form.querySelector('[type=submit]'), error = form.querySelector('[role=alert]'), value = name => form.elements[name]?.value.trim() || '';
    error.textContent = '';
    button.disabled = true; button.textContent = 'Adding…';
    try {
      const {id, known, state} = await api('clip', way === 'link' ? {url: value('url')} : {text: value('text'), title: value('title'), company: value('company')});
      dialog.close();
      const job = known && await one(id).catch(() => null);
      if (job) return onJob(job, state, true);
      say('Added to Saved. The details follow within a few minutes');
      follow(id, state);
    } catch (e){ error.textContent = e.message; button.disabled = false; button.textContent = 'Add Job' }
  }
  function draw(){
    const tab = (key, name) => { const b = make('button', {type: 'button', textContent: name, onclick(){ way = key; draw(); dialog.querySelector('input,textarea').focus() }}); b.setAttribute('aria-pressed', way === key); return b };
    const field = (label, control) => make('label', {}, label, control);
    const fields = way === 'link'
      ? [field('Link to the job ad', make('input', {type: 'url', name: 'url', required: true, placeholder: 'https://', autocomplete: 'off'})), make('p', {className: 'hint', textContent: 'For LinkedIn, Indeed and XING, the ad is looked up by its number. Pages that need a login can be added as text.'})]
      : [field('Job title', make('input', {name: 'title', required: true, maxLength: 200, autocomplete: 'off'})), field('Company (optional)', make('input', {name: 'company', maxLength: 120, autocomplete: 'off'})), field('Text of the ad', make('textarea', {name: 'text', required: true, minLength: 40, rows: 9}))];
    const ways = make('div', {className: 'ways'}, tab('link', 'Link'), tab('text', 'Text'));
    ways.setAttribute('role', 'group'); ways.setAttribute('aria-label', 'Add by');
    const error = make('p', {className: 'error'}); error.setAttribute('role', 'alert');
    dialog.replaceChildren(make('form', {onsubmit: send}, make('h2', {textContent: 'Add Job'}), ways, ...fields, error,
      make('div', {className: 'do'}, make('button', {type: 'button', textContent: 'Cancel', onclick: () => dialog.close()}), make('button', {type: 'submit', className: 'main', textContent: 'Add Job'}))));
  }
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close() });
  return () => { draw(); dialog.showModal(); dialog.querySelector('input').focus() };
}
