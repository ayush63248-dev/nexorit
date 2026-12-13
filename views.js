const fields3=['stock','inbound','cost','floor','penalty'];
const chapters=['research','cleaning','sales','baskets','evaluation','demo'];
function route(){
 updateHealth();if(page==='forecast')refreshCalendar();
 const u=new URLSearchParams({sku:current.code,model:blended?'blend':'original'});
 if(decision)for(const id of fields3)if(!window.ledger||!['stock','inbound','penalty'].includes(id))u.set(id,el(id).value);
 document.querySelectorAll('a[data-page]').forEach(a=>a.href=a.dataset.page+'.html?'+keep(u));
 if(page==='dashboard'){
  put('summaryName',current.name);
  el('metrics').innerHTML=[['Available',decision?.stock+decision?.inbound],['Target',decision?.target],['Forecast',Math.round(current.forecast)],['Order',decision?.order],['Offer',decision?.promo_pct+'%'],['Margin',decision?.margin_pct+'%']].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('');
  put('summaryText',el('offer').textContent)
 }
}
function sculpture(){
 let a=angle*.65+.07*Math.sin(time*.6);C=Math.cos(a);S=Math.sin(a);
 g.clearRect(0,0,640,480);
 const partners=current.rules.map(i=>i.confidence);
 let nums=[decision?decision.stock+decision.inbound:0,decision?.target||0,Math.round(current.forecast)],names=['Available','Target','Forecast'];
 if(page==='forecast'){nums=[...current.units,Math.round(current.forecast)];names=[]}
 if(page==='pricing'){nums=[decision?.unit_cost_gbp||0,decision?.price_gbp||0,current.price];names=['Cost','Offer','List']}
 if(page==='affinity'||page==='baskets'){nums=page==='baskets'?[43.6,22.4,20.4]:partners;names=nums.map((_,i)=>'#'+(i+1))}
 if(page==='analytics'){nums=[200,104];names=['SKUs','Weeks']}
 if(page==='cleaning'){nums=[stats.raw,stats.lines];names=['Raw','Clean']}
 if(page==='sales'){nums=Object.values(review.months);names=[]}
 if(page==='evaluation'){nums=review.scores.map(x=>x[1]);names=['Mean','Boost','Trees','Blend']}
 const max=Math.max(.01,...nums),step=460/nums.length;
 g.save();g.translate(0,28);
 box(0,-24,0,500,16,156,dark);box(0,-8,0,500,3,156,ice);box(0,-5,0,500,6,156,dark);
 for(let j=0;j<5;j++)box(0,1,-60+j*30,480,1,1,steel);
 nums.forEach((n,i)=>{
 const x=(i-(nums.length-1)/2)*step,h=239*n/max*(paused?1:Math.min(1,.13+time*1.7));
 let col=i===nums.length-1?(page==='forecast'?orange:lime):i%2?steel:ice;
 if(page==='sales'&&i%12===10)col=orange;
 if(n>0){box(x,2,0,step*.72,h,68,col);box(x,2+h,0,step*.72,2,68,col)}
 if(names.length){
 g.textAlign='center';g.fillStyle='#142e4b';g.font='bold 19px Arial';
 let [tx,ty]=pt(x,h+6,0);g.fillText((page==='pricing'?'£':'')+n.toLocaleString('en-GB')+(['affinity','baskets'].includes(page)?'%':''),tx,ty-23);
 g.font='bold 16px Arial';g.fillText(names[i],...pt(x,-44,84))
 }
 });
 g.restore()
}

function insight(i){
 const [title,sub,body,tip]=pages[i];
 return '<section class="insight"><h2>'+title+'</h2><p>'+sub+'</p>'+body+'<p><b>'+tip+'</b></p></section>'
}
if(page==='analytics'){
 el('focus').innerHTML=insight(0);
 el('takeaway').outerHTML='<div class="analysisGrid">'+[1,2,3].map(insight).join('')+'</div>'
}
if(page==='forecast')el('validation').innerHTML=insight(4);
if(byCode.has(params.get('sku')))select(byCode.get(params.get('sku')));
for(const id of fields3)if(params.has(id)){const old=el(id).value;el(id).value=params.get(id);if(!el(id).value||!el(id).checkValidity())el(id).value=old}
recommend();
put('model',blended?'Blend ⇄':'Original ⇄');
el('model').onclick=()=>{const u=new URLSearchParams({sku:current.code,model:blended?'original':'blend'});for(const id of fields3)u.set(id,el(id).value);location.href=page+'.html?'+keep(u)};
window.refreshShelf=sync;sync();fillCount=aim;render();requestAnimationFrame(tick)
