// Use the output of train.py. Stock and unit cost are merchant inputs.
function recommendInventory(p, stock, inbound, cost, floor, ratio = 2) {
    if (![stock,inbound].every(v => Number.isSafeInteger(v) && v>=0) ||
        !Number.isFinite(cost) || cost<=0 || !Number.isFinite(floor) ||
        floor<0 || floor>=100 || ![1,2,4].includes(ratio) || !p.errors.length)
        throw new RangeError("Check inventory, cost, margin and shortage ratio");
    const available=stock+inbound;
    // Minimise empirical shortage and leftover loss under eight historical error scenarios.
    const scenarios=p.errors.map(e=>Math.max(0,Math.round(p.forecast+e))).sort((a,b)=>a-b);
    const target=scenarios[Math.ceil(scenarios.length*ratio/(ratio+1))-1];
    const order=Math.max(0,target-available);
    const cover = available/Math.max(1,p.forecast);
    const surplus = available>target && cover>=1.5 && p.forecast>0;
    const cap=cover>=2 ? 15 : 10;
    const priceCents = Math.round(p.price*100);
    const costCents = Math.round(cost*100);
    const candidates=[15,10,5].filter(d=>d<=cap && surplus && p.rules.length);
    const discount=candidates.find(d=>{
        const cents=Math.round(priceCents*(100-d)/100);
        return cents<priceCents && cents>costCents && (cents-costCents)*100>=floor*cents;
    }) || 0;
    const sale=Math.round(priceCents*(100-discount)/100)/100;
    const margin=100*(sale-cost)/sale;
    return {target, order, discount, sale, margin,
            trigger: discount ? p.rules[0].code : null};
}
if (typeof module !== 'undefined') module.exports = recommendInventory;
