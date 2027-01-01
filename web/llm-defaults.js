// What the LLM tab starts with: providers, prompts and steps. Also used by tests/llm/compare.mjs.
// ready: the server can already talk to it.
export const KINDS_LLM = {
  anthropic: {name:'Anthropic (Claude)', url:'https://api.anthropic.com', secret:'ANTHROPIC_API_KEY'},
  openai: {name:'OpenAI', url:'https://api.openai.com/v1', secret:'OPENAI_API_KEY'},
  google: {name:'Google Gemini', url:'https://generativelanguage.googleapis.com', secret:'GEMINI_API_KEY'},
  openrouter: {name:'OpenRouter', ready: true, url:'https://openrouter.ai/api/v1', secret:'OPENROUTER_API_KEY', hint:'One key for models of many companies. Model names look like company/model.'},
  custom: {name:'Own server (OpenAI compatible)', url:'', secret:'CUSTOM_LLM_API_KEY', hint:'For LiteLLM, vLLM, Ollama and similar. It has to be reachable from the internet, not only from your computer.'}
};
const RULES_TEXT = 'Part of the private version.';
const READ_SYSTEM = 'Part of the private version.';
const READ_USER = 'Part of the private version.';
const READ_SCHEMA = '{}';
// Since 29 December 2026 the age of an ad counts. Saved prompts get these lines too, see SINCE_THEN.
const AGE_MATCH = 'Part of the private version.';
const AGE_SHORT = 'Part of the private version.';
const VERDICTS_MATCH = 'Part of the private version.';
const LABEL_WHY = 'Part of the private version.';
const ALL_SHORT = 'Part of the private version.';
const MATCH_SYSTEM = 'Part of the private version.';
const SHORT_SYSTEM = 'Part of the private version.';
const SHORT_USER = 'Part of the private version.';
const SHORT_SCHEMA = '{}';
const LOOKUP_SYSTEM = 'Part of the private version.';
const LOOKUP_USER = 'Part of the private version.';
const LOOKUP_SCHEMA = '{}';
const MATCH_USER = 'Part of the private version.';
const MATCH_SCHEMA = '{}';
const CV_SYSTEM = 'Part of the private version.';
const CV_SCHEMA = '{}';
const FILE_SYSTEM = 'Part of the private version.';
const FILE_SCHEMA = '{}';
const WATCH_SYSTEM = 'Part of the private version.';
const WATCH_USER = 'Part of the private version.';
const WATCH_SCHEMA = '{}';
const ASK_SYSTEM = 'Part of the private version.';
const ASK_USER = 'Part of the private version.';
const ASK_SCHEMA = '{}';
const MARKET_SYSTEM = 'Part of the private version.';
const MARKET_USER = 'Part of the private version.';
const MARKET_SCHEMA = '{}';
const TRANSLATE_SYSTEM = 'Part of the private version.';
const TRANSLATE_SCHEMA = '{}';
const TAILOR_SYSTEM = 'Part of the private version.';
const TAILOR_USER = 'Part of the private version.';
const T_ = {type: 'string'}, LIST_ = {type: 'array', items: T_}, OBJ_ = props => ({type: 'object', properties: props, required: Object.keys(props)}), ROWS_ = props => ({type: 'array', items: OBJ_(props)});
const TAILOR_SCHEMA = '{}';
const WRITE_SYSTEM = 'Part of the private version.';
const WRITE_USER = 'Part of the private version.';
const WRITE_SCHEMA = '{}';
const PREP_SYSTEM = 'Part of the private version.';
const PREP_USER = 'Part of the private version.';
const PREP_SCHEMA = '{}';
export const INDUSTRIES = ['Retail', 'Food & Bakery', 'Hospitality & Events', 'Health & Care', 'Staffing', 'Logistics & Transport', 'Cleaning & Facility', 'IT & Software', 'Telecom & Internet', 'Manufacturing', 'Construction & Trades', 'Finance & Insurance', 'Public Sector & Research', 'Education', 'Energy & Environment', 'Media & Marketing', 'Professional Services', 'Leisure & Sports', 'Security', 'Real Estate', 'Non-Profit'];
const COMPANY_SYSTEM = 'Part of the private version.';
const COMPANY_USER = 'Part of the private version.';
const COMPANY_SCHEMA = '{}';
const FINDER_SYSTEM = 'Part of the private version.';
const FINDER_USER = 'Part of the private version.';
const GROWTH_SYSTEM = 'Part of the private version.';
const GROWTH_USER = 'Part of the private version.';
const GROWTH_SCHEMA = '{}';
/** The models one can pick in the Application Kit, besides those of the LLM tab: id, name, dollars for a million tokens in and out (OpenRouter, 30 December 2026). Only for the estimate, the real cost comes with each answer. */
export const WRITERS = [['anthropic/claude-sonnet-5.6', 'Claude Sonnet 5.6', 2, 10], ['anthropic/claude-haiku-5.5', 'Claude Haiku 5.5', 0.1, 0.5], ['anthropic/claude-opus-5.6', 'Claude Opus 5.6', 4, 20], ['google/gemini-4-neon', 'Gemini 4 Neon', 3, 15], ['openai/gpt-6.3-astra', 'GPT-6.3 Astra', 8, 40], ['mistralai/mistral-5-flash', 'Mistral 5 Flash', 0.084, 0.24], ['deepseek/deepseek-v4.1-flash-1214', 'DeepSeek 4.1 Flash', 0.015, 0.06]];
// Reading is a lot of simple work, so a cheap model does it. Deciding is little work that has to be good.
const CHEAP = 'qwen/qwen4-35b-a3b', SPARE = 'deepseek/deepseek-v4.1-flash-1214';
export const stepOf = o => ({on: true, trigger: 'new', after: '', only: {field: '', op: '>=', value: ''}, connection: 'main', model: 'anthropic/claude-haiku-5.5', backup: '', backupModel: '', system: '', user: '', format: 'json', schema: '', max: 2000, temperature: '', effort: '', retries: 2, timeout: 60, parallel: 4, reuse: true, batch: false, versions: [], ...o});
// Everything the intelligence does. [key of its step, name, what it does, whether it already works]
export const ROLES = [
  ['Automatic', [['read','Reader','Reads each new ad: tasks, requirements, facts hidden in the text, and insights.', true], ['shortlist','Shortlister','Reviews the notes on the 60 best jobs and selects the ones worth comparing.', true],
    ['lookup','Fact Finder','Checks the ad for whatever the Shortlister still wants to know.', true], ['match','Advisor','Compares the shortlist side by side: where to apply first, why, and what to watch out for.', true],
    ['watch','Source Watcher','When a source breaks, compares the page with its last good version and explains the likely cause.', true], ['company','Company Profiler','Writes the profile of a new company from its website and its ads, once.', true], ['finder','Contact Finder','Runs one web search per contact or company: work profile, company page, missing website.', true], ['market','Market Insights','Writes the key takeaways on the Insights page, at most once an hour.', true], ['growth','Career Coach','Writes the Growth Plan on the Insights page, once a week.', true]]],
  ['On Demand', [['assistant','Assistant','Answers questions about the jobs on the board and drafts applications.', true], ['translate','Translator','Puts a card into English when its Translate button is pressed.', true], ['tailor','CV Tailor','Adapts a CV to one job in the Application Kit.', true], ['write','Application Writer','Writes cover letters, emails and messages in the Application Kit.', true], ['prep','Interview Coach','Prepares an interview in the Application Kit: likely questions, points for the answers, gaps and questions to ask.', true], ['cv','CV Parser','Fills the profile from a CV.', true], ['file','File Reader','Turns imported text and PDF ads into jobs.', true]]]
];
export const LLM_START = {
  connections: [{id:'main', kind:'openrouter', name:'OpenRouter', url: KINDS_LLM.openrouter.url, secret:'OPENROUTER_API_KEY', models: [{id:'anthropic/claude-haiku-5.5', in: 0.1, out: 0.5}, {id: CHEAP, in: 0.024, out: 0.144}, {id:'mistralai/mistral-5-flash', in: 0.084, out: 0.24}, {id:'deepseek/deepseek-v4.1-flash-1214', in: 0.02, out: 0.1}]}],
  blocks: [{id:'rules', name:'rules', text: RULES_TEXT}],
  steps: [
    stepOf({id:'read', name:'Read the Ad', key:'read', fixed:true, about:'Pulls tasks, requirements, German level, pay and hours out of each new ad.', model: CHEAP, effort:'none', max: 5000, backup:'main', backupModel: SPARE, system: READ_SYSTEM, user: READ_USER, schema: READ_SCHEMA}),
    stepOf({id:'shortlist', name:'Shortlister', key:'shortlist', fixed:true, about:'Picks the jobs worth comparing from the notes about the best ones of the last 30 days.', after:'read', effort:'low', max: 8000, timeout: 90, backup:'main', backupModel: SPARE, system: SHORT_SYSTEM, user: SHORT_USER, schema: SHORT_SCHEMA}),
    stepOf({id:'lookup', name:'Fact Finder', key:'lookup', fixed:true, about:'Looks up in the ad what the Shortlister wants to know.', after:'shortlist', model: CHEAP, effort:'none', max: 1500, backup:'main', backupModel: SPARE, system: LOOKUP_SYSTEM, user: LOOKUP_USER, schema: LOOKUP_SCHEMA}),
    stepOf({id:'match', name:'Advisor', key:'match', fixed:true, about:'Compares the picked jobs with each other and with your profile.', after:'lookup', effort:'medium', timeout: 120, backup:'main', backupModel:'deepseek/deepseek-v4.1-flash-1214', system: MATCH_SYSTEM, user: MATCH_USER, schema: MATCH_SCHEMA, max: 16000}),
    stepOf({id:'watch', name:'Source Watcher', key:'watch', fixed:true, about:'Explains why a source stopped working. Code notices it, the model only explains.', system: WATCH_SYSTEM, user: WATCH_USER, schema: WATCH_SCHEMA, effort:'low', max: 3000, backup:'main', backupModel:'deepseek/deepseek-v4.1-flash-1214'}),
    stepOf({id:'company', name:'Company Profiler', key:'company', fixed:true, about:'Writes the profile of a new company, once. At most one dollar a month.', model: CHEAP, effort:'none', max: 1200, backup:'main', backupModel: SPARE, system: COMPANY_SYSTEM, user: COMPANY_USER, schema: COMPANY_SCHEMA}),
    stepOf({id:'finder', name:'Contact Finder', key:'finder', fixed:true, about:'Looks up each contact and company once. At most one dollar a month, together with the Company Profiler.', model: CHEAP, effort:'none', format:'text', max: 1500, system: FINDER_SYSTEM, user: FINDER_USER}),
    stepOf({id:'market', name:'Market Insights', key:'market', fixed:true, about:'Writes the key takeaways on the Insights page, at most once an hour.', trigger:'manual', system: MARKET_SYSTEM, user: MARKET_USER, schema: MARKET_SCHEMA, effort:'low', max: 2000, backup:'main', backupModel:'deepseek/deepseek-v4.1-flash-1214'}),
    stepOf({id:'growth', name:'Career Coach', key:'growth', fixed:true, about:'Writes the Growth Plan on the Insights page, once a week.', trigger:'manual', system: GROWTH_SYSTEM, user: GROWTH_USER, schema: GROWTH_SCHEMA, effort:'low', max: 3000, backup:'main', backupModel:'deepseek/deepseek-v4.1-flash-1214'}),
    stepOf({id:'assistant', name:'Assistant', key:'assistant', fixed:true, about:'Answers questions about your jobs and drafts applications. It never changes or sends anything itself.', trigger:'manual', system: ASK_SYSTEM, user: ASK_USER, schema: ASK_SCHEMA, effort:'low', max: 5000, timeout: 60, retries: 1, reuse: false, backup:'main', backupModel:'deepseek/deepseek-v4.1-flash-1214'}),
    stepOf({id:'translate', name:'Translator', key:'translate', fixed:true, about:'Puts a card into English, only when its button is pressed.', trigger:'manual', model: CHEAP, effort:'none', max: 8000, timeout: 60, retries: 1, backup:'main', backupModel: SPARE, system: TRANSLATE_SYSTEM, user: '{{texts}}', schema: TRANSLATE_SCHEMA}),
    stepOf({id:'tailor', name:'CV Tailor', key:'tailor', fixed:true, about:'Adapts a CV to one job, only when its button is pressed.', trigger:'manual', system: TAILOR_SYSTEM, user: TAILOR_USER, schema: TAILOR_SCHEMA, effort:'low', max: 9000, timeout: 90, retries: 1, backup:'main', backupModel:'deepseek/deepseek-v4.1-flash-1214'}),
    stepOf({id:'write', name:'Application Writer', key:'write', fixed:true, about:'Writes cover letters, emails and messages, only when its button is pressed.', trigger:'manual', model:'anthropic/claude-sonnet-5.6', system: WRITE_SYSTEM, user: WRITE_USER, schema: WRITE_SCHEMA, effort:'medium', max: 8000, timeout: 90, retries: 1, backup:'main', backupModel:'anthropic/claude-haiku-5.5'}),
    stepOf({id:'prep', name:'Interview Coach', key:'prep', fixed:true, about:'Prepares one interview, only when its button is pressed.', trigger:'manual', model:'anthropic/claude-sonnet-5.6', system: PREP_SYSTEM, user: PREP_USER, schema: PREP_SCHEMA, effort:'low', max: 7000, timeout: 90, retries: 1, backup:'main', backupModel:'anthropic/claude-haiku-5.5'}),
    stepOf({id:'cv', name:'Parse CV', key:'cv', fixed:true, about:'Fills your profile from a CV, only when you press the button.', trigger:'manual', system: CV_SYSTEM, user: 'CV:\n{{file.text}}', schema: CV_SCHEMA, effort:'none', max: 10000, timeout: 90}),
    stepOf({id:'file', name:'Read Added Files', key:'file', fixed:true, about:'Turns added text, PDF files and screenshots of ads into jobs.', trigger:'manual', system: FILE_SYSTEM, user: 'File:\n{{file.text}}', schema: FILE_SCHEMA, effort:'none', max: 16000, timeout: 90})
  ],
  limits: {calls: 200, errors: 5}
};

