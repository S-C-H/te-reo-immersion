// ==UserScript==
// @name         Te Reo Immersion
// @namespace    sam.local.te-reo
// @version      2.1.0
// @description  Adaptive te reo vocabulary and phrase practice for everyday reading.
// @match        https://*/*
// @match        http://*/*
// @run-at       document-idle
// @noframes
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.xmlHttpRequest
// @connect      raw.githubusercontent.com
// @updateURL    https://raw.githubusercontent.com/S-C-H/te-reo-immersion/main/te-reo-immersion.user.js
// @downloadURL  https://raw.githubusercontent.com/S-C-H/te-reo-immersion/main/te-reo-immersion.user.js
// ==/UserScript==
(() => {
  'use strict';
  const bundled = /* FALLBACK_DATA */ null;
  const BASE = 'https://raw.githubusercontent.com/S-C-H/te-reo-immersion/main/data/';
  const DAY=86400000, LIMIT=3000, MAX_BYTES=6000000;
  const N='reo-immersion-word';
  const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const validText=s=>typeof s==='string' && s.length>0 && s.length<=250 && !/[\u0000-\u001f<>]/.test(s);
  function validateBundle(b) {
    const m=b?.manifest;
    if(m?.schema_version!==1||m.language!=='mi'||m.source_language!=='en'||!(/^[a-f0-9]{16}$/).test(m.version)||!Array.isArray(m.tiers))throw Error('Invalid manifest');
    const ids=new Set();
    for(const name of ['vocabulary','phrases']){
      const list=b[name]?.entries; const meta=m.datasets?.[name];
      if(b[name]?.schema_version!==1||b[name]?.language!=='mi'||!Array.isArray(list)||list.length>LIMIT||meta?.path!==name+'.json'||meta.count!==list.length||!(/^[a-f0-9]{64}$/).test(meta.sha256))throw Error('Invalid '+name);
      const forms=new Set();
      list.forEach((e,i)=>{
        if(!validText(e.id)||ids.has(e.id)||e.rank!==i+1||!validText(e.maori)||!Array.isArray(e.english)||!e.english.length||e.english.length>20)throw Error('Invalid entry');
        ids.add(e.id);
        for(const f of e.english){if(!validText(f)||f!==f.toLowerCase()||forms.has(f))throw Error('Invalid form');forms.add(f);}
        if(e.exclude_pattern){if(typeof e.exclude_pattern!=='string'||e.exclude_pattern.length>600)throw Error('Invalid exclusion');new RegExp(e.exclude_pattern,'gi');}
        if(e.exclude_phrases!==undefined&&(!Array.isArray(e.exclude_phrases)||e.exclude_phrases.some(f=>!validText(f))))throw Error('Invalid excluded phrase');
        if(e.form_overrides){for(const [k,v] of Object.entries(e.form_overrides))if(!e.english.includes(k)||!validText(v))throw Error('Invalid override');}
        if(name==='phrases'&&!['exact-sentence','manual-only'].includes(e.match_policy))throw Error('Invalid phrase policy');
      });
    }
    const expected=[100,200,500,1000,2000].filter(n=>n<=b.vocabulary.entries.length);
    if(JSON.stringify(m.tiers)!==JSON.stringify(expected)||!expected.length)throw Error('Invalid tiers');
    return b;
  }
  function makeMatcher(level,b=bundled,phrases=false){
    const map=new Map();
    for(const e of b.vocabulary.entries.slice(0,level))for(const f of e.english)map.set(f,{...e,guard:e.exclude_pattern?new RegExp(e.exclude_pattern,'gi'):null});
    const terms=[...map.keys()].sort((a,b)=>b.length-a.length).map(esc);
    const rx=terms.length?new RegExp('(?<![\\p{L}\\p{N}_])('+terms.join('|')+')(?![\\p{L}\\p{N}_]|[’\']s\\b)','giu'):null;
    const phraseMap=new Map();
    if(phrases)for(const e of b.phrases.entries)if(e.match_policy==='exact-sentence')for(const f of e.english)phraseMap.set(f,e);
    return {map,rx,phraseMap};
  }
  function matches(text,matcher,allowPhrases=true){
    const results=[];
    // Only match complete sentences with safe punctuation, never verb fragments.
    if(allowPhrases&&matcher.phraseMap.size){
      for(const m of text.matchAll(/[^.!?\n]+(?:[.!?]+|$)/g)){
        const body=m[0].trim().replace(/[.!?]+$/,'').trim();
        const e=matcher.phraseMap.get(body.toLowerCase());
        if(e&&body!==body.toUpperCase()){
          const idx=m.index+m[0].indexOf(body);
          results.push({idx,end:idx+body.length,en:body,mi:capitalize(e.maori,body),id:e.id,entry:e});
        }
      }
    }
    if(!matcher.rx)return results;
    for(const m of text.matchAll(matcher.rx)){
      const key=m[0].toLowerCase(),e=matcher.map.get(key),idx=m.index,end=idx+m[0].length;
      if(results.some(r=>idx<r.end&&end>r.idx))continue;
      const before=text.slice(Math.max(0,idx-50),idx),after=text.slice(end,end+50),around=before+m[0]+after;
      const sentenceStart=!before.trim()||/[.!?]\s*["“']?\s*$/.test(before);
      if(m[0]===m[0].toUpperCase()||(m[0]!==key&&!sentenceStart)||before.endsWith('-')||after.startsWith('-'))continue;
      if(e.guard){e.guard.lastIndex=0;if([...around.matchAll(e.guard)].some(x=>x.index<before.length+m[0].length&&x.index+x[0].length>before.length))continue;}
      if((e.exclude_phrases||[]).some(p=>{const re=new RegExp('\\b'+esc(p)+'\\b','gi');return [...around.matchAll(re)].some(x=>x.index<before.length+m[0].length&&x.index+x[0].length>before.length);}))continue;
      if(e.requires_noun_context&&!/\b(?:the|a|an|my|your|his|her|our|their|its|this|that|these|those|some|any|many|much|no|each|every|two|three|new|old|small|large|big|little)\s+$/i.test(before))continue;
      results.push({idx,end,en:m[0],mi:capitalize(e.form_overrides?.[key]||e.maori,m[0]),id:e.id,entry:e});
    }
    return results.sort((a,b)=>a.idx-b.idx);
  }
  function capitalize(mi,en){return /^[A-Z]/.test(en)?mi[0].toLocaleUpperCase('mi')+mi.slice(1):mi;}
  function progressStage(p={},today=localDate()){
    if(p.mastered)return 'mastered';
    const cleanDays=(p.seenDays||[]).filter(d=>d<today&&(!p.lastRevealDay||d>p.lastRevealDay));
    if(new Set([...(p.correctDays||[]),...cleanDays]).size>=3)return 'familiar';
    if(p.exposures>=2||p.correctDays?.length)return 'learning';
    return 'new';
  }
  function updateProgress(p={},event,day){
    const next={exposures:0,reveals:0,correctDays:[],mastered:false,...p};
    next.correctDays=[...new Set(next.correctDays||[])];
    next.seenDays=[...new Set(next.seenDays||[])];
    if(event==='seen'){next.exposures++;if(!next.seenDays.includes(day))next.seenDays.push(day);next.seenDays=next.seenDays.sort().slice(-30);}
    if(event==='reveal'){next.reveals++;next.lastRevealDay=day;next.correctDays=[];next.mastered=false;}
    if(event==='known'&&!next.correctDays.includes(day))next.correctDays.push(day);
    if(event==='practice'){next.correctDays=[];next.mastered=false;next.lastRevealDay=day;}
    if(event==='mastered')next.mastered=true;
    return next;
  }
  function localDate(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
  function presentation(mode,p){
    return progressStage(p)==='mastered'?'plain':'replace';
  }
  function tierProgress(level,b,progress,today=localDate()){
    const tiers=b.manifest.tiers,index=tiers.indexOf(level);
    const entries=b.vocabulary.entries.slice(tiers[index-1]||0,level);
    const encountered=entries.filter(e=>{const p=progress[e.id];return p&&(p.exposures>0||p.reveals>0||p.correctDays?.length||p.mastered);});
    const familiar=encountered.filter(e=>['familiar','mastered'].includes(progressStage(progress[e.id],today))).length;
    const coverage=Math.ceil(entries.length*.6);
    const ready=encountered.length>=coverage&&familiar>=Math.ceil(encountered.length*.8);
    return {encountered:encountered.length,familiar,coverage,next:tiers[index+1]||null,ready};
  }
  async function sha256(text){
    if(!globalThis.crypto?.subtle)throw Error('Secure crypto unavailable');
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
    return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  }
  async function loadRemote(get,previous){
    const manifest=JSON.parse(await get(BASE+'manifest.json'));
    if(manifest.schema_version!==1||manifest.language!=='mi'||manifest.source_language!=='en'||!(/^[a-f0-9]{16}$/).test(manifest.version))throw Error('Unsupported manifest');
    if(previous?.manifest.version===manifest.version&&JSON.stringify(previous.manifest.datasets)===JSON.stringify(manifest.datasets))return previous;
    const bundle={manifest};
    for(const name of ['vocabulary','phrases']){
      const meta=manifest.datasets?.[name];
      if(meta?.path!==name+'.json'||!(/^[a-f0-9]{64}$/).test(meta.sha256))throw Error('Unsafe path or hash');
      const raw=await get(BASE+name+'.json');
      if(await sha256(raw)!==meta.sha256)throw Error('Dataset checksum mismatch');
      bundle[name]=JSON.parse(raw);
    }
    return validateBundle(bundle);
  }
  if(typeof document==='undefined'){
    if(typeof module!=='undefined')module.exports={vocab:bundled.vocabulary.entries,makeMatcher,matches,validateBundle,progressStage,updateProgress,presentation,tierProgress,loadRemote,bundled};
    return;
  }
  if(window.top!==window.self||!document.body||document.getElementById('reo-immersion-controls'))return;
  const defaults={level:100,autoLevel:true,phrases:true,disabledHosts:[]};
  const exclude='a,button,input,textarea,select,label,form,pre,code,kbd,script,style,svg,math,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="textbox"],[role="navigation"],[aria-hidden="true"],[translate="no"],[lang^="mi"],.'+N+',#reo-immersion-controls';
  let state={...defaults}, bundle=bundled, progress={}, active=false, matcher, observer, visibility, ui, selected;
  let queue=new Set(),seen=new Set(), scheduled=false, saveChain=Promise.resolve(), refreshing=false, status='Bundled vocabulary';
  const wordInfo=new WeakMap(), host=location.hostname;
  const persistent=typeof GM!=='undefined'&&typeof GM.getValue==='function'&&typeof GM.setValue==='function';
  const read=async(k,d)=>{try{return persistent?await GM.getValue(k,d):d;}catch{return d;}};
  const write=async(k,v)=>{if(persistent)await GM.setValue(k,v);};
  const localDay=localDate;
  function record(id,event){
    const day=localDay();progress[id]=updateProgress(progress[id],event,day);
    if(event!=='seen')ui?.update();
    // Serialize updates and merge the latest per-item value to avoid losing other tabs' progress.
    saveChain=saveChain.then(async()=>{const all=await read('reo-progress-v2',{});all[id]=updateProgress(all[id],event,day);await write('reo-progress-v2',all);}).catch(()=>{status='Local storage unavailable';ui?.update();});
  }
  function saveSettings(){write('reo-settings',{...state}).catch(()=>{status='Could not save settings';ui?.update();});}
  async function get(url){
    if(!url.startsWith(BASE))throw Error('Unexpected source');
    let text;
    if(typeof GM!=='undefined'&&typeof GM.xmlHttpRequest==='function'){
      const r=await GM.xmlHttpRequest({url,method:'GET',timeout:12000,responseType:'text',anonymous:true});
      if(r.status!==200)throw Error('HTTP '+r.status);
      text=r.responseText??r.response;
    }else{
      const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
      if(!r.ok)throw Error('HTTP '+r.status);
      text=await r.text();
    }
    if(typeof text!=='string'||text.length>MAX_BYTES)throw Error('Invalid response');
    return text;
  }
  function maybeLevelUp(){
    if(!state.autoLevel)return false;
    const result=tierProgress(state.level,bundle,progress);
    if(!result.ready||!result.next)return false;
    state.level=result.next;saveSettings();return true;
  }
  async function refresh(force=false){
    if(refreshing)return;
    refreshing=true;
    const cache=await read('reo-corpus-v2',null);
    const lastAttempt=await read('reo-refresh-attempt',0);
    if(!force&&((cache?.checkedAt&&Date.now()-cache.checkedAt<DAY)||Date.now()-lastAttempt<900000)){refreshing=false;return;}
    try{await write('reo-refresh-attempt',Date.now());}catch{}status='Checking GitHub…';ui?.update();
    try{
      const updated=await loadRemote(get,bundle);
      const changed=updated.manifest.version!==bundle.manifest.version;
      bundle=updated;
      await write('reo-corpus-v2',{bundle,checkedAt:Date.now()});
      status='GitHub · '+bundle.manifest.version.slice(0,8);
      if(changed){if(!bundle.manifest.tiers.includes(state.level))state.level=bundle.manifest.tiers[0];maybeLevelUp();apply();}
    }catch{status='Offline / update unavailable · using '+(bundle===bundled?'bundled':'cached')+' vocabulary';}
    finally{refreshing=false;ui?.update();}
  }
  function eligible(node){
    const p=node.parentElement;
    if(!p||!p.closest('p,article li,main li,blockquote')||p.closest(exclude)||!node.data.trim()||node.data.length>30000)return false;
    const lang=p.closest('[lang]')?.getAttribute('lang');
    if(lang&&!/^en(?:-|$)/i.test(lang))return false;
    const style=getComputedStyle(p);return style.display!=='none'&&style.visibility!=='hidden';
  }
  function render(span,h){
    const mode=presentation('adaptive',progress[h.id]);span.replaceChildren();
    span.style.cssText='color:inherit;cursor:pointer;'+(mode==='plain'?'':'text-decoration:underline dotted #16865b 1.5px;text-underline-offset:3px;');
    const term=document.createElement('span');term.lang='mi';term.textContent=h.mi;
    span.append(term);
    span.setAttribute('aria-label',h.mi+' — tap for English meaning');
  }
  function replace(node){
    if(!active||!node.isConnected||!eligible(node))return;
    const block=node.parentElement.closest('p,li,blockquote');
    const hits=matches(node.data,matcher,block?.textContent===node.data);
    if(!hits.length)return;
    const frag=document.createDocumentFragment();let last=0;const spans=[];
    for(const h of hits){
      frag.append(document.createTextNode(node.data.slice(last,h.idx)));
      const span=document.createElement('span');span.className=N;span.tabIndex=0;span.setAttribute('role','button');wordInfo.set(span,h);render(span,h);frag.append(span);spans.push(span);last=h.end;
    }
    frag.append(document.createTextNode(node.data.slice(last)));node.replaceWith(frag);
    for(const span of spans)visibility?.observe(span);
  }
  function scan(root){
    if(!active||!root?.isConnected)return;
    if(root.nodeType===Node.TEXT_NODE){replace(root);return;}
    if(root.nodeType!==Node.ELEMENT_NODE||root.closest(exclude))return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];
    while(walker.nextNode())nodes.push(walker.currentNode);
    nodes.forEach(replace);
  }
  function observe(){observer.observe(document.body,{childList:true,subtree:true,characterData:true});}
  function enqueue(node){
    if(!active||node.parentElement?.closest(exclude)||(node.nodeType===Node.ELEMENT_NODE&&node.closest(exclude)))return;
    queue.add(node);if(!scheduled){scheduled=true;setTimeout(()=>{scheduled=false;const list=[...queue];queue.clear();if(!active)return;observer.disconnect();try{list.forEach(scan);}finally{observe();}},160);}
  }
  function restore(){
    const parents=new Set();visibility?.disconnect();
    for(const span of document.querySelectorAll('.'+N)){const h=wordInfo.get(span);if(!h)continue;parents.add(span.parentNode);span.replaceWith(document.createTextNode(h.en));}
    parents.forEach(p=>p?.normalize());
  }
  function apply(){
    observer.disconnect();queue.clear();restore();selected=null;
    active=!state.disabledHosts.includes(host)&&!document.querySelector('input[type=password]');
    matcher=makeMatcher(state.level,bundle,state.phrases);
    if(active){scan(document.body);observe();}
    ui?.update();
  }
  function showWord(e){
    const span=e.target.closest?.('.'+N),h=wordInfo.get(span);if(!h)return;
    e.preventDefault();e.stopPropagation();selected=h;record(h.id,'reveal');ui?.open(true);ui?.update();
  }
  function controls(){
    const el=document.createElement('div');el.id='reo-immersion-controls';el.style.cssText='all:initial;position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483647;';
    const root=el.attachShadow({mode:'closed'});
    root.innerHTML=`<style>*{box-sizing:border-box} [hidden]{display:none!important} .panel{font:15px system-ui;color:#14271e;background:#fff;border:1px solid #b5c9bb;border-radius:16px;padding:16px;width:min(310px,calc(100vw - 24px));max-height:70vh;overflow:auto;box-shadow:0 6px 24px #0003;margin-bottom:8px} button,select{font:600 14px system-ui;color:#164b35;background:#fff;border:1px solid #bdd0c2;border-radius:9px;padding:9px} button:active{background:#e2f0e5} .launcher{display:flex;justify-content:flex-end;gap:4px}.dismiss{background:#fff;color:#164b35;border-radius:999px;min-width:36px;box-shadow:0 2px 8px #0003}.launch{background:#164b35;color:#fff;border-radius:999px;box-shadow:0 2px 8px #0003} .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px} label{display:block;margin-top:10px;font-weight:600} select{width:100%;margin-top:4px} small{display:block;color:#53655a;margin-top:8px;line-height:1.4} .word{background:#eef7ee;border-radius:10px;padding:12px;margin-top:12px} .mi{font-size:21px;font-weight:700} .en{font-size:16px;margin-top:4px} a{color:#164b35}</style>
    <div class="panel" hidden><strong>Te reo immersion</strong><small id="summary"></small>
    <div class="word" hidden><div class="mi" lang="mi"></div><div class="en"></div><small id="note"></small><small id="level"></small><div class="row"><button id="known">I knew it</button><button id="practice">Practise more</button><button id="mastered">Mastered</button></div><small><a id="dict" href="https://maoridictionary.co.nz/" target="_blank" rel="noopener noreferrer">Dictionary</a></small></div>
    <label for="tier">Vocabulary size</label><select id="tier"></select>
    <label><input type="checkbox" id="auto-level"> Automatically level up</label><small id="tier-progress"></small>
    <label><input type="checkbox" id="phrases"> Include complete phrases</label>
    <label for="phrase-list">Browse phrases</label><select id="phrase-list"><option value="">Choose a phrase…</option></select>
    <div class="row"><button id="site"></button><button id="refresh">Refresh vocabulary</button></div><small id="status"></small><small id="scope"></small></div><div class="launcher"><button class="launch" aria-expanded="false">Te reo</button><button class="dismiss" aria-label="Hide Te reo button for this page" title="Hide for this page">×</button></div>`;
    const $=s=>root.querySelector(s),panel=$('.panel'),launch=$('.launch'),word=$('.word');
    function open(yes){if(yes) $('.launcher').hidden=false;panel.hidden=!yes;launch.setAttribute('aria-expanded',String(yes));}
    function update(){
      const tiers=bundle.manifest.tiers;
      if([...$('#tier').options].map(o=>+o.value).join()!==tiers.join()){$('#tier').replaceChildren(...tiers.map(n=>{const o=document.createElement('option');o.value=n;o.textContent=n+' words';return o;}));}
      $('#tier').value=String(state.level);$('#auto-level').checked=state.autoLevel;$('#phrases').checked=state.phrases;
      const tp=tierProgress(state.level,bundle,progress);
      $('#tier-progress').textContent=tp.next?tp.familiar+' of '+tp.encountered+' encountered words familiar · next level '+tp.next+' (at least '+tp.coverage+' encountered, 80% familiar)':'Highest available vocabulary tier';
      const phraseList=$('#phrase-list');
      if(phraseList.dataset.version!==bundle.manifest.version){phraseList.replaceChildren();const blank=document.createElement('option');blank.value='';blank.textContent='Choose a phrase…';phraseList.append(blank);for(const e of bundle.phrases.entries){const opt=document.createElement('option');opt.value=e.id;opt.textContent=e.english[0];phraseList.append(opt);}phraseList.dataset.version=bundle.manifest.version;}
      phraseList.value=selected?.id?.startsWith('phrase-')?selected.id:'';
      $('#site').textContent=state.disabledHosts.includes(host)?'Enable on this site':'Pause on this site';
      $('#refresh').disabled=refreshing;$('#status').textContent=status;
      $('#scope').textContent=persistent?'Progress stays on this device.':'Storage unavailable: progress lasts for this page only.';
      const ids=new Set(bundle.vocabulary.entries.slice(0,state.level).map(e=>e.id));
      if(state.phrases)bundle.phrases.entries.forEach(e=>ids.add(e.id));
      const counts={new:0,learning:0,familiar:0,mastered:0};for(const id of ids)counts[progressStage(progress[id])]++;
      $('#summary').textContent=counts.new+' new · '+counts.learning+' learning · '+counts.familiar+' familiar · '+counts.mastered+' mastered';
      word.hidden=!selected;
      if(selected){$('.mi').textContent=selected.mi;$('.en').textContent=selected.en;$('#note').textContent=selected.entry.usage_note||'';$('#level').textContent=progressStage(progress[selected.id]);$('#dict').href='https://maoridictionary.co.nz/search?keywords='+encodeURIComponent(selected.mi);}
    }
    function reapply(){const old=selected;apply();selected=old;update();}
    launch.onclick=()=>open(panel.hidden);
    $('.dismiss').onclick=()=>{open(false);$('.launcher').hidden=true;};
    $('#tier').onchange=e=>{state.level=+e.target.value;state.autoLevel=false;saveSettings();apply();};
    $('#auto-level').onchange=e=>{state.autoLevel=e.target.checked;saveSettings();if(maybeLevelUp())apply();else update();};
    $('#phrases').onchange=e=>{state.phrases=e.target.checked;saveSettings();apply();};
    $('#site').onclick=()=>{state.disabledHosts=state.disabledHosts.includes(host)?state.disabledHosts.filter(h=>h!==host):[...state.disabledHosts,host];saveSettings();apply();};
    $('#refresh').onclick=()=>refresh(true);
    $('#phrase-list').onchange=e=>{const phrase=bundle.phrases.entries.find(p=>p.id===e.target.value);if(phrase){selected={id:phrase.id,en:phrase.english[0],mi:phrase.maori,entry:phrase};record(phrase.id,'reveal');update();}};
    for(const event of ['known','practice','mastered'])$('#'+event).onclick=()=>{if(selected){record(selected.id,event);reapply();}};
    document.body.append(el);return {open,update};
  }
  (async()=>{
    state={...defaults,...await read('reo-settings',defaults)};
    delete state.mode;if(typeof state.autoLevel!=='boolean')state.autoLevel=true;
    if(!Array.isArray(state.disabledHosts))state.disabledHosts=[];
    progress=await read('reo-progress-v2',{});if(!progress||typeof progress!=='object')progress={};
    const cache=await read('reo-corpus-v2',null);
    try{if(cache?.bundle){bundle=validateBundle(cache.bundle);status='Cached · '+bundle.manifest.version.slice(0,8);}}catch{}
    if(!bundle.manifest.tiers.includes(state.level))state.level=100;
    maybeLevelUp();
    observer=new MutationObserver(rs=>{for(const r of rs){if(r.type==='characterData')enqueue(r.target);else for(const n of r.addedNodes)enqueue(n);}});
    if(typeof IntersectionObserver!=='undefined')visibility=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){const h=wordInfo.get(e.target);visibility.unobserve(e.target);if(h&&!seen.has(h.id+':'+localDay())){seen.add(h.id+':'+localDay());record(h.id,'seen');}}},{threshold:.5});
    ui=controls();apply();ui.update();
    document.addEventListener('click',showWord,true);
    document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest?.('.'+N))showWord(e);},true);
    if(active)refresh();
  })().catch(e=>console.warn('Te reo immersion could not initialize',e));
})();
