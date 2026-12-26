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
export const stepOf = o => ({on: true, trigger: 'new', after: '', only: {field: '', op: '>=', value: ''}, connection: 'main', model: 'anthropic/claude-haiku-5.5', backup: '', backupModel: '', system: '', user: '', format: 'json', schema: '', max: 2000, temperature: '', effort: '', retries: 2, timeout: 60, parallel: 4, reuse: true, batch: false, versions: [], ...o});
export const LLM_START = {
  connections: [{id:'main', kind:'openrouter', name:'OpenRouter', url: KINDS_LLM.openrouter.url, secret:'OPENROUTER_API_KEY', models: [{id:'anthropic/claude-haiku-5.5', in: 0.1, out: 0.5}, {id:'mistralai/mistral-5-flash', in: 0.084, out: 0.24}, {id:'deepseek/deepseek-v4.1-flash-1214', in: 0.02, out: 0.1}]}],
  blocks: [{id:'rules', name:'rules', text: RULES_TEXT}],
  steps: [
    stepOf({id:'read', name:'Read the Ad', key:'read', fixed:true, about:'Pulls tasks, requirements, German level, pay and hours out of each new ad.', model:'mistralai/mistral-5-flash', backup:'main', backupModel:'anthropic/claude-haiku-5.5', system: READ_SYSTEM, user: READ_USER, schema: READ_SCHEMA}),
    stepOf({id:'match', name:'Match With Me', key:'match', fixed:true, about:'Compares the ad with your profile and gives a score with reasons.', after:'read', trigger:'both', system: MATCH_SYSTEM, user: MATCH_USER, schema: MATCH_SCHEMA, max: 1000}),
    stepOf({id:'cv', name:'Parse CV', key:'cv', fixed:true, about:'Fills your profile from a CV, only when you press the button.', trigger:'manual', batch: false, system: 'Part of the private version.', user: `{{file.text}}`, format:'json', schema:'', max: 6000}),
    stepOf({id:'file', name:'Read Added Files', key:'file', fixed:true, about:'Turns text and PDF ads you added into jobs.', trigger:'manual', system: 'Part of the private version.', user: `{{file.text}}`, schema:'', max: 8000})
  ],
  limits: {calls: 200, errors: 5}
};
