import fs from 'node:fs/promises';
import path from 'node:path';
import { Presentation, PresentationFile } from '@oai/artifact-tool';

const ROOT = path.resolve('presentation');
const OUT = path.join(ROOT, 'fieldnotes-google-slides.pptx');
const PREVIEW = path.join(ROOT, '.pptx-preview');
const W = 1280, H = 720;
const C = { navy:'#10242F', deep:'#0B1C26', blue:'#1B455A', blue2:'#17384A', cream:'#FBF8F0', orange:'#F0B877', mint:'#B4DDD0', muted:'#A9BCC0', line:'#648C92', red:'#CF7657' };
const P = Presentation.create({slideSize:{width:W,height:H}});

function box(s,x,y,w,h,fill=C.blue,stroke=C.orange,r=16,sw=2){
  return s.shapes.add({geometry:'roundRect',position:{left:x,top:y,width:w,height:h},fill,line:{style:'solid',fill:stroke,width:sw},borderRadius:r});
}
function txt(s,t,x,y,w,h,size=22,color=C.cream,opt={}){
  const z=s.shapes.add({geometry:'textbox',position:{left:x,top:y,width:w,height:h},fill:'none',line:{style:'solid',fill:'none',width:0}});
  z.text=t; z.text.style={typeface:opt.serif?'Georgia':'Arial',fontSize:`${size}pt`,color,bold:!!opt.bold,alignment:opt.align||'left',verticalAlignment:opt.valign||'middle',insets:0,autoFit:'shrinkText',wrap:'square'}; return z;
}
function line(s,x1,y1,x2,y2,color=C.orange,width=3){
  return s.shapes.add({geometry:'line',position:{left:Math.min(x1,x2),top:Math.min(y1,y2),width:Math.abs(x2-x1),height:Math.abs(y2-y1),verticalFlip:(x2-x1)*(y2-y1)<0},fill:'none',line:{style:'solid',fill:color,width}});
}
function arrow(s,x1,y1,x2,y2,color=C.orange){line(s,x1,y1,x2,y2,color,2.5); const a=Math.atan2(y2-y1,x2-x1), l=10; line(s,x2,y2,x2-l*Math.cos(a-.5),y2-l*Math.sin(a-.5),color,2.5);line(s,x2,y2,x2-l*Math.cos(a+.5),y2-l*Math.sin(a+.5),color,2.5)}
function pill(s,t,x,y,w,h,fill=C.blue2,stroke=C.mint,size=17,color=C.cream){box(s,x,y,w,h,fill,stroke,12,1.3);txt(s,t,x+7,y,w-14,h,size,color,{bold:true,align:'center'})}
function base(n,label,headline,accent){
  const s=P.slides.add();s.background.fill=C.navy;
  // Decorative rings echo the HTML deck without adding footer content.
  const ring=s.shapes.add({geometry:'ellipse',position:{left:885,top:-300,width:600,height:600},fill:'none',line:{style:'solid',fill:'#244351',width:1}});
  txt(s,'f✳  fieldnotes',58,25,340,42,23,C.cream,{bold:true});
  txt(s,label.toUpperCase(),655,33,565,28,12,C.muted,{align:'right'});
  if(headline) {txt(s,headline,82,95,1040,90,48,C.cream,{serif:true}); if(accent){const i=headline.indexOf(accent); /* accent rendered as separate underline */ if(i>=0) line(s,82,190,Math.min(800,82+accent.length*24),190,C.orange,3)}}
  txt(s,String(n).padStart(2,'0'),1170,670,55,24,13,C.muted,{align:'right'});
  return s;
}
function note(s,n){s.speakerNotes.text=(awaitNotes[n]||'').trim();}
const dirs=(await fs.readdir(path.join(ROOT,'slides'),{withFileTypes:true})).filter(x=>x.isDirectory()).sort((a,b)=>a.name.localeCompare(b.name));
const awaitNotes={}; for(const [i,d] of dirs.entries()) awaitNotes[i+1]=await fs.readFile(path.join(ROOT,'slides',d.name,'speaker-notes.txt'),'utf8');
const img=async(s,rel,x,y,w,h,fit='contain')=>{
  const bytes=await fs.readFile(path.resolve(rel));
  return s.images.add({blob:new Uint8Array(bytes),contentType:/\.png$/i.test(rel)?'image/png':'image/jpeg',alt:path.basename(rel),fit,position:{left:x,top:y,width:w,height:h}});
};

