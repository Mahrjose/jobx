// "Add Job" on the board: a job from anywhere, by its link, its text or a screenshot. The backend reads it (server/clip.js), then it goes through the pipeline like every other job and stays in Saved.
const TRIES = 16, PAUSE = 30000;

/** api, one: from sync.js. onJob(job, state): the job is there. say(text, bad): a message. */
export function addJob({make, dialog, api, one, onJob, say}){
  let way = 'link', given = null; // given: what was read from a screenshot, to be checked before it is added
  const follow = async (id, state) => {
    for (let n = 0; n < TRIES; n++){
      await new Promise(done => setTimeout(done, PAUSE));
      const job = await one(id).catch(() => null);
      if (job) return onJob(job, state, false);
    }
  };
  /** Small enough to send, large enough to read. Long screenshots of a phone keep their width. */
  async function picture(file){
    const image = await createImageBitmap(file).catch(() => { throw new Error('This file is not an image.') }), part = Math.min(1, 1400 / image.width, 6000 / image.height), canvas = Object.assign(document.createElement('canvas'), {width: Math.round(image.width * part), height: Math.round(image.height * part)}), pen = canvas.getContext('2d');
    pen.fillStyle = '#fff'; pen.fillRect(0, 0, canvas.width, canvas.height); pen.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', .85);
  }
  async function read(files){
    const list = [...files].filter(f => f.type.startsWith('image/')).slice(0, 4), says = dialog.querySelector('[role=alert]'), box = dialog.querySelector('.shot');
    if (!list.length){ says.textContent = 'Select an image.'; return }
    says.textContent = ''; box.classList.add('busy'); box.firstChild.textContent = list.length > 1 ? `Reading ${list.length} screenshots…` : 'Reading the screenshot…';
    try { given = await api('screenshot', {images: await Promise.all(list.map(picture))}); if (way !== 'shot' || !dialog.open) return; way = 'text'; draw(); dialog.querySelector('textarea').focus() }
    catch (error){ if (way === 'shot' && dialog.open){ draw(); dialog.querySelector('[role=alert]').textContent = error.message } }
  }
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
    const tab = (key, name) => { const b = make('button', {type: 'button', textContent: name, onclick(){ way = key; given = null; draw(); dialog.querySelector('input,textarea').focus() }}); b.setAttribute('aria-pressed', way === key); return b };
    const field = (label, control) => make('label', {}, label, control);
    const shot = () => { const input = make('input', {type: 'file', accept: 'image/*', multiple: true}), box = make('label', {className: 'shot'}, make('b', {textContent: 'Choose, paste or drop screenshots'}), make('span', {textContent: 'Up to four pictures of one ad'}), input); input.addEventListener('change', () => read(input.files)); box.addEventListener('dragover', e => e.preventDefault()); box.addEventListener('drop', e => { e.preventDefault(); read(e.dataTransfer.files) }); return box };
    const fields = way === 'shot' ? [shot(), make('p', {className: 'hint', textContent: 'The text is read by a model through OpenRouter, usually for less than one cent. It can be checked before the job is added.'})] : way === 'link'
      ? [field('Link to the job ad', make('input', {type: 'url', name: 'url', required: true, placeholder: 'https://', autocomplete: 'off'})), make('p', {className: 'hint', textContent: 'For LinkedIn, Indeed and XING, the ad is looked up by its number. Pages that need a login can be added as text.'})]
      : [field('Job title', make('input', {name: 'title', required: true, maxLength: 200, autocomplete: 'off', value: given?.title || ''})), field('Company (optional)', make('input', {name: 'company', maxLength: 120, autocomplete: 'off', value: given?.company || ''})), field('Text of the ad', make('textarea', {name: 'text', required: true, minLength: 40, rows: 9, value: given?.text || ''}))];
    const ways = make('div', {className: 'ways'}, tab('link', 'Link'), tab('text', 'Text'), tab('shot', 'Screenshot'));
    ways.setAttribute('role', 'group'); ways.setAttribute('aria-label', 'Add by');
    const error = make('p', {className: 'error'}); error.setAttribute('role', 'alert');
    dialog.replaceChildren(make('form', {onsubmit: send}, make('h2', {textContent: 'Add Job'}), ways, ...fields, error,
      make('div', {className: 'do'}, make('button', {type: 'button', textContent: 'Cancel', onclick: () => dialog.close()}), way !== 'shot' && make('button', {type: 'submit', className: 'main', textContent: 'Add Job'}))));
  }
  dialog.addEventListener('paste', event => { const files = [...event.clipboardData?.files || []]; if (way === 'shot' && files.length){ event.preventDefault(); read(files) } });
  dialog.addEventListener('close', () => { given = null });
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close() });
  return () => { draw(); dialog.showModal(); dialog.querySelector('input').focus() };
}
