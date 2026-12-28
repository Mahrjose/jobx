/** Levels of a language, from little to much. */
export const LEVELS = ['none', 'basic', 'A1', 'A2', 'B1', 'good', 'B2', 'very good', 'C1', 'C2'];
/** Ads say "gut" or "sehr gut". This is about what they mean on the usual scale. */
const ABOUT = {basic: 'A1–A2', good: 'B2', 'very good': 'C1'};
export const cefr = level => ABOUT[level] ?? level;
