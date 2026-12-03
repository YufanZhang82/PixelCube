/**
 * PixelCube online applications. Bound to the existing Google Form.
 * Run setupPixelCube once, then previewPixelCubePdf to check the archive.
 * This script does not send email or grant access to the dataset.
 */
const PIXELCUBE = {
  version: '2026-12-03-v1',
  title: 'PixelCube Dataset Access Request',
  folderName: 'PixelCube Dataset Applications',
  intro: 'These Terms govern access to the PixelCube dataset and accompanying materials (the Dataset) from George Mason University (the Provider). Submit a signed copy with your request. Access begins after written approval and completion of any additional agreement the Provider requires.',
  terms: [
    ['1 Permitted use', 'Use the Dataset, including for training and evaluation, only for the noncommercial research or educational purpose in your approved request. Access is nonexclusive, nontransferable and revocable. Obtain written approval to change the purpose. Commercial use and production deployment require a separate written agreement.'],
    ['2 Protection of participants', 'Do not use the Dataset for identity recognition, identity verification, surveillance or re-identification. Do not link it to other records to identify or contact participants or use their likeness or voice for deceptive impersonation, harassment or nonconsensual sexual content.'],
    ['3 Access and data security', 'Keep credentials, links and files private. Restrict access to approved users. Each collaborator who needs access must sign and obtain separate approval. Written approval is required to redistribute files or upload them to a public repository or a third-party service that can access or reuse them. Promptly report suspected unauthorized access.'],
    ['4 Publications and research outputs', 'You may publish results that neither identify participants nor expose Dataset materials. Obtain prior written approval before releasing Dataset samples, recognizable renderings, or artifacts such as model weights or embeddings that can reproduce an identifiable participant or expose identifiable Dataset content. Cite PixelCube as directed at https://yufanzhang82.github.io/PixelCube/.'],
    ['5 Removal and termination', 'The Provider may suspend or revoke access for breach, participant protection or legal requirements. On written notice, stop using and delete affected materials and identifiable derivatives under your control as directed. Confirm deletion on request. If retention is legally required, notify the Provider and restrict use to that purpose. Sharing and publication restrictions continue after access ends.'],
    ['6 Responsibility and contact', "Follow applicable law and your institution's requirements. To the extent permitted by law, the Dataset is provided as is, without warranties."]
  ],
  consent: 'I have read and agree to the complete PixelCube Dataset Terms of Use above. I confirm that the information in this application is accurate and intend my typed full name below to serve as my electronic signature on this application.',
  fields: [
    {key: 'name', title: "Requester's name", required: true},
    {key: 'email', title: "Requester's email", required: true, email: true},
    {key: 'googleAccount', title: 'Google account email for dataset access', required: true, email: true, help: 'Provide the Google account to authorize after approval. It may differ from your institutional contact email.'},
    {key: 'affiliation', title: 'Affiliation', required: true},
    {key: 'piName', title: "PI's name (if applicable)", required: false},
    {key: 'piEmail', title: "PI's email (if applicable)", required: false, email: true},
    {key: 'purpose', title: 'Proposed noncommercial research or educational use', required: true, paragraph: true, help: 'Describe the project, intended training or evaluation, and expected research outputs. Each collaborator needing access must apply separately.'},
    {key: 'agreement', title: 'Agreement to the Terms of Use', required: true, checkbox: true},
    {key: 'signature', title: "Requester's electronic signature (type your full name)", required: true, help: 'By typing your full name and submitting, you intend to sign this application electronically.'},
    {key: 'date', title: 'Date (YYYY-MM-DD)', required: true, date: true}
  ]
};

