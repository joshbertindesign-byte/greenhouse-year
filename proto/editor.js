// ============ Greenhouse Year: the timeline editor (Josh, Dec 1) ============
// Open the game with ?edit. Everything is pickers and drags, no script. It edits the game's live story data (SDATA, from story.js):
// each change is kept as a draft in this browser (the game uses it whenever ?edit or ?draft is on), "Play test" starts the game from any
// day with it, and "Download story.js" gives the file that replaces proto/story.js to make it permanent.
'use strict';
(()=>{
const DRAFT='ghStoryDraft',PLAY='ghPlay';
const E={si:0,sel:{k:'season'},lib:'trades',undo:[],redo:[],lastKey:null,lastT:0,open:false,saveT:0,popup:null};
// ---------- tiny DOM kit ----------
const h=(tag,a,...kids)=>{const el=document.createElement(tag);for(const k in a||{}){const v=a[k];if(v==null||v===false)continue;
    if(k==='cls')el.className=v;else if(k==='style')el.style.cssText=v;else if(k.startsWith('on'))el[k]=v;else if(k in el&&k!=='list')el[k]=v;else el.setAttribute(k,v);}
  for(const c of kids.flat(9))if(c!=null&&c!==false)el.append(c.nodeType?c:document.createTextNode(String(c)));return el;};
const $e=id=>document.getElementById(id);
const S=()=>SEASONS[E.si];
const dayName=d=>`${S().name} ${d+1}`;
const clone=o=>JSON.parse(JSON.stringify(o));
const charName=k=>!CHARS[k]?k+' (missing)':CHARS[k].narrator?'Narrator':CHARS[k].name||k;
// ---------- the lists pickers choose from ----------
const POT_SH=typeof POT_SHAPES!=='undefined'?POT_SHAPES:Object.keys(SHAPES);
const FOCUS_OPTS=[
  ['In the greenhouse (camera comes in)',[['potbench','the potting bench'],['dial','the thermostat dial'],['heater','the heater-fan'],['rack','the staging rack']]],
  ['On the weather line',[['tl:truck:next','the next pickup'],['tl:trays:next','the next free trays'],['tl:night:cold','the next frosty night'],['tl:goals','the season goals'],['tl:today','today']]],
  ['At the potting bench',[['pot:clip','the clipboard (comes up)'],['pot:mat','the mat'],...[0,1,2,3].map(i=>[`pot:slot:${i}`,`mat spot ${i+1}`]),['pot:piles','the tray piles'],
    ...POT_SH.map(k=>[`pot:pile:${k}`,`the ${k} tray pile`]),...[1,2,3,4,5,6].map(n=>[`pot:bench:${n}`,`bench ${n}`]),['pot:shelf','the plug shelf'],
    ...Object.keys(CROPS).map(k=>[`pot:chip:${k}`,`the ${CROPS[k].n.toLowerCase()} plug`]),['pot:done','the Done potting button'],...[0,1,2,3].map(i=>[`pot:turn:${i}`,`the turn button, spot ${i+1}`])]],
  ['On the thermostat dial, up close',[['dial:heat','the Heat zone'],['dial:cool','the Cool zone'],['dial:off','the Off zone'],['dial:auto','the Auto zone'],['dial:knob','the knob']]]];
const FOCUS_ALL=new Map(FOCUS_OPTS.flatMap(([,a])=>a));
const CAM_OPTS=[['','— none —'],...FOCUS_OPTS[0][1]];
const HL_OPTS=[['','— none —'],['potbench','the potting bench'],['dial','the thermostat dial'],['heater','the heater-fan'],['dial:heat','dial: Heat zone'],['dial:cool','dial: Cool zone'],['dial:off','dial: Off zone']];
const EVENTS=[['pot','the first time the potting bench opens']];
const WX={m:['☀️','mild'],s:['🔆','sunny'],C:['🥶','cold snap'],H:['🔥','heat wave']};
const KINDS=[['talk','💬 Talk'],['tut','❓ Tutorial'],['choice','❔ Choice'],['offer','🛒 Offer'],['check','✔️ Check']];
const kindOf=b=>b.check?'check':b.ask&&b.ask.offer?'offer':b.ask?'choice':b.tut?'tut':'talk';
const ICONS=['star','bench','shelves','cash',...Object.keys(CROPS),'🪵','🌡️','🪴','💐','📦','🌱','🛻','⭐','💰','🧰'];
const knownFlags=()=>{const f=new Set();const add=x=>x&&f.add(x);
  for(const s of SEASONS)for(const b of s.story||[]){(b.unless||[]).forEach(add);(b.needs||[]).forEach(add);if(b.ask&&b.ask.options)b.ask.options.forEach(o=>add(o.flag));}
  for(const k in OFFERS)add(OFFERS[k].flag);return[...f].sort();};
const todText=a=>a<.2?'morning':a<.45?'midday':a<.65?'afternoon':'evening';
// ---------- changes, the draft, undo ----------
function snap(){return JSON.stringify(SDATA);}
function restore(js){const d=JSON.parse(js);for(const k in d){const cur=SDATA[k],nv=d[k];
    if(Array.isArray(cur)){cur.splice(0,cur.length,...nv);}else if(cur&&typeof cur==='object'){for(const kk of Object.keys(cur))delete cur[kk];Object.assign(cur,nv);}else SDATA[k]=nv;}}
// call before changing anything: keys coalesce typing in one field into one undo step
function edit(key,fn,opt={}){const now=Date.now();if(!(key&&key===E.lastKey&&now-E.lastT<1500)){E.undo.push(snap());if(E.undo.length>200)E.undo.shift();E.redo=[];}
  E.lastKey=key;E.lastT=now;fn();changed(opt.re);}
function changed(re){clearTimeout(E.saveT);E.saveT=setTimeout(saveDraft,250);drawTimeline();drawProblems();drawStatus();if(re)drawInspector();drawLibList();}
function saveDraft(){try{localStorage.setItem(DRAFT,snap());}catch(e){}drawStatus();}
function undo(){if(!E.undo.length)return;E.redo.push(snap());restore(E.undo.pop());E.lastKey=null;fixSel();changed(true);}
function redo(){if(!E.redo.length)return;E.undo.push(snap());restore(E.redo.pop());E.lastKey=null;fixSel();changed(true);}
const isDraft=()=>snap()!==JSON.stringify(window.GH_STORY);
// ---------- selection (by path, so it survives undo and reordering) ----------
function selObj(){const s=E.sel,se=S();if(!se)return null;switch(s.k){case'truck':return se.map&&se.map.trucks[s.i];case'trays':return se.map&&se.map.trays[s.i];
  case'beat':return(se.story||[])[s.i];case'scene':return se[s.which];case'season':return se;case'cust':return CUST[s.i]!=null?CUST[s.i]:null;
  case'trade':return TRADES[s.id];case'offer':return OFFERS[s.id];case'upgrade':return UPGRADES[s.id];case'char':return CHARS[s.id];}return null;}
function fixSel(){E.si=Math.min(E.si,SEASONS.length-1);if(selObj()==null)E.sel={k:'season'};}
function select(sel){E.sel=sel;E.lastKey=null;drawTimeline();drawInspector();drawLibList();}
// ---------- styles ----------
const CSS=`
#ed{position:fixed;inset:0;z-index:1000;background:#f3efe4;color:#22302a;font:13px/1.35 system-ui,-apple-system,Segoe UI,sans-serif;display:grid;grid-template-rows:auto 1fr;grid-template-columns:1fr 440px}
#ed[hidden],#edopen[hidden]{display:none}
#ed *{box-sizing:border-box}#ed canvas{position:static!important;display:inline-block;vertical-align:middle}
#ed button{font:600 12px system-ui;border:1.5px solid #8a8370;background:#fff;border-radius:6px;padding:3px 8px;cursor:pointer;color:#22302a}
#ed button:hover{background:#fff6d8}#ed button.on{background:#2f6b45;color:#fff;border-color:#2f6b45}#ed button.go{background:#5cc27c;border-color:#2f6b45}
#ed button.del{border-color:#c0574a;color:#a3392d}#ed button:disabled{opacity:.45;cursor:default}
#ed input,#ed select,#ed textarea{font:13px system-ui;border:1.5px solid #b9b19b;border-radius:5px;padding:3px 5px;background:#fff;color:#22302a}
#ed textarea{width:100%;resize:vertical;min-height:38px}#ed input[type=number]{width:72px}
#edhd{grid-column:1/3;display:flex;gap:8px;align-items:center;padding:6px 10px;background:#2c3b31;color:#fff;flex-wrap:wrap}
#edhd b{font-size:15px;margin-right:6px}#edhd .sp{flex:1}#edhd .st{font-size:12px;opacity:.9}
#edhd .tabs button{border-radius:6px 6px 0 0;margin-right:2px}
#edmain{overflow:auto;padding:8px 10px 40px;min-width:0}
#edins{overflow:auto;border-left:2px solid #2c3b31;background:#fbf9f2;padding:10px 12px 60px}
#edins h3{margin:0 0 8px;font-size:15px}#edins h4{margin:12px 0 4px;font-size:13px;color:#4a5a50;border-bottom:1px solid #ddd5c0}
.edf{display:grid;grid-template-columns:118px 1fr;gap:6px;align-items:center;margin:5px 0}.edf>label{font-weight:600;color:#4a5a50}
.edhint{font-size:11px;color:#77806f;margin:2px 0 6px}
.edbox{border:1.5px solid #d6cdb4;border-radius:8px;padding:6px 8px;margin:6px 0;background:#fff}
.edrow{display:flex;gap:5px;align-items:center;flex-wrap:wrap;margin:3px 0}
#edtl{display:grid;border:1.5px solid #b9b19b;border-radius:6px;background:#fff;width:100%;user-select:none}
#edtl .c{min-width:0;border-right:1px solid #e6dfcb;border-bottom:1px solid #e6dfcb;padding:3px;min-height:30px;position:relative}
#edtl .lab{position:sticky;left:0;z-index:2;background:#ece6d4;font-weight:700;padding:5px 6px;color:#3b4a40}
#edtl .dh{background:#f6f1e2;font-weight:700;text-align:center;font-size:12px}
#edtl .c.over{background:#fff3c4}
#edtl .add{position:absolute;right:2px;bottom:2px;opacity:0;padding:0 5px;font-size:12px;line-height:16px}#edtl .c:hover .add{opacity:1}
.ch{display:block;border:1.5px solid #8a8370;border-radius:6px;padding:2px 4px;margin:0 0 3px;background:#fffdf6;cursor:grab;font-size:11px;line-height:1.25;overflow:hidden}
.ch.sel{outline:3px solid #2f8a4e;outline-offset:0}.ch.trade{border-color:#d9a21b;background:#fff4d0}.ch.tut{border-color:#d9a21b;background:#fff8e0}
.ch .t{font-weight:700}.ch .s{color:#5d6a60}
.wxb{display:block;width:100%;text-align:left;border:none!important;background:none!important;padding:1px 2px!important;font-size:12px!important}
.wxb:hover{background:#fff3c4!important}
#edpop{position:fixed;z-index:1100;background:#fff;border:2px solid #2c3b31;border-radius:8px;padding:6px;box-shadow:0 6px 20px rgba(0,0,0,.25);display:flex;flex-direction:column;gap:3px}
.edsec{margin:12px 0 4px;font-weight:800;color:#2c3b31;font-size:13px;display:flex;gap:8px;align-items:center}
.edcards{display:flex;gap:8px;flex-wrap:wrap}.edcard{border:1.5px solid #8a8370;border-radius:8px;padding:6px 8px;background:#fff;cursor:pointer;min-width:180px;max-width:260px}
.edcard.sel{outline:3px solid #2f8a4e}.edcard .t{font-weight:700}.edcard .s{font-size:11px;color:#5d6a60}
.edprob{font-size:12px;padding:2px 6px;border-radius:5px;cursor:pointer;margin:1px 0;background:#fff0ec;color:#8a2c20}.edprob.w{background:#fff8e0;color:#6b5210}.edprob:hover{text-decoration:underline}
.edtag{display:inline-flex;gap:3px;align-items:center;background:#e7efe2;border:1px solid #9fb59a;border-radius:10px;padding:0 4px 0 7px;font-size:12px}
.edtag b{cursor:pointer;color:#8a2c20;padding:0 3px}
.edico{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border:1.5px solid #c8bfa6;border-radius:6px;background:#fff;cursor:pointer;margin:1px}
.edico.on{border-color:#2f6b45;background:#e2f2e4;outline:2px solid #2f6b45}
.edsh{display:inline-flex;flex-direction:column;align-items:center;gap:2px;border:1.5px solid #d6cdb4;border-radius:6px;padding:4px;margin:2px;background:#fff;min-width:64px}
.edsh.has{border-color:#2f6b45;background:#eef7ee}
#edopen{position:fixed;left:8px;bottom:8px;z-index:999;font:800 14px system-ui;background:#2c3b31;color:#fff;border:2px solid #fff;border-radius:10px;padding:8px 12px;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.3)}
.edplay{display:flex;gap:6px;align-items:center;flex-wrap:wrap;background:#e9f3e6;border:1.5px solid #9fb59a;border-radius:8px;padding:6px 8px;margin:0 0 8px}
`;
// ---------- small pickers ----------
function selectEl(opts,val,on,{groups}={}){const s=h('select',{onchange:()=>on(s.value)});
  const add=(p,[v,l])=>{const o=h('option',{value:v},l);if(String(v)===String(val??''))o.selected=true;p.append(o);};
  if(groups)for(const[g,a]of opts){const og=h('optgroup',{label:g});a.forEach(x=>add(og,x));s.append(og);}else opts.forEach(x=>add(s,x));
  if(val!=null&&val!==''&&![...s.options].some(o=>o.value===String(val))){const o=h('option',{value:val},`${val} (unknown)`);o.selected=true;s.append(o);}return s;}
function numEl(val,on,o={}){const i=h('input',{type:'number',value:val??'',step:o.step||1,min:o.min,max:o.max,placeholder:o.ph||''});
  i.oninput=()=>{if(i.value===''){if(o.blank)on(null);return;}on(+i.value);};if(o.w)i.style.width=o.w;return i;}
function textEl(val,on,o={}){const i=h(o.area?'textarea':'input',{value:val??'',placeholder:o.ph||''});if(o.list)i.setAttribute('list',o.list);i.oninput=()=>on(i.value);if(o.w)i.style.width=o.w;if(o.rows)i.rows=o.rows;return i;}
function checkEl(val,on,label){const i=h('input',{type:'checkbox',checked:!!val,onchange:()=>on(i.checked)});return h('label',{style:'display:inline-flex;gap:4px;align-items:center;font-weight:600'},i,label);}
const field=(label,...el)=>h('div',{cls:'edf'},h('label',{},label),h('div',{cls:'edrow',style:'margin:0'},...el));
function cropCanvas(k,s=22){const c=h('canvas',{width:s*2,height:s*2,style:`width:${s}px;height:${s}px`});const x=c.getContext('2d');x.scale(2,2);try{drawIcon(x,k,s/2,s/2,s*.9);}catch(e){}return c;}
function iconCanvas(ic,s=26){const c=h('canvas',{width:s*2,height:s*2,style:`width:${s}px;height:${s}px`});const x=c.getContext('2d');x.scale(2,2);try{goalIcon(x,ic,s/2,s/2,s*.38);}catch(e){}return c;}
function shapeCanvas(k,cs=8){const sh=SHAPES[k],w=Math.max(...sh.map(a=>a[0]))+1,hh=Math.max(...sh.map(a=>a[1]))+1,c=h('canvas',{width:w*cs*2,height:hh*cs*2,style:`width:${w*cs}px;height:${hh*cs}px`});
  const x=c.getContext('2d');x.scale(2,2);for(const[a,b]of sh){x.fillStyle='#24272a';x.fillRect(a*cs+.5,b*cs+.5,cs-1,cs-1);x.fillStyle='#6b4f36';x.beginPath();x.arc(a*cs+cs/2,b*cs+cs/2,cs*.25,0,7);x.fill();}return c;}
function iconPicker(val,on){const wrap=h('div',{});const draw=()=>{wrap.innerHTML='';
    const row=h('div',{cls:'edrow'});for(const ic of ICONS){const b=h('span',{cls:'edico'+(ic===val?' on':''),title:ic,onclick:()=>{val=ic;on(ic);draw();}},iconCanvas(ic));row.append(b);}
    wrap.append(row,h('div',{cls:'edrow'},'or any emoji:',textEl(ICONS.includes(val)?'':val,v=>{if(v){val=v;on(v);}},{w:'70px',ph:'🌼'}),'now:',iconCanvas(val||'?',30)));};draw();return wrap;}
// a list of tags (flags, upgrades): chips with ×, and a picker or text box to add one
function tagsEl(arr,on,{opts,list,ph}={}){const w=h('div',{cls:'edrow'});const a=(arr||[]).slice();
  for(const t of a)w.append(h('span',{cls:'edtag'},opts?(opts.find(o=>o[0]===t)||[t,t])[1]:t,h('b',{title:'remove',onclick:()=>on(a.filter(x=>x!==t))},'×')));
  if(opts){const left=opts.filter(o=>!a.includes(o[0]));if(left.length)w.append(selectEl([['','+ add…'],...left],'',v=>{if(v)on([...a,v]);}));}
  else{const i=h('input',{placeholder:ph||'+ add',style:'width:120px'});if(list)i.setAttribute('list',list);i.onkeydown=e=>{if(e.key==='Enter'&&i.value.trim()){on([...a,i.value.trim()]);}};
    i.onchange=()=>{if(i.value.trim())on([...a,i.value.trim()]);};w.append(i);}
  return w;}
// lines: each a text box; with focus, each line can point at one thing while it's said
function linesEl(arr,key,{focus}={}){const box=h('div',{});const L=arr;
  L.forEach((l,i)=>{const say=typeof l==='string'?l:l.say,fo=typeof l==='object'?l.focus:'';
    const set=(s,f)=>{L[i]=f?{say:s,focus:f}:s;};
    const ta=textEl(say,v=>edit(`${key}.${i}`,()=>set(v,typeof L[i]==='object'?L[i].focus:'')),{area:1,rows:2});
    const row=h('div',{cls:'edbox',style:'padding:4px 6px'},h('div',{cls:'edrow',style:'justify-content:space-between'},h('b',{},`line ${i+1}`),
      h('span',{},h('button',{disabled:i===0,onclick:()=>edit(null,()=>{[L[i-1],L[i]]=[L[i],L[i-1]];},{re:1})},'↑'),' ',h('button',{disabled:i===L.length-1,onclick:()=>edit(null,()=>{[L[i+1],L[i]]=[L[i],L[i+1]];},{re:1})},'↓'),' ',
        h('button',{cls:'del',onclick:()=>edit(null,()=>L.splice(i,1),{re:1})},'✕'))),ta);
    if(focus)row.append(h('div',{cls:'edrow'},'points at:',selectEl([['','— nothing —'],...FOCUS_OPTS.flatMap(([g,a])=>a.map(([v,l])=>[v,`${g.split(' (')[0]}: ${l}`]))],fo,v=>edit(null,()=>set(typeof L[i]==='string'?L[i]:L[i].say,v)))));
    box.append(row);});
  box.append(h('button',{onclick:()=>edit(null,()=>L.push(''),{re:1})},'+ line'));return box;}
// conditions {v,min,max,of/is}: what a check or a scene beat's "when" tests
function condsEl(owner,prop,key,keep){const box=h('div',{});const C=owner[prop]||[];const put=()=>{if(C.length||keep)owner[prop]=C;else delete owner[prop];};
  C.forEach((c,i)=>{const V=VARS[c.v];const op=c.min!=null&&c.max!=null?'between':c.max!=null?'max':'min';
    const row=h('div',{cls:'edrow edbox',style:'padding:4px 6px'});
    row.append(selectEl(Object.keys(VARS).filter(k=>VARS[k].n).map(k=>[k,VARS[k].n]),c.v,v=>edit(null,()=>{C[i]={v,min:1};},{re:1})));
    if(c.v==='standing')row.append('of',selectEl([['','the lowest customer'],...CUST.map(n=>[n,n])],c.of||'',v=>edit(null,()=>{if(v)c.of=v;else delete c.of;})));
    if(c.v==='flag')row.append('flag',textEl(c.is,v=>edit(`${key}.${i}.is`,()=>{c.is=v;}),{list:'edflags',w:'110px'}));
    if(c.v==='offer')row.append('offer',selectEl(Object.keys(OFFERS).map(k=>[k,k]),c.is,v=>edit(null,()=>{c.is=v;})));
    if(c.v==='owns')row.append('upgrade',selectEl(Object.keys(UPGRADES).map(k=>[k,UPGRADES[k].name]),c.is,v=>edit(null,()=>{c.is=v;})));
    const yesno=c.v==='flag'||c.v==='offer'||c.v==='owns';
    if(yesno)row.append(selectEl([['1','is yes'],['0','is no']],c.max===0?'0':'1',v=>edit(null,()=>{if(v==='1'){c.min=1;delete c.max;}else{c.max=0;delete c.min;}})));
    else{row.append(selectEl([['min','at least'],['max','at most'],['between','between']],op,v=>edit(null,()=>{const a=c.min??c.max??0;delete c.min;delete c.max;if(v==='min')c.min=a;else if(v==='max')c.max=a;else{c.min=a;c.max=a;}},{re:1})));
      if(c.min!=null)row.append(numEl(c.min,v=>edit(`${key}.${i}.min`,()=>{c.min=v;}),{step:'any'}));
      if(c.min!=null&&c.max!=null)row.append('and');
      if(c.max!=null)row.append(numEl(c.max,v=>edit(`${key}.${i}.max`,()=>{c.max=v;}),{step:'any'}));}
    row.append(h('button',{cls:'del',onclick:()=>edit(null,()=>{C.splice(i,1);put();},{re:1})},'✕'));box.append(row);});
  box.append(h('button',{onclick:()=>edit(null,()=>{C.push({v:'cash',min:100});put();},{re:1})},'+ condition'));return box;}
const dayOpts=()=>Array.from({length:S().days},(_,d)=>[d,dayName(d)]);
const whoOpts=()=>Object.keys(CHARS).map(k=>[k,charName(k)]);
// ---------- the season's weather (one token per day) ----------
function wxTokens(se){const t=((se.map&&se.map.weather)||'').trim().split(/\s+/).filter(Boolean);while(t.length<se.days)t.push('m');return t.slice(0,se.days);}
function setWx(d,fn){const se=S();edit(null,()=>{const t=wxTokens(se);t[d]=fn(t[d]);se.map.weather=t.join(' ');});}
function popup(x,y,items){closePop();const p=h('div',{id:'edpop',style:`left:${x}px;top:${y}px`});for(const[l,f]of items)p.append(h('button',{onclick:()=>{closePop();f();}},l));document.body.append(p);E.popup=p;
  setTimeout(()=>addEventListener('pointerdown',closeOut,{once:false}),0);}
function closeOut(e){if(E.popup&&!E.popup.contains(e.target))closePop();}
function closePop(){if(E.popup){E.popup.remove();E.popup=null;removeEventListener('pointerdown',closeOut);}}
// ---------- building it ----------
function build(){document.head.append(h('style',{},CSS));
  const ed=h('div',{id:'ed',hidden:true},
    h('div',{id:'edhd'},h('b',{},'✎ Timeline editor'),h('span',{cls:'tabs',id:'edtabs'}),
      h('button',{onclick:undo,title:'Undo (Ctrl+Z)'},'↶ Undo'),h('button',{onclick:redo,title:'Redo (Ctrl+Shift+Z)'},'↷ Redo'),
      h('span',{cls:'sp'}),h('span',{cls:'st',id:'edst'}),
      h('button',{onclick:download,cls:'go'},'⬇ Download story.js'),h('button',{onclick:copyFile},'Copy'),
      h('button',{cls:'del',onclick:discard},'Discard draft'),h('button',{onclick:()=>show(false)},'Close ✕')),
    h('div',{id:'edmain'}),h('div',{id:'edins'}));
  document.body.append(ed,h('datalist',{id:'edflags'}),h('button',{id:'edopen',onclick:()=>show(true)},'✎ Editor'));
  addEventListener('keydown',e=>{if(!E.open)return;const tg=e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA')return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo();}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();redo();}});}
function show(on){E.open=on;$e('ed').hidden=!on;$e('edopen').hidden=on;
  if(typeof G!=='undefined'&&G){if(on){E.wasPaused=G.paused;G.paused=true;}else G.paused=!!E.wasPaused;}
  if(on)drawAll();}
function drawAll(){fixSel();drawTabs();drawMain();drawInspector();drawStatus();}
function drawTabs(){const t=$e('edtabs');t.innerHTML='';SEASONS.forEach((se,i)=>t.append(h('button',{cls:i===E.si?'on':'',onclick:()=>{E.si=i;E.sel={k:'season'};drawAll();}},se.name)));
  t.append(h('button',{title:'Add a season',onclick:addSeason},'+ season'));}
function drawStatus(){const d=isDraft();$e('edst').textContent=d?'● Draft: changed from story.js (kept in this browser)':'✓ Same as story.js';
  const dl=$e('edflags');if(dl){dl.innerHTML='';knownFlags().forEach(f=>dl.append(h('option',{value:f})));}}
function drawMain(){const m=$e('edmain');m.innerHTML='';const se=S();
  m.append(playBar());
  m.append(h('div',{cls:'edsec'},`${se.name}: ${se.days} days`,h('button',{onclick:()=>select({k:'season'})},'⚙ Season settings')));
  if(!se.map){m.append(h('div',{cls:'edbox'},'This season has no fixed map (it rolls a random one). ',h('button',{onclick:()=>edit(null,()=>{se.map={weather:Array(se.days).fill('m').join(' '),trucks:[],trays:[]};},{re:1})},'Give it a fixed map')));}
  m.append(h('div',{id:'edtlwrap',style:'overflow-x:auto;padding-bottom:6px'}));drawTimeline();
  m.append(h('div',{cls:'edsec'},'Scenes between seasons'),h('div',{cls:'edcards',id:'edscenes'}));
  m.append(h('div',{cls:'edsec'},'Problems',h('span',{id:'edpn',style:'font-weight:600;color:#77806f'})),h('div',{id:'edprobs'}));
  m.append(h('div',{cls:'edsec'},'Library',h('span',{id:'edlibtabs'})),h('div',{id:'edlib'}));
  drawScenes();drawProblems();drawLibList();}
// the play test: which day, with what; saved, then the game restarts into it
function playBar(){let P={};try{P=JSON.parse(localStorage.getItem(PLAY)||'{}');}catch(e){}
  const se=S(),st={si:E.si,day:P.si===E.si?P.day||0:0,cash:P.si===E.si?P.cash??'':'',owned:P.owned||[],flags:P.flags||[],notut:!!P.notut,scene:!!P.scene};
  const own=h('span',{}),fl=h('span',{});const redraw=()=>{own.innerHTML='';own.append(tagsEl(st.owned,v=>{st.owned=v;redraw();},{opts:Object.keys(UPGRADES).map(k=>[k,UPGRADES[k].name])}));
    fl.innerHTML='';fl.append(tagsEl(st.flags,v=>{st.flags=v;redraw();},{list:'edflags',ph:'+ flag'}));};redraw();
  return h('div',{cls:'edplay'},h('b',{},'▶ Play test'),'from',selectEl(dayOpts(),st.day,v=>st.day=+v),
    'cash',numEl(st.cash,v=>st.cash=v,{blank:1,ph:String(se.startCash??'carried')}),'own:',own,'flags:',fl,
    checkEl(st.notut,v=>st.notut=v,'skip tutorials'),checkEl(st.scene,v=>st.scene=v,'opening scene (day 1 only)'),
    h('button',{cls:'go',onclick:()=>{saveDraft();try{localStorage.setItem(PLAY,JSON.stringify(st));}catch(e){}
      const q=new URLSearchParams(location.search);q.delete('play');q.set('edit','');q.set('play','');location.search=q.toString().replace(/=(&|$)/g,'$1');}},'▶ Play'));}
// ---------- the timeline: a column per day; lanes for weather, pickups, free trays and story beats ----------
function drawTimeline(){const w=$e('edtlwrap');if(!w)return;w.innerHTML='';const se=S(),D=se.days,M=se.map;
  const g=h('div',{id:'edtl',style:`grid-template-columns:110px repeat(${D},minmax(92px,1fr))`});
  const lane=(name,sub)=>g.append(h('div',{cls:'c lab'},name,sub?h('div',{style:'font-weight:400;font-size:11px'},sub):null));
  lane('');for(let d=0;d<D;d++)g.append(h('div',{cls:'c dh'},dayName(d)));
  if(M){const t=wxTokens(se);
    lane('Weather','day / night');
    for(let d=0;d<D;d++){const k=t[d][0],fr=t[d].includes('*');const cell=h('div',{cls:'c',style:k==='C'?'background:#e8f1fb':k==='H'?'background:#fdeee0':''});
      cell.append(h('button',{cls:'wxb',title:'the day: click to change',onclick:e=>popup(e.clientX,e.clientY,Object.entries(WX).map(([kk,[ic,n]])=>[`${ic} ${n}`,()=>setWx(d,o=>kk+(o.includes('*')?'*':''))]))},`${WX[k]?WX[k][0]:'?'} ${WX[k]?WX[k][1]:k}`),
        h('button',{cls:'wxb',title:'the night: click for frost on / off',onclick:()=>setWx(d,o=>o.includes('*')?o.replace('*',''):o+'*')},fr?'🌙❄️ frosty':'🌙 mild'));g.append(cell);}
    lane('Pickups','drag to move');for(let d=0;d<D;d++){const cell=dropCell(d,'truck');
      M.trucks.forEach((tr,i)=>{if(tr.day!==d)return;const T=tr.trade&&TRADES[tr.trade];
        cell.append(chip('truck',i,`${T?'🪵':'🛻'} ${tr.cust}`,tr.wants.map(([c,n])=>`${n} ${(CROPS[c]||{n:c}).n.toLowerCase()}`).join(', ')+(T?` · trade: ${(UPGRADES[T.gives]||{name:T.gives}).name}`:''),T?'trade':''));});
      cell.append(h('button',{cls:'add',title:'add a pickup',onclick:()=>edit(null,()=>{const o={day:d,cust:CUST[0],wants:[['pansy',4]]};M.trucks.push(o);sortTrucks();E.sel={k:'truck',i:M.trucks.indexOf(o)};},{re:1})},'+'));g.append(cell);}
    lane('Free trays','drag to move');for(let d=0;d<D;d++){const cell=dropCell(d,'trays');
      M.trays.forEach((ty,i)=>{if(ty.day!==d)return;const n=Object.values(ty.add).reduce((a,b)=>a+b,0);
        cell.append(chip('trays',i,`📦 ${n} tray${n===1?'':'s'}`,Object.entries(ty.add).filter(([,v])=>v).map(([k,v])=>v>1?`${k}×${v}`:k).join(' ')));});
      cell.append(h('button',{cls:'add',title:'add a delivery',onclick:()=>edit(null,()=>{const o={day:d,add:{duo:1}};M.trays.push(o);M.trays.sort((a,b)=>a.day-b.day);E.sel={k:'trays',i:M.trays.indexOf(o)};},{re:1})},'+'));g.append(cell);}}
  lane('Story beats','drag to move');const st=se.story||(se.story=[]);
  for(let d=0;d<D;d++){const cell=dropCell(d,'beat');
    st.map((b,i)=>[b,i]).filter(([b])=>!b.on&&Math.floor(b.day||0)===d).sort((a,b)=>(a[0].at||0)-(b[0].at||0)).forEach(([b,i])=>cell.append(beatChip(b,i)));
    cell.append(h('button',{cls:'add',title:'add a story beat',onclick:()=>newBeat({day:d,at:.2})},'+'));g.append(cell);}
  w.append(g);
  const ev=st.map((b,i)=>[b,i]).filter(([b])=>b.on);
  w.append(h('div',{cls:'edrow',style:'margin-top:6px'},h('b',{},'When something happens:'),...ev.map(([b,i])=>{const c=beatChip(b,i);c.style.display='inline-block';c.draggable=false;return c;}),
    h('button',{onclick:()=>newBeat({on:'pot'})},'+ beat on an event')));
  drawScenes();}
function beatChip(b,i){const k=kindOf(b),ic={talk:'💬',tut:'❓',choice:'❔',offer:'🛒',check:'✔️'}[k],l0=(b.lines||[])[0],tx=l0?LTXT(l0):(b.ask&&b.ask.q)||'';
  const extra=[b.opens?`opens ${b.opens}`:'',b.final?'last chance':'',b.on?`on: ${b.on}`:todText(b.at||0)].filter(Boolean).join(' · ');
  return chip('beat',i,`${ic} ${charName(b.who)}`,`${tx.slice(0,46)}${tx.length>46?'…':''}`+(extra?`\n${extra}`:''),k==='tut'||beatReqE(b)?'tut':'');}
const beatReqE=b=>!!(b.required||b.opens&&TRADES[b.opens]&&TRADES[b.opens].required||b.check&&b.final||(b.ask&&b.ask.offer&&OFFERS[b.ask.offer]&&OFFERS[b.ask.offer].required));
function chip(k,i,t,s,cls){const sel=E.sel.k===k&&E.sel.i===i;const c=h('div',{cls:`ch ${cls||''} ${sel?'sel':''}`,draggable:true,onclick:e=>{e.stopPropagation();select({k,i});}},h('div',{cls:'t'},t),h('div',{cls:'s',style:'white-space:pre-line'},s));
  c.ondragstart=e=>{e.dataTransfer.setData('text/plain',JSON.stringify({k,i}));e.dataTransfer.effectAllowed='move';};return c;}
function dropCell(d,k){const c=h('div',{cls:'c'});c.ondragover=e=>{e.preventDefault();c.classList.add('over');};c.ondragleave=()=>c.classList.remove('over');
  c.ondrop=e=>{e.preventDefault();c.classList.remove('over');let m;try{m=JSON.parse(e.dataTransfer.getData('text/plain'));}catch(er){return;}if(m.k!==k)return;moveTo(m,d);};return c;}
function moveTo(m,d){const se=S();edit(null,()=>{
  if(m.k==='truck'){const o=se.map.trucks[m.i];o.day=d;sortTrucks();E.sel={k:'truck',i:se.map.trucks.indexOf(o)};}
  if(m.k==='trays'){const o=se.map.trays[m.i];o.day=d;se.map.trays.sort((a,b)=>a.day-b.day);E.sel={k:'trays',i:se.map.trays.indexOf(o)};}
  if(m.k==='beat'){const o=se.story[m.i];o.day=d;E.sel={k:'beat',i:m.i};}},{re:1});}
function sortTrucks(){const M=S().map;const s=M.trucks.map((t,i)=>[t,i]).sort((a,b)=>a[0].day-b[0].day||a[1]-b[1]).map(x=>x[0]);M.trucks.splice(0,M.trucks.length,...s);}
function newBeat(pos){const se=S(),st=se.story||(se.story=[]);let n=st.length+1,id;do id=`beat-${n++}`;while(SEASONS.some(s=>(s.story||[]).some(b=>b.id===id)));
  edit(null,()=>{const b={id,...pos,who:Object.keys(CHARS).find(k=>!CHARS[k].narrator)||'narrator',lines:['']};if(b.on)delete b.day;st.push(b);E.sel={k:'beat',i:st.length-1};},{re:1});}
function drawScenes(){const w=$e('edscenes');if(!w)return;w.innerHTML='';const se=S();
  for(const which of['before','after']){const sc=se[which];const sel=E.sel.k==='scene'&&E.sel.which===which;
    w.append(h('div',{cls:'edcard'+(sel?' sel':''),onclick:()=>{if(!se[which])edit(null,()=>{se[which]={title:se.name,sub:'',bg:['#eef2e4','#f4ead8'],beats:[]};});select({k:'scene',which});}},
      h('div',{cls:'t'},which==='before'?'🎬 Before the season (opening)':'🎬 After the season (closing)'),
      h('div',{cls:'s'},sc?`“${sc.title}” · ${sc.sub||''} · ${(sc.beats||[]).length} beat${(sc.beats||[]).length===1?'':'s'}`:'none yet: click to add')));}}
// ---------- the inspector: a form for whatever is selected ----------
function drawInspector(){const p=$e('edins');if(!p)return;p.innerHTML='';const o=selObj(),s=E.sel;if(o==null){p.append(h('div',{},'Nothing selected.'));return;}
  ({season:insSeason,truck:insTruck,trays:insTrays,beat:insBeat,scene:insScene,trade:insTrade,offer:insOffer,upgrade:insUpgrade,char:insChar,cust:insCust})[s.k](p,o);}
const del=(label,fn)=>h('div',{style:'margin-top:14px'},h('button',{cls:'del',onclick:()=>{if(confirm(`Delete ${label}?`)){edit(null,fn);E.sel={k:'season'};drawAll();}}},`🗑 Delete ${label}`));
function insSeason(p,se){p.append(h('h3',{},`⚙ ${se.name}`));
  p.append(field('Name',textEl(se.name,v=>edit('s.name',()=>{se.name=v;drawTabs();}))),field('Id',textEl(se.id,v=>edit('s.id',()=>{se.id=v;}))),
    field('Days',numEl(se.days,v=>{if(v>=3&&v<=60)edit('s.days',()=>{se.days=v;if(se.map)se.map.weather=wxTokens(se).join(' ');});},{min:3,max:60})),
    h('div',{cls:'edhint'},'Things set past the last day are listed under Problems.'),
    field('Crop week',numEl(se.week,v=>edit('s.week',()=>{se.week=v;}),{step:.25,min:.25}),'days per crop "week" of growing'),
    field('Start cash',numEl(se.startCash,v=>edit('s.cash',()=>{if(v==null)delete se.startCash;else se.startCash=v;}),{blank:1,ph:'carried'}),E.si?'(later seasons carry cash over; blank = carry)':'(the first season)'),
    h('h4',{},'Best Homes and Gardens'),
    field('Full-marks profit',numEl((se.magazine||{}).profit,v=>edit('s.mp',()=>{se.magazine=se.magazine||{};se.magazine.profit=v;}),{step:10})),
    field('Stars needed',selectEl([['','none (no requirement)'],[1,'1★'],[2,'2★'],[3,'3★'],[4,'4★'],[5,'5★']],(se.magazine||{}).need??'',v=>edit(null,()=>{se.magazine=se.magazine||{};if(v)se.magazine.need=+v;else delete se.magazine.need;}))),
    h('h4',{},'This season'),
    h('div',{cls:'edrow'},h('button',{disabled:E.si===0,onclick:()=>moveSeason(-1)},'◀ move earlier'),h('button',{disabled:E.si===SEASONS.length-1,onclick:()=>moveSeason(1)},'move later ▶'),
      h('button',{onclick:()=>{edit(null,()=>{const c=clone(se);c.id+='-copy';c.name+=' copy';for(const b of c.story||[])b.id+='-copy';SEASONS.splice(E.si+1,0,c);});E.si++;drawAll();}},'Duplicate')),
    h('div',{cls:'edhint'},'The random-season settings (for ?seed=) are kept as they are.'));
  if(SEASONS.length>1)p.append(del(`the season “${se.name}”`,()=>{SEASONS.splice(E.si,1);E.si=Math.max(0,E.si-1);}));}
function moveSeason(dir){const i=E.si,j=i+dir;edit(null,()=>{[SEASONS[i],SEASONS[j]]=[SEASONS[j],SEASONS[i]];});E.si=j;drawAll();}
function addSeason(){const last=SEASONS[SEASONS.length-1],n=SEASONS.length+1;
  edit(null,()=>SEASONS.push({id:`season-${n}`,name:`Season ${n}`,days:15,week:1,weather:clone(last.weather),trucks:clone(last.trucks),trays:clone(last.trays),magazine:{profit:400,need:3},
    map:{weather:Array(15).fill('m').join(' '),trucks:[],trays:[{day:0,add:{duo:1,tri:1,sq:1}}]},story:[],
    before:{title:`Season ${n}`,sub:`Chapter ${n}`,bg:['#eef2e4','#f4ead8'],beats:[]},after:{title:`Season ${n} is done`,sub:'Between seasons',bg:['#f3e7cf','#e9eedc'],beats:[]}}));
  E.si=SEASONS.length-1;E.sel={k:'season'};drawAll();}
function insTruck(p,tr){const M=S().map;p.append(h('h3',{},`🛻 Pickup: ${tr.cust}`));
  const T=tr.trade;
  p.append(field('Day',selectEl(dayOpts(),tr.day,v=>edit(null,()=>{tr.day=+v;sortTrucks();E.sel.i=M.trucks.indexOf(tr);},{re:1})),h('span',{cls:'edhint'},'pulls up a third of the way into the day')),
    field('Kind',selectEl([['sale','a customer buying'],['trade','a trade (pays in an upgrade)']],T?'trade':'sale',v=>edit(null,()=>{if(v==='trade'){const id=Object.keys(TRADES)[0];if(!id){alert('Make a trade in the Library first.');return;}
      tr.trade=id;tr.who=TRADES[id].who;tr.cust=charName(tr.who);}else{delete tr.trade;delete tr.who;tr.cust=CUST[0];}},{re:1}))));
  if(T){p.append(field('Trade',selectEl(Object.keys(TRADES).map(k=>[k,`${k}: ${charName(TRADES[k].who)} → ${(UPGRADES[TRADES[k].gives]||{name:TRADES[k].gives}).name}`]),tr.trade,v=>edit(null,()=>{tr.trade=v;tr.who=TRADES[v].who;tr.cust=charName(tr.who);},{re:1}))),
      h('div',{cls:'edhint'},'Hidden until a story beat opens this trade (set “Opens” on a beat).'));}
  else p.append(field('Customer',selectEl(CUST.map(n=>[n,n]),tr.cust,v=>edit(null,()=>{tr.cust=v;},{re:1}))));
  p.append(h('h4',{},'Wants'));
  tr.wants.forEach((w,i)=>p.append(h('div',{cls:'edrow'},cropCanvas(w[0]),selectEl(Object.keys(CROPS).map(k=>[k,CROPS[k].n]),w[0],v=>edit(null,()=>{w[0]=v;},{re:1})),
    numEl(w[1],v=>edit(`w${i}`,()=>{w[1]=Math.max(1,v|0);}),{min:1}),'flowers',h('button',{cls:'del',disabled:tr.wants.length<2,onclick:()=>edit(null,()=>tr.wants.splice(i,1),{re:1})},'✕'))));
  p.append(h('button',{onclick:()=>edit(null,()=>tr.wants.push([Object.keys(CROPS).find(k=>!tr.wants.some(w=>w[0]===k))||'pansy',3]),{re:1})},'+ crop'));
  p.append(del('this pickup',()=>M.trucks.splice(M.trucks.indexOf(tr),1)));}
function insTrays(p,ty){const M=S().map;p.append(h('h3',{},'📦 Free trays'));
  p.append(field('Day',selectEl(dayOpts(),ty.day,v=>edit(null,()=>{ty.day=+v;M.trays.sort((a,b)=>a.day-b.day);E.sel.i=M.trays.indexOf(ty);},{re:1})),h('span',{cls:'edhint'},'arrive that morning (day 1: already there)')));
  p.append(h('h4',{},'Trays in this delivery'));const box=h('div',{cls:'edrow'});
  for(const k of POT_SH){const n=ty.add[k]||0;box.append(h('div',{cls:'edsh'+(n?' has':'')},shapeCanvas(k,9),h('div',{style:'font-size:11px'},`${k} · ${SHAPES[k].length} plants`),
    h('div',{cls:'edrow',style:'margin:0'},h('button',{disabled:!n,onclick:()=>edit(null,()=>{if(n>1)ty.add[k]=n-1;else delete ty.add[k];},{re:1})},'−'),h('b',{},n),h('button',{onclick:()=>edit(null,()=>{ty.add[k]=n+1;},{re:1})},'+'))));}
  p.append(box,h('div',{cls:'edhint'},`${Object.entries(ty.add).reduce((a,[k,v])=>a+v*SHAPES[k].length,0)} cells in all`));
  p.append(del('this delivery',()=>M.trays.splice(M.trays.indexOf(ty),1)));}
function insBeat(p,b){const se=S(),k=kindOf(b);p.append(h('h3',{},`Story beat · ${b.id}`));
  const kr=h('div',{cls:'edrow'});for(const[kk,l]of KINDS)kr.append(h('button',{cls:kk===k?'on':'',onclick:()=>edit(null,()=>setKind(b,kk),{re:1})},l));p.append(kr);
  p.append(h('div',{cls:'edhint'},{talk:'Someone says some lines.',tut:'A tutorial: a gold “?” on the weather line; lines can point at things.',choice:'A question with buttons; each choice can cost cash, give upgrades and set a flag.',offer:'Asks about an offer from the Library (an upgrade for cash).',check:'Tests conditions; says the pass or fail lines. As the last chance it’s a season goal.'}[k]));
  p.append(field('Id',textEl(b.id,v=>edit('b.id',()=>{b.id=v;}))));
  p.append(field('When',selectEl([['day','on a day'],['on','when something happens']],b.on?'on':'day',v=>edit(null,()=>{if(v==='on'){b.on='pot';delete b.day;delete b.at;}else{delete b.on;b.day=0;b.at=.2;}},{re:1}))));
  if(b.on)p.append(field('Happens',selectEl(EVENTS,b.on,v=>edit(null,()=>{b.on=v;}))));
  else{const tl=h('span',{},todText(b.at||0));const r=h('input',{type:'range',min:0,max:.78,step:.02,value:b.at||0,style:'width:150px'});
    r.oninput=()=>{tl.textContent=todText(+r.value);edit('b.at',()=>{b.at=+r.value;});};
    p.append(field('Day',selectEl(dayOpts(),Math.floor(b.day||0),v=>edit(null,()=>{b.day=+v;}))),field('Time of day',r,tl));}
  p.append(field('Who',selectEl(whoOpts(),b.who,v=>edit(null,()=>{b.who=v;},{re:1}))));
  p.append(h('h4',{},'Lines'),linesEl(b.lines||(b.lines=[]),'b.l',{focus:true}));
  if(k==='choice'){const A=b.ask;p.append(h('h4',{},'The question'),textEl(A.q,v=>edit('b.q',()=>{A.q=v;}),{area:1,rows:2}),h('h4',{},'Choices'));
    A.options.forEach((o,i)=>p.append(h('div',{cls:'edbox'},h('div',{cls:'edrow',style:'justify-content:space-between'},h('b',{},`choice ${i+1}`),h('button',{cls:'del',disabled:A.options.length<2,onclick:()=>edit(null,()=>A.options.splice(i,1),{re:1})},'✕')),
      field('Button',textEl(o.label,v=>edit(`o${i}l`,()=>{o.label=v;}))),
      field('Costs',numEl(o.cost,v=>edit(`o${i}c`,()=>{if(v)o.cost=v;else delete o.cost;}),{blank:1,ph:'free'})),
      field('Gives',tagsEl([].concat(o.gives||[]),v=>edit(null,()=>{if(v.length)o.gives=v;else delete o.gives;},{re:1}),{opts:Object.keys(UPGRADES).map(k=>[k,UPGRADES[k].name])})),
      field('Cash back',numEl((o.effects||{}).cash,v=>edit(`o${i}e`,()=>{if(v){o.effects=o.effects||{};o.effects.cash=v;}else if(o.effects){delete o.effects.cash;if(!Object.keys(o.effects).length)delete o.effects;}}),{blank:1,ph:'none'})),
      field('Sets flag',textEl(o.flag,v=>edit(`o${i}f`,()=>{if(v)o.flag=v;else delete o.flag;}),{list:'edflags',w:'140px'})))));
    p.append(h('button',{onclick:()=>edit(null,()=>A.options.push({label:'OK'}),{re:1})},'+ choice'));}
  if(k==='offer'){p.append(h('h4',{},'Offer'),field('Offer',selectEl(Object.keys(OFFERS).map(k=>[k,`${k}: ${OFFERS[k].goal||''}`]),b.ask.offer,v=>edit(null,()=>{b.ask.offer=v;},{re:1}))),
      field('Last chance',checkEl(b.final,v=>edit(null,()=>{if(v)b.final=true;else delete b.final;},{re:1}),'the final ask (a required offer is tested here)')));}
  if(k==='check'){p.append(h('h4',{},'Passes if all of these hold'),condsEl(b,'check','b.c',true),
      field('Last chance',checkEl(b.final,v=>edit(null,()=>{if(v)b.final=true;else delete b.final;},{re:1}),'failing ends the season (a season goal)')));
    if(b.final){p.append(h('h4',{},'Goal tile'),field('Goal text',textEl((b.goal||{}).text,v=>edit('b.gt',()=>{b.goal=b.goal||{};b.goal.text=v;}),{ph:'e.g. 30 flowers shipped'})),
      iconPicker((b.goal||{}).icon,v=>edit(null,()=>{b.goal=b.goal||{};b.goal.icon=v;})));}
    p.append(h('h4',{},'If it passes'),linesEl(b.pass||(b.pass=[]),'b.p'),h('h4',{},'If it fails'),linesEl(b.fail||(b.fail=[]),'b.f'));}
  p.append(h('h4',{},'Camera and highlights'),
    field('Camera on',selectEl(CAM_OPTS,b.focus||'',v=>edit(null,()=>{if(v)b.focus=v;else delete b.focus;}))),
    field('Glow after',selectEl(HL_OPTS,b.hl||'',v=>edit(null,()=>{if(v)b.hl=v;else delete b.hl;})),h('span',{cls:'edhint'},'until it’s used')),
    field('Afterwards',selectEl([['','— nothing —'],['dial','open the thermostat dial up close']],b.then||'',v=>edit(null,()=>{if(v)b.then=v;else delete b.then;}))));
  p.append(h('h4',{},'Story links'),
    field('Opens',selectEl([['','— nothing —'],...Object.keys(TRADES).map(k=>[k,`trade: ${k}`]),...Object.keys(OFFERS).map(k=>[k,`offer: ${k}`])],b.opens||'',v=>edit(null,()=>{if(v)b.opens=v;else delete b.opens;},{re:1}))),
    field('Skip if flag',tagsEl(b.unless,v=>edit(null,()=>{if(v.length)b.unless=v;else delete b.unless;},{re:1}),{list:'edflags',ph:'+ flag'})),
    field('Only if flag',tagsEl(b.needs,v=>edit(null,()=>{if(v.length)b.needs=v;else delete b.needs;},{re:1}),{list:'edflags',ph:'+ flag'})),
    field('Important',checkEl(b.required,v=>edit(null,()=>{if(v)b.required=true;else delete b.required;},{re:1}),'a gold bubble on the line')));
  p.append(h('div',{cls:'edrow',style:'margin-top:12px'},h('button',{onclick:()=>{const st=se.story;edit(null,()=>{const c=clone(b);c.id=b.id+'-copy';st.push(c);E.sel={k:'beat',i:st.length-1};},{re:1});}},'Duplicate')));
  p.append(del('this beat',()=>se.story.splice(se.story.indexOf(b),1)));}
function setKind(b,k){delete b.tut;if(k!=='offer'&&k!=='check')delete b.final;
  if(k!=='check'){delete b.check;delete b.pass;delete b.fail;delete b.goal;}if(k!=='choice'&&k!=='offer')delete b.ask;
  if(k==='tut')b.tut=true;
  if(k==='choice'&&!(b.ask&&b.ask.options))b.ask={q:'',options:[{label:'Yes'},{label:'No'}]};
  if(k==='offer'){const id=Object.keys(OFFERS)[0];if(!id){alert('Make an offer in the Library first.');return;}b.ask={offer:id};}
  if(k==='check'){b.check=b.check||[{v:'cash',min:100}];b.pass=b.pass||[''];b.fail=b.fail||[''];}}
function insScene(p,sc){const which=E.sel.which;p.append(h('h3',{},`🎬 ${which==='before'?'Opening':'Closing'} scene`));
  p.append(field('Title',textEl(sc.title,v=>edit('sc.t',()=>{sc.title=v;drawScenes();}))),field('Subtitle',textEl(sc.sub,v=>edit('sc.s',()=>{sc.sub=v;drawScenes();}))));
  const bg=sc.bg||(sc.bg=['#eef2e4','#f4ead8']);
  p.append(field('Backdrop',h('input',{type:'color',value:bg[0],oninput:e=>edit('sc.b0',()=>{bg[0]=e.target.value;})}),h('input',{type:'color',value:bg[1],oninput:e=>edit('sc.b1',()=>{bg[1]=e.target.value;})}),
    h('span',{style:`display:inline-block;width:90px;height:22px;border-radius:5px;background:linear-gradient(${bg[0]},${bg[1]})`})));
  p.append(h('h4',{},'Beats, in order'));const B=sc.beats||(sc.beats=[]);
  B.forEach((sb,i)=>{const box=h('div',{cls:'edbox'});
    box.append(h('div',{cls:'edrow',style:'justify-content:space-between'},h('b',{},`beat ${i+1}`),h('span',{},
      h('button',{disabled:i===0,onclick:()=>edit(null,()=>{[B[i-1],B[i]]=[B[i],B[i-1]];},{re:1})},'↑'),' ',h('button',{disabled:i===B.length-1,onclick:()=>edit(null,()=>{[B[i+1],B[i]]=[B[i],B[i+1]];},{re:1})},'↓'),' ',
      h('button',{cls:'del',onclick:()=>edit(null,()=>B.splice(i,1),{re:1})},'✕'))));
    box.append(field('Who',selectEl(whoOpts(),sb.who,v=>edit(null,()=>{sb.who=v;}))));
    box.append(h('div',{cls:'edhint'},'Plays only if all of these hold (none: always):'),condsEl(sb,'when',`sc${i}w`),linesEl(sb.lines||(sb.lines=[]),`sc${i}l`));
    p.append(box);});
  p.append(h('button',{onclick:()=>edit(null,()=>B.push({who:'narrator',lines:['']}),{re:1})},'+ beat'));
  p.append(del('this scene',()=>{delete S()[which];}));}
// empty "when" lists left over from the editor are tidied away when saving
// ---------- the library: trades, offers, upgrades, characters, customers ----------
const LIBS=[['trades','Trades'],['offers','Offers'],['upgrades','Upgrades'],['chars','Characters'],['cust','Customers']];
function drawLibList(){const t=$e('edlibtabs'),w=$e('edlib');if(!t||!w)return;t.innerHTML='';w.innerHTML='';
  for(const[k,l]of LIBS)t.append(h('button',{cls:E.lib===k?'on':'',onclick:()=>{E.lib=k;drawLibList();}},l));
  const card=(sel,ti,su)=>h('div',{cls:'edcard'+(E.sel.k===sel.k&&(E.sel.id??E.sel.i)===(sel.id??sel.i)?' sel':''),onclick:()=>select(sel)},h('div',{cls:'t'},ti),h('div',{cls:'s'},su));
  const cards=h('div',{cls:'edcards'});
  if(E.lib==='trades')for(const id in TRADES){const T=TRADES[id];cards.append(card({k:'trade',id},`🪵 ${id}`,`${charName(T.who)} → ${(UPGRADES[T.gives]||{name:T.gives}).name}${T.required?' · required':''}`));}
  if(E.lib==='offers')for(const id in OFFERS){const O=OFFERS[id];cards.append(card({k:'offer',id},`🛒 ${id}`,`${charName(O.who)} · $${O.cost} → ${[].concat(O.gives||[]).map(g=>(UPGRADES[g]||{name:g}).name).join(', ')}${O.required?' · required':''}`));}
  if(E.lib==='upgrades')for(const id in UPGRADES){const U=UPGRADES[id];cards.append(card({k:'upgrade',id},h('span',{},iconCanvas(U.icon,20),' ',U.name),U.price!=null?`$${U.price} in the shop`:'story only'));}
  if(E.lib==='chars')for(const id in CHARS)cards.append(card({k:'char',id},charName(id),id));
  if(E.lib==='cust')CUST.forEach((n,i)=>cards.append(card({k:'cust',i},n,'customer')));
  const add=h('button',{onclick:libAdd},'+ add');w.append(cards,h('div',{style:'margin-top:6px'},add));}
function uniqueId(obj,base){let i=1,id=base;while(obj[id]!=null)id=`${base}${++i}`;return id;}
function libAdd(){edit(null,()=>{
  if(E.lib==='trades'){const id=uniqueId(TRADES,'trade');TRADES[id]={who:Object.keys(CHARS)[0],gives:Object.keys(UPGRADES)[0],required:false,goal:'',icon:'🪵',thanks:[''],short:['']};E.sel={k:'trade',id};}
  if(E.lib==='offers'){const id=uniqueId(OFFERS,'offer');OFFERS[id]={who:Object.keys(CHARS)[0],cost:100,gives:[],required:false,goal:'',icon:'💰',q:'',yes:'',later:'',fail:['']};E.sel={k:'offer',id};}
  if(E.lib==='upgrades'){const id=uniqueId(UPGRADES,'upgrade');UPGRADES[id]={name:'New upgrade',icon:'🧰',price:100,text:''};E.sel={k:'upgrade',id};}
  if(E.lib==='chars'){const id=uniqueId(CHARS,'char');CHARS[id]={name:'New character',hat:'#7aa6d8',shirt:'#5b8f4f'};E.sel={k:'char',id};}
  if(E.lib==='cust'){CUST.push('New customer');E.sel={k:'cust',i:CUST.length-1};}},{re:1});}
// renaming an id updates every reference to it in the story
// which fields hold which kind of id (a trade and an upgrade can share a name, like bench3, so only the right fields change)
const REFK={trade:[['trade','opens'],null],offer:[['opens','offer'],'offer'],upgrade:[['gives','needs'],'owns'],char:[['who'],null]};
function renameRefs(old,nw,keysIn,isV){const keys=new Set(keysIn);const walk=o=>{if(Array.isArray(o)){o.forEach(v=>{if(v&&typeof v==='object')walk(v);});return;}
    for(const k in o){const v=o[k];if(typeof v==='string'&&v===old&&(keys.has(k)||(k==='is'&&isV&&o.v===isV)))o[k]=nw;else if(Array.isArray(v)&&keys.has(k)){v.forEach((x,i)=>{if(x===old)v[i]=nw;});}else if(v&&typeof v==='object')walk(v);}};walk(SDATA);}
function idField(obj,id,kind){const i=textEl(id,()=>{},{w:'160px'});
  const b=h('button',{onclick:()=>{const nw=i.value.trim();if(!nw||nw===id)return;if(obj[nw]){alert(`“${nw}” is already taken.`);return;}
    edit(null,()=>{const o=obj[id];const ent=Object.entries(obj);for(const[k]of ent)delete obj[k];for(const[k,v]of ent)obj[k===id?nw:k]=v;renameRefs(id,nw,...REFK[kind]);E.sel={k:kind,id:nw};},{re:1});}},'Rename');
  return field('Id',i,b);}
function insTrade(p,T){const id=E.sel.id;p.append(h('h3',{},`🪵 Trade: ${id}`),h('div',{cls:'edhint'},'Someone asks for flowers and pays in an upgrade. Put a pickup on the timeline with this trade, and a beat that opens it.'),
  idField(TRADES,id,'trade'),field('Who',selectEl(whoOpts(),T.who,v=>edit(null,()=>{T.who=v;}))),
  field('Gives',selectEl(Object.keys(UPGRADES).map(k=>[k,UPGRADES[k].name]),T.gives,v=>edit(null,()=>{T.gives=v;}))),
  field('Required',checkEl(T.required,v=>edit(null,()=>{T.required=v;}),'a season goal: short means the season can’t be finished')),
  field('Goal text',textEl(T.goal,v=>edit('t.g',()=>{T.goal=v;}),{ph:'a third bench'})),h('h4',{},'Goal icon'),iconPicker(T.icon,v=>edit(null,()=>{T.icon=v;})),
  h('h4',{},'Thanks (full order)'),linesEl(T.thanks||(T.thanks=[]),'t.th'),h('h4',{},'Short (not enough)'),linesEl(T.short||(T.short=[]),'t.sh'));
  p.append(del(`the trade “${id}”`,()=>{delete TRADES[id];}));}
function insOffer(p,O){const id=E.sel.id;p.append(h('h3',{},`🛒 Offer: ${id}`),h('div',{cls:'edhint'},'An upgrade someone sells for cash, asked about in beats (kind: Offer). The last ask is marked “last chance”.'),
  idField(OFFERS,id,'offer'),field('Who',selectEl(whoOpts(),O.who,v=>edit(null,()=>{O.who=v;}))),field('Cost',numEl(O.cost,v=>edit('o.c',()=>{O.cost=v;}),{step:10})),
  field('Gives',tagsEl([].concat(O.gives||[]),v=>edit(null,()=>{O.gives=v;},{re:1}),{opts:Object.keys(UPGRADES).map(k=>[k,UPGRADES[k].name])})),
  field('Sets flag',textEl(O.flag,v=>edit('o.f',()=>{if(v)O.flag=v;else delete O.flag;}),{list:'edflags',w:'140px'})),
  field('Required',checkEl(O.required,v=>edit(null,()=>{O.required=v;}),'a season goal')),field('Goal text',textEl(O.goal,v=>edit('o.g',()=>{O.goal=v;}))),
  h('h4',{},'Goal icon'),iconPicker(O.icon,v=>edit(null,()=>{O.icon=v;})),
  h('h4',{},'What they say'),field('Asks',textEl(O.q,v=>edit('o.q',()=>{O.q=v;}),{area:1,rows:2})),field('On yes',textEl(O.yes,v=>edit('o.y',()=>{O.yes=v;}),{area:1,rows:2})),
  field('On not yet',textEl(O.later,v=>edit('o.l',()=>{O.later=v;}),{area:1,rows:2})),h('h4',{},'If the last chance is missed'),linesEl(O.fail||(O.fail=[]),'o.fl'),
  h('h4',{},'Needed at the last chance'),h('div',{cls:'edhint'},'None: enough cash for the cost.'),condsEl(O,'need','o.n'));
  p.append(del(`the offer “${id}”`,()=>{delete OFFERS[id];}));}
function insUpgrade(p,U){const id=E.sel.id;p.append(h('h3',{},`${U.name}`),idField(UPGRADES,id,'upgrade'),
  field('Name',textEl(U.name,v=>edit('u.n',()=>{U.name=v;}))),field('Shop price',numEl(U.price,v=>edit('u.p',()=>{if(v==null)delete U.price;else U.price=v;}),{blank:1,ph:'story only',step:10})),
  field('Comes after',tagsEl(U.needs,v=>edit(null,()=>{if(v.length)U.needs=v;else delete U.needs;},{re:1}),{opts:Object.keys(UPGRADES).filter(k=>k!==id).map(k=>[k,UPGRADES[k].name])})),
  field('Shop text',textEl(U.text,v=>edit('u.t',()=>{U.text=v;}),{area:1,rows:2})),h('h4',{},'Icon'),iconPicker(U.icon,v=>edit(null,()=>{U.icon=v;})),
  h('div',{cls:'edhint'},U.kind?`What it does in the game: ${U.kind} #${U.n} (set in the game code).`:'What it does in the game is set in the game code (by its id).'));
  p.append(del(`the upgrade “${U.name}”`,()=>{delete UPGRADES[id];}));}
function insChar(p,C){const id=E.sel.id;p.append(h('h3',{},charName(id)),idField(CHARS,id,'char'),
  field('Name',textEl(C.name,v=>edit('c.n',()=>{C.name=v;}))),field('Narrator',checkEl(C.narrator,v=>edit(null,()=>{if(v)C.narrator=true;else delete C.narrator;},{re:1}),'no figure or name; italic, like a book')));
  if(!C.narrator)p.append(field('Hat',h('input',{type:'color',value:C.hat||'#f2c230',oninput:e=>edit('c.h',()=>{C.hat=e.target.value;})})),field('Shirt',h('input',{type:'color',value:C.shirt||'#c9473a',oninput:e=>edit('c.s',()=>{C.shirt=e.target.value;})})));
  p.append(del(`the character “${charName(id)}”`,()=>{delete CHARS[id];}));}
function insCust(p,name){const i=E.sel.i;p.append(h('h3',{},`Customer: ${name}`));const t=textEl(name,()=>{},{w:'220px'});
  p.append(field('Name',t,h('button',{onclick:()=>{const nw=t.value.trim();if(!nw||nw===name)return;edit(null,()=>{CUST[i]=nw;for(const se of SEASONS)for(const tr of(se.map||{}).trucks||[])if(tr.cust===name&&!tr.trade)tr.cust=nw;
    renameRefs(name,nw,['of']);},{re:1});}},'Rename')),h('div',{cls:'edhint'},'Renaming updates the pickups that use it.'));
  p.append(del(`the customer “${name}”`,()=>{CUST.splice(i,1);}));}
// ---------- problems: what won't work as written ----------
function problems(){const out=[],P=(t,sel,si,w)=>out.push({t,sel,si,w});
  SEASONS.forEach((se,si)=>{const M=se.map,D=se.days,nm=se.name,ids=new Map();
    (se.story||[]).forEach((b,i)=>{const at={k:'beat',i};if(ids.has(b.id))P(`${nm}: two beats have the id “${b.id}” (each can only play once)`,at,si);ids.set(b.id,1);
      if(!b.on&&(b.day||0)>=D)P(`${nm}: beat “${b.id}” is after the last day`,at,si);if(!CHARS[b.who])P(`${nm}: beat “${b.id}”: unknown character “${b.who}”`,at,si);
      if(b.opens&&!TRADES[b.opens]&&!OFFERS[b.opens])P(`${nm}: beat “${b.id}” opens “${b.opens}”, which isn’t a trade or an offer`,at,si);
      if(b.ask&&b.ask.offer&&!OFFERS[b.ask.offer])P(`${nm}: beat “${b.id}” asks about a missing offer “${b.ask.offer}”`,at,si);
      for(const l of b.lines||[])if(typeof l==='object'&&l.focus&&!FOCUS_ALL.has(l.focus))P(`${nm}: beat “${b.id}” points at “${l.focus}”, which the game doesn’t know`,at,si,1);
      if(!(b.lines||[]).length&&!b.ask&&!b.check)P(`${nm}: beat “${b.id}” has nothing to say`,at,si,1);
      if((b.lines||[]).some(l=>!LTXT(l).trim()))P(`${nm}: beat “${b.id}” has an empty line`,at,si,1);
      if(b.ask&&b.ask.options)for(const o of b.ask.options)for(const g of[].concat(o.gives||[]))if(!UPGRADES[g])P(`${nm}: beat “${b.id}” gives a missing upgrade “${g}”`,at,si);
      if(b.check&&b.final&&!(b.goal&&b.goal.icon))P(`${nm}: last-chance check “${b.id}” has no goal icon`,at,si,1);});
    if(M){M.trucks.forEach((tr,i)=>{const at={k:'truck',i};if(tr.day>=D)P(`${nm}: a pickup (${tr.cust}) is after the last day`,at,si);
        if(!tr.wants.length)P(`${nm}: a pickup wants nothing`,at,si);for(const[c]of tr.wants)if(!CROPS[c])P(`${nm}: a pickup wants an unknown crop “${c}”`,at,si);
        if(tr.trade){if(!TRADES[tr.trade])P(`${nm}: a pickup is for a missing trade “${tr.trade}”`,at,si);
          else if(!(se.story||[]).some(b=>b.opens===tr.trade))P(`${nm}: the ${tr.trade} trade’s pickup is never opened by a beat (it stays hidden)`,at,si,1);}
        else if(!CUST.includes(tr.cust))P(`${nm}: “${tr.cust}” isn’t in the customer list`,at,si,1);});
      M.trays.forEach((ty,i)=>{const at={k:'trays',i};if(ty.day>=D)P(`${nm}: a tray delivery is after the last day`,at,si);
        for(const k in ty.add)if(!POT_SH.includes(k))P(`${nm}: a tray delivery has an unknown shape “${k}”`,at,si);});
      if(!M.trays.some(t=>t.day===0))P(`${nm}: no trays on day 1`,{k:'season'},si,1);}
    for(const w of['before','after'])for(const sb of(se[w]||{}).beats||[])if(!CHARS[sb.who])P(`${nm}: a ${w} scene beat has an unknown character “${sb.who}”`,{k:'scene',which:w},si);});
  for(const id in TRADES){const T=TRADES[id];if(!UPGRADES[T.gives])P(`Trade “${id}” gives a missing upgrade “${T.gives}”`,{k:'trade',id},E.si);
    if(!SEASONS.some(se=>((se.map||{}).trucks||[]).some(t=>t.trade===id)))P(`Trade “${id}” has no pickup in any season`,{k:'trade',id},E.si,1);}
  for(const id in OFFERS)for(const g of[].concat(OFFERS[id].gives||[]))if(!UPGRADES[g])P(`Offer “${id}” gives a missing upgrade “${g}”`,{k:'offer',id},E.si);
  for(const id in UPGRADES)for(const n of UPGRADES[id].needs||[])if(!UPGRADES[n])P(`Upgrade “${id}” comes after a missing upgrade “${n}”`,{k:'upgrade',id},E.si);
  return out;}
function drawProblems(){const w=$e('edprobs');if(!w)return;w.innerHTML='';const ps=problems();$e('edpn').textContent=ps.length?`${ps.length}`:'none';
  if(!ps.length)w.append(h('div',{cls:'edhint'},'Nothing looks wrong.'));
  for(const p of ps)w.append(h('div',{cls:'edprob'+(p.w?' w':''),onclick:()=>{if(p.si!==E.si){E.si=p.si;drawTabs();drawMain();}select(p.sel);}},(p.w?'⚠ ':'✖ ')+p.t));}
// ---------- the file ----------
function tidy(d){for(const se of d.seasons){for(const w of['before','after'])for(const sb of(se[w]||{}).beats||[])if(sb.when&&!sb.when.length)delete sb.when;
    for(const b of se.story||[])for(const k of['unless','needs'])if(b[k]&&!b[k].length)delete b[k];}
  for(const id in d.offers)if(d.offers[id].need&&!d.offers[id].need.length)delete d.offers[id].need;return d;}
function fmtJ(v,ind){const one=JSON.stringify(v);if(one.length+ind.length<=110||v===null||typeof v!=='object')return one;const n=ind+' ';
  if(Array.isArray(v))return'[\n'+v.map(x=>n+fmtJ(x,n)).join(',\n')+'\n'+ind+']';return'{\n'+Object.entries(v).map(([k,x])=>n+JSON.stringify(k)+':'+fmtJ(x,n)).join(',\n')+'\n'+ind+'}';}
function fileText(){return`// Greenhouse Year: the story (seasons, their maps and story beats, scenes, trades, offers, upgrades, characters, customers).
// Made with the timeline editor: open heat3d.html?edit, change things, then "Download story.js" and replace this file.
window.GH_STORY=${fmtJ(tidy(clone(SDATA)),'')};
`;}
function download(){const a=h('a',{href:URL.createObjectURL(new Blob([fileText()],{type:'text/javascript'})),download:'story.js'});document.body.append(a);a.click();a.remove();}
function copyFile(){navigator.clipboard.writeText(fileText()).then(()=>flash('Copied story.js to the clipboard'),()=>flash('Couldn’t copy here; use Download'));}
function discard(){if(!confirm('Throw away the draft and go back to story.js as it is?'))return;try{localStorage.removeItem(DRAFT);}catch(e){}location.reload();}
function flash(t){const s=$e('edst');s.textContent=t;setTimeout(drawStatus,2200);}
// ---------- go ----------
build();
window.__ED={E,show,select,drawAll,problems,fileText,undo,redo};
show(!Q.has('play'));
})();