// 1 — Cover
{
  const s=base(1,'Cover page','',null);
  txt(s,'Knowledge',76,132,620,83,59,C.cream,{serif:true});txt(s,'worth sharing.',76,207,690,85,59,C.orange,{serif:true});
  txt(s,'Fieldnotes',78,340,560,70,42,C.cream,{bold:true});
  txt(s,'A shared study library for students',80,410,600,48,23,C.mint);
  box(s,748,170,398,353,C.blue2,C.orange,22); pill(s,'PDF NOTE',790,222,150,48,C.deep,C.mint,18);arrow(s,940,246,1010,246);pill(s,'LIBRARY',1014,222,115,48,C.orange,C.cream,18,C.navy);
  line(s,936,315,936,410,C.mint,2);pill(s,'DISCOVER',803,423,150,48,C.deep,C.mint,17);pill(s,'LEARN',978,423,150,48,C.deep,C.mint,17);
  note(s,1);
}
// 2 — Introduction
{
  const s=base(2,'Project introduction','One place for course knowledge.');
  box(s,100,304,245,198,C.blue2,C.orange);txt(s,'PDF',173,333,100,72,50,C.orange,{bold:true,align:'center'});txt(s,'Course notes',122,426,200,36,25,C.cream,{bold:true,align:'center'});
  arrow(s,358,402,473,402);
  box(s,490,282,345,242,C.blue2,C.mint);txt(s,'✳  FIELDNOTES',533,307,270,43,25,C.orange,{bold:true,align:'center'});pill(s,'Search',522,379,130,53);pill(s,'Save',669,379,130,53);pill(s,'Discuss',591,450,155,53);
  arrow(s,854,402,956,402);box(s,968,322,200,155,C.blue2,C.orange);txt(s,'Classmates',979,367,178,57,22,C.cream,{bold:true,align:'center'});note(s,2);
}
// 3 — Problem
{
  const s=base(3,'Problem statement & motivation','A shared PDF can be hard to find later.');
  box(s,100,293,260,238,C.blue2,C.orange);txt(s,'PDF',164,312,130,75,52,C.orange,{bold:true,align:'center'});txt(s,'A note is sent',125,424,210,50,26,C.cream,{align:'center'});
  arrow(s,374,414,478,414);['Which subject?','How to find it?','Where to ask?'].forEach((t,i)=>pill(s,'?  '+t,490,281+i*96,278,66,C.blue2,C.mint,20));
  arrow(s,780,414,886,414);box(s,899,318,260,184,C.blue2,C.orange);txt(s,'A classmate\nsearches',924,356,210,95,27,C.cream,{bold:true,align:'center'});
  txt(s,'NEEDED',465,586,130,27,14,C.orange,{bold:true});['Context','Search','Discussion'].forEach((t,i)=>pill(s,t,605+i*178,576,155,47,C.deep,C.mint,17));note(s,3);
}
// 4 — Objectives and scope
{
  const s=base(4,'Project objectives & scope','Build a working student study library.');
  txt(s,'OBJECTIVES',90,260,260,33,15,C.orange,{bold:true});
  const objs=[['01','Define','Roles & rules'],['02','Design','Modules & data'],['03','Build','Core workflows'],['04','Verify','Tests & limits']];
  objs.forEach((o,i)=>{const x=84+i*292;box(s,x,312,265,154,C.blue2,i%2?C.mint:C.orange);txt(s,o[0],x+19,330,58,30,18,C.orange,{bold:true});txt(s,o[1],x+20,365,225,38,25,C.cream,{bold:true});txt(s,o[2],x+20,410,224,34,18,C.mint)});
  txt(s,'IN THIS PROJECT',88,520,260,30,14,C.orange,{bold:true});['Academic notes','Find & discuss','Profiles & alerts','Reports & review'].forEach((t,i)=>pill(s,t,84+i*292,557,265,52,C.deep,C.mint,17));note(s,4);
}
// 5 — SRS
{
  const s=base(5,'Software requirement specification','Four types of requirements.');
  const a=[['Functional','Publish and find PDF notes','Save and discuss'],['Non-functional','Server-checked access','Paginated lists'],['Constraints','React + Django API','Local media storage'],['User requirements','Find relevant notes','Ask questions in context']];
  a.forEach((v,i)=>{const x=93+(i%2)*558,y=272+Math.floor(i/2)*174;box(s,x,y,530,146,C.blue2,i%2?C.mint:C.orange);txt(s,v[0],x+24,y+14,478,38,26,C.cream,{bold:true});txt(s,'• '+v[1]+'\n• '+v[2],x+26,y+60,474,65,18,C.mint)});note(s,5);
}
// 6 — Features
{
  const s=base(6,'System features','Features around every note.');
  pill(s,'✳  FIELDNOTES',487,367,305,83,C.orange,C.cream,25,C.navy);
  const f=[['Publish PDFs',192,280],['Search notes',547,257],['Read & save',902,280],['Discuss',192,505],['Profiles & alerts',547,528],['Report & review',902,505]];
  f.forEach((v,i)=>{pill(s,v[0],v[1]-110,v[2],220,69,C.blue2,i%2?C.mint:C.orange,21);if(i<3)arrow(s,v[1],v[2]+72,640,366,C.line);else arrow(s,v[1],v[2]-3,640,451,C.line)});note(s,6);
}
// 7 — Use cases
{
  const s=base(7,'Use case diagram','Who does what?');
  const actors=[['VISITOR',102,292],['MEMBER',102,405],['MODERATOR',102,518]];
  actors.forEach(a=>pill(s,a[0],a[1],a[2],190,65,C.blue2,C.orange,18));
  box(s,350,264,825,376,C.blue2,C.mint,15,2);txt(s,'FIELDNOTES APPLICATION',395,280,700,35,17,C.orange,{bold:true,align:'center'});
  const cases=[['Register',390,346],['Sign in',592,346],['Find & read',794,346],['Share PDF',996,346],['Save & comment',390,444],['Discuss',592,444],['Profiles & alerts',794,444],['Report',996,444],['Review reports',592,542],['Dismiss / remove',794,542]];
  cases.forEach(c=>pill(s,c[0],c[1],c[2],176,62,C.deep,C.mint,16));
  actors.forEach((a,i)=>arrow(s,292,a[2]+32,350,a[2]+32,C.orange));
  note(s,7);
}
// 8 — Architecture
{
  const s=base(8,'System design & architecture','How the pieces connect.');
  pill(s,'USER',72,405,135,72,C.orange,C.cream,22,C.navy);arrow(s,209,441,286,441);
  box(s,289,281,260,310,C.blue2,C.orange);txt(s,'PRESENTATION LAYER',312,298,216,29,12,C.orange,{bold:true,align:'center'});txt(s,'React + Vite',314,333,210,42,25,C.cream,{bold:true,align:'center'});['Screens & routes','Auth session','API client'].forEach((t,i)=>pill(s,t,312,394+i*58,216,47,C.deep,C.mint,16));
  arrow(s,550,432,618,432);txt(s,'HTTP + JWT\nJSON / files',554,371,63,54,10,C.mint,{align:'center'});
  box(s,620,248,303,374,C.blue2,C.orange);txt(s,'APPLICATION LAYER',637,265,268,27,12,C.orange,{bold:true,align:'center'});txt(s,'Django REST API',638,302,267,41,23,C.cream,{bold:true,align:'center'});txt(s,'/api/v1',665,344,210,23,15,C.mint,{align:'center'});['URL routing','JWT + permissions','Accounts · Profiles','Academics · Notes','Discussions','Moderation · Alerts'].forEach((t,i)=>pill(s,t,645,388+i*34,253,29,C.deep,C.mint,13));
  arrow(s,925,361,995,361);arrow(s,925,533,995,533);pill(s,'SQLite / MySQL',996,299,205,130,C.blue2,C.mint,21);pill(s,'PDFs & avatars',996,472,205,130,C.blue2,C.mint,21);note(s,8);
}
// 9 — Workflow
{
  const s=base(9,'Workflow / activity diagram','From draft to discovery.');
  const steps=[['01','Enter details','Subject + title'],['02','Create draft','Save record'],['03','Upload PDF','Attach file'],['04','Publish note','Final checks'],['05','Discoverable','Search + alerts']];
  steps.forEach((v,i)=>{const x=73+i*235;box(s,x,333,208,134,C.blue2,i===4?C.mint:C.orange);txt(s,v[0],x+15,344,42,28,16,C.orange,{bold:true});txt(s,v[1],x+15,379,178,38,22,C.cream,{bold:true,align:'center'});txt(s,v[2],x+16,428,176,25,14,C.mint,{align:'center'});if(i<4)arrow(s,x+209,400,x+235,400)});
  pill(s,'PDF accepted?',476,512,282,61,C.deep,C.mint,20);txt(s,'NO  ↶  Fix & retry',274,583,308,34,18,C.red,{bold:true});txt(s,'YES  →  Publish',730,583,270,34,18,C.mint,{bold:true});
  note(s,9);
}
// 10 — Tools
{
  const s=base(10,'Tools & technologies used','The stack behind Fieldnotes.');
  const rows=[['01','Frontend',['React','TypeScript','Vite']],['02','Backend',['Python','Django','DRF','JWT']],['03','Storage',['SQLite','MySQL optional','Local media']]];
  rows.forEach((r,i)=>{const x=86+i*386;box(s,x,285,352,345,C.blue2,i===1?C.mint:C.orange);txt(s,r[0],x+25,310,60,42,26,C.orange,{bold:true});txt(s,r[1],x+24,369,300,55,30,C.cream,{bold:true});r[2].forEach((t,j)=>pill(s,t,x+24,442+j*44,304,37,C.deep,C.mint,16))});note(s,10);
}
// 11 — Implementation
{
  const s=base(11,'System implementation','One feature, end to end.');
  const row=[['REACT CLIENT','ShareNoteDialog','notesApi · authSession'],['DRF ENDPOINTS','notes.views','draft · PDF · publish'],['DOMAIN LOGIC','notes.services','validate · transact']];
  row.forEach((r,i)=>{const x=92+i*379;box(s,x,300,339,242,C.blue2,i%2?C.mint:C.orange);txt(s,r[0],x+22,317,295,30,14,C.orange,{bold:true});txt(s,r[1],x+20,362,300,48,25,C.cream,{bold:true});txt(s,r[2],x+20,432,299,49,18,C.mint,{align:'center'});if(i<2)arrow(s,x+340,425,x+379,425)});
  ['Note record','PDF file','Notifications'].forEach((t,i)=>pill(s,t,225+i*285,590,240,58,C.deep,C.mint,18));note(s,11);
}
// 12 — UI screenshots
{
  const s=base(12,'User interface & system screenshots','The product, in action.');
  const names=['Explore','Share note','Note reader','Discussions','Saved notes','Notifications','Profile','Review queue'];
  const files=['03-explore.jpg','04-share-note.jpg','05-note-reader.jpg','06-discussions.jpg','08-saved-notes.jpg','10-notifications.jpg','09-profile.jpg','11-review-queue.jpg'];
  box(s,73,261,725,363,C.blue2,C.mint);await img(s,'report/screenshots/03-explore.jpg',88,275,695,330,'contain');
  for(const [i,f] of files.entries()){const x=828+(i%2)*183,y=261+Math.floor(i/2)*91;box(s,x,y,169,78,C.deep,i===0?C.orange:C.line,5,1.5);await img(s,'report/screenshots/'+f,x+4,y+4,161,54,'cover');txt(s,String(i+1).padStart(2,'0')+' '+names[i],x+5,y+57,159,18,10,C.cream,{bold:true})}note(s,12);
}
// 13 — Testing
{
  const s=base(13,'Software testing','Two ways to test.');
  box(s,88,266,532,335,C.blue2,C.orange);txt(s,'01 / EXTERNAL VIEW',111,283,480,28,14,C.orange,{bold:true});txt(s,'Black-box testing',111,325,480,47,29,C.cream,{bold:true});txt(s,'Input → system → expected response',111,385,480,35,18,C.mint);['Search “graph” → results','Publish, no PDF → blocked','Draft, no token → denied'].forEach((t,i)=>pill(s,t,112,444+i*43,470,35,C.deep,C.mint,15));
  box(s,657,266,532,335,C.blue2,C.mint);txt(s,'02 / INTERNAL VIEW',680,283,480,28,14,C.orange,{bold:true});txt(s,'White-box testing',680,325,480,47,29,C.cream,{bold:true});txt(s,'Trace each decision inside the code',680,385,480,35,18,C.mint);['Unrestricted draft? → 409','PDF exists? → 409','Yes → publish + notify'].forEach((t,i)=>pill(s,t,680,444+i*43,470,35,C.deep,C.mint,15));
  pill(s,'46 Django tests  ✓    4 React tests  ✓    50 passed',320,630,640,47,C.orange,C.cream,17,C.navy);note(s,13);
}
// 14 — Limitations
{
  const s=base(14,'Limitations & future improvements','What comes next.');
  txt(s,'CURRENT LIMIT',88,258,430,31,15,C.orange,{bold:true});txt(s,'NEXT IMPROVEMENT',699,258,490,31,15,C.orange,{bold:true});
  const rows=[['Email auto-verified','Verify email + reset password'],['Files stored locally','Private storage + backups'],['No prepublish review','Submit → review → publish'],['UX and scale unmeasured','User, accessibility + load tests']];
  rows.forEach((r,i)=>{const y=311+i*82;pill(s,r[0],87,y,438,64,C.blue2,C.mint,19);arrow(s,536,y+32,679,y+32);pill(s,r[1],689,y,500,64,C.blue2,C.orange,19)});note(s,14);
}
// 15 — Close
{
  const s=base(15,'Conclusion & Q&A','');
  txt(s,'Notes. Context.',90,123,760,80,57,C.cream,{serif:true});txt(s,'Conversation.',90,204,770,83,57,C.orange,{serif:true});txt(s,'Fieldnotes brings them together.',95,321,790,50,27,C.mint);
  const b=[['PDF notes','SHARE'],['Search & save','DISCOVER'],['Discussion','CONNECT']];b.forEach((v,i)=>{const x=88+i*377;box(s,x,472,340,117,C.blue2,C.orange);txt(s,v[0],x+19,489,302,44,23,C.cream,{bold:true,align:'center'});txt(s,v[1],x+19,540,302,25,14,C.orange,{bold:true,align:'center'})});
  txt(s,'THANK YOU  ·  Questions?',88,620,800,52,26,C.cream,{bold:true});note(s,15);
}

await fs.mkdir(PREVIEW,{recursive:true});
for(let i=0;i<P.slides.items.length;i++){
  const png=await P.export({slide:P.slides.items[i],format:'png',scale:0.7});
  await fs.writeFile(path.join(PREVIEW,`slide-${String(i+1).padStart(2,'0')}.png`),new Uint8Array(await png.arrayBuffer()));
}
await (await PresentationFile.exportPptx(P)).save(OUT);
console.log(OUT);
