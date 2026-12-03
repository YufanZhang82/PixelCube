const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const code = fs.readFileSync(__dirname + '/Code.gs', 'utf8');
const files = new Map();
const docs = new Map();
let conversions = 0;
let failJson = true;
function iterator(values) { let i = 0; return {hasNext: () => i < values.length, next: () => values[i++]}; }
const paragraph = () => new Proxy({}, {get: (_, name) => name === 'then' ? undefined : () => paragraph()});
const context = {
  console,
  MimeType: {PDF: 'application/pdf', PLAIN_TEXT: 'text/plain'},
  DocumentApp: {
    Attribute: {FONT_FAMILY: 'family', FONT_SIZE: 'size'},
    ParagraphHeading: {TITLE: 'title', HEADING1: 'h1', HEADING2: 'h2'},
    create(name) {
      const text = [];
      const body = new Proxy({}, {get: (_, method) => (...args) => {
        if (method === 'clear') text.length = 0;
        if (method === 'appendParagraph') { text.push(args[0]); return paragraph(); }
        return body;
      }});
      const doc = {name, text, getId: () => name, getBody: () => body, saveAndClose() {}};
      docs.set(name, doc);
      return doc;
    },
    openById: id => docs.get(id)
  },
  DriveApp: {getFileById: id => ({
    moveTo(folder) { folder.sourceIds.push(id); },
    getAs() { conversions++; return {setName: name => ({name})}; }
  })}
};
vm.createContext(context);
vm.runInContext(code, context);
assert.equal(vm.runInContext('PIXELCUBE.terms.length', context), 6);
assert.equal(context.normalizeAnswer_(['a', 'b']), 'a\nb');
assert.equal(context.normalizeAnswer_(null), '');
assert.equal(context.normalizeAnswer_('=example'), '=example');
const folder = {
  sourceIds: [],
  getFilesByName(name) { return iterator(files.has(name) ? [files.get(name)] : []); },
  createFile(first, text) {
    const name = typeof first === 'string' ? first : first.name;
    if (name.endsWith('.json') && failJson) { failJson = false; throw new Error('Simulated JSON quota failure'); }
    const file = {name, text, getId: () => name, getUrl: () => 'private:' + name};
    files.set(name, file); return file;
  }
};
const record = {
  id: 'test-123', termsVersion: 'test', status: 'Pending review', submittedAt: '2026-12-03T12:00:00Z',
  collectedEmail: 'test@example.org', termsIntro: 'Terms introduction',
  terms: [['1 Test clause', 'Exact full clause text']],
  answers: [{title: 'Name', answer: 'Example Researcher'}, {title: 'Optional PI', answer: ''}]
};
assert.throws(() => context.archiveRecord_(record, folder, folder), /Simulated JSON/);
assert.equal(files.size, 1, 'PDF survives a later JSON failure');
const archived = context.archiveRecord_(record, folder, folder);
assert.equal(conversions, 1, 'Retry reuses the existing PDF');
assert.equal(files.size, 2, 'Retry repairs only the missing JSON');
context.archiveRecord_(record, folder, folder);
assert.equal(files.size, 2, 'Duplicate delivery adds no files');
assert.equal(conversions, 1, 'Duplicate delivery performs no PDF conversion');
assert.equal(JSON.parse(files.get('PixelCube_Application_test-123.json').text).answers[0].answer, 'Example Researcher');
const paragraphs = [...docs.values()][0].text;
for (const required of ['Terms introduction', '1 Test clause', 'Exact full clause text', 'Example Researcher', '(not provided)']) {
  assert(paragraphs.includes(required), 'Archive retains ' + required);
}
assert(archived.name.endsWith('.pdf'));
console.log('Passed: syntax, all six clauses configured, answer normalization, complete document content, retry recovery, duplicate protection.');