// ---- What the prompts can use ----
export const JOB_FIELDS = ['title','company','place','km','text','type','pay','hours','posted','url'];
const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export const LEVELS = ['Ignore','Low','Medium','High'];
const clock = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const empty = x => x === '' || x === false || x == null || (typeof x === 'object' && !Object.keys(x).length);
const clean = v => Array.isArray(v) ? v.map(clean).filter(x => !empty(x)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => !['id','file'].includes(k)).map(([k, x]) => [k, clean(x)]).filter(([, x]) => !empty(x))) : v;

// The Matching tab has one set of rules for service jobs and one for tech jobs. Weights: 0 (Ignore) to 3 (High).
export const JOB_KINDS = [['service','Service Jobs'],['tech','Tech Jobs']];
export const WEIGHTS = {
  service: [['near','Close to home',''],['hours','Fits the availability',''],['language','English or little German',''],['easy','Low entry barrier','Few requirements, open to beginners'],['pay','Good pay','']],
  tech: [['skills','Skill match',''],['level','Experience level','Not too junior and not too senior'],['language','English or little German',''],['hours','Fits the availability',''],['pay','Good pay',''],['near','Close to home','']]
};
const RULES = {german: 'A1', km: '10', pay: '', notraining: true, nolicence: true, nonight: false, noweekend: false, learn: true, avoid: [], wishes: ''};
const MATCH = {
  service: {...RULES, weights: {near: 3, hours: 3, language: 3, easy: 3, pay: 2}},
  tech: {...RULES, km: '50', notraining: false, weights: {skills: 3, level: 2, language: 2, hours: 2, pay: 2, near: 1}}
};
/** The settings with everything in place. Until December 2026 there was only one set, for all jobs: it becomes the one for service jobs. */
export function matchOf(saved = {}){
  const {budget = '1', warn, hard, daily, service, tech, weights = {}, ...old} = saved || {}, {km, notraining, ...both} = old;
  const set = (kind, from, own = {}) => ({...structuredClone(MATCH[kind]), ...from, weights: Object.fromEntries(WEIGHTS[kind].map(([key]) => [key, own[key] ?? MATCH[kind].weights[key]]))});
  const limits = {budget, ...(warn != null && {warn}), ...(hard != null && {hard}), ...(daily != null && {daily})}; // dollars a week, daily: a day
  return service || tech ? {...limits, service: set('service', service, service?.weights), tech: set('tech', tech, tech?.weights)} : {...limits, service: set('service', old, weights), tech: set('tech', both)};
}

