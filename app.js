"use strict";
const {items,stats} = retail;
const byCode = new Map(items.map(p => [p.code,p]));
const put = (id,value) => { el(id).textContent = value; };
const money = amount => "£" + amount.toFixed(2);
const average = values => values.reduce((a,b) => a+b,0)/values.length;
const title = p => p.name.toLowerCase();
let current = items[0];
let decision;

function weekLabel(offset) {
    const date = new Date(stats.forecast+"T00:00:00Z");
    date.setUTCDate(date.getUTCDate()+7*offset);
    return date.toLocaleDateString("en-GB",{day:"numeric",month:"short",timeZone:"UTC"});
}

function draw(p) {
    const canvas = el("chart");
    const g = canvas.getContext("2d");
    g.clearRect(0,0,1200,430);
    const values = [...p.units,Math.round(p.forecast)];
    const ceiling = Math.ceil(Math.max(1,...values)/4)*4;
    g.font = "23px Segoe UI,Arial";
    g.textAlign = "right";
    for(let i=0;i<=4;i++) {
        const y = 360-78*i;
        g.fillStyle = "#314d66";
        g.fillText(ceiling*i/4,88,y+7);
        g.fillStyle = "#dfebf2";
        g.fillRect(100,y,1090,2);
    }
    g.textAlign = "center";
    values.forEach((v,i) => {
        const x = 138+i*77;
        const height = v/ceiling*312;
        g.fillStyle = i===13 ? "#c86414" : "#904587";
        g.fillRect(x-24,360-height,48,height);
        g.fillStyle = "#314d66";
        if(i%3===0 || i===13) g.fillText(i===13 ? "Next" : weekLabel(i-13),x,405);
        if(i===13) g.fillText(v,x,345-height);
    });
    put("history",p.units.map((v,i) => weekLabel(i-13)+" · "+v+
        (i>=5 ? " (predicted "+p.backtest[i-5]+")":"")).join("   /   "));
}

function listProducts(filter) {
    const matches = byCode.has(filter.trim().toUpperCase()) ? [byCode.get(filter.trim().toUpperCase())] : items.filter(p => (p.code+" "+p.name).toLowerCase().includes(filter.toLowerCase().trim()));
    el("product").replaceChildren(...matches.map(p => new Option(p.code+" · "+p.name,p.code)));
    el("product").disabled = !matches.length;
    put("notice",matches.length ? "" : "No match in the 200 selected SKUs. Showing the previous decision.");
    if(matches.length) select(matches[0]);
}

function select(p) {
    current = p;
    el("product").value = p.code;
    put("sku","SKU "+p.code);
    put("price","Median price "+money(p.price));
    put("name",title(p));
    put("forecast",Math.round(p.forecast));
    put("last",p.units.at(-1));
    put("average",average(p.units.slice(-4)).toFixed(2));
    put("error","8-week MAE · "+average(p.errors.map(Math.abs)).toFixed(1)+" units");
    draw(p);
    el("pairs").replaceChildren();
    for (const rule of p.rules) {
        const partner = byCode.get(rule.code);
        const row = document.createElement("div");
        row.className = "pair";
        const info = document.createElement("div");
        const button = document.createElement("button");
        button.textContent = title(partner)+" ↗";
        button.onclick = () => {
            el("query").value="";
            listProducts("");
            select(partner);
        };
        const label = document.createElement("small");
        label.textContent = rule.shared+" of "+rule.total+" baskets · "+rule.confidence+"% also bought this";
        info.append(button,label);
        const badge = document.createElement("span");
        badge.className="lift";
        badge.textContent=rule.lift+"× lift";
        row.append(info,badge);
        el("pairs").append(row);
    }
    put("pairNote",p.rules.length ? "Lift compares the partner’s frequency in these baskets with its frequency across all baskets." : "No pair meets the minimum evidence threshold.");
    reset(true);
    if(window.selectLedger)window.selectLedger();
}

function reset(restore=false) {
    const [units,incoming,weight]=(restore===true && edits.get(current.code))||sample(current);
    el("stock").value = units;
    el("inbound").value = incoming;
    el("cost").value = Math.max(0.01,current.price*0.6).toFixed(2);
    el("floor").value = 25;
    el("penalty").value = weight;
    recommend();
}

