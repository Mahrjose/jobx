// How an ad wants to be answered: read from its text, without a model. Text in, data out. Used by the Application Kit and by the backend.
const PHONE = String.raw`(?!\d{1,2}[/-]\d{1,2}[/-](?:19|20)\d\d(?!\d))(?:\+\s?49|0049|\(?0(?=[\d\s/()-]*\d))[\d \t\u00a0/()–-]{6,}\d`, MAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi;
const ONLINE = /online|formular|button|karriere-?(?:seite|web|portal)|web-?seite|website|homepage|\bportal|(?:bewerb\w*|job)-?portal|\bform\b|\blink\b|careers? (?:page|site)|jetzt bewerben|apply now/i, APPLY = /bewerb|bewirb|appl(?:y|ication)|lebenslauf|unterlagen|upload|lade |fülle/i;
const REACH = /bewerb|bewirb|appl(?:y|ication)|lebenslauf|melde|kontakt|contact|schreib|nachricht|message|send|schick|informier|erreich|gern|interesse|unter\b/i;
/** Help for applicants with a disability. Its address takes no applications. */
const ACCESS = /(?:need|require|request)\w*[^.!?]{0,60}(?:accommodation|special assistance|adjustment)|accommodation[^.!?]{0,40}(?:request|disabilit)|disabilit[^.!?]{0,80}accommodation/i;
const NOBODY = /^(?:datenschutz|privacy|dsgvo|gdpr|support|noreply|no-reply|webmaster|presse|press|zav@arbeitsagentur)/i; // the ZAV of the state agency answers people abroad, not applications

