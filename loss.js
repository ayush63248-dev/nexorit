'use strict';
const orderBox=document.createElement('section');
orderBox.style.marginTop='16px';
orderBox.innerHTML=`<div class="row"><h2 id="orderHeading">Products to order</h2><button type="button" id="orderCSV">Order list CSV ↓</button></div>
<p id="orderSummary" aria-live="polite"></p>
<div class="scroll" id="orderScroll" style="max-height:295px"><table style="width:100%" aria-label="Recommended purchases"><thead><tr><th>SKU</th><th>Product</th><th>Order units</th><th>Unit cost</th><th>Line total</th><th>On hand</th><th>Inbound</th><th>Loss avoided</th><th>Profit change</th></tr></thead><tbody id="orderLines"></tbody></table></div>`;
document.querySelector('.band').after(orderBox);
function showOrders(rows,qty,spend){
 const picks=rows.filter(p=>p.q>0);
 orderBox.hidden=false;
 const goalName=$('goal').selectedOptions[0].textContent;
 put('orderHeading',goalName+' · '+picks.length+' products to order');
 put('orderSummary',picks.length?qty.toLocaleString()+' units · '+money(spend)+' total · Suggested purchases only':'No purchases recommended for these inputs.');
 $('orderScroll').hidden=!picks.length;
 $('orderCSV').disabled=!picks.length;
 $('orderLines').replaceChildren();
 for(const p of picks){
  const line=$('orderLines').insertRow();
  for(const value of [p.sku,p.name,p.q,money(p.cost),money(p.cost*p.q),p.stock,p.inbound,money(p.saved),money(p.gain)])line.insertCell().textContent=value;
  line.cells[2].style.cssText='font-weight:800;color:#9b214d;background:#fff0e8';
 }
 $('orderScroll').scrollTop=0;
 $('orderCSV').onclick=()=>saveReport([report[0],...report.slice(1).filter(r=>r[4]>0)],'Nexorit_'+goalName.replaceAll(' ','_')+'_Orders.csv');
}
const $=id=>document.getElementById(id), put=(id,t)=>$(id).textContent=t;
const money=n=>(n/100).toLocaleString('en-GB',{style:'currency',currency:'GBP'});
const pennies=n=>Math.round(n*100);
const products=baseRetail.items.map(x=>({sku:x.code,name:x.name,price:pennies(x.price),cost:Math.max(1,Math.round(x.price*60)),stock:window.ledger?.[x.code]?.units??(x.code==='47566'?88:x.units.at(-1)),inbound:0,d:lossData.outcomes[x.code]}));
let selected,version=0,report=[];
for(const p of products)$('pick').add(new Option(p.sku+' · '+p.name,p.sku));
function selectSKU(code){
 selected=products.find(p=>p.sku===code)||products[0];
 document.querySelectorAll("header nav a").forEach(a=>{const u=new URL(a.href);u.searchParams.set("sku",selected.sku);u.searchParams.set("model",new URLSearchParams(location.search).get("model")==="blend"?"blend":"original");a.href=u.href});
 $('pick').value=selected.sku;$('unit').value=(selected.cost/100).toFixed(2);
 $('on').value=selected.stock;$('incoming').value=selected.inbound;
 put('productInfo',selected.name+' · '+money(selected.price)+' per unit · demand P05–P95: '+selected.d[0]+'–'+selected.d[9]+' units');
}
function syncInputs(){
 if(['unit','on','incoming'].every(k=>$(k).checkValidity())){
 selected.stock=+$('on').value;selected.inbound=+$('incoming').value;selected.cost=pennies(+$('unit').value)
 }
}
function evaluate(p,q,h,extra){
 const supply=p.stock+p.inbound+q,margin=p.price-p.cost;
 let sold=0,miss=0,over=0;
 for(const d of p.d){sold+=Math.min(d,supply);miss+=Math.max(0,d-supply);over+=Math.max(0,supply-d)}
 sold/=10;miss/=10;over/=10;
 const gross=sold*margin,holding=over*h*p.cost,shortage=miss*(Math.max(0,margin)+extra);
 return {revenue:sold*p.price,gross,holding,shortage,loss:shortage+holding,profit:gross-holding};
}
function segments(p,h,penalty,weight){
 const margin=p.price-p.cost,blocks=[];
 if(margin<=0)return blocks;
 let last=p.stock+p.inbound;
 p.d.forEach((d,i)=>{
  if(d<=last)return;
  const gain=Math.round(((10-i)*(margin+penalty*weight)-i*h*p.cost)*100);
  if(gain>0)blocks.push({p,units:d-last,gain,cost:p.cost});
  last=d;
 });
 return blocks;
}
async function solve(blocks,budget){
 if(!blocks.length||!budget)return 'No beneficial purchase within budget';
 if(blocks.reduce((a,b)=>a+b.cost*b.units,0)<=budget){
  for(const b of blocks)b.p.q+=b.units;return 'All beneficial units fit the budget'
 }
 if($('scope').value==='all'&&window.ledger){
  try{
   const response=await fetch('/api/loss-plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({budget,blocks:blocks.map(b=>[b.cost,b.units,b.gain])})});
   if(response.ok){
    const {counts}=await response.json();
    if(counts.length===blocks.length&&counts.every((q,i)=>Number.isInteger(q)&&q>=0&&q<=blocks[i].units)&&counts.reduce((s,q,i)=>s+q*blocks[i].cost,0)<=budget){
     counts.forEach((q,i)=>blocks[i].p.q+=q);return 'Integer optimization · SciPy MILP'
    }
   }
  }catch{}
 }
 for(const b of blocks.sort((a,b)=>b.gain/b.cost-a.gain/a.cost)){
  const q=Math.min(Math.floor(budget/b.cost),b.units);b.p.q+=q;budget-=q*b.cost;
 }
 return $('scope').value==='one'?'Best affordable quantity for this SKU':'Approximate plan · marginal benefit per pound';
}
function detail(id,rows){
 $(id).replaceChildren();
 for(const [label,value] of rows){
  const r=document.createElement('div');r.className='row';
  const a=document.createElement('span'),b=document.createElement('span');a.textContent=label;b.textContent=money(value);r.append(a,b);$(id).append(r)
 }
}
function mark(){
 orderBox.hidden=true;
 version++;document.body.classList.add('stale');$('download').disabled=true;put('noticePlan','Inputs changed. Calculate again to refresh the results.')
}
async function calculate(){
 if(!$('controls').reportValidity())return;
 syncInputs();const ticket=++version;
 const budget=pennies(+$('budget').value),h=+$('hold').value/100,extra=pennies(+$('penalty').value),weight=+$('goal').value;
 const rows=($('scope').value==='one'?[selected]:products).map(p=>({...p,q:0}));
 put('noticePlan','Calculating…');$('download').disabled=true;
 const method=await solve(rows.flatMap(p=>segments(p,h,extra,weight)).filter(b=>b.cost<=budget),budget);
 if(ticket!==version)return;
 let spend=0,qty=0;
 for(const p of rows){
  p.before=evaluate(p,0,h,extra);p.after=evaluate(p,p.q,h,extra);p.saved=p.before.loss-p.after.loss;p.gain=p.after.profit-p.before.profit;
  spend+=p.cost*p.q;qty+=p.q
 }
 const total=(key,period='after')=>rows.reduce((a,p)=>a+p[period][key],0);
 put('qty',qty.toLocaleString());put('spend',money(spend));put('left',money(budget-spend));put('n',rows.filter(p=>p.q).length+' / '+rows.length);
 put('loss',money(total('loss')));put('profit',money(total('profit')));
 detail('lossRows',[['Without purchase',total('loss','before')],['Shortage cost',total('shortage')],['Leftover holding cost',total('holding')]]);
 detail('profitRows',[['Without purchase',total('profit','before')],['Expected revenue',total('revenue')],['Gross profit',total('gross')],['Less holding cost',total('holding')]]);
 put('saved','Loss avoided: '+money(total('loss','before')-total('loss')));
 put('gain','Profit change: '+money(total('profit')-total('profit','before')));
 put('noticePlan',method+' · '+$('goal').selectedOptions[0].textContent);
 rows.sort((a,b)=>Number(!!b.q)-Number(!!a.q)||(b.gain+weight*(b.saved-b.gain))-(a.gain+weight*(a.saved-a.gain)));
 const top=rows[0];
 put('reason',qty?'Order '+top.q+' units of '+top.name+' for '+money(top.q*top.cost)+'. Its estimated shortage cost falls by '+money(top.before.shortage-top.after.shortage)+'.':'Hold the order. Check available stock, purchase cost and budget.');
 report=[['SKU','Product','Available','Median demand','Order','Spend GBP','Loss avoided GBP','Profit change GBP','Cost GBP','Budget GBP','Goal']];
 $('rows').replaceChildren();
 for(const p of rows){
  const tr=document.createElement('tr'),values=[p.stock+p.inbound,(p.d[4]+p.d[5])/2,p.q,p.cost*p.q,p.saved,p.gain];
  values.forEach((v,i)=>{if(!i){const name=document.createElement('td');name.textContent=p.sku+' · '+p.name;tr.append(name)}const cell=document.createElement('td');cell.textContent=i>=3?money(v):v;tr.append(cell)});
  $('rows').append(tr);report.push([p.sku,p.name,...values.map((v,i)=>i>=3?(v/100).toFixed(2):v),p.cost/100,budget/100,$('goal').selectedOptions[0].textContent])
 }
 showOrders(rows,qty,spend);
 document.body.classList.remove('stale');$('download').disabled=false
}
function saveReport(report,filename){
 const csv=report.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
};
$('download').onclick=()=>saveReport(report,'Nexorit_Purchase_Plan.csv');
$('controls').onsubmit=e=>{e.preventDefault();calculate()};
$('controls').oninput=e=>{mark();if(e.target!==$('pick'))syncInputs()};
$('controls').onreset=e=>{e.preventDefault();location.reload()};
$('pick').onchange=()=>{selectSKU($('pick').value);mark()};
put('source',window.ledger?'SQLite snapshot · Reload for latest stock':'Simulated inventory · Preview');
put('modelInfo','Forecast week '+lossData.week+'. Eight-week backtest over '+lossData.tests+' predictions. Median forecast MAE '+lossData.mae+' units vs four-week average '+lossData.baseline+'. The 5th–95th percentile interval contained '+lossData.coverage+'% of observed sales.');
selectSKU(new URLSearchParams(location.search).get('sku')||'47566');calculate();
