// Texts of the Reader in the voice of the board: about the job, not to "you". Models forget that now and then, and older texts never knew it. Only for our own sentences, never for what an ad says.
const SAME = /^(?:can|cannot|can['’]t|could|may|might|must|will|won['’]t|would|should|shall|already|likely|only|also|just|still|really|actually|then|effectively|never|always|usually)$/i, ODD = {are: 'is', "aren't": 'is not', 'aren’t': 'is not', have: 'has', "haven't": 'has not', do: 'does', "don't": 'does not', 'don’t': 'does not', go: 'goes', were: 'was'};
const third = verb => ODD[verb.toLowerCase()] ?? (SAME.test(verb) || /(?:ed|s)$/i.test(verb) && !/(?:ss|eed)$/i.test(verb) ? verb : /(?:ch|sh|ss|x|z|o)$/i.test(verb) ? verb + 'es' : /[^aeiou]y$/i.test(verb) ? verb.slice(0, -1) + 'ies' : verb + 's');
const upper = t => t.replace(/^(["'“(\s]*)(\p{Ll})/u, (all, before, c) => before + c.toUpperCase());
/** "You clean rooms and do laundry." -> "Clean rooms and do laundry." · "… so you need a car" -> "… so the employee needs a car" */
export function neutral(text){
  if (typeof text !== 'string' || !/\byou(?:r|rs|['’]\w+)?\b/i.test(text)) return text;
  return text.split(/(?<=[.!?;:]\s)/).map((sentence, i, all) => {
    const first = !i || /[.!?]\s$/.test(all[i - 1]), starts = /^You\b/.test(sentence);
    // A whole sentence of what is done: the one who does it is left out.
    if (/^You (?!are\b|have\b|can|may\b|might\b|must\b|will\b|would\b|should\b|could\b|need\b|get\b|do not\b|don|only\b|likely\b)\p{Ll}/u.test(sentence)) sentence = sentence.slice(4);
    sentence = sentence.replace(/^You are (?=\p{Ll}+ed\b)/u, '').replace(/\byou['’]re\b/gi, 'the employee is').replace(/\byou['’]ll\b/gi, 'the employee will').replace(/\byou['’]d\b/gi, 'the employee would').replace(/\byou['’]ve\b/gi, 'the employee has')
      // "give you pause": here it is not the one who acts.
      .replace(/\b(gives?|giving|helps?|lets?|asks?|tells?|teach(?:es)?|pays?|offers?|costs?|makes?|allows?|requires?|wants?|expects?|puts?|leaves?|keeps?|shows?|for|to|with|by|of|from|at|on|between|around) you\b/gi, '$1 the employee')
      .replace(/\b(do|does|did) you\b/gi, '$1 applicants').replace(/\byou (actually|really|likely|also|still|only|already) (\p{L}+)/giu, (all, how, verb) => `the employee ${how} ${third(verb)}`)
      .replace(/\byou (\p{L}+(?:['’]t)?)/giu, (all, verb) => /^(?:as|at|by|for|from|in|on|or|and|to|with|but|if|the|a|an|this|that|there|upfront)$/i.test(verb) ? `the employee ${verb}` : `the employee ${third(verb)}`)
      .replace(/\byour own\b/gi, 'their own').replace(/\byours?\b/gi, 'the').replace(/\byou\b/gi, 'the employee');
    return first && (starts || /^(?:the|their) /.test(sentence)) ? upper(sentence) : sentence;
  }).join('');
}