function recommend() {
    const p=current;
    for(const key of ["buy","orderReason","promo","offer","why","risk","anchor"]) put(key,"");
    el("export").disabled=true;
    decision=null;
    const fields=["stock","inbound","cost","floor"].map(el);
    if(fields.some(field => field.value==="" || !field.checkValidity())) {
        if(window.refreshShelf)window.refreshShelf();
        put("buy","Check inputs");
        put("orderReason","Use whole nonnegative stock, positive cost and margin from 0 to 99%.");
        return;
    }
    const [stock,inbound,cost,floor] = fields.map(f=>f.valueAsNumber);
    const ratio=Number(el("penalty").value);
    const {target,order,cover,surplus}=positionFor(p,stock,inbound,ratio);
    put("buy",order ? order.toLocaleString("en-GB")+" units" : "Hold order");
    put("orderReason","Target "+target+" − "+stock+" on hand − "+inbound+" inbound. "+
        "Assumes supply arrives before the forecast week.");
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
    if(discount) {
        const partner=byCode.get(p.rules[0].code);
        put("promo","Test "+discount+"% off · "+money(sale));
        put("offer","Offer this SKU to shoppers with "+partner.name.toLowerCase()+
            " in their basket. Exclude those already buying this SKU.");
        const growth=100*((p.price-cost)/(sale-cost)-1);
        put("anchor","To preserve gross profit, sales must rise "+growth.toFixed(1)+
            "%. Test against a no-offer group.");
    } else {
        put("promo","Keep price · "+money(p.price));
        put("offer",order ? "Replenish first. A discount could increase shortage risk." :
            !surplus ? "No excess above both the stock target and the 1.5-week threshold." :
            !p.rules.length ? "No supported basket partner." : "No eligible discount clears your margin floor.");
    }
    put("why","Estimated gross margin "+margin.toFixed(1)+"% at "+money(sale)+
        ". Target uses the "+(100*ratio/(1+ratio)).toFixed(0)+"th percentile of eight demand scenarios.");
    if(margin+1e-8<floor) put("risk","Base margin is below your floor. Review cost and price before ordering.");
    decision={sku:p.code,week:stats.forecast,forecast_units:p.forecast,stock,inbound,
        unit_cost_gbp:cost,margin_floor_pct:floor,shortage_ratio:ratio,target,order,
        reference_gbp:p.price,promo_pct:discount,price_gbp:sale,
        trigger_sku:discount?p.rules[0].code:"",margin_pct:margin.toFixed(1),review:el("risk").textContent};
    el("export").disabled=false;if(window.refreshShelf)window.refreshShelf();
}

function downloadDecision() {
    if(!decision) return;
    const csv=[Object.keys(decision),Object.values(decision)].map(row=>row.join(",")).join("\r\n");
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
    link.download="nexorit-"+current.code+".csv";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}

put("period","Forecast week · "+weekLabel(0)+" 2011  /  "+stats.count+" SKUs  /  Historical replay");
const notes=[
    "Data · "+stats.raw.toLocaleString("en-GB")+" lines across two sheets. Removed "+stats.overlap+
    " repeated invoice lines from the first sheet and "+stats.cancel+" cancellation lines. Positive-price, positive-quantity merchandise in full weeks left "+
    stats.lines.toLocaleString("en-GB")+" lines and "+stats.products+" product codes.",
    "Forecast · Top 200 products by distinct invoices in the 26 weeks before "+stats.test+
    ". The selected tree model predicts weekly units from prior sales, volatility, seasonal lags and market trends. No future sales enter the features.",
    "Backtest · "+stats.tests+" one-week forecasts across eight complete weeks. Mean absolute error "+
    stats.mae+" units vs "+stats.baseline+" for the four-week mean. WAPE "+stats.wape+
    "%. These weeks informed model refinement. Performance can vary by product.",
    "Order · Add each signed backtest error to next week’s forecast and floor demand at zero. The selected cost ratio chooses the stock level that minimises weighted shortage and leftover units in these eight scenarios. Sample stock uses last week’s sales except Party Bunting (88 units), cost is 60% of median price, inbound is zero. Replace these examples with your own inputs.",
    "Offer · Among "+stats.recent+" recent invoices, require 15 shared baskets, 5% confidence and 1.5× lift. If stock exceeds target and covers at least 1.5 weeks, try 5 or 10% off. At two weeks allow 15%. Pick the largest eligible tier within the margin floor. Affinity measures co-purchase, not incremental demand. Test the offer before rollout.",
    "Limits · Sales may understate demand during stockouts. Gross sales exclude cancellations and returns. Price is the median invoice-line price over 26 weeks, with full-history fallback. Transaction records contain no live inventory, costs or promotion experiments."
];
for(const note of notes) {
    const paragraph=document.createElement("p");
    paragraph.textContent=note;
    el("report").append(paragraph);
}
el("query").oninput=event=>listProducts(event.target.value);
el("product").onchange=event=>select(byCode.get(event.target.value));
el("reset").onclick=reset;
el("export").onclick=downloadDecision;
for(const id of ["stock","inbound","cost","floor","penalty"]) el(id).oninput=recommend;
listProducts("");
