// What the LLM tab starts with: providers, prompts and steps. Also used by tests/llm/compare.mjs.
export const KINDS_LLM = {
  anthropic: {name:'Anthropic (Claude)', url:'https://api.anthropic.com', secret:'ANTHROPIC_API_KEY'},
  openai: {name:'OpenAI', url:'https://api.openai.com/v1', secret:'OPENAI_API_KEY'},
  google: {name:'Google Gemini', url:'https://generativelanguage.googleapis.com', secret:'GEMINI_API_KEY'},
  openrouter: {name:'OpenRouter', url:'https://openrouter.ai/api/v1', secret:'OPENROUTER_API_KEY', hint:'One key for models of many companies. Model names look like company/model.'},
  custom: {name:'Own server (OpenAI compatible)', url:'', secret:'CUSTOM_LLM_API_KEY', hint:'For LiteLLM, vLLM, Ollama and similar. It has to be reachable from the internet, not only from your computer.'}
};
const RULES_TEXT = 'Part of the private version.';
const READ_SYSTEM = 'Part of the private version.';
const READ_USER = 'Part of the private version.';
const READ_SCHEMA = '{}';
const MATCH_SYSTEM = 'Part of the private version.';
const MATCH_USER = 'Part of the private version.';
const MATCH_SCHEMA = '{}';
const CV_SYSTEM = 'Part of the private version.';
const CV_SCHEMA = '{}';
const FILE_SYSTEM = 'Part of the private version.';
const FILE_SCHEMA = '{}';
export const stepOf = o => ({on: true, trigger: 'new', after: '', only: {field: '', op: '>=', value: ''}, connection: 'main', model: 'anthropic/claude-haiku-5.5', backup: '', backupModel: '', system: '', user: '', format: 'json', schema: '', max: 2000, temperature: '', effort: '', retries: 2, timeout: 60, parallel: 4, reuse: true, batch: false, versions: [], ...o});
export const LLM_START = {
  connections: [{id:'main', kind:'openrouter', name:'OpenRouter', url: KINDS_LLM.openrouter.url, secret:'OPENROUTER_API_KEY', models: [{id:'anthropic/claude-haiku-5.5', in: 0.1, out: 0.5}, {id:'mistralai/mistral-5-flash', in: 0.084, out: 0.24}, {id:'deepseek/deepseek-v4.1-flash-1214', in: 0.02, out: 0.1}]}],
  blocks: [{id:'rules', name:'rules', text: RULES_TEXT}],
  steps: [
    stepOf({id:'read', name:'Read the Ad', key:'read', fixed:true, about:'Pulls tasks, requirements, German level, pay and hours out of each new ad.', effort:'none', max: 4000, backup:'main', backupModel:'deepseek/deepseek-v4.1-flash-1214', system: READ_SYSTEM, user: READ_USER, schema: READ_SCHEMA}),
    stepOf({id:'match', name:'Match With Me', key:'match', fixed:true, about:'Compares the ad with your profile and gives a score with reasons.', after:'read', trigger:'both', system: MATCH_SYSTEM, user: MATCH_USER, schema: MATCH_SCHEMA, max: 4000}),
    stepOf({id:'cv', name:'Parse CV', key:'cv', fixed:true, about:'Fills your profile from a CV, only when you press the button.', trigger:'manual', system: CV_SYSTEM, user: 'CV:\n{{file.text}}', schema: CV_SCHEMA, effort:'none', max: 10000, timeout: 90}),
    stepOf({id:'file', name:'Read Added Files', key:'file', fixed:true, about:'Turns text and PDF ads you added into jobs.', trigger:'manual', system: FILE_SYSTEM, user: 'File:\n{{file.text}}', schema: FILE_SCHEMA, effort:'none', max: 16000, timeout: 90})
  ],
  limits: {calls: 200, errors: 5}
};

// ---- What the prompts can use ----
export const JOB_FIELDS = ['title','company','place','km','text','type','pay','hours','posted','url'];
const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'], LEVELS = ['Ignore','Low','Medium','High'];
const clock = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const empty = x => x === '' || x === false || x == null || (typeof x === 'object' && !Object.keys(x).length);
const clean = v => Array.isArray(v) ? v.map(clean).filter(x => !empty(x)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => !['id','file'].includes(k)).map(([k, x]) => [k, clean(x)]).filter(([, x]) => !empty(x))) : v;

/** The profile and the matching settings as text, without empty fields. */
export function aboutMe(profile, match, cvs = []){
  const {free = {}, ...me} = profile || {}, {weights = {}, budget, wishes, ...rules} = match || {};
  const times = Object.entries(free).map(([d, r]) => `${DAYS[d]}: ${r.map(([a, b]) => `${clock(a)}–${clock(b)}`).join(', ')}`);
  return {profile: JSON.stringify(clean({...me, free_times: times, cvs: cvs.map(c => ({name: c.name, use: c.use}))}), null, 1),
    matching: JSON.stringify(clean({never_suggest: rules, weights: Object.fromEntries(Object.entries(weights).map(([k, n]) => [k, LEVELS[n]])), wishes}), null, 1)};
}
/** Is there anything to compare a job with? The hours and ticks alone are not enough. */
export function knowsMe(profile){ const {hours, licence, remote, rides, ...rest} = clean(profile || {}); return Object.keys(rest).length > 0 }

export function jobValue(job, field){
  const tag = icon => job.tags?.find(t => t.icon === icon)?.text;
  if (field === 'text') return job.text || (job.sections || []).flatMap(s => s.items.map(i => i[1])).join('\n');
  if (field === 'type') return tag('type') || '';
  if (field === 'pay' || field === 'hours') return tag(field) || 'not stated';
  return String(job[field] ?? 'not stated');
}

/** "Parse CV" and "Read Added Files" were saved without instructions before they worked. Those get ours, your own stay. */
export function upgraded(step){
  if (!['cv', 'file'].includes(step.key) || step.schema) return step;
  const {system, user, schema, effort, max, timeout} = LLM_START.steps.find(s => s.key === step.key);
  return {...step, system, user, schema, effort, max, timeout};
}
