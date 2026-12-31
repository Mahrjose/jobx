// Ranking, reading and comparing right now instead of at the next fixed time: the button next to "Top Matches" and the card on the LLM tab. The work is done by the two pipelines, this only starts it and says how far it is.
const PAUSE = 4000, LONGEST = 45 * 6e4;
const STEPS = {rank: 'Ranking all jobs', read: 'Reading new ads', compare: 'Comparing the best jobs', finish: 'Updating the board'};

/** What happens right now, in words. */
export const stepText = s => s.scanning ? 'Waiting for the current scan to finish' : STEPS[s.step] + (s.step === 'read' && s.read ? ` (${s.read})` : '');
/** What the last click did. cost(usd) writes an amount. */
export function resultText(s, cost){
  if (!s.asked_at || s.step) return '';
  if (s.late) return 'The last update did not finish in time.';
  const did = [s.what !== 'compare' && 'Jobs ranked', s.read && `${s.read} new ${s.read === 1 ? 'ad' : 'ads'} read`, s.compared && 'best jobs compared', !s.compared && ['all', 'compare'].includes(s.what) && 'best jobs not compared', s.cost > 0 && cost && cost(s.cost)].filter(Boolean).join(' · ');
  return did.replace(/^./, c => c.toUpperCase()) + (s.note ? `. ${s.note.replace(/^./, c => c.toUpperCase())}` : '');
}
/** tools: {api, onStep(state), onDone(state), onError(message)}. Returns {start(what), watch()}. watch picks up a click that is still running, for example after the page was loaded again. */
export function intelligence({api, onStep, onDone, onError}){
  let timer = null;
  const ended = () => { clearTimeout(timer); timer = null };
  function follow(state, from = Date.now(), misses = 0){
    if (!state.step || Date.now() - from > LONGEST){ ended(); return onDone(state) }
    onStep(state);
    timer = setTimeout(async () => {
      try { follow(await api('intelligence'), from) } catch (error){ if (misses < 5) follow(state, from, misses + 1); else { ended(); onError(error.message) } }
    }, PAUSE);
  }
  return {
    async start(what){ if (timer) return; try { follow(await api('intelligence', {what})) } catch (error){ onError(error.message) } },
    async watch(){ if (timer) return null; const state = await api('intelligence').catch(() => null); if (state?.step) follow(state); return state }
  };
}
