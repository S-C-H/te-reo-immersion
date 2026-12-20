const {test}=require('node:test');
const assert=require('node:assert/strict');
const {vocab,makeMatcher,matches}=require('../te-reo-immersion.user.js');
const pairs=(s,l=100)=>matches(s,makeMatcher(l)).map(m=>[m.en,m.mi]);
test('tier sizes and boundaries',()=>{assert.equal(vocab.length,200);assert.deepEqual(pairs('The doctor saw a nurse.'),[]);assert.deepEqual(pairs('The doctor saw a nurse.',200),[['doctor','tākuta'],['nurse','nēhi']]);});
test('basic translation',()=>assert.deepEqual(pairs('The dog saw children near the river.'),[['dog','kurī'],['children','tamariki'],['river','awa']]));
test('idiom and word boundaries',()=>{assert.deepEqual(pairs('Hot dogs are popular. The dog is here.'),[['dog','kurī']]);assert.deepEqual(pairs('The riverbank and dogwood are beautiful.'),[]);});
test('verb versus noun',()=>assert.deepEqual(pairs('We will train tomorrow. The train is late.'),[['train','tereina']]));
const {bundled,validateBundle,progressStage,updateProgress,presentation,tierProgress,toggleReveal,loadRemote}=require('../te-reo-immersion.user.js');
const fs=require('node:fs');const path=require('node:path');
const data=name=>fs.readFileSync(path.join(__dirname,'../data',name),'utf8');
test('phrase matching and safe exclusion',()=>{
 const m=makeMatcher(100,bundled,true);
 assert.equal(matches('Thank you!',m)[0].mi,'Tēnā koe');
 assert.equal(matches('I love you.',m)[0].mi,'Kei te aroha ahau ki a koe');
 assert.equal(matches('I love you so much.',m).length,0);
 assert.equal(matches('Please.',m).length,0);
 assert.ok(matches('Good morning!',m,false).every(x=>!x.id.startsWith('phrase-')));
});
test('adaptive modes and distinct-day recall',()=>{
 let p={};assert.equal(presentation('adaptive',p),'replace');
 p=updateProgress(p,'seen','2026-12-20');p=updateProgress(p,'seen','2026-12-20');assert.equal(progressStage(p),'learning');
 for(const d of ['2026-12-20','2026-12-20','2026-12-21','2026-12-22'])p=updateProgress(p,'known',d);
 assert.equal(p.correctDays.length,3);assert.equal(progressStage(p),'familiar');
 p=updateProgress(p,'mastered','2026-12-22');assert.equal(presentation('adaptive',p),'plain');assert.equal(presentation('inline',p),'plain');
 p=updateProgress(p,'practice','2026-12-22');assert.equal(progressStage(p),'learning');
});
test('manifest, checksums and safe remote fetch',async()=>{
 const fetched=[]; const get=async u=>{const name=u.split('/').pop();fetched.push(name);return data(name)};
 const result=await loadRemote(get,null);assert.equal(validateBundle(result).vocabulary.entries.length,200);
 assert.deepEqual(fetched,['manifest.json','vocabulary.json','phrases.json']);
 fetched.length=0; assert.equal(await loadRemote(get,result),result);assert.deepEqual(fetched,['manifest.json']);
 await assert.rejects(()=>loadRemote(async u=>u.endsWith('vocabulary.json')?'corrupt':get(u),null),/checksum/);
 await assert.rejects(()=>loadRemote(async u=>JSON.stringify({...bundled.manifest,datasets:{...bundled.manifest.datasets,vocabulary:{...bundled.manifest.datasets.vocabulary,path:'../bad.json'}}}),null),/Unsafe/);
});

test('automatic familiarity from three completed days with no reveal',()=>{
 let p={};
 for(const d of ['2026-12-20','2026-12-20','2026-12-21','2026-12-22'])p=updateProgress(p,'seen',d);
 assert.equal(progressStage(p,'2026-12-22'),'learning');
 assert.equal(progressStage(p,'2026-12-23'),'familiar');
 p=updateProgress(p,'reveal','2026-12-23');
 assert.equal(progressStage(p,'2026-12-24'),'learning');
 assert.equal(presentation('ruby',p),'replace');
});
test('level progression needs sufficient coverage and familiarity',()=>{
 const progress={};const today='2026-12-24';
 for(const e of vocab.slice(0,60))progress[e.id]={exposures:3,seenDays:['2026-12-20','2026-12-21','2026-12-22']};
 assert.equal(tierProgress(100,bundled,progress,today).ready,true);
 assert.equal(tierProgress(100,bundled,progress,today).next,200);
 assert.equal(tierProgress(200,bundled,progress,today).ready,false);
 for(const e of vocab.slice(0,13))progress[e.id]=updateProgress(progress[e.id],'reveal','2026-12-23');
 assert.equal(tierProgress(100,bundled,progress,today).ready,false);
});

test('one inline English reveal at a time; second tap restores Māori',()=>{
 const a={isConnected:true},b={isConnected:true},info=new Map([[a,{id:'dog',mi:'kurī',en:'dog'}],[b,{id:'cat',mi:'ngeru',en:'cat'}]]);
 const events=[],render=(span,h,english)=>{span.text=english?h.en:h.mi},record=(id,event)=>events.push([id,event]);
 let previous=toggleReveal(null,a,info,render,record);
 assert.equal(a.text,'dog');assert.equal(previous,a);
 previous=toggleReveal(previous,a,info,render,record);
 assert.equal(previous,null);assert.equal(a.text,'kurī');assert.equal(events.length,1);
 previous=toggleReveal(previous,a,info,render,record);
 previous=toggleReveal(previous,b,info,render,record);
 assert.equal(a.text,'kurī');assert.equal(b.text,'cat');assert.equal(previous,b);
 assert.deepEqual(events,[['dog','reveal'],['dog','reveal'],['cat','reveal']]);
});