function setupPixelCube() {
  const form = FormApp.getActiveForm();
  if (!form) throw new Error('Open this script from the PixelCube Google Form.');
  const props = PropertiesService.getScriptProperties();
  const version = props.getProperty('TERMS_VERSION');
  // Preserve applications and prevent changing the terms after collection begins.
  if (form.getResponses().length && version !== PIXELCUBE.version) {
    throw new Error('This form already has responses. Use a new form for a new terms version.');
  }
  form.setTitle(PIXELCUBE.title)
    .setDescription('Complete this application online; no document download or upload is required. Read the full Terms of Use below, fill in your information, and sign by typing your full name. A PDF containing the complete terms and your application will be generated for private review. Each collaborator who needs access must apply separately. Submission does not grant access: wait for written approval and a separate dataset access link. Your application will be used to review and manage dataset access.')
    .setCollectEmail(true).setAllowResponseEdits(false)
    .setPublishingSummary(false).setShowLinkToRespondAgain(false)
    .setShuffleQuestions(false)
    .setConfirmationMessage('Your PixelCube dataset application has been received and is awaiting review. Submission does not grant dataset access. If approved, we will authorize your Google account and send access instructions.');

  // Reuse the single empty starter question instead of deleting any questions.
  const starter = form.getItems().find(item => item.getTitle() === 'Untitled Question');
  if (starter && starter.getType() === FormApp.ItemType.MULTIPLE_CHOICE) {
    starter.asMultipleChoiceItem().setTitle('Application process')
      .setChoiceValues(['I understand that submitting this application does not grant dataset access.'])
      .setRequired(true);
  }
  ensureHeading_(form, 'PixelCube Dataset Terms of Use', PIXELCUBE.intro);
  PIXELCUBE.terms.forEach(term => ensureHeading_(form, term[0], term[1]));
  ensureHeading_(form, 'Requester Information and Signature', 'By signing, I agree to these Terms of Use. Complete the PI fields if applicable. This online application uses a typed electronic signature.');
  PIXELCUBE.fields.forEach(field => ensureField_(form, field));

  const folder = configuredFolder_(props, 'ARCHIVE_FOLDER_ID', () => DriveApp.createFolder(PIXELCUBE.folderName));
  configuredFolder_(props, 'SOURCES_FOLDER_ID', () => folder.createFolder('Document sources'));
  configuredFolder_(props, 'PREVIEWS_FOLDER_ID', () => folder.createFolder('Previews'));
  props.setProperty('TERMS_VERSION', PIXELCUBE.version);
  props.setProperty('FORM_ID', form.getId());
  const exists = ScriptApp.getProjectTriggers().some(trigger =>
    trigger.getHandlerFunction() === 'archivePixelCubeSubmission' &&
    trigger.getTriggerSourceId() === form.getId());
  if (!exists) ScriptApp.newTrigger('archivePixelCubeSubmission').forForm(form).onFormSubmit().create();
  console.log('Form editor: ' + form.getEditUrl());
  console.log('Responder URL: ' + form.getPublishedUrl());
  console.log('Private application folder: ' + folder.getUrl());
  console.log('Next: run previewPixelCubePdf, inspect the PDF, and publish the form in Google Forms.');
}

function ensureHeading_(form, title, text) {
  const existing = form.getItems().find(item => item.getTitle() === title);
  const item = existing ? existing.asSectionHeaderItem() : form.addSectionHeaderItem();
  item.setTitle(title).setHelpText(text);
}

function ensureField_(form, field) {
  const existing = form.getItems().find(item => item.getTitle() === field.title);
  let item;
  if (field.checkbox) {
    item = existing ? existing.asCheckboxItem() : form.addCheckboxItem();
    item.setChoiceValues([PIXELCUBE.consent]);
  } else if (field.paragraph) {
    item = existing ? existing.asParagraphTextItem() : form.addParagraphTextItem();
  } else {
    item = existing ? existing.asTextItem() : form.addTextItem();
    if (field.email) item.setValidation(FormApp.createTextValidation().requireTextIsEmail().build());
    if (field.date) item.setValidation(FormApp.createTextValidation()
      .requireTextMatchesPattern('^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$')
      .setHelpText('Use YYYY-MM-DD, for example 2026-12-03.').build());
  }
  item.setTitle(field.title).setRequired(field.required);
  if (field.help) item.setHelpText(field.help);
}

function configuredFolder_(props, key, create) {
  const id = props.getProperty(key);
  if (id) return DriveApp.getFolderById(id);
  const folder = create();
  props.setProperty(key, folder.getId());
  return folder;
}

function archivePixelCubeSubmission(event) {
  if (!event || !event.response) throw new Error('This function runs from the form submit trigger, not the Run button.');
  const props = PropertiesService.getScriptProperties();
  if (!event.source || event.source.getId() !== props.getProperty('FORM_ID')) throw new Error('Unexpected source form.');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const folder = DriveApp.getFolderById(props.getProperty('ARCHIVE_FOLDER_ID'));
    const sources = DriveApp.getFolderById(props.getProperty('SOURCES_FOLDER_ID'));
    const response = event.response;
    const id = response.getId();
    if (!id) throw new Error('Missing submitted response ID.');
    const answers = response.getItemResponses().map(item => ({
      title: item.getItem().getTitle(),
      answer: normalizeAnswer_(item.getResponse())
    }));
    const record = {
      id: id, status: 'Pending review', termsVersion: props.getProperty('TERMS_VERSION'),
      submittedAt: response.getTimestamp().toISOString(),
      collectedEmail: response.getRespondentEmail() || '',
      termsIntro: PIXELCUBE.intro, terms: PIXELCUBE.terms, answers: answers
    };
    archiveRecord_(record, folder, sources);
  } finally { lock.releaseLock(); }
}

