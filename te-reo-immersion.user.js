// ==UserScript==
// @name         Te Reo Immersion
// @namespace    sam.local.te-reo
// @version      1.0.0
// @description  Learn te reo Māori through everyday English reading; choose 100 or 200 vocabulary items.
// @match        https://*/*
// @match        http://*/*
// @run-at       document-idle
// @noframes
// @grant        GM.getValue
// @grant        GM.setValue
// ==/UserScript==

(() => {
  'use strict';
  // Original starter list, ordered for everyday reading, not corpus frequency.
  // Each line is a learning item: English variants separated by |, then Māori.
  // Mixed-language vocabulary only; not a grammatical translation.
  const first = `
dog|dogs;kurī
cat|cats;ngeru
bird|birds;manu
horse|horses;hōiho
sheep;hipi
cow|cows;kau
pig|pigs;poaka
rabbit|rabbits;rāpeti
duck|ducks;parera
chicken|chickens;heihei
fish;ika
food;kai
water;wai
milk;miraka
bread;parāoa
rice;raihi
cheese;tīhi
fruit;huarākau
apple|apples;āporo
banana|bananas;panana
potato|potatoes;riwai
egg|eggs;hēki
coffee;kawhe
tea;tī
sugar;huka
salt;tote
vegetables;huawhenua
seafood;kaimoana
family|families;whānau
child|children;tamariki
baby|babies;pēpi
mother|mothers;whaea
father|fathers;matua
grandmother|grandmothers;kuia
grandfather|grandfathers;koro
friend|friends;hoa
woman|women;wahine
man|men;tāne
person|people;tangata
teacher|teachers;kaiako
student|students;ākonga
school|schools;kura
house|houses;whare
home|homes;kāinga
room|rooms;rūma
bed|beds;moenga
toilet|toilets;wharepaku
bathroom|bathrooms;rūma kaukau
door|doors;tatau
window|windows;matapihi
table|tables;tēpu
chair|chairs;tūru
book|books;pukapuka
pen|pens;pene
pencil|pencils;pene rākau
phone|phones;waea
computer|computers;rorohiko
car|cars;motokā
bicycle|bicycles;pahikara
road|roads;rori
bus|buses;pahi
train|trains;tereina
airplane|aeroplane|airplanes|aeroplanes;waka rererangi
boat|boats;waka
mountain|mountains;maunga
river|rivers;awa
lake|lakes;roto
ocean|oceans;moana
beach|beaches;tātahi
island|islands;moutere
forest|forests;ngahere
tree|trees;rākau
flower|flowers;putiputi
garden|gardens;māra
rain;ua
snow;hukarere
cloud|clouds;kapua
sun;rā
moon;marama
star|stars;whetū
sky;rangi
wind;hau
earthquake|earthquakes;rū whenua
morning;ata
night|nights;pō
day|days;rā
week|weeks;wiki
month|months;marama
year|years;tau
summer;raumati
winter;takurua
springtime;kōanga
autumn;ngahuru
song|songs;waiata
meeting|meetings;hui
community|communities;hapori
name|names;ingoa
money;moni
work;mahi
school holidays;hararei kura
`;
  const second = `
hospital|hospitals;hōhipera
doctor|doctors;tākuta
nurse|nurses;nēhi
medicine|medicines;rongoā
body|bodies;tinana
head|heads;upoko
hair;makawe
eye|eyes;karu
ear|ears;taringa
nose|noses;ihu
mouth|mouths;waha
tooth|teeth;niho
tongue|tongues;arero
hand|hands;ringa
foot|feet;waewae
finger|fingers;matimati
knee|knees;turi
elbow|elbows;tuke
shoulder|shoulders;pokohiwi
stomach|stomachs;puku
heart|hearts;manawa
blood;toto
skin;kiri
bone|bones;kōiwi
clothes;kākahu
shirt|shirts;hāte
shoe|shoes;hū
hat|hats;pōtae
coat|coats;koti
sock|socks;tōkena
trousers;tarau
glasses;mōhiti
bag|bags;pēke
cup|cups;kapu
plate|plates;pereti
spoon|spoons;koko
knife|knives;maripi
fork|forks;paoka
bottle|bottles;pātara
clock|clocks;karaka
watch|watches;karaka ā-ringa
mirror|mirrors;whakaata
soap;hopi
towel|towels;taora
blanket|blankets;paraikete
pillow|pillows;urunga
kitchen|kitchens;kīhini
bedroom|bedrooms;rūma moe
library|libraries;whare pukapuka
shop|shops;toa
supermarket|supermarkets;hokomaha
airport|airports;taunga rererangi
bridge|bridges;piriti
city|cities;tāone nui
village|villages;kāinga
country|countries;whenua
government;kāwanatanga
parliament;pāremata
law|laws;ture
minister|ministers;minita
police;pirihimana
newspaper|newspapers;nūpepa
letter|letters;reta
photograph|photographs;whakaahua
picture|pictures;pikitia
music;puoro
dance|dances;kanikani
story|stories;pakiwaitara
language|languages;reo
prayer|prayers;karakia
gift|gifts;koha
visitor|visitors;manuhiri
ancestor|ancestors;tīpuna
tribe|tribes;iwi
meeting house|meeting houses;wharenui
canoe|canoes;waka
holiday|holidays;hararei
birthday|birthdays;rā whānau
wedding|weddings;mārena
breakfast;parakuihi
lunch;tina
dinner;hapa
carrot|carrots;kāreti
orange|oranges;ārani
lemon|lemons;rēmana
onion|onions;riki
tomato|tomatoes;tōmato
butter;pata
ice cream;aihikirīmi
chocolate;tiakarete
honey;miere
meat;mīti
goat|goats;nanekoti
shark|sharks;mangō
whale|whales;tohorā
dolphin|dolphins;aihe
insect|insects;ngārara
spider|spiders;pūngāwerewere
bee|bees;pī
sand;onepū
`;
  const parse = (s) => s.trim().split('\n').map(line => {
    const [english, maori] = line.split(';');
    return { forms:english.split('|'), maori:maori.trim() };
  });
  const vocab = [...parse(first), ...parse(second)];
  // Common competing senses, idioms and compounds. Exclusion is preferable to
  // confidently teaching a wrong sense. These are heuristics, not full NLP.
  const blocks = {
    fish: /\b(fish for|fish out|fish and chips)\b/i,
    water: /\b(water down|water the|water plants|water garden|under water)\b/i,
    work: /\b(work out|work up|work through|work on|work from|work with|work together|work well|will work|may work|should work|could work|can work|must work|does work|to work|we work|they work|i work|you work|work of art)\b/i,
    train: /\b(train to be|train for|train the|train your|train a|train an|train people|train of thought|to train|will train)\b/i,
    bird: /\b(bird's eye|bird watching)\b/i,
    car: /\b(car park|car parks)\b/i,
    school: /\b(school of fish|school of thought|school somebody|school of)\b/i,
    star: /\b(movie star|pop star|rock star|star player|star rating|star wars|star in|star of|star sign)\b/i,
    milk: /\b(milk the|milk a|milk it)\b/i,
    apple: /\b(apple watch|apple music|apple pay|apple tv|apple store)\b/i,
    cloud: /\b(cloud computing|cloud storage|cloud services|cloud platform)\b/i,
    river: /\b(river bank|river bed)\b/i,
    foot: /\b(on foot|square feet|cubic feet|\d+ feet|\d+ foot|foot the bill|foot of|six feet|three feet)\b/i,
    orange: /\b(orange (?:colour|color|shirt|light|paint|line|dress|sky|hair|card)|bright orange|dark orange|pale orange)\b/i,
    tea: /\b(tea party|tea tree)\b/i,
    chair: /\b(chair of|chair the|chair a|vice chair|chairperson)\b/i,
    table: /\b(table the|table a|table of contents|table tennis|periodic table|turn the tables)\b/i,
    bed: /\b(bed of|river bed|flower bed|sea bed)\b/i,
    book: /\b(book a|book an|book your|book the|book online|to book|book value|books a|books an)\b/i,
    glasses: /\b(glasses of|wine glasses|drinking glasses|two glasses|three glasses)\b/i,
    pen: /\b(pig pen|sheep pen|pen name|pen a|pen the)\b/i,
    shop: /\b(shop online|shop around|shop for|shop at|to shop)\b/i,
    watch: /\b(watch the|watch a|watch an|watch this|watch out|watch for|watching|to watch|will watch|watch how|watch what|watch your)\b/i,
    hand: /\b(on the other hand|at hand|by hand|hand over|hand in|hand out|hand down|hand to|in hand|helping hand|hand of cards)\b/i,
    heart: /\b(heart of|by heart|at heart|heart of gold|heart and soul|heart attack)\b/i,
    head: /\b(head of|head to|head for|head up|head off|head the|head coach|head office|head start|ahead of|head down|headed)\b/i,
    letter: /\b(letter of the alphabet|capital letter|lowercase letter|letter grade)\b/i,
    body: /\b(body of|governing body|regulatory body|body corporate|body text)\b/i,
    country: /\b(country music|country club|country road|cross country)\b/i,
    dance: /\b(to dance|will dance|dancing|dance with|dance to|dance floor)\b/i,
    name: /\b(name the|name a|name an|to name|name of the game|brand name)\b/i,
    meeting: /\b(meeting the|meeting a|meeting your|meeting their|meeting our|meeting with success)\b/i,
    day: /\b(day to day|day care|day off|day after day|day by day)\b/i,
    room: /\b(room for|room to|make room|room temperature)\b/i,
    garden: /\b(to garden|garden variety)\b/i,
    wind: /\b(wind up|wind down|wind the|wind your|to wind|wind a)\b/i,
    story: /\b(two story|three story|second story|first story|storey)\b/i,
    mother: /\b(mother tongue|mother nature|mother board|mother of all)\b/i,
    father: /\b(founding father|father of)\b/i,
    dog: /\b(hot dogs?|dog days|dog tired|dog whistle|dog eat dog)\b/i,
    pig: /\b(guinea pigs?|pig out)\b/i,
    chicken: /\b(chicken out|chicken and egg)\b/i,
    house: /\b(house of representatives|house of commons|house of lords|house the|house a|in house|house arrest|white house)\b/i,
    salt: /\b(salt of the earth|grain of salt|salt the)\b/i,
    minister: /\b(minister to)\b/i,
    bridge: /\b(bridge the|bridge a|bridge gaps?|bridge loan|to bridge)\b/i,
    rain: /\b(rain check|rain on|rain down)\b/i,
    snow: /\b(snowed under|snow job)\b/i,
    duck: /\b(duck down|duck under|duck out|duck the|to duck)\b/i,
    coat: /\b(coat the|coat with|coat of|to coat)\b/i,
    plate: /\b(tectonic plate|license plate|number plate|plate the)\b/i
  };
  // Māori has singular and plural lexical forms for these words.
  const exact = {child:'tamaiti', women:'wāhine', people:'tāngata'};
  const escapeRx = s => s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  function makeMatcher(level) {
    const map = new Map();
    for (const v of vocab.slice(0, level)) for (const f of v.forms) map.set(f, v);
    const terms = [...map.keys()].sort((a,b)=>b.length-a.length).map(escapeRx);
    const rx = terms.length ? new RegExp('(?<![\\p{L}\\p{N}_])(' + terms.join('|') + ')(?![\\p{L}\\p{N}_]|[’\']s\\b)', 'giu') : null;
    return {map,rx};
  }
  const nounOnly = new Set(['work','train','book','watch','shop','hand','head','wind','name','dance','letter','chair','table','water','fish','bridge','duck','coat','salt','rain','snow','meeting','gift','phone','picture','school','house','garden']);
  function matches(text, matcher) {
    if (!matcher.rx) return [];
    const found = [];
    matcher.rx.lastIndex=0;
    for (const m of text.matchAll(matcher.rx)) {
      const key=m[0].toLowerCase(), v=matcher.map.get(key), idx=m.index;
      const before=text.slice(Math.max(0,idx-45),idx), after=text.slice(idx+m[0].length,idx+m[0].length+45);
      const sentenceStart = !before.trim() || /[.!?]\s*["“']?\s*$/.test(before);
      if (m[0] === m[0].toUpperCase() || (m[0] !== key && !sentenceStart)) continue;
      if ((before.endsWith('-') || after.startsWith('-')) || /[’']s\b/i.test(after.slice(0,2))) continue;
      const around=before+m[0]+after;
      const rule=blocks[v.forms[0]];
      if (rule) {
        const conflicts=[...around.matchAll(new RegExp(rule.source,'gi'))];
        if(conflicts.some(x=>x.index<before.length+m[0].length && x.index+x[0].length>before.length))continue;
      }
      // Ambiguous verb/noun: require a preceding noun cue. This is intentionally selective.
      if (nounOnly.has(v.forms[0]) && !/\b(?:the|a|an|my|your|his|her|our|their|its|this|that|these|those|some|any|many|much|no|each|every|two|three|new|old|small|large|big|little)\s+$/i.test(before)) continue;
      if (/\b(?:to|will|would|can|could|may|might|should|must|please)\s+$/i.test(before) && nounOnly.has(v.forms[0])) continue;
      let mi=exact[key]||v.maori;
      if (m[0] !== key) mi=mi.charAt(0).toLocaleUpperCase('mi')+mi.slice(1);
      found.push({idx,end:idx+m[0].length,en:m[0],mi});
    }
    return found;
  }
  // Node test hook; no impact in a browser.
  if (typeof document==='undefined') {
    if(typeof module!=='undefined') module.exports={vocab,makeMatcher,matches};
    return;
  }
  if (window.top!==window.self || !document.body || document.getElementById('reo-immersion-controls')) return;
  const exclude='a,button,input,textarea,select,label,form,pre,code,kbd,script,style,svg,math,[contenteditable]:not([contenteditable="false"]),[role="button"],[role="textbox"],[role="navigation"],[aria-hidden="true"],[translate="no"],[lang^="mi"],.reo-immersion-word,#reo-immersion-controls';
  const wordClass='reo-immersion-word';
  const defaults={level:100,disabledHosts:[]};
  let state={...defaults}, matcher, active=true, queue=new Set(), scheduled=false, observer;
  const host=location.hostname;
  let storageAvailable=false;
  async function load() {
    try {
      if(typeof GM !== 'undefined' && GM.getValue && GM.setValue) {
        state={...defaults,...await GM.getValue('reo-settings',defaults)};
        storageAvailable=true;
      } else {
        state={...defaults,...JSON.parse(localStorage.getItem('reo-local-settings')||'{}')};
      }
    } catch {}
    if(![100,200].includes(state.level)) state.level=100;
    if(!Array.isArray(state.disabledHosts)) state.disabledHosts=[];
  }
  async function save() {
    try {
      if(storageAvailable) await GM.setValue('reo-settings',state);
      else localStorage.setItem('reo-local-settings',JSON.stringify(state));
    } catch {}
  }
  function eligible(node) {
    const p=node.parentElement;
    if(!p || !p.closest('p,article li,main li,blockquote') || p.closest(exclude)) return false;
    const lang=p.closest('[lang]')?.getAttribute('lang');
    if(lang && !/^en(?:-|$)/i.test(lang)) return false;
    if(!node.data.trim() || node.data.length>30000) return false;
    const style=getComputedStyle(p);
    return style.display!=='none' && style.visibility!=='hidden';
  }
  function replace(node) {
    if(!active||!node.isConnected||!eligible(node))return;
    const hits=matches(node.data,matcher);
    if(!hits.length)return;
    let last=0; const fragment=document.createDocumentFragment();
    for(const h of hits) {
      fragment.append(document.createTextNode(node.data.slice(last,h.idx)));
      const span=document.createElement('span');
      span.className=wordClass; span.dataset.en=h.en; span.dataset.mi=h.mi;
      span.lang='mi'; span.tabIndex=0; span.setAttribute('role','button');
      span.setAttribute('aria-label',h.mi+' — tap to show English');
      span.title=h.en; span.textContent=h.mi;
      span.style.cssText='color:inherit;text-decoration:underline dotted #16865b 2px;text-underline-offset:3px;cursor:pointer;';
      fragment.append(span); last=h.end;
    }
    fragment.append(document.createTextNode(node.data.slice(last))); node.replaceWith(fragment);
  }
  function scan(root) {
    if(!active||!root?.isConnected)return;
    if(root.nodeType===Node.TEXT_NODE){replace(root);return;}
    if(root.nodeType!==Node.ELEMENT_NODE||root.closest(exclude))return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    const nodes=[]; while(walker.nextNode())nodes.push(walker.currentNode);
    for(const node of nodes)replace(node);
  }
  function enqueue(node) {
    if(!active)return;
    if(node.nodeType===Node.ELEMENT_NODE && node.closest(exclude))return;
    if(node.nodeType===Node.TEXT_NODE && node.parentElement?.closest(exclude))return;
    queue.add(node);
    if(!scheduled){scheduled=true;setTimeout(flush,150);}
  }
  function flush(){
    scheduled=false;const batch=[...queue];queue.clear();
    if(!active)return;
    observer.disconnect();
    try {for(const node of batch)scan(node);} finally {observe();}
  }
  function observe(){
    observer.observe(document.body,{childList:true,subtree:true,characterData:true});
  }
  function restore(){
    const parents=new Set();
    document.querySelectorAll('.'+wordClass).forEach(w=>{
      parents.add(w.parentNode);w.replaceWith(document.createTextNode(w.dataset.en));
    });
    parents.forEach(p=>p?.normalize());
  }
  function toggleWord(e){
    const w=e.target.closest?.('.'+wordClass);
    if(!w)return;
    e.preventDefault();e.stopPropagation();
    const english=w.lang==='mi';
    w.textContent=english?w.dataset.en:w.dataset.mi;
    w.lang=english?'en':'mi';
    w.setAttribute('aria-label',w.textContent+' — tap to show '+(english?'Māori':'English'));
  }
  function apply(){
    observer.disconnect();queue.clear();restore();
    active=!state.disabledHosts.includes(host);
    matcher=makeMatcher(state.level);
    if(active){scan(document.body);observe();}
  }
  function controls(){
    const el=document.createElement('div');el.id='reo-immersion-controls';
    el.style.cssText='all:initial;position:fixed;right:12px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:2147483647;';
    const root=el.attachShadow({mode:'closed'});
    root.innerHTML='<style>*{box-sizing:border-box}button{font:600 14px system-ui;cursor:pointer;border:1px solid #bdcfc3;border-radius:10px;padding:9px 12px;background:#fff;color:#164b35}button[aria-pressed=true]{background:#164b35;color:white}.panel{font:15px system-ui;color:#172b22;background:#fff;border:1px solid #b5c9bb;border-radius:15px;padding:14px;width:235px;box-shadow:0 6px 24px #0003;margin-bottom:7px}.row{display:flex;gap:6px;margin-top:10px}small{display:block;color:#475e50;margin:9px 0;line-height:1.4}button.launch{float:right;border-radius:999px;background:#164b35;color:white;box-shadow:0 2px 8px #0003}</style><div class="panel" hidden><strong>Te reo immersion</strong><small>Choose how much vocabulary is active. Tap an underlined word to see English.</small><div class="row"><button id="l100">100</button><button id="l200">200</button></div><div class="row"><button id="site"></button></div><small id="scope"></small></div><button class="launch" aria-expanded="false">Te reo</button>';
    const panel=root.querySelector('.panel'), launch=root.querySelector('.launch'), site=root.querySelector('#site');
    function update(){
      root.querySelector('#l100').setAttribute('aria-pressed',String(state.level===100));
      root.querySelector('#l200').setAttribute('aria-pressed',String(state.level===200));
      site.textContent=active?'Pause on this site':'Enable on this site';
      root.querySelector('#scope').textContent=storageAvailable?'Your level is shared across sites.':'Your level is stored for this site.';
    }
    launch.onclick=()=>{panel.hidden=!panel.hidden;launch.setAttribute('aria-expanded',String(!panel.hidden));};
    for(const level of [100,200])root.querySelector('#l'+level).onclick=async()=>{state.level=level;apply();update();await save();};
    site.onclick=async()=>{
      state.disabledHosts=active?[...new Set([...state.disabledHosts,host])]:state.disabledHosts.filter(h=>h!==host);
      apply();update();await save();
    };
    document.body.append(el);update();
  }
  (async()=>{
    await load();
    observer=new MutationObserver(records=>{
      for(const record of records){
        if(record.type==='characterData')enqueue(record.target);
        else for(const node of record.addedNodes)enqueue(node);
      }
    });
    apply();
    document.addEventListener('click',toggleWord,true);
    document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.closest?.('.'+wordClass))toggleWord(e);},true);
    controls();
  })();
})();
