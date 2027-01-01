// The mock interview: a question is read aloud, the answer is spoken, and simple numbers say how it went. No model is used.
// The recording stays in this page and is gone when it closes. Turning speech into text is done by the browser, and not every browser can.
const FILL = {en: /\b(?:u+h*m+|u+h+|e+r+m*|like|actually|basically|you know|kind of|sort of|i mean)\b/gi, de: /(?<!\p{L})(?:ä+h*m*|e+h*m+|öh*|halt|sozusagen|quasi|irgendwie|eigentlich|ja also)(?!\p{L})/giu};
const EMPTY = new Set('about after again also because been before being between both could does doing down during each from further have having here into itself just more most once only other over same should some such than that their them then there these they this those through under until very what when where which while will with would your yours oder aber auch dass eine einen einer eines haben hier kann mehr nach nicht noch nur sehr sich sind über unter wenn werden wird wurde zwischen name good answer point example says say tell'.split(' '));
const words = t => String(t || '').toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').match(/[\p{L}\d+#]{2,}/gu) || [];
const stem = w => w.slice(0, Math.max(4, Math.ceil(w.length * .7)));
/** How an answer went. text: what was said, seconds: how long, points: what a good answer has, kind: technical or personal. Returns {facts: [[name, value, 'ok' | 'warn' | '']], points: [[text, said?]], tips: [sentences]}. */
export function feedback({text, seconds, points = [], lang = 'en', kind = 'personal', typed = false}){
  const said = words(text);
  if (typed) seconds = said.length / 130 * 60; // how long it would take to say it
  const stems = new Set(said.map(stem)), fillers = (String(text || '').match(FILL[lang] || FILL.en) || []).length, speed = !typed && said.length && seconds > 5 ? Math.round(said.length / seconds * 60) : null, [short, long] = kind === 'technical' ? [15, 120] : [30, 120], tips = [], facts = [[typed ? 'Length when spoken' : 'Length', seconds < 60 ? `${Math.round(seconds)} s` : `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')} min`, seconds < short || seconds > long ? 'warn' : 'ok']];
  if (seconds < short) tips.push(kind === 'technical' ? 'Very short. One sentence what it is, one why it matters, one from own work.' : 'Very short. One concrete situation makes the answer stronger.');
  if (seconds > long) tips.push('Longer than two minutes. Say the result first, then stop and let them ask.');
  if (said.length){
    if (speed){ facts.push(['Speed', `${speed} words/min`, speed > 175 || speed < 80 ? 'warn' : 'ok']); if (speed > 175) tips.push('Fast. A short pause after each sentence helps, also against nerves.'); if (speed < 80) tips.push('Many pauses. Three key words on paper keep the answer moving.') }
    const many = fillers >= 3 && fillers / said.length > .03;
    facts.push(['Filler words', String(fillers), many ? 'warn' : 'ok']);
    if (many) tips.push('Many filler words. Breathing out before the next sentence replaces most of them.');
    if (kind !== 'technical' && said.length > 25 && !/\d|\b(?:for example|for instance|once|when i|last (?:year|month)|zum beispiel|einmal|als ich)\b/i.test(text)) tips.push('No example was heard. A project, a place or a number makes it believable.');
  }
  const covered = points.map(p => { const need = [...new Set(words(p).filter(w => w.length > 3 && !EMPTY.has(w)).map(stem))]; return [p, !said.length ? null : need.length > 0 && need.filter(w => stems.has(w)).length / need.length >= .34] });
  return {facts, points: covered, tips};
}

const Recognition = () => globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
/** What this browser can do. */
export const abilities = () => ({speak: 'speechSynthesis' in globalThis, listen: !!Recognition(), record: !!(navigator.mediaDevices?.getUserMedia && globalThis.MediaRecorder)});
export function speak(text, lang, done = () => {}){
  if (!('speechSynthesis' in globalThis)) return done();
  speechSynthesis.cancel();
  const say = new SpeechSynthesisUtterance(text), code = lang === 'de' ? 'de-DE' : 'en-GB', voices = speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-').startsWith(code.slice(0, 2)));
  say.lang = code; say.rate = .95; if (voices.length) say.voice = voices.find(v => v.localService) || voices[0];
  say.onend = say.onerror = () => done();
  speechSynthesis.speak(say);
}
export const quiet = () => globalThis.speechSynthesis?.cancel();
/** Starts to record and to listen. heard(text) is called while somebody speaks. Returns {stop(): {audio, text, seconds}}. audio: an address for the player, or null. Throws if the microphone is not allowed. */
export async function listen(lang, heard = () => {}){
  const can = abilities(), started = Date.now(), parts = [];
  let recorder = null, stream = null, ear = null, text = '', open = true;
  if (can.record){
    stream = await navigator.mediaDevices.getUserMedia({audio: true});
    recorder = new MediaRecorder(stream); recorder.ondataavailable = e => { if (e.data.size) parts.push(e.data) }; recorder.start();
  }
  if (can.listen){
    ear = new (Recognition())(); ear.lang = lang === 'de' ? 'de-DE' : 'en-US'; ear.continuous = true; ear.interimResults = true;
    let before = '';
    ear.onresult = e => { text = [before, ...[...e.results].map(r => r[0].transcript.trim())].filter(Boolean).join(' '); heard(text) };
    ear.onend = () => { before = text; if (open) try { ear.start() } catch { /* it is running already */ } }; // some browsers stop after every pause
    ear.onerror = e => { if (['not-allowed', 'service-not-allowed', 'network', 'audio-capture'].includes(e.error)) open = false };
    try { ear.start() } catch { ear = null }
  }
  return {async stop(){
    open = false;
    const seconds = (Date.now() - started) / 1000;
    try { ear?.stop() } catch { /* not running */ }
    if (recorder && recorder.state !== 'inactive') await new Promise(done => { recorder.onstop = done; recorder.stop() });
    for (const t of stream?.getTracks() || []) t.stop();
    if (ear) await new Promise(done => setTimeout(done, 400)); // the last words arrive a moment later
    return {audio: parts.length ? URL.createObjectURL(new Blob(parts, {type: recorder.mimeType})) : null, text, seconds};
  }};
}