/** The profile and the matching settings as text, without empty fields. */
export function aboutMe(profile, match, cvs = []){
  const {free = {}, uni = {}, busy = {}, knowledge, ...rest} = profile || {}, {service, tech} = matchOf(match), levels = Object.entries(knowledge?.levels || {});
  const me = {...rest, ...(knowledge && {knowledge: {...Object.fromEntries(['basics', 'solid', 'strong'].map((name, i) => [name, levels.filter(([, l]) => l === i + 1).map(([id]) => id).join(', ')])), courses: knowledge.courses}})};
  const list = days => Object.entries(days).map(([d, r]) => `${DAYS[d]}: ${r.map(([a, b]) => `${clock(a)}–${clock(b)}`).join(', ')}`), marked = [free, uni, busy].some(days => Object.keys(days).length);
  const times = {available: list(free), in_class: list(uni), busy: list(busy), ...(marked && {all_other_times: 'can work, but does not prefer it'})};
  const rules = ({weights, wishes, ...never}) => ({never_suggest: never, weights: Object.fromEntries(Object.entries(weights).map(([k, n]) => [k, LEVELS[n]])), wishes});
  return {profile: JSON.stringify(clean({...me, times, cvs: cvs.map(c => ({name: c.name, use: c.use}))}), null, 1),
    matching: JSON.stringify(clean({for_service_jobs: rules(service), for_tech_jobs: rules(tech)}), null, 1)};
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

/** "Parse CV" and "Read Added Files" were saved without instructions before they worked. Those get ours, your own stay. The Reader has a new task since 28 December 2026: its old prompt is kept as a version. */
const OLD_READER = []; // sentences of our earlier prompts
/** Sentences of our earlier prompts and what they say since 29 December 2026. A saved prompt gets the new ones, his own words stay. */
const SINCE_THEN = {};
/** Since 31 December 2026 every text on the board is professional and neutral. The sentences about the style in saved prompts are replaced, everything else in them stays. */
const STYLE = {};
function styled(step){
  const system = (STYLE[step.key] || []).reduce((text, [before, now]) => text.replace(before, () => now), step.system || '');
  return system === (step.system || '') ? step : {...step, system, versions: [{at: '2026-12-31T01:00:00Z', system: step.system, user: step.user, note: 'before the professional style'}, ...(step.versions || [])].slice(0, 20)};
}
/** Since January 2027 the Interview Coach also suggests a project. A saved prompt from before is kept as a version. */
const coached = step => { const now = LLM_START.steps.find(s => s.key === 'prep'); return step.key !== 'prep' || !step.schema || step.schema.includes('"project"') ? step : {...step, system: now.system, user: now.user, schema: now.schema, versions: [{at: '2026-12-31T19:00:00Z', system: step.system, user: step.user, note: 'before the three steps'}, ...(step.versions || [])].slice(0, 20)} };
export const upgraded = step => coached(styled(earlier(step)));
/** Saved settings may be from before a role existed. Those get our start for it. */
export const withAllSteps = steps => [...steps.map(upgraded), ...LLM_START.steps.filter(s => !steps.some(x => x.key === s.key)).map(s => structuredClone(s))];
function earlier(step){
  // Until 30 December 2026 the takeaways talked like a friend and told him to add skills he may not have.
  if (step.key === 'market' && step.system.includes('Write like a friend who knows numbers')) return {...step, system: MARKET_SYSTEM, versions: [{at: '2026-12-30T05:00:00Z', system: step.system, user: step.user, note: 'before the report style'}, ...(step.versions || [])].slice(0, 20)};
  if (step.key === 'read' && (!step.schema?.includes('"insights"') || OLD_READER.some(t => step.system.includes(t)))){
    const {system, user, schema, max} = LLM_START.steps.find(s => s.key === 'read');
    return {...step, system, user, schema, max, versions: [{at: '2026-12-28T03:00:00Z', system: step.system, user: step.user, note: 'before the new Reader'}, ...(step.versions || [])].slice(0, 20)};
  }
  if (step.key === 'match' && (!step.schema?.includes('"also_look"') || OLD_READER.some(t => step.system.includes(t)) || step.system.includes('At most three, and none if nothing deserves it.'))){ // until 28 December 2026 it was meant to score one job at a time, and never ran
    const {name, about, system, user, schema, max, effort, timeout, backup, backupModel} = LLM_START.steps.find(s => s.key === 'match');
    return {...step, name, about, system, user, schema, max, effort, timeout, backup: step.backup || backup, backupModel: step.backupModel || backupModel, versions: [{at: '2026-12-28T05:00:00Z', system: step.system, user: step.user, note: 'before the new Advisor'}, ...(step.versions || [])].slice(0, 20)};
  }
  if (SINCE_THEN[step.key]){
    const {schema, max, timeout} = LLM_START.steps.find(s => s.key === step.key), {age, added, changed} = SINCE_THEN[step.key];
    if (step.system.includes(added.trim())) return step;
    let system = changed.reduce((text, [before, now]) => text.replace(before, () => now), step.system.replace(/^- label_why:.*\n?/m, '')); // an earlier version of this line goes
    const before = (place, line) => { if (!system.includes(line.trim())) system = system.includes(place) ? system.replace(place, () => line + place) : `${system}\n\n${line.trim()}` };
    before('- preferred_board:', age);
    before(step.key === 'match' ? system.includes('- why and careful: professional') ? '- why and careful: professional' : '- Write why and careful the way you would text a friend' : '- Use the numbers of the jobs.', added);
    return {...step, system, schema, max: Math.max(step.max || 0, max), timeout: Math.max(step.timeout || 0, timeout), versions: [{at: '2026-12-29T18:30:00Z', system: step.system, user: step.user, note: 'before up to 15 Top Matches'}, ...(step.versions || [])].slice(0, 20)};
  }
  if (!['cv', 'file'].includes(step.key) || step.schema) return step;
  const {system, user, schema, effort, max, timeout} = LLM_START.steps.find(s => s.key === step.key);
  return {...step, system, user, schema, effort, max, timeout};
}
