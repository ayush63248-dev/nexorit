// Inventory scenarios travel with internal links, including in offline file mode.
const labels=['Stockout','Low stock','Optimal','Overstock'];
const edits=new Map();
for(const entry of (params.get('edits')||'').split('~')){
 const [sku,...raw]=entry.split(',');
 const [s,i,r]=raw.map(Number);
 if(raw.length===3 && [s,i].every(n=>Number.isInteger(n)&&n>=0&&n<=10000000)&&[1,2,4].includes(r))edits.set(sku,[s,i,r]);
}
function sample(p){return [window.ledger?.[p.code]?.units??(p.code==='47566'?88:p.units.at(-1)),0,2]}
function positionFor(p,stock,inbound,ratio){
 const available=stock+inbound;
 const scenarios=p.errors.map(e=>Math.max(0,Math.round(p.forecast+e))).sort((a,b)=>a-b);
 const target=scenarios[Math.ceil(scenarios.length*ratio/(ratio+1))-1];
 const order=Math.max(0,target-available);
 const cover=available/Math.max(1,p.forecast);
 const surplus=available>target && (p.forecast===0 || cover>=1.5);
 const status=stock===0?0:order>0?1:surplus?3:2;
 return {stock,inbound,ratio,available,target,order,cover,status,surplus:status===3&&p.forecast>0};
}
function keep(u){
 if(edits.size)u.set('edits',Array.from(edits,([code,values])=>[code,...values].join(',')).join('~'));
 return u;
}
let selectedStatus=-1,offset=0,matched=[];
function updateHealth(){
 if(decision){
  const a=[decision.stock,decision.inbound,Number(el('penalty').value)];
  if(a.join()===sample(current).join())edits.delete(current.code);else edits.set(current.code,a);
 }
 const badge=el('healthBadge')||el('homeBadge');
 if(badge){
  const key=decision?positionFor(current,decision.stock,decision.inbound,+el('penalty').value).status:-1;
  badge.className='healthBadge tone'+key;
  badge.textContent=key<0?'Check inputs':labels[key]+' · '+(edits.has(current.code)?'Preview':window.ledger?'Saved stock':'Sample stock');
 }
 if(page==='dashboard')drawList()
}
function drawList(){
 const rows=items.map(p=>({p,...positionFor(p,...(edits.get(p.code)||sample(p)))}));
 const query=el('lookup').value.trim().toLowerCase();
 const filters=el('healthCards');filters.replaceChildren();
 ['All products',...labels].forEach((name,i)=>{
  const key=i-1,count=rows.filter(x=>key<0||x.status===key).length;
  const button=document.createElement('button');button.className='tone'+key;
  button.setAttribute('aria-pressed',selectedStatus===key);
  button.innerHTML=name+'<strong>'+count+'</strong>';
  button.onclick=()=>{selectedStatus=key;offset=0;el('lookup').value='';drawList();filters.children[i].focus({preventScroll:true})};
  filters.append(button);
 });
 matched=rows.filter(x=>(selectedStatus<0||x.status===selectedStatus)&&(byCode.has(query.toUpperCase())?x.p.code===query.toUpperCase():(x.p.code+' '+x.p.name).toLowerCase().includes(query)))
 .sort((a,b)=>a.status-b.status||b.order-a.order||b.available-a.available);
 if(offset>=matched.length)offset=0;
 const tbody=el('stockRows');tbody.replaceChildren();
 for(const x of matched.slice(offset,offset+6)){
  const tr=document.createElement('tr');
  function cell(v){const td=document.createElement('td');td.textContent=v;tr.append(td);return td}
  const name=cell(''),code=document.createElement('small');
  name.textContent=x.p.name.toLowerCase();code.textContent=x.p.code+(edits.has(x.p.code)?' · Preview':window.ledger?' · Saved':' · Sample');name.append(code);
  cell(labels[x.status]).className='tone'+x.status;
  [x.stock,x.inbound,Math.round(x.p.forecast),x.target,x.order].forEach(cell);
  const a=document.createElement('a'),dest=x.status===3?'pricing':'dashboard';
  const u=keep(new URLSearchParams({sku:x.p.code,model:blended?'blend':'original'}));
  if(x.p.code===current.code&&decision){u.set('floor',decision.margin_floor_pct);u.set('cost',decision.unit_cost_gbp)}
  a.href=dest+'.html?'+u+(dest==='dashboard'?'#ledgerPanel':'');
  a.textContent=x.status===3?'Review price ↗':x.order?'Restock ↗':x.status===0?'Check inbound ↗':'Inspect ↗';
  cell('').append(a);tbody.append(tr)
 }
 put('rangeText',matched.length?(offset+1)+'–'+Math.min(offset+6,matched.length)+' of '+matched.length:'No products found');
 el('back6').disabled=!offset;el('more6').disabled=offset+6>=matched.length;
 el('csvStock').disabled=!matched.length;
}
if(page==='dashboard'){
 el('lookup').oninput=()=>{offset=0;drawList()};
 el('back6').onclick=()=>{offset-=6;drawList()};
 el('more6').onclick=()=>{offset+=6;drawList()};
 el('csvStock').onclick=()=>{
  const out=[['SKU','Product','Status','On hand','Inbound','Forecast','Target','Order','Simulation','Model'],...matched.map(x=>[x.p.code,x.p.name,labels[x.status],x.stock,x.inbound,x.p.forecast,x.target,x.order,edits.has(x.p.code)?'Preview':window.ledger?'Saved':'Sample',blended?'Blend':'Original'])];
  const csv=out.map(r=>r.map(y=>'"'+String(y).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='Nexorit_Stock_Simulation.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
 }
}
