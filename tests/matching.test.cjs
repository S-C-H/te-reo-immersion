const {test}=require('node:test');
const assert=require('node:assert/strict');
const {vocab,makeMatcher,matches}=require('../te-reo-immersion.user.js');
const pairs=(s,l=100)=>matches(s,makeMatcher(l)).map(m=>[m.en,m.mi]);
test('tier sizes and boundaries',()=>{assert.equal(vocab.length,200);assert.deepEqual(pairs('The doctor saw a nurse.'),[]);assert.deepEqual(pairs('The doctor saw a nurse.',200),[['doctor','tākuta'],['nurse','nēhi']]);});
test('basic translation',()=>assert.deepEqual(pairs('The dog saw children near the river.'),[['dog','kurī'],['children','tamariki'],['river','awa']]));
test('idiom and word boundaries',()=>{assert.deepEqual(pairs('Hot dogs are popular. The dog is here.'),[['dog','kurī']]);assert.deepEqual(pairs('The riverbank and dogwood are beautiful.'),[]);});
test('verb versus noun',()=>assert.deepEqual(pairs('We will train tomorrow. The train is late.'),[['train','tereina']]));
