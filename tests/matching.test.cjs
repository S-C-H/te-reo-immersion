const {test}=require('node:test');
const assert=require('node:assert/strict');
const {vocab,makeMatcher,matches}=require('../te-reo-immersion.user.js');
const pairs=(s,l=100)=>matches(s,makeMatcher(l)).map(m=>[m.en,m.mi]);
test('tier sizes and boundaries',()=>{assert.equal(vocab.length,200);assert.deepEqual(pairs('The doctor saw a nurse.'),[]);assert.deepEqual(pairs('The doctor saw a nurse.',200),[['doctor','tākuta'],['nurse','nēhi']]);});
test('basic translation',()=>assert.deepEqual(pairs('The dog saw children near the river.'),[['dog','kurī'],['children','tamariki'],['river','awa']]));
test('idiom and word boundaries',()=>{assert.deepEqual(pairs('Hot dogs are popular. The dog is here.'),[['dog','kurī']]);assert.deepEqual(pairs('The riverbank and dogwood are beautiful.'),[]);});
test('verb versus noun',()=>assert.deepEqual(pairs('We will train tomorrow. The train is late.'),[['train','tereina']]));
const {bundled,validateBundle,progressStage,updateProgress,presentation,loadRemote}=require('../te-reo-immersion.user.js');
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
 let p={};assert.equal(presentation('adaptive',p),'ruby');
 p=updateProgress(p,'seen','2026-12-20');p=updateProgress(p,'seen','2026-12-20');assert.equal(progressStage(p),'learning');
 for(const d of ['2026-12-20','2026-12-20','2026-12-21','2026-12-22'])p=updateProgress(p,'known',d);
 assert.equal(p.correctDays.length,3);assert.equal(progressStage(p),'familiar');
 p=updateProgress(p,'mastered','2026-12-22');assert.equal(presentation('adaptive',p),'plain');assert.equal(presentation('inline',p),'inline');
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
