const names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const letters=['C','D','E','F','G','A','B'], natural=[0,2,4,5,7,9,11], degrees=[[0,2,4],[0,2,4],[0,2,4],[0,2,4],[0,2,4,6],[0,2,4,6],[0,2,4,6],[0,1,4],[0,3,4],[0,2,4,5],[0,2,4,5],[0,2,4,8]];
const types=[['Single','',[0]],['Major','',[0,4,7]],['Minor','m',[0,3,7]],['dim','dim',[0,3,6]],['aug','aug',[0,4,8]],['7','7',[0,4,7,10]],['maj7','maj7',[0,4,7,11]],['m7','m7',[0,3,7,10]],['sus2','sus2',[0,2,7]],['sus4','sus4',[0,5,7]],['6','6',[0,4,7,9]],['m6','m6',[0,3,7,9]],['add9','add9',[0,4,7,14]]];
const colors=['#438bd1','#d48a31','#37a27b','#a775c9','#d65e76','#698d94'], tuning=[40,45,50,55,59,64], pc=n=>n%12;
const el=id=>document.getElementById(id), f=n=>440*2**((n-69)/12), note=n=>names[pc(n)]+(Math.floor(n/12)-1);
let variant=0, timeMs=20, cycles=4; let root=0,type=1,octave=4,mode=0,voicing=2,pair=-1,phase=0,ns=[],audio,voices=[];const cache=new Map();
function chordNote(n){return note(n)}
function buttons(id,labels,choose){labels.forEach((label,i)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>{choose(i);variant=0;pair=-1;draw()};el(id).append(b)})}
buttons('mode',['Piano','Guitar'],i=>mode=i);buttons('voicing',['Pure','Voicing'],i=>voicing=i===0?2:1);buttons('roots',names,i=>root=i);buttons('types',types.map(t=>t[0]),i=>type=i);
function active(id,n){[...el(id).children].forEach((b,i)=>{b.classList.toggle('active',i===n);b.setAttribute('aria-pressed',i===n)})}
function guitar(r,intervals){
const key=r+':'+intervals.join(',');if(cache.has(key))return cache.get(key);
const wanted=new Set(intervals.map(n=>(r+n)%12)), found=[];
const options=tuning.map(n=>[-1,...Array.from({length:25},(_,i)=>i).filter(i=>wanted.has(pc(n+i)))]);
function fingers(a){let count=a.filter(x=>x>0).length;for(let fret of new Set(a.filter(x=>x>0))){let indices=a.map((x,i)=>x===fret?i:-1).filter(i=>i>=0);if(indices.length>1&&a.slice(indices[0],indices.at(-1)+1).every(x=>x>=fret))count-=indices.length-1;}return count}
function visit(a){if(a.length<6){for(const x of options[a.length]){const next=[...a,x],p=next.filter(v=>v>0);if(!p.length||Math.max(...p)-Math.min(...p)<=3)visit(next)}return}
const played=a.flatMap((x,i)=>x<0?[]:[tuning[i]+x]);if(new Set(played.map(pc)).size!==wanted.size||fingers(a)>4)return;
const first=a.findIndex(x=>x>=0),last=a.length-1-[...a].reverse().findIndex(x=>x>=0);if(a.slice(first,last+1).includes(-1))return;
const bass=Math.min(...played), high=Math.max(...a), cost=(pc(bass)===r?0:20)+(6-played.length)*5+high*.5+fingers(a)*.5;found.push({a,bass,cost,played});}
visit([]);found.sort((a,b)=>a.bass-b.bass||a.cost-b.cost);const unique=new Map();for(const x of found){const k=x.played.slice().sort((a,b)=>a-b).join(',');if(!unique.has(k)||unique.get(k).cost>x.cost)unique.set(k,x)}const result=[...unique.values()].sort((a,b)=>a.bass-b.bass||a.cost-b.cost);cache.set(key,result);return result}
function wave(notes){const steps=Math.max(700,Math.ceil(Math.max(...notes.map(f))*timeMs/1000*48));return Array.from({length:steps+1},(_,i)=>{let t=i/steps*timeMs/1000,y=45-39*notes.reduce((s,n)=>s+Math.sin(2*Math.PI*f(n)*t),0)/notes.length;return (i?'L':'M')+(8+i/steps*334).toFixed(2)+','+y.toFixed(2)}).join(' ')}
function chart(id,series){let s='';for(let i=0;i<5;i++){let x=8+i*83.5;s+='<line x1="'+x+'" x2="'+x+'" y1="2" y2="88" stroke="currentColor" opacity=".12"/>';if(id==='sum')s+='<text x="'+x+'" y="101" text-anchor="'+(i===0?'start':i===4?'end':'middle')+'" font-size="9" fill="currentColor">'+i*timeMs/4+(i===4?' ms':'')+'</text>'}s+='<path d="M8 45H342" stroke="currentColor" opacity=".25"/>';series.forEach(([notes,color])=>s+='<path d="'+wave(notes)+'" fill="none" stroke="'+color+'" stroke-width="1.6"/>');el(id).innerHTML=s}
function lissajous(){
const pairs=ns.length===1?[[0,0]]:[];for(let i=0;i<ns.length;i++)for(let j=i+1;j<ns.length;j++)pairs.push([i,j]);
if(pair>=pairs.length)pair=-1;
el('pair').innerHTML=ns.length===1?'<option value="-1">Self / phase</option>':'<option value="-1">All pairs</option>'+pairs.map(([i,j],k)=>'<option value="'+k+'">'+chordNote(ns[i])+' / '+chordNote(ns[j])+' · '+(i+1)+'–'+(j+1)+'</option>').join('');
el('pair').value=String(pair);
let s='<rect x="3" y="3" width="144" height="144" rx="3" fill="#101010" stroke="#aaa"/>';
pairs.forEach(([i,j],k)=>{if(pair!==-1&&pair!==k)return;const a=f(ns[i]),b=f(ns[j]);const duration=cycles/Math.min(a,b);const steps=Math.max(900,Math.ceil(duration*Math.max(a,b)*48));const path=Array.from({length:steps+1},(_,p)=>{const t=p/steps*duration;return(p?'L':'M')+(75+66*Math.sin(2*Math.PI*a*t)).toFixed(2)+','+(75-66*Math.sin(2*Math.PI*b*t+phase*Math.PI/180)).toFixed(2)}).join(' ');s+='<path d="'+path+'" stroke="'+colors[k%colors.length]+'" stroke-width="1.25" opacity="'+(pair===-1?.78:1)+'" fill="none"/>'});el('xy').innerHTML=s}
function updateSliderFill(slider){
  const progress=(Number(slider.value)-Number(slider.min))/(Number(slider.max)-Number(slider.min));
  slider.style.setProperty('--slider-progress',`${progress*100}%`);
}
el('phase').oninput=()=>{
  phase=Number(el('phase').value);
  const output=el('phase-value');
  if(output) output.textContent=phase+'°';
  else el('phaseLabel').textContent='XY Phase '+phase+'°';
  updateSliderFill(el('phase'));
  lissajous();
};
el('pair').onchange=()=>{pair=Number(el('pair').value);lissajous()};
function piano(ns){const low=Math.min(...ns),high=Math.max(...ns);const all=Array.from({length:88},(_,i)=>21+i).filter(n=>[0,2,4,5,7,9,11].includes(pc(n)));let k=all.findIndex(n=>n>low)-1;if(k<0)k=0;let start=Math.max(0,k-[0,2,4,5,7,9,11].indexOf(pc(all[k])));while(start<k&&all[start+14]<high)start++;start=Math.min(start,all.length-15);const white=all.slice(start,start+15);let s='',w=350/white.length;white.forEach((n,i)=>s+='<rect x="'+(i*w+.5)+'" y="8" width="'+(w-1)+'" height="88" rx="2" stroke="#888" fill="'+(colors[ns.indexOf(n)]||'#fafafa')+'"/><text x="'+(i*w+w/2)+'" y="88" text-anchor="middle" font-size="8" fill="#333">'+names[pc(n)]+'</text>');white.forEach((n,i)=>{if(white[i+1]-n===2)s+='<rect x="'+((i+1)*w-w*.32)+'" y="8" width="'+w*.64+'" height="55" rx="2" fill="'+(colors[ns.indexOf(n+1)]||'#252525')+'"/>'});return s}
function fretboard(a,ns,voicing,type){let s='',idx=0;const positive=a.filter(x=>x>0),start=positive.length?Math.max(1,Math.min(...positive)):1;let base=start<=2?1:start; if(positive.length&&Math.max(...positive)>base+3)base=Math.max(...positive)-3;
for(let j=0;j<=4;j++){let x=70+j*59;s+='<line x1="'+x+'" y1="12" x2="'+x+'" y2="91" stroke="currentColor" opacity=".55"/>';if(j<4)s+='<text x="'+(x+29.5)+'" y="10" text-anchor="middle" font-size="9" fill="currentColor">'+(base+j)+'</text>'}
for(let i=0;i<6;i++){let k=5-i,y=19+i*14,x=a[k];s+='<line x1="48" y1="'+y+'" x2="306" y2="'+y+'" stroke="currentColor" opacity=".4"/><text x="8" y="'+(y+3)+'" font-size="10" fill="currentColor">'+note(tuning[k])+'</text>';let color=x<0?'currentColor':colors[(voicing===2||type===0)?ns.indexOf(tuning[k]+x):a.slice(0,k).filter(v=>v>=0).length];if(x<=0)s+='<text x="48" y="'+(y+4)+'" text-anchor="middle" font-size="13" fill="'+color+'">'+(x<0?'×':'○')+'</text>';else s+='<circle cx="'+(70+(x-base+.5)*59)+'" cy="'+y+'" r="6" fill="'+color+'"/>'; }
return s}
function basicShapes(notes){
const found=[];function visit(i,a,left){if(i===6){if(left.length)return;const pos=a.filter(x=>x>0);if(pos.length&&Math.max(...pos)-Math.min(...pos)>3)return;found.push(a);return;}if(left.length>6-i)return;visit(i+1,[...a,-1],left);for(const n of left){const fret=n-tuning[i];if(fret>=0&&fret<=24)visit(i+1,[...a,fret],left.filter(x=>x!==n));}}
visit(0,[],notes);const score=a=>{const p=a.filter(x=>x>0), first=a.findIndex(x=>x>=0),last=a.length-1-[...a].reverse().findIndex(x=>x>=0);return (p.length?Math.max(...p):0)+3*a.slice(first,last+1).filter(x=>x<0).length+(p.length?Math.max(...p)-Math.min(...p):0)};return found.sort((a,b)=>score(a)-score(b));}
function singleGuitar(n){const options=tuning.map((m,i)=>({i,fret:n-m})).filter(x=>x.fret>=0&&x.fret<=24).sort((a,b)=>a.fret-b.fret);if(!options.length)return null;return tuning.map((_,i)=>i===options[0].i?options[0].fret:-1)}
el('scale').onchange=()=>{timeMs=Number(el('scale').value);draw()};el('cycles').onchange=()=>{cycles=Number(el('cycles').value);lissajous()};el('prevVariant').onclick=()=>{variant=currentChord.variant-1;draw()};el('nextVariant').onclick=()=>{variant=currentChord.variant+1;draw()};
el('octDown').onclick=()=>{if(octave>minOctave(root,mode))octave--;variant=0;draw()};
el('octUp').onclick=()=>{if(octave<maxOctave(root,type,mode,voicing))octave++;variant=0;draw()};
const common={ '0:1':[-1,3,2,0,1,0], '2:1':[-1,-1,0,2,3,2], '4:1':[0,2,2,1,0,0], '5:1':[1,3,3,2,1,1], '7:1':[3,2,0,0,0,3], '9:1':[-1,0,2,2,2,0], '11:1':[-1,2,4,4,4,2], '9:2':[-1,0,2,2,1,0], '4:2':[0,2,2,0,0,0], '2:2':[-1,-1,0,2,3,1], '0:2':[-1,3,5,5,4,3], '5:2':[1,3,3,1,1,1], '7:2':[3,5,5,3,3,3], '11:2':[-1,2,4,4,3,2], '0:5':[-1,3,2,3,1,3], '2:5':[-1,-1,0,2,1,2], '4:5':[0,2,0,1,0,0], '7:5':[3,2,0,0,0,1], '9:5':[-1,0,2,0,2,0], '11:5':[-1,2,1,2,0,2], '0:6':[-1,3,2,0,0,0], '9:7':[-1,0,2,0,1,0], '4:7':[0,2,0,0,0,0], '2:9':[-1,-1,0,2,3,3], '2:8':[-1,-1,0,2,3,0] };
function ranked(root,type){let list=guitar(root,types[type][2]).slice().sort((a,b)=>a.cost-b.cost||a.bass-b.bass);let c=common[root+':'+type];if(c){let played=c.flatMap((x,i)=>x<0?[]:[tuning[i]+x]);list=[{a:c,played},...list.filter(x=>x.played.slice().sort((a,b)=>a-b).join()!=played.slice().sort((a,b)=>a-b).join())]}return list}
function minOctave(root,mode){return mode?Math.ceil((40-root)/12)-1:Math.ceil((21-root)/12)-1}
function maxOctave(root,type,mode,voicing){let offsets=types[type][2];let top=Math.max(...offsets);if(!mode&&voicing===1&&type!==0){let a=offsets.slice();for(let i=1;i<offsets.length;i++){let n=a.shift();while(n<=a[a.length-1])n+=12;a.push(n);top=Math.max(top,...a)}}return Math.floor(((mode?88:108)-root-top)/12)-1}
function structure(){const offsets=types[type][2], labels=[['R'],['R','3','5'],['R','♭3','5'],['R','♭3','♭5'],['R','3','♯5'],['R','3','5','♭7'],['R','3','5','7'],['R','♭3','5','♭7'],['R','2','5'],['R','4','5'],['R','3','5','6'],['R','♭3','5','6'],['R','3','5','9']][type];const x=n=>21+n*22;let h='<text x="12" y="12" font-size="10" fill="currentColor">Formula: '+offsets.join(' · ')+' (semitones)</text><path d="M21 53 H329" stroke="#62666e"/>';for(let n=0;n<=14;n++)h+=`<path d="M${x(n)} 46 V60" stroke="#62666e"/><text x="${x(n)}" y="73" font-size="9" text-anchor="middle" fill="#a1a5ad">${n}</text>`;offsets.forEach((n,i)=>{h+=`<circle cx="${x(n)}" cy="53" r="5" fill="${i?'#75b6ff':'#236fbd'}"/><text x="${x(n)}" y="89" font-size="10" text-anchor="middle" fill="#91c5ff">${names[(root+n)%12]}</text><text x="${x(n)}" y="101" font-size="9" text-anchor="middle" fill="#a1a5ad">${labels[i]}</text>`;if(i){let a=x(offsets[i-1]),b=x(n);h+=`<path d="M${a} 43 V32 H${b} V43" fill="none" stroke="#75b6ff"/><text x="${(a+b)/2}" y="28" font-size="10" text-anchor="middle" fill="#91c5ff">${n-offsets[i-1]}</text>`}});el('formula').innerHTML=h;}

