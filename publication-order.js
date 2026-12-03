(function(root){
function validDate(s){if(!/^\d{4}(-\d{2}){0,2}$/.test(s||''))return false;const [y,m,d]=s.split('-').map(Number);if(y<1000||y>9999)return false;if(m!==undefined&&(m<1||m>12))return false;if(d!==undefined&&(d<1||d>new Date(Date.UTC(y,m,0)).getUTCDate()))return false;return true;}
function dateKey(p){const s=validDate(p.publicationDate)?p.publicationDate:/^\d{4}$/.test(p.year||'')?String(p.year):'';return s?s.split('-').concat(['00','00']).slice(0,3).join('-'):'';}
function doi(p){return String(p.doi||(/^https?:\/\/(?:dx\.)?doi\.org\//i.test(p.url||'')?p.url:'')).trim().replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i,'').toLowerCase();}
function title(p){return String(p.title||'').replace(/<[^>]*>/g,'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');}
function repository(p){return /^(10\.1101\/|10\.26434\/|10\.48550\/|10\.5281\/|10\.6084\/)/.test(doi(p))||/preprint|posted-content|data-set|dataset/i.test(p.workType||'');}
function same(a,b){
 const ad=doi(a),bd=doi(b);
 if(ad&&bd&&ad===bd)return true;
 const at=title(a),bt=title(b);
 if(at.length<25||at!==bt)return !ad&&!bd&&a.id&&a.id===b.id;
 // Distinct journal DOIs can represent distinct works; do not merge on title alone.
 if(ad&&bd&&!repository(a)&&!repository(b))return false;
 const ay=Number(dateKey(a).slice(0,4)),by=Number(dateKey(b).slice(0,4));
 return !ay||!by||Math.abs(ay-by)<=3;
}
function quality(p){return (doi(p)?(repository(p)?100:1000):0)+(p.abstract?10:0)+(p.authors?2:0)+dateKey(p).split('-').filter(x=>x!=='00').length;}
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
const api={validDate,dateKey,newest,unique,same};root.HPCMM_PUBLICATIONS=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
