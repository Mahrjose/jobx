// The names of tools and technologies, however an ad spells them. Used for the ads and for the skills in the profile, so both speak the same language.
import {rx} from './text.js';
const r = String.raw;
const SKILLS = [
  'Python', ['Java', r`Java(?!\s?-?Script)`], ['JavaScript', r`JavaScript|\bJS\b`], 'TypeScript', ['C/C++', r`C\/C\+\+|\bC\+\+`], ['C#', r`C#|\.NET`], ['Go', r`Golang|\bGo\b(?=\s*(?:,|\/|und|and|oder|or)\s*(?:Python|Java|Rust))`], 'Rust', 'PHP', 'Ruby', 'Kotlin', 'Swift', 'Scala', 'MATLAB', ['R', r`(?:(?:Python|SQL|SPSS|Stata)\s*(?:,|\/|und|and|oder|or)\s*R\b)|\bR\s*(?:,|\/|und|and|oder|or)\s*(?:Python|SQL|SPSS|Stata)`], ['Bash', r`Bash|Shell[\s-]?(?:script\w*|Skript\w*)`],
  ['SQL', r`SQL|MySQL|T-SQL`], ['PostgreSQL', r`Postgre\w*`], ['MongoDB', 'MongoDB'], ['NoSQL', 'NoSQL'], ['databases', r`Datenbank\w*|databases?`],
  'pandas', 'NumPy', ['scikit-learn', r`scikit-?learn|sklearn`], ['TensorFlow', r`TensorFlow|Keras`], 'PyTorch', ['machine learning', r`machine[\s-]learning|maschinelle\w*\s+Lernen\w*|deep learning|Random Forest|\bML\b`], ['LLMs', r`\bLLMs?\b|LangChain|large language models?|generative\w*\s+(?:AI|KI)|\bRAG\b|prompt\w*\s?engineering|Bedrock`], ['computer vision', r`computer vision|Bildverarbeitung|OpenCV`], ['statistics', r`Statistik\w*|statistics|statistical`],
  ['data pipelines', r`data pipelines?|Daten-?pipelines?|\bETL\b|\bELT\b|data engineering`], ['Airflow', 'Airflow'], ['Kafka', 'Kafka'], ['Spark', r`(?:Py)?Spark`], 'dbt', 'Databricks', 'Snowflake', ['Power BI', r`Power\s?BI`], 'Tableau',
  ['AWS', r`AWS|Amazon Web Services`], ['Azure', 'Azure'], ['Google Cloud', r`Google Cloud|GCP`], 'Docker', ['Kubernetes', r`Kubernetes|\bK8s`], 'Terraform', ['CI/CD', r`CI\/CD|Jenkins|GitHub Actions`], ['Git', r`Git(?:Hub|Lab)?`], 'Linux',
  'Django', ['Flask/FastAPI', r`Flask|FastAPI`], ['React', r`React(?:\.?js)?`], ['Angular', 'Angular'], ['Vue', r`Vue(?:\.?js)?`], ['Node.js', r`Node\.?js`], ['Spring', r`Spring\s?Boot|Spring Framework`], ['HTML/CSS', r`HTML5?|CSS3?`], ['REST APIs', r`REST(?:ful)?[\s-]?(?:APIs?|Schnittstellen)`], ['networks', r`Netzwerktechnik|TCP\/IP`], ['cybersecurity', r`cyber\s?security|IT-?Sicherheit|penetration test\w*`], ['Jira', r`Jira|Confluence`],
  'WordPress', ['SEO', r`\bSEO\b`], 'Figma', ['Excel', r`Excel`], ['SAP', r`SAP`]
// Most ads name few of them. The simple pattern rules out the rest, because looking at the edges of every word takes most of the time.
].map(s => typeof s === 'string' ? [s, s.replace(/[.+]/g, '\\$&')] : s).map(([name, p]) => [name, rx(r`(?:\b|(?<=\s|^))(?:${p})(?!\w)`), new RegExp(p.replaceAll('\\b', ''), 'i')]);
export const skillsIn = text => SKILLS.filter(([, p, simple]) => simple.test(text || '') && p.test(text || '')).map(([name]) => name);