const progressionKey='chord-lab-progression-v1';
let progression=[], step=-1, seedProgression=true, currentChord;
try {
  const saved=JSON.parse(localStorage.getItem(progressionKey));
  seedProgression=!Array.isArray(saved);
  if(Array.isArray(saved)) progression=saved.filter(item=>
    item && Number.isInteger(item.root) && names[item.root] &&
    Number.isInteger(item.type) && item.type>0 && types[item.type] &&
    [0,1].includes(item.mode) && [1,2].includes(item.voicing) &&
    Number.isInteger(item.octave) && Number.isInteger(item.variant) &&
    Array.isArray(item.pitches) && item.pitches.length>0 && item.pitches.every(n=>Number.isInteger(n)&&n>=21&&n<=108));
} catch {
  showStorageMessage();
}
function showStorageMessage(){
  el('progressStorage').hidden=false;
  el('progressStorage').textContent='Browser storage is unavailable or unreadable. Keep this page open to retain your edits.';
}
function saveProgression(){
  try {
    localStorage.setItem(progressionKey,JSON.stringify(progression));
    el('progressStorage').hidden=true;
  } catch {
    showStorageMessage();
  }
}
function captureStep(){
  return {root,type,octave,mode,voicing,variant:currentChord.variant,pitches:[...ns]};
}
function resolveChord(root,type,octave,mode,voicing,variant){
  octave=Math.max(minOctave(root,mode),Math.min(maxOctave(root,type,mode,voicing),octave));
  const base=types[type][2].map(n=>12*(octave+1)+root+n);
  let pitches=base.slice(), shape=null, count=1;
  if(mode&&voicing===1&&type!==0){
    const choices=ranked(root,type);
    count=choices.length;
    variant=Math.max(0,Math.min(count-1,variant));
    pitches=choices[variant]?.played||[];
    shape=choices[variant]?.a||null;
  } else if(mode){
    const choices=basicShapes(base);
    count=choices.length;
    variant=Math.max(0,Math.min(count-1,variant));
    shape=choices[variant]||null;
  } else if(voicing===1&&type!==0){
    count=base.length;
    variant=Math.max(0,Math.min(count-1,variant));
    for(let i=0;i<variant;i++){
      let n=pitches.shift();
      while(n<=pitches[pitches.length-1]) n+=12;
      pitches.push(n);
    }
  } else variant=0;
  return {root,type,octave,mode,voicing,variant,pitches,shape,count,base};
}
const stepViews=new WeakMap();
function stepForInstrument(item){
  const key=mode+':'+voicing+':'+variant;
  let views=stepViews.get(item);
  if(!views){
    views=new Map();
    stepViews.set(item,views);
  }
  if(!views.has(key)) views.set(key,resolveChord(item.root,item.type,item.octave,mode,voicing,variant));
  return views.get(key);
}
const wideDiagrams=matchMedia('(min-width:900px)');
let manualDiagramColumns=null;
function updateDiagramColumns(){
  const autoLimit=wideDiagrams.matches?4:2;
  const columns=manualDiagramColumns??Math.max(1,Math.min(autoLimit,el('steps').children.length));
  const slider=el('diagram-scale');
  slider.value=String(4-columns);
  const label=columns+' per row';
  el('steps').style.setProperty('--cards-per-row',columns);
  el('cards-per-row').textContent=label;
  slider.setAttribute('aria-valuetext',label);
  updateSliderFill(slider);
}
el('diagram-scale').oninput=()=>{
  manualDiagramColumns=4-Number(el('diagram-scale').value);
  updateDiagramColumns();
};
wideDiagrams.addEventListener('change',updateDiagramColumns);
function selectStep(index){
  if(!progression[index]) return;
  step=index;
  ({root,type,octave}=progression[index]);
  pair=-1;
  draw();

}
function renderComparison(){
  const output=el('comparison');
  output.hidden=!el('compare').checked;
  if(output.hidden) return;
  if(step<1){
    output.textContent='Select a step after the first to compare.';
    return;
  }
  const earlier=[...new Set(stepForInstrument(progression[step-1]).pitches)].sort((a,b)=>a-b);
  const current=[...new Set(stepForInstrument(progression[step]).pitches)].sort((a,b)=>a-b);
  const list=pitches=>pitches.map(note).join(', ')||'—';
  output.textContent='Keep '+list(current.filter(n=>earlier.includes(n)))+
    ' · Release '+list(earlier.filter(n=>!current.includes(n)))+
    ' · Add '+list(current.filter(n=>!earlier.includes(n)));
}
function progressionDiagram(item){
  if(!item.mode) return piano(item.pitches);
  return item.shape ? fretboard(item.shape,item.pitches,item.voicing,item.type) : '';
}
function makeCard(index){
  const card=document.createElement('div');
  card.className='chord-card';
  const select=document.createElement('button');
  select.className='card-select';
  if(index>=0) select.onclick=event=>{if(event.detail===0||!suppressCardClick) selectStep(index)};
  const play=document.createElement('button');
  play.className='card-play';
  play.onclick=()=>playChord(index<0?currentChord.pitches:stepForInstrument(progression[index]).pitches);
  card.append(select,play);
  return card;
}
function updateCard(card,item,index){
  const [select,play]=card.children;
  const label=item.type===0?note(item.base[0]):names[item.root]+types[item.type][1];
  const signature=JSON.stringify(item);
  if(select.dataset.shape!==signature){
    const diagram=progressionDiagram(item);
    select.innerHTML='<strong>'+label+'</strong>'+'<span class="step-meta">'+item.pitches.map(note).join(' ')+'</span>'+
      (diagram?'<svg class="step-diagram" viewBox="'+(item.mode?'0 0 310 98':'0 0 350 104')+
        '" aria-hidden="true">'+diagram+'</svg>':
        '<span class="step-diagram step-unavailable">No compact fingering</span>');
    select.dataset.shape=signature;
  }
  play.setAttribute('aria-label','Play '+label);
  play.disabled=!item.pitches.length;
  if(index<0){
    select.tabIndex=-1;
    select.setAttribute('aria-label','Current chord: '+label+' (not added)');
  } else {
    select.setAttribute('aria-label',(index+1)+'. '+label+(item.mode?' · Guitar':' · Piano'));
    select.classList.toggle('active',index===step);
    select.setAttribute('aria-pressed',String(index===step));
  }
}
function savedCards(){
  return [...el('steps').children].filter(card=>!card.classList.contains('draft-card'));
}
function renderProgression(){
  el('progressTitle').textContent='Progression'+(progression.length?' · '+progression.length:'');
  const row=el('steps');
  let draft=row.querySelector('.draft-card');
  const cards=savedCards();
  progression.forEach((stored,index)=>{
    const card=cards[index]||makeCard(index);
    if(!cards[index]) row.insertBefore(card,draft);
    updateCard(card,stepForInstrument(stored),index);
  });
  cards.slice(progression.length).forEach(card=>card.remove());
  const selected=progression[step];
  const hasDraft=!selected||selected.root!==root||selected.type!==type||stepForInstrument(selected).octave!==octave;
  if(hasDraft){
    if(!draft){
      draft=makeCard(-1);
      draft.classList.add('draft-card');
      row.append(draft);
    }
    updateCard(draft,currentChord,-1);
  } else draft?.remove();
  updateDiagramColumns();
  el('stepClear').disabled=!progression.length;
  if(!progression.length) showClearConfirmation(false);
  el('stepAdd').disabled=type===0||!ns.length;
  el('stepUpdate').disabled=step<0||type===0||!ns.length;
  el('progressHint').textContent=type===0?'Select a chord to add a step.':
    !progression.length?'Choose a chord above, then tap Add current.':
    'Drag to reorder. Drop outside Progression to remove.';
  renderComparison();
}
function showClearConfirmation(open){
  el('clearConfirm').hidden=!open;
  el('stepClear').setAttribute('aria-expanded',String(open));
}
el('stepClear').onclick=()=>{
  if(!progression.length) return;
  showClearConfirmation(true);
  el('stepCancelClear').focus();
};
el('stepCancelClear').onclick=()=>{
  showClearConfirmation(false);
  el('stepClear').focus();
};
el('stepConfirmClear').onclick=()=>{
  if(el('clearConfirm').hidden||!progression.length) return;
  progression.length=0;
  step=-1;
  saveProgression();
  renderProgression();
  el('stepAdd').focus();
};
el('compare').onchange=renderComparison;
el('stepAdd').onclick=()=>{
  progression.push(captureStep());
  saveProgression();
  selectStep(progression.length-1);
};
el('stepUpdate').onclick=()=>{
  progression[step]=captureStep();
  saveProgression();
  selectStep(step);
};

