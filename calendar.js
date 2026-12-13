let lastPlanKey='';
function refreshCalendar(){
 const i=Number(el('season').value),future=i>1;
 const key=current.code+'-'+i;
 if(key!==lastPlanKey){el('opening').value=0;lastPlanKey=key}
 el('openingLabel').hidden=!future;
 put('planName',current.name);
 if(!decision||!el('buffer').checkValidity()||el('buffer').value===''||future&&(!el('opening').checkValidity()||el('opening').value==='')){
  put('planCards','Check the highlighted fields. Use whole units and a buffer from 0 to 100%.');put('planNote','');return
 }
 const available=decision.stock+decision.inbound,units=horizons.units[current.code];
 const dates=['5 Dec 2011 – 3 Jan 2012','5 Dec 2011 – 29 Feb 2012','1 Mar – 31 May 2012','1 Jun – 31 Aug 2012','1 Sep – 30 Nov 2012'];
 function tile(title,period,sales,stock,target=Math.ceil(sales*(100+Number(el('buffer').value))/100)){
  return '<article><small>'+title+'</small><p>'+period+'</p><strong>'+sales.toLocaleString('en-GB')+' units</strong>Expected sales<p>Target '+target+' − available '+stock+'</p><b>Restock '+Math.max(0,target-stock)+' units</b></article>'
 }
 el('planCards').innerHTML=tile('WEEKLY','5 – 11 Dec 2011',Math.round(current.forecast),available,decision.target)+tile('MONTHLY · 30 DAYS',dates[0],units[0],available)+tile(el('season').selectedOptions[0].text,dates[i],units[i],future?Number(el('opening').value):available);
 put('planNote','Now: '+decision.stock+' on hand + '+decision.inbound+' inbound. '+(future?'Future season starts with zero units unless you enter projected opening stock.':'Monthly and winter targets include your extra buffer.')+' Estimates only. No order is placed.');
}
if(page==='forecast'){
 for(const id of ['season','buffer','opening']) el(id).oninput=refreshCalendar;
 el('planScores').innerHTML=horizons.scores.map(([d,m,b,t])=>'<p><b>'+d+' days</b> · Blend '+m+' · 4-week average '+b+' · Trees '+t+'</p>').join('')
}
