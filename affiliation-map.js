(() => {
const fields=text=>String(text||'').split('\n').map(line=>line.split('|').map(s=>s.trim())).filter(row=>row[0]);
const key=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').trim();
function groups(d){
 const locations=new Map(),pins=new Map();
 for(const [name,lat,lon] of fields(d.group.affiliationLocations)){
  if(!name||!lat||!lon||!Number.isFinite(+lat)||!Number.isFinite(+lon)||Math.abs(+lat)>90||Math.abs(+lon)>180)continue;
  locations.set(key(name),{name,lat:+lat,lon:+lon});
 }
 const add=(name,aff,status)=>{
  const tokens=locations.has(key(aff))?[aff]:String(aff||'').split(/[,/]/).map(s=>s.trim()).filter(Boolean);
  for(const token of tokens){
   const place=locations.get(key(token));if(!place)continue;
   const coordinate=place.lat+','+place.lon;
   if(!pins.has(coordinate))pins.set(coordinate,{...place,affiliations:new Set(),current:new Set(),former:new Set()});
   const pin=pins.get(coordinate);pin.affiliations.add(place.name);pin[status].add(name);
  }
 };
 d.members.forEach(m=>add(m.name,m.affiliation,'current'));
 fields(d.group.collaborators).forEach(([name,aff])=>add(name,aff,'current'));
 fields(d.group.formerMembers).forEach(([name,aff])=>add(name,aff,'former'));
 return [...pins.values()];
}
window.HPCMM_AFFILIATION_GROUPS=groups;
window.HPCMM_AFFILIATION_MAP=(target,d)=>{
 if(!target)return;
 const places=groups(d);
 const el=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node;};
 const svg=(tag,attrs)=>{const node=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v));return node;};
 const legend=el('div');legend.className='map-legend';
 for(const [status,label] of [['current','Current members & collaborators'],['former','Former members']]){
  const item=el('span'),symbol=el('i');symbol.className='map-symbol '+status;symbol.setAttribute('aria-hidden','true');item.append(symbol,document.createTextNode(label));legend.append(item);
 }
 const stage=el('div');stage.className='map-stage';
 const ocean=svg('svg',{viewBox:'0 0 500 250',role:'img','aria-label':'World map of current and former institutional affiliations'});
 ocean.append(svg('path',{class:'map-land',d:window.HPCMM_MAP_LAND||'',transform:'scale(1.3888888889) translate(180 90)'}));
 stage.append(ocean);target.replaceChildren(legend,stage);
 const info=el('div');info.className='map-info';info.hidden=true;info.setAttribute('aria-live','polite');
 const buttons=[];
 function select(place,button){
  const closing=button.getAttribute('aria-pressed')==='true';
  buttons.forEach(b=>b.setAttribute('aria-pressed','false'));info.replaceChildren();info.hidden=closing;
  if(closing)return;
  button.setAttribute('aria-pressed','true');info.append(el('strong',[...place.affiliations].join(' · ')));
  for(const [status,label] of [['current','Current members & collaborators'],['former','Former members']]){
   if(!place[status].size)continue;
   info.append(el('h4',label));const list=el('ul');
   [...place[status]].sort((a,b)=>a.localeCompare(b)).forEach(name=>list.append(el('li',name)));info.append(list);
  }
 }
 // Tiny true-location symbols remain separate. Use the visible location index to select
 // institutions whose generous pointer targets overlap at world-map scale.
 const index=el('div');index.className='map-location-index';
 for(const place of places){
  const status=place.current.size?(place.former.size?'mixed':'current'):'former';
  const name=[...place.affiliations].join(' · ');
  const button=el('button');button.type='button';button.className='map-pin '+status;
  button.setAttribute('aria-label',name+': '+place.current.size+' current, '+place.former.size+' former');
  button.setAttribute('aria-pressed','false');
  button.style.left=((place.lon+180)/360*100)+'%';button.style.top=((-place.lat+90)/180*100)+'%';
  buttons.push(button);button.addEventListener('click',()=>select(place,button));stage.append(button);
  const link=el('button',name);link.type='button';link.className='map-location '+status;
  link.addEventListener('click',()=>select(place,button));index.append(link);
 }
 target.append(info,index);
 const note=el('p','Institution locations are approximate; multiple affiliations may appear at more than one location.');note.className='map-note';target.append(note);
};
})();