const stepGrid=el('steps'), progressionPanel=el('progression');
let cardDrag=null, suppressCardClick=false;
function editSteps(from,to){
  if(from===to) return;
  const selected=progression[step];
  const [moved]=progression.splice(from,1);
  if(to>=0) progression.splice(to,0,moved);
  step=progression.indexOf(selected);
  saveProgression();
  if(selected===moved&&to<0&&progression.length) selectStep(Math.min(from,progression.length-1));
  else renderProgression();
}
function containsPoint(bounds,x,y){
  return x>=bounds.left&&x<=bounds.right&&y>=bounds.top&&y<=bounds.bottom;
}
stepGrid.onpointerdown=event=>{
  if(cardDrag||!event.isPrimary||event.button!==0) return;
  suppressCardClick=false;
  const button=event.target.closest('.card-select');
  const card=button?.parentElement;
  if(!card||card.parentElement!==stepGrid||card.classList.contains('draft-card')) return;
  cardDrag={button,card,id:event.pointerId,x:event.clientX,y:event.clientY,
    from:savedCards().indexOf(card),to:null,ghost:null};
  button.setPointerCapture(event.pointerId);
};
stepGrid.onpointermove=event=>{
  const d=cardDrag;
  if(!d||event.pointerId!==d.id) return;
  const {clientX:x,clientY:y}=event;
  if(!d.ghost){
    if(Math.hypot(x-d.x,y-d.y)<7) return;
    const rect=d.button.getBoundingClientRect();
    d.offsetX=d.x-rect.left;
    d.offsetY=d.y-rect.top;
    d.ghost=d.button.cloneNode(true);
    d.ghost.className='drag-card';
    d.ghost.setAttribute('aria-hidden','true');
    d.ghost.tabIndex=-1;
    d.ghost.style.width=rect.width+'px';
    document.body.append(d.ghost);
    d.button.classList.add('drag-source');
    suppressCardClick=true;
  }
  d.ghost.style.left=x-d.offsetX+'px';
  d.ghost.style.top=y-d.offsetY+'px';
  const remove=!containsPoint(progressionPanel.getBoundingClientRect(),x,y);
  const cards=savedCards();
  d.to=null;
  if(remove) d.to=-1;
  else if(containsPoint(stepGrid.getBoundingClientRect(),x,y)){
    let nearest=Infinity;
    cards.forEach((card,index)=>{
      const rect=card.getBoundingClientRect();
      const distance=Math.hypot(x-(rect.left+rect.right)/2,y-(rect.top+rect.bottom)/2);
      if(distance<nearest){
        nearest=distance;
        d.to=index;
      }
    });
  }
  cards.forEach((card,index)=>card.classList.toggle('drag-target',d.to===index&&index!==d.from));
  progressionPanel.classList.toggle('drag-remove',remove);
  d.ghost.classList.toggle('drag-remove',remove);
};
function finishDrag(event,drop){
  const d=cardDrag;
  if(!d||event.pointerId!==d.id) return;
  if(drop&&d.ghost) stepGrid.onpointermove(event);
  cardDrag=null;
  if(!d.ghost) return;
  d.ghost.remove();
  d.button.classList.remove('drag-source');
  for(const card of stepGrid.children) card.classList.remove('drag-target');
  progressionPanel.classList.remove('drag-remove');
  if(drop&&d.to!==null) editSteps(d.from,d.to);
}
stepGrid.onpointerup=event=>finishDrag(event,true);
stepGrid.onpointercancel=stepGrid.onlostpointercapture=event=>finishDrag(event,false);
stepGrid.onkeydown=event=>{
  const index=savedCards().indexOf(event.target.parentElement);
  if(index<0) return;
  const next=event.key==='Delete'?-1:
    event.altKey&&event.key==='ArrowLeft'?Math.max(0,index-1):
    event.altKey&&event.key==='ArrowRight'?Math.min(progression.length-1,index+1):null;
  if(next===null) return;
  event.preventDefault();
  editSteps(index,next);
  (savedCards()[next<0?Math.min(index,progression.length-1):next]?.firstElementChild||el('stepAdd')).focus();
};

