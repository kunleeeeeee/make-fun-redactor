import fs from 'node:fs';
import path from 'node:path';

// The email pattern applied naively is quadratic on long alphanumeric
// runs (the engine retries every start position). A match can only start
// at the beginning of a maximal [A-Za-z0-9._%+-] run that is followed by
// '@' (or where the previous match ended, inside such a run): if that
// start fails, every later start in the same run faces the same '@' and
// domain and also fails. So scan runs natively and try the exact pattern
// (sticky) only at those candidate starts; the result is identical.
const EMAIL_AT = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/y;
const RUN_BEFORE_AT = /[A-Za-z0-9._%+-]+@?/g;

function redactEmail(text) {
  if (!text.includes('@')) return text;
  let result = '';
  let copied = 0;
  let run;
  RUN_BEFORE_AT.lastIndex = 0;
  while ((run = RUN_BEFORE_AT.exec(text)) !== null) {
    if (!run[0].endsWith('@')) continue;
    EMAIL_AT.lastIndex = run.index;
    const hit = EMAIL_AT.exec(text);
    if (hit === null) continue;
    result += text.slice(copied, run.index) + '[EMAIL]';
    copied = run.index + hit[0].length;
    RUN_BEFORE_AT.lastIndex = copied;
  }
  return copied === 0 ? text : result + text.slice(copied);
}

function redact(text) {
  return redactEmail(text.replace(/(sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g, '[KEY]'))
    .replace(/\b(?:\d{4}[- ]?){3}\d{4}\b/g, '[CARD]');
}

let inputName = null;
try {
  inputName = fs.readdirSync('/input').find((name) => name.endsWith('.in')) ?? null;
} catch {
  inputName = null;
}

if (inputName === null) {
  process.stdout.write(redact(fs.readFileSync(0, 'utf8')));
} else {
  const text = fs.readFileSync(path.join('/input', inputName), 'utf8');
  fs.mkdirSync('/output', { recursive: true });
  const outputName = `${inputName.slice(0, -3)}.out`;
  fs.writeFileSync(path.join('/output', outputName), redact(text), 'utf8');
}
