const fs=require('fs');
const tpl=fs.readFileSync('src/app.html','utf8');
const content=fs.readFileSync('src/content.js','utf8'), pics=fs.readFileSync('src/pics.js','utf8'), survey=fs.readFileSync('src/survey.js','utf8');
const fill=(pwa)=>tpl.replace('/*CONTENT*/',()=>content.replace(/<\//g,'<\\/')).replace('/*PICS*/',()=>pics.replace(/<\//g,'<\\/')).replace('/*SURVEY*/',()=>survey.replace(/<\//g,'<\\/'))
 .replace('<!--PWA-->',pwa?'<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon.svg"><link rel="apple-touch-icon" href="icon-192.png">':'');
fs.mkdirSync('build/site/audio/en',{recursive:true});fs.mkdirSync('build/site/audio/si',{recursive:true});fs.mkdirSync('build/site/audio/ta',{recursive:true});
fs.writeFileSync('build/site/index.html',fill(true));
fs.writeFileSync('build/artifact.html',fill(false));
// audio recording script
global.window={};eval(content);eval(survey);const C=window.CONTENT,SV=window.SURVEY;const rows=[['language','file','text']];
for(const l of ['en','si','ta']){rows.push([l,`audio/${l}/consent.mp3`,C.ui[l].consentBody]);
 for(const m of C.modules){const d=m[l];d.cards.forEach((t,i)=>rows.push([l,`audio/${l}/${m.id}-c${i+1}.mp3`,t]));
  d.quiz.forEach((q,i)=>rows.push([l,`audio/${l}/${m.id}-q${i+1}.mp3`,q.q+' '+q.o.map((o,k)=>`(${k+1}) ${o}`).join(' ')+'  [Note: the app shuffles options; record the question and the options in this order]']));}}
for(const l of ['en','si','ta']){rows.push([l,`audio/${l}/base-intro.mp3`,SV.ui[l].baseIntro]);rows.push([l,`audio/${l}/end-intro.mp3`,SV.ui[l].endIntro]);
 for(const it of SV.items){const d=it[l];let t=d.q;if(it.type==='mcq')t+=' '+d.o.concat([SV.ui[l].dk]).map((o,k)=>`(${k+1}) ${o}`).join(' ');else if(it.type==='scale')t+=` (1) ${d.lo} ... (5) ${d.hi}`;else t+=' '+d.o.map((o,k)=>`(${k+1}) ${o}`).join(' ');rows.push([l,`audio/${l}/sv-${it.id}.mp3`,t]);}}
// survey codebook
const cb=[['item','type','asked_at','correct_option','options_en','question_en','question_si','question_ta']];
for(const it of SV.items){cb.push([it.id,it.type,it.phase||'baseline+endline',it.type==='mcq'?String(it.a+1):'',it.type==='scale'?`1=${it.en.lo} ... 5=${it.en.hi}`:it.en.o.map((o,k)=>`${k+1}=${o}`).join('; ')+(it.type==='mcq'?`; 0=I don't know`:''),it.en.q,it.si.q,it.ta.q]);}
fs.writeFileSync('build/site/survey-codebook.csv','\ufeff'+cb.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n'));
fs.writeFileSync('build/site/audio/recording-script.csv','﻿'+rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n'));
console.log('ok',fs.statSync('build/site/index.html').size, rows.length-1,'audio clips');