const majorMoves=[[5,1],[7,1],[9,2],[2,2],[7,5],[4,2]];
const minorMoves=[[5,2],[7,5],[3,1],[8,1],[10,1],[7,2]];
function nextChords(){
  if(type===0) return [];
  const intervals=types[type][2];
  const moves=type===5?[[5,1],[5,2],[9,2],[0,1]]:
    intervals.includes(7)&&intervals.includes(4)?majorMoves:
    intervals.includes(7)&&intervals.includes(3)?minorMoves:null;
  if(moves) return moves.map(([offset,quality])=>[pc(root+offset),quality]);
  const pitches=new Set(intervals.map(interval=>pc(root+interval)));
  return names.flatMap((_,key)=>[1,2].map(quality=>({
    key,quality,shared:types[quality][2].filter(interval=>pitches.has(pc(key+interval))).length
  }))).sort((a,b)=>b.shared-a.shared).slice(0,6).map(({key,quality})=>[key,quality]);
}
function renderSuggestions(){
  const toggle=el('next-suggestions'), options=el('next-options'), hint=el('next-hint');
  const suggestNext=toggle.checked;
  const choices=suggestNext?nextChords():[];
  const suggestedRoots=new Set(choices.map(([key])=>key));
  options.hidden=!choices.length;
  hint.hidden=!suggestNext;
  hint.textContent=suggestNext?(type===0?'Choose a chord to see suggestions.':
    'Try after '+names[root]+types[type][1]):'';
  [...el('roots').children].forEach((button,key)=>button.classList.toggle('suggested',suggestedRoots.has(key)&&key!==root));
  const signature=JSON.stringify(choices);
  if(options.dataset.choices===signature) return;
  options.dataset.choices=signature;
  options.replaceChildren(...choices.map(([key,quality])=>{
    const button=document.createElement('button');
    button.textContent=names[key]+types[quality][1];
    button.onclick=()=>{
      root=key;
      type=quality;
      variant=0;
      pair=-1;
      draw();
      toggle.focus({preventScroll:true});
    };
    return button;
  }));
}
el('next-suggestions').onchange=renderSuggestions;

