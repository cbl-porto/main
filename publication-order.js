(function(root){
function decodeText(value){
 const named={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',thinsp:' ',ensp:' ',emsp:' ',ndash:'–',mdash:'—',lsquo:'‘',rsquo:'’',ldquo:'“',rdquo:'”',hellip:'…',alpha:'α',beta:'β',gamma:'γ',delta:'δ',Delta:'Δ',mu:'μ',times:'×',deg:'°',plusmn:'±',le:'≤',ge:'≥',aacute:'á',eacute:'é',iacute:'í',oacute:'ó',uacute:'ú',atilde:'ã',otilde:'õ',ccedil:'ç'};
 let text=String(value??'');
 for(let pass=0;pass<3;pass++){
  const next=text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z][a-z0-9]+);/gi,(all,entity)=>{
   if(entity[0]==='#'){const hex=entity[1].toLowerCase()==='x',code=parseInt(entity.slice(hex?2:1),hex?16:10);return code>0&&code<=0x10ffff&&!(code>=0xd800&&code<=0xdfff)?String.fromCodePoint(code):all;}
   return Object.hasOwn(named,entity)?named[entity]:all;
  });
  if(next===text)break;text=next;
 }
 return text;
}
function cleanText(value){return decodeText(value).replace(/<[^>]*>/g,'').replace(/\\([<>])/g,'$1').replace(/\s+/g,' ').trim();}
function formatText(value){
 const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const tags={i:'em',em:'em',b:'strong',strong:'strong',sub:'sub',sup:'sup'};
 const tokens=decodeText(value).replace(/\\([<>])/g,'$1').split(/(<[^>]*>)/g),stack=[];
 let result='';
 for(const token of tokens){
  if(token.startsWith('<')&&token.endsWith('>')){
   const match=token.match(/^<\s*(\/?)\s*(i|em|b|strong|sub|sup)\s*>$/i);
   if(!match)continue;
   const tag=tags[match[2].toLowerCase()];
   if(match[1]){if(stack.at(-1)===tag){stack.pop();result+='</'+tag+'>';}}
   else{stack.push(tag);result+='<'+tag+'>';}
  }else result+=escape(token);
 }
 while(stack.length)result+='</'+stack.pop()+'>';
 return result.trim();
}

function validDate(s){if(!/^\d{4}(-\d{2}){0,2}$/.test(s||''))return false;const [y,m,d]=s.split('-').map(Number);if(y<1000||y>9999)return false;if(m!==undefined&&(m<1||m>12))return false;if(d!==undefined&&(d<1||d>new Date(Date.UTC(y,m,0)).getUTCDate()))return false;return true;}
function dateKey(p){const s=validDate(p.publicationDate)?p.publicationDate:/^\d{4}$/.test(p.year||'')?String(p.year):'';return s?s.split('-').concat(['00','00']).slice(0,3).join('-'):'';}
function doi(p){const value=String(p.doi||(/^https?:\/\/(?:dx\.)?doi\.org\//i.test(p.url||'')?p.url:'')).trim().replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i,'').toLowerCase();return value==='10.1021/acscatal.8602616'?'10.1021/acscatal.8b02616':value;}
function title(p){return cleanText(p.title).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');}
function repository(p){return /^(10\.1101\/|10\.26434\/|10\.48550\/|10\.5281\/|10\.6084\/|10\.20944\/preprints)/.test(doi(p))||/preprint|posted-content|data-set|dataset/i.test(p.workType||'');}
function translatedTitle(p){
 const raw=String(p.title||'').trim();
 // Strip only a final parenthetical phrase; matching still requires the long base
 // title to equal another complete title and the same journal.
 return raw.replace(/\s*\([^()]{25,}\)\s*$/,'');
}
function journal(p){
 const explicit=String(p.journal||'').trim();
 return title({title:explicit||String(p.authors||'').split('·').slice(1).join('·').trim()});
}
function matchingTitle(a,b){
 if(title(a)===title(b))return true;
 const at=title(a),bt=title(b),abase=title({title:translatedTitle(a)}),bbase=title({title:translatedTitle(b)});
 return Math.min(abase.length,bbase.length)>=40&&journal(a)&&journal(a)===journal(b)&&
  ((abase===bt&&abase!==at)||(bbase===at&&bbase!==bt));
}
function same(a,b){
 const ad=doi(a),bd=doi(b);
 if(ad&&bd&&ad===bd)return true;
 const at=title(a),bt=title(b);
 if(at.length<25||!matchingTitle(a,b))return !ad&&!bd&&a.id&&a.id===b.id;
 // Distinct journal DOIs can represent distinct works; do not merge on title alone.
 if(ad&&bd&&!repository(a)&&!repository(b))return false;
 const ay=Number(dateKey(a).slice(0,4)),by=Number(dateKey(b).slice(0,4));
 return !ay||!by||Math.abs(ay-by)<=3;
}
function quality(p){return (String(p.doi||p.url||'').includes('acscatal.8602616')?-100:0)+(doi(p)?(repository(p)?100:1000):0)+(p.abstract?10:0)+(p.authors?2:0)+dateKey(p).split('-').filter(x=>x!=='00').length;}
function unique(items){
 const groups=[];
 for(const paper of items){
  // Require compatibility with every existing entry to avoid bridging two different journal DOIs.
  let group=groups.find(g=>g.every(other=>same(other,paper)));
  if(group)group.push(paper);else groups.push([paper]);
 }
 return groups.map(g=>g.reduce((best,p)=>quality(p)>quality(best)?p:best));
}
function newest(items,limit=Infinity){return unique(items).sort((a,b)=>dateKey(b).localeCompare(dateKey(a))||String(a.title).localeCompare(String(b.title))).slice(0,limit);}
const api={cleanText,formatText,validDate,dateKey,newest,unique,same};root.HPCMM_PUBLICATIONS=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