/** Without the marks of Markdown. Words that grew together get their space back: "Frau DiehlE-Mail: a@b.deTelefon". */
const plain = text => String(text ?? '').replace(/&amp;/g, '&').replace(/\[([^\]]*)\]\((?:[^()\s]|\([^)]*\))*\)/g, '$1').replace(/[*_#⭐]{2,}|\u200b/g, '').replace(/[\u00a0\u202f]/g, ' ').replace(/(?<=[a-zäöüß\d])(?=(?:E-Mail|Telefon|Tel\.|WhatsApp|Mobil)\b)/g, '\n');
const sentences = text => text.split(/\n+|(?<=[.!?])\s+(?=[\p{Lu}*])/u).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
/** 0151 503-90 as 4915150390, the way WhatsApp and SMS want it. '' if it is no phone number. */
export function international(phone){
  const n = String(phone || '').replace(/\(0\)/, '').replace(/[^\d+]/g, '').replace(/^\+/, '').replace(/^00/, '').replace(/^0/, '49');
  return /^[1-9]\d{8,14}$/.test(n) ? n : '';
}
export const isMobile = phone => /^491[567]\d{7,9}$/.test(international(phone));

// ---- The person to write to ----
const WORD = String.raw`\p{Lu}[\p{Ll}’']+(?:-(?:\p{Lu}[\p{Ll}’']+|\p{Lu}\.))?`, TITLE = String.raw`(?:(?:Prof|Dr|Dipl|Ing|jur|med)\.[ -]*)*`, NAME = String.raw`${WORD}(?: \p{Lu}\.)?(?: (?:von|van|de|der|zu)){0,2}(?: +${WORD}){1,2}`;
const ROLE = String.raw`(?:Ansprech(?:partner|person)(?:[*:/_]?in(?:nen)?)?|Kontaktperson|Contact person|Your contact|Hiring Manager|Recruiter(?:in)?|HR[ -]Contact|HR[ -]Kontakt|(?:Contact|Kontakt) (?:HR|Recruiting|Human Resources)(?=[ ]?[:*]))(?: (?:HR|Recruiting))?`;
const NO_NAME = /^(?:(?:Unsere?|Ihre?|Deine?|Das|Die|Der|Wir|Bei|Für|Mit|Auf|Your|Our|The|What|Haben)$|Weiter|Über|Jetzt|Telefon|Personal|Abteilung|Team|Human|Resources|Recruiting|Online|Bitte|Bewerbung|Fragen|Individuell|Flexib|Attraktiv|Kontakt|Email|Mail|Senden|Mobil|Zentral|Filial|Standort|Kollege|Kundin|Kunde|Stadt|Kaufland|Edeka|Rewe)/i;
const simple = t => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFKD').replace(/[^a-z]/g, '');
export function contactPerson(text){
  const clean = plain(text), named = clean.match(new RegExp(String.raw`(?<![\p{L}/])(?:Frau|Herrn?|Mrs?\.?|Ms\.?)\s+${TITLE}(${NAME}|${WORD})(?![\p{L}])`, 'u'));
  const listed = [...clean.matchAll(new RegExp(String.raw`(?<!\p{L})${ROLE}(?:[ ]?(?:ist|is|:|\*+))*\s*\n?\s*(${NAME})(?=\s*(?:$|[\n,.(|&–-]|(?:freut|und|steht|Tel|E-Mail|gerne)))`, 'gmu'))].find(m => !m[1].split(' ').some(w => NO_NAME.test(w) || /(?:ung|heit|keit|schaft|ungen|keiten|zeiten)$/.test(w)));
  // "Contact: Erika Muster, e.muster@...": only if the address is hers, the word alone stands before anything.
  const plainly = clean.match(new RegExp(String.raw`(?<!\p{L})(?:Contact|Kontakt)[ ]?:[ *]*(${NAME})[ ]*[,(|–-]?[ ]*([\w.+-]+)@`, 'u')), hers = plainly && simple(plainly[2]).includes(simple(plainly[1].split(' ').at(-1))) ? plainly[1] : '';
  const name = named && !NO_NAME.test(named[1]) ? named[1].split(' ').filter((w, i) => !i || !NO_NAME.test(w)).join(' ') : listed?.[1] || hers;
  if (!name) return null;
  const last = name.split(' ').at(-1).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace('ß', 'ss'), alt = name.split(' ').at(-1).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
  // "Erika Muster & Max Beispiel": the second one right behind the first.
  const second = clean.match(new RegExp(String.raw`${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[ ]*(?:&|\/|,|und|and|oder|or)\s*(?:Frau |Herrn? |Mrs?\.? |Ms\.? )?${TITLE}(${NAME})(?=\s*(?:$|[\n,.(|–-]|(?:freut|freuen|steht|stehen|Tel|E-Mail|gerne)))`, 'mu'))?.[1], also = second && !second.split(' ').some(w => NO_NAME.test(w) || /(?:ung|heit|keit|schaft|ungen|team)$/i.test(w)) ? second.replace(/ +/g, ' ') : '';
  return {name: name.replace(/ +/g, ' '), ...(also && {also}), form: named ? (/^Fr|^Mr?s/.test(named[0]) ? 'Ms' : 'Mr') : '', email: (clean.match(MAIL) || []).find(m => { const at = m.split('@')[0].toLowerCase(); return at.includes(last) || at.includes(alt) }) || ''};
}

/** {ways: ['whatsapp', 'email', 'online', 'phone', 'post', 'visit'] in the order of the ad, only, refused, said: its own words, questions: where it takes questions, byMail: it asks for an email, even if it names no address, mailAsked: the address is there for applications and not only as a contact, email, whatsapp, phone, person, links} */
export function howToApply(text){
  const raw = String(text ?? '').slice(0, 500000).replace(/\S{400,}/g, word => word.slice(0, 200)).slice(0, 50000), clean = plain(raw).replace(/https?:\/\/[^\s)\]>"'<]+/gi, address => { const chat = address.match(/(?:wa\.me\/|whatsapp\.com\/send\/?\?phone=)\+?(\d+)/i)?.[1]; return chat ? `WhatsApp +${chat}` : address.replace(/\d/g, '') }) /* the number of an ad in its address is no phone number */, said = [], ways = [], questions = [], numbers = s => s?.match(new RegExp(PHONE, 'g'))?.map(n => n.trim()).map(n => n.includes(')') ? n : n.replace(/^\(/, '')) || [], number = s => numbers(s)[0] || '';
  const add = (way, sentence) => { if (!ways.includes(way)) ways.push(way); if (sentence && !said.includes(sentence)) said.push(sentence) };
  const first = s => { if (said.includes(s)) said.splice(said.indexOf(s), 1); said.unshift(s) }; // the strict sentences stand on top
  let whatsapp = '', only = '', noMail = false, byMail = false;
  const all = sentences(clean), access = all.filter((s, i) => ACCESS.test(s) || (i && ACCESS.test(all[i - 1]) && s.length < 160 && s.match(MAIL))), lines = all.filter(s => !access.includes(s)), ignored = access.flatMap(s => s.match(MAIL) || []);
  for (const [i, s] of lines.entries()){
    const applies = APPLY.test(s), asks = /(?:rück|\b)fragen\b|auskünfte|auskunft|questions/i.test(s) && !/(?:bewerbung|unterlagen|lebenslauf)[^.!?]{0,60}(?:\ban\b|per |unter |sende|schick)|(?:sende|schick)[^.!?]{0,60}(?:bewerbung|unterlagen|lebenslauf)/i.test(s.replace(/(?:fragen|questions)[^,.:]{0,30}(?:bewerbung|application)\w*/i, ''));
    if (/keine\s+Bewerbung\w*\s+(?:per|via|über)\s+E-?Mail|(?:e-?mail)[^.!?]{0,90}(?:nicht (?:berücksichtigt|angenommen|akzeptiert|bearbeitet)|rejected|not (?:be )?(?:accepted|considered))|(?:nicht|not|no applications)[^.!?]{0,30}(?:per|by|via)\s+e-?mail/i.test(s)){ noMail = true; first(s) }
    if (applies && /(?:ausschließlich|ausschliesslich|(?<!\bin )\bnur(?! \d)|only|exclusively)[^.!?]{0,45}(?:online|formular|\bform\b|karriere|\bportal|website|webseite)/i.test(s)) { only = 'online'; noMail = true; first(s) }
    else if (applies && /(?:ausschließlich|ausschliesslich|\bnur|only|exclusively)[^.!?]{0,30}\b(?:per|by|via|als)\s+(?:PDF[^.!?]{0,20})?e-?mail/i.test(s)) { only = 'email'; first(s) }
    if (/whats\s?-?app/i.test(s) && !/kontaktiert|conversational|chatbots? (?:für|for)|marketing|kampagne|campaign/i.test(s)){
      const after = s.replace(/^.*?whats\s?-?app/i, ''), found = number(after.slice(0, 80)) || (after.length < 45 && number(lines[i + 1]?.slice(0, 60))) || numbers(s).find(isMobile) || number(s);
      if (found || REACH.test(s)){ whatsapp ||= found; add('whatsapp', s) }
    }
    if (applies && ONLINE.test(s) && !/https?:\/\/\S*(?:datenschutz|privacy)/i.test(s)) add('online', s);
    if (applies && /(?:per|via|by)\s+(?:e-?)?mail\b/i.test(s) && !noMail){ byMail = true; if (!only && !said.includes(s)) said.push(s) }
    if (applies && /per post\b|postalisch|postweg|schriftliche bewerbung(?![^.!?]{0,40}mail)/i.test(s) && !/(?:nicht|keine)/i.test(s)) add('post', s);
    if (/(?:komm|kommen sie)[^.!?]{0,30}\bvorbei\b|persönlich (?:vorbei|vorstellen|abgeben)|vor ort ab(?:geben|zugeben)|im markt ab/i.test(s)) add('visit', s);
    if (asks){ if (MAIL.test(s) || number(s)) questions.push(s); MAIL.lastIndex = 0; continue }
    if ((s.match(MAIL) || []).some(m => !NOBODY.test(m)) && (applies || REACH.test(s) || s.length < 90)) add('email', s);
    if (number(s) && number(s) !== whatsapp && !/whats\s?-?app/i.test(s) && (/tel|mobil|anruf|\bruf|call|phone|☎|📞|handy|erreich|unter\b/i.test(s) || s.length < 30)) add('phone', s);
  }
  // With several addresses, the one for applications, then one in a sentence about applying.
  const mails = [...new Set(lines.join('\n').match(MAIL) || [])].filter(m => !NOBODY.test(m)), about = m => APPLY.test(lines.find(s => s.includes(m)) || '');
  const email = mails.find(m => /^(?:bewerb|job|karriere|career|recruit|hr\b|personal)/i.test(m)) || mails.find(about) || mails[0] || '', phones = lines.filter(s => !/fax/i.test(s)).map(number).filter(p => p && p !== whatsapp && international(p)), person = contactPerson(raw);
  if (whatsapp && !international(whatsapp)) whatsapp = '';
  if (ways.includes('whatsapp') && !whatsapp) whatsapp = phones.find(isMobile) || '';
  const at = lines.findIndex(s => email && s.includes(email)), mailAsked = byMail || /^(?:bewerb|job|karriere|career|recruit|hr\b|personal)/i.test(email) || lines.slice(Math.max(0, at - 3), at + 2).some(s => APPLY.test(s)) || lines.slice(Math.max(0, at - 8), at).some(s => /(?:bewerb|unterlagen|richten|senden|schicken|application)[^.!?]*\b(?:an|to):?$/i.test(s)); // "Bewerbung an:", then the address over some lines
  const refused = noMail ? ['email'] : [], links = [...new Set(raw.match(/https?:\/\/(?:[a-z]{2,3}\.)?(?:linkedin\.com\/(?:in|company|school)|xing\.com\/(?:profile|pages|companies))\/[^\s)\]>"'<*]+/gi) || [])];
  return {...(ignored.length && {ignored}), ways: ways.filter(w => !refused.includes(w)), only, refused, said: said.filter(s => s !== email).map(s => s.length > 240 ? s.slice(0, 237).replace(/\s\S*$/, '') + '…' : s).slice(0, 4), email, whatsapp, phone: phones.find(p => p !== whatsapp) || '', person, links, questions: questions.slice(0, 2), byMail: byMail && !noMail, mailAsked};
}

// ---- Recruiters found by a search ----
const ABROAD = /\b(?:Slovakia|Slovensko|Czech|Hungary|Poland|Polska|Romania|Bulgaria|Greece|Croatia|Serbia|Ukraine|Türkiye|Turkey|Spain|España|Portugal|Italy|Italia|France|Belgium|Netherlands|Nederland|UK|United Kingdom|Ireland|Sweden|Norway|Denmark|Finland|Estonia|Latvia|Lithuania|Switzerland|Schweiz|Austria|Österreich|USA|United States|Canada|Mexico|Brazil|Brasil|Argentina|India|Pakistan|Bangladesh|China|Japan|Singapore|Malaysia|Philippines|Indonesia|Vietnam|Australia|South Africa|Egypt|Morocco|Dubai|UAE|Middle East|APAC|LATAM)\b/i;
/** Without the ones who hire in another country, as long as somebody else is left. people: [{headline}] */
export const nearby = people => { const here = people.filter(p => !ABROAD.test(p.headline || '')); return here.length ? here : people };

// ---- Where to go ----
const LEGAL = /\s*(?:(?:GmbH|AG|SE|KGaA|KG|oHG|OHG|UG|mbH|gGmbH|e\.\s?V\.|e\.\s?K\.|Ltd\.?|Inc\.?|B\.V\.|\(haftungsbeschränkt\)|&\s*Co\.?|Co\.)(?=[\s,.]|$)[\s,.]*)+.*$/;
export const shortCompany = name => { const all = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 200); return all.replace(LEGAL, '').trim() || all };
const search = {linkedin: words => `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(words)}`, xing: words => `https://www.xing.com/search/members?keywords=${encodeURIComponent(words)}`};
/** Finds the named person, or recruiters of the company. It is only a search: nobody checked whether it finds the right one. */
export const peopleSearch = (where, person, company) => search[where]([person?.name || 'Recruiter', shortCompany(company)].filter(Boolean).join(' '));
/** LinkedIn's own search: people of the company who name a school or an employer, and his own connections there with the people they know. It needs a login there. */
export const sharedSearch = (same, company) => search.linkedin(`${shortCompany(company)} "${same}"`);
export const networkSearch = company => `${search.linkedin(shortCompany(company))}&network=${encodeURIComponent('["F","S"]')}`;
export const CHANNELS = [['whatsapp', 'WhatsApp'], ['linkedin', 'LinkedIn'], ['xing', 'XING'], ['sms', 'SMS'], ['other', 'Other']];

/** What to do for this job, best first. go: ad, email, message or call. */
export function nextSteps(how){
  const {ways, only, email, whatsapp, phone, person, byMail, mailAsked = true} = how, has = w => ways.includes(w) && (!only || only === w || w === 'whatsapp'), steps = [];
  const online = {go: 'ad', title: 'Apply Through the Ad', text: only === 'online' ? 'The ad only accepts applications through its online form.' : 'The ad asks for applications through its online form.'};
  if (only === 'online') steps.push(online);
  if (only !== 'online' && has('online') && !mailAsked) steps.push(online); // a contact comes after the way the ad asks for
  if (has('email') && email) steps.push({go: 'email', title: 'Send the CV by Email', text: only === 'email' ? `The ad only accepts applications by email, to ${email}.` : mailAsked ? `To ${email}, as named in the ad.` : `To ${email}, the contact named in the ad. It does not say whether applications by email are accepted.`});
  if (!email && (byMail || only === 'email')) steps.push({go: 'ad', title: 'Apply Through the Ad', text: `The ad ${only === 'email' ? 'only accepts' : 'asks for'} applications by email, but its text contains no address.`});
  const chat = {go: 'message', channel: 'whatsapp', title: 'Send a WhatsApp Message', text: whatsapp ? `To ${whatsapp}, as named in the ad.` : 'The ad offers WhatsApp, but its text contains no number.'};
  if (has('whatsapp') && whatsapp) steps.push(chat);
  if (only !== 'online' && has('online') && !steps.some(s => s.go === 'ad')) steps.push(online);
  if (has('whatsapp') && !whatsapp) steps.push(chat);
  if (has('email') && email && !mailAsked && !steps.some(s => s.go === 'ad')) steps.push({go: 'ad', title: 'Apply Through the Ad', text: 'The page of the ad may have its own form.'});
  if (has('phone') && phone) steps.push({go: 'call', title: 'Call the Employer', text: `${phone}${person ? `, ${person.name} is named as the contact` : ''}.`});
  if (has('post')) steps.push({title: 'Send the Documents by Post', text: 'The ad also accepts applications by post.'});
  if (has('visit')) steps.push({title: 'Apply in Person', text: 'The ad invites applicants to come by.'});
  if (!steps.length) steps.push({go: 'ad', title: 'Apply Through the Ad', text: 'The ad does not say how to apply. The page of the ad is the usual way.'});
  return steps;
}