function draw(){structure();const practical=mode&&voicing===1&&type!==0;const maxOct=maxOctave(root,type,mode,voicing),minOct=minOctave(root,mode);octave=Math.max(minOct,Math.min(maxOct,octave));
el('octLabel').textContent=practical?'Shape controls register':'Octave '+octave;el('octDown').disabled=practical||octave<=minOct;el('octUp').disabled=practical||octave>=maxOct;
active('mode',mode);active('voicing',voicing===2?0:1);active('roots',root);active('types',type);currentChord=resolveChord(root,type,octave,mode,voicing,variant);
const {count}=currentChord;
ns=currentChord.pitches;
el('prevVariant').disabled=currentChord.variant<=0||count<=1;el('nextVariant').disabled=currentChord.variant>=count-1;el('prevVariant').textContent='− '+(mode?'Shape':'Inversion');el('nextVariant').textContent=(count?currentChord.variant+1:0)+' / '+count+' +';
chart('overlay',ns.map((n,i)=>[[n],colors[i]]));chart('sum',ns.length?[[ns,'currentColor']]:[]);lissajous();renderProgression();renderSuggestions()}
function useMediaPlayback(){
  try {
    const session=navigator.audioSession;
    if(session&&session.type!=='playback') session.type='playback';
  } catch {
    // Browsers that reject the session type can still use their default audio path.
  }
}
async function playChord(pitches){
  useMediaPlayback();
  try{audio ||= new (window.AudioContext||window.webkitAudioContext)();await audio.resume();voices.forEach(o=>{try{o.stop()}catch{}});voices=[];const t=audio.currentTime;pitches.forEach(n=>{const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=f(n);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.25/pitches.length,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+1.4);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+1.45);voices.push(o)})}catch{
  el('playStatus').textContent='Audio is unavailable in this browser.';
  el('playStatus').hidden=false;
}}
draw();
if(seedProgression){
  progression.push(captureStep());
  step=0;
  renderProgression();
}
updateSliderFill(el('phase'));
