import { FileBlob, PresentationFile } from '@oai/artifact-tool';
const p=await PresentationFile.importPptx(await FileBlob.load('../fieldnotes-google-slides.pptx'));
console.log('slides',p.slides.items.length,'notes',p.slides.items.filter(s=>s.speakerNotes.text).length);