function normalizeAnswer_(answer) {
  if (Array.isArray(answer)) return answer.map(String).join('\n');
  return answer === null || answer === undefined ? '' : String(answer);
}

function archiveRecord_(record, folder, sources) {
  // Deterministic filenames make trigger retries safe and recover partial exports.
  const base = 'PixelCube_Application_' + record.id.replace(/[^A-Za-z0-9_-]/g, '_');
  const pdfName = base + '.pdf';
  let pdf;
  const existingPdf = folder.getFilesByName(pdfName);
  if (existingPdf.hasNext()) {
    pdf = existingPdf.next();
  } else {
    const docName = base + '_source';
    const existingDoc = sources.getFilesByName(docName);
    let doc;
    if (existingDoc.hasNext()) {
      doc = DocumentApp.openById(existingDoc.next().getId());
    } else {
      doc = DocumentApp.create(docName);
      DriveApp.getFileById(doc.getId()).moveTo(sources);
    }
    populateDocument_(doc, record);
    doc.saveAndClose();
    const blob = DriveApp.getFileById(doc.getId()).getAs(MimeType.PDF).setName(pdfName);
    pdf = folder.createFile(blob);
  }
  const jsonName = base + '.json';
  if (!folder.getFilesByName(jsonName).hasNext()) {
    folder.createFile(jsonName, JSON.stringify(record, null, 2), MimeType.PLAIN_TEXT);
  }
  return pdf;
}

function populateDocument_(doc, record) {
  const body = doc.getBody();
  body.clear();
  body.setPageWidth(612).setPageHeight(792);
  body.setMarginTop(36).setMarginBottom(36).setMarginLeft(42).setMarginRight(42);
  body.setAttributes({[DocumentApp.Attribute.FONT_FAMILY]: 'Arial', [DocumentApp.Attribute.FONT_SIZE]: 10});
  body.appendParagraph('PixelCube Dataset Terms of Use').setHeading(DocumentApp.ParagraphHeading.TITLE);
  body.appendParagraph(record.termsIntro).setSpacingAfter(8);
  record.terms.forEach(term => {
    body.appendParagraph(term[0]).setHeading(DocumentApp.ParagraphHeading.HEADING2).setSpacingBefore(8).setSpacingAfter(3);
    body.appendParagraph(term[1]).setSpacingAfter(5);
  });
  body.appendPageBreak();
  body.appendParagraph('Requester Information and Signature').setHeading(DocumentApp.ParagraphHeading.HEADING1);
  body.appendParagraph('By signing, I agree to these Terms of Use. Complete the PI fields if applicable.');
  record.answers.forEach(item => {
    body.appendParagraph(item.title).setBold(true).setSpacingBefore(8).setSpacingAfter(2);
    body.appendParagraph(item.answer || '(not provided)').setBold(false).setSpacingAfter(4);
  });
  body.appendParagraph('Submission record').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph('Application ID: ' + record.id);
  body.appendParagraph('Submitted at (UTC): ' + record.submittedAt);
  body.appendParagraph('Collected email: ' + record.collectedEmail);
  body.appendParagraph('Terms version: ' + record.termsVersion);
  body.appendParagraph('Status at submission: ' + record.status);
  body.appendParagraph('This is a record of an online application with a typed electronic signature. Submission does not constitute approval or grant access to the dataset.');
}

function previewPixelCubePdf() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PREVIEWS_FOLDER_ID');
  if (!id) throw new Error('Run setupPixelCube first.');
  const folder = DriveApp.getFolderById(id);
  const sample = {
    name: 'Example Researcher', email: 'researcher@example.org', googleAccount: 'researcher@example.org',
    affiliation: 'Example University', piName: '', piEmail: '',
    purpose: 'PREVIEW ONLY: evaluate portrait video relighting methods for noncommercial academic research.',
    agreement: PIXELCUBE.consent, signature: 'Example Researcher', date: '2026-12-03'
  };
  const record = {
    id: 'PREVIEW_' + Utilities.getUuid(), status: 'PREVIEW ONLY', termsVersion: PIXELCUBE.version,
    submittedAt: new Date().toISOString(), collectedEmail: 'researcher@example.org',
    termsIntro: PIXELCUBE.intro, terms: PIXELCUBE.terms,
    answers: PIXELCUBE.fields.map(field => ({title: field.title, answer: sample[field.key]}))
  };
  console.log('Preview PDF: ' + archiveRecord_(record, folder, folder).getUrl());
}

function retryUnarchivedApplications() {
  const props = PropertiesService.getScriptProperties();
  const form = FormApp.getActiveForm();
  form.getResponses().forEach(response => archivePixelCubeSubmission({source: form, response: response}));
  console.log('Checked existing applications for missing PDF or JSON archives.');
}
