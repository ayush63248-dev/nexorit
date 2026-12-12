<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Nexorit · Merchandising desk</title>
<style>
*{box-sizing:border-box}
:root{--ink:#162e32;--muted:#536b6c;--line:#d9e2de;--teal:#007969;--mint:#d9f3e8;--gold:#f3ae46}
body{margin:0;background:#f4f6f2;color:var(--ink);font:15px/1.5 "Segoe UI",Arial,sans-serif}
main,header>div{max-width:1190px;margin:auto;padding:0 28px}
header{background:#102e31;color:#fff;padding:17px 0}
header>div,.row,.tabs,.brand{display:flex;align-items:center;justify-content:space-between;gap:14px}
.brand{font-size:21px;font-weight:700;letter-spacing:2px}
.mark{display:flex;gap:3px;align-items:flex-end;transform:skew(-15deg)}
.mark i{width:6px;height:16px;background:#90e7c7}
.mark i:nth-child(2){height:26px}.mark i:last-child{height:21px}
header small{color:#bad2d0}
h1,h2,h3,p{margin:0}
h1{font-size:clamp(26px,3vw,36px);letter-spacing:-1.4px;line-height:1.2}
h2{font-size:19px;letter-spacing:-.45px}h3{font-size:16px}
small,.muted,summary{color:var(--muted);font-size:13px}
button,input,select{font:inherit;color:inherit;border:1px solid #b6c9c4;border-radius:8px;background:white;padding:9px 12px;min-width:0}
button,summary,select{cursor:pointer}
button{font-weight:600;font-size:14px}
button:hover{border-color:var(--teal);background:#f0fffa}
:focus-visible{outline:3px solid #e9ae45;outline-offset:2px}
main{padding-bottom:42px}
.intro{margin:26px 0 19px}
.intro p{margin-top:5px}
.finder{display:grid;grid-template-columns:minmax(170px,1fr) 2fr auto;gap:10px;margin-bottom:17px}
.grid{display:grid;grid-template-columns:minmax(0,1.72fr) minmax(325px,1fr);gap:17px;align-items:start}
.stack{display:grid;gap:17px;min-width:0}
section,details{background:#fff;border:1px solid var(--line);border-radius:15px;padding:21px;min-width:0}
.tag{font-weight:650;text-transform:uppercase;letter-spacing:1.2px;font-size:11px;color:var(--teal)}
#name{font-size:24px;margin:4px 0 14px;text-transform:capitalize}
.metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0 8px}
.metrics div+div{border-left:1px solid var(--line);padding-left:18px}
strong{display:block;font-size:27px;line-height:1.25;letter-spacing:-1px;font-variant-numeric:tabular-nums}
#chart{display:block;width:100%;height:auto;margin:10px 0 2px}
.dot{width:9px;height:9px;background:var(--teal);display:inline-block;border-radius:2px;margin-right:4px}
.legend{display:flex;gap:12px;flex-wrap:wrap}
.legend span:last-child .dot{background:var(--gold)}
.inputs{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:15px 0}
label{display:grid;gap:4px;font-size:13px;font-weight:600}
input,select{width:100%;font-size:15px;font-weight:400}
.result{background:#12383b;color:white;padding:19px;border-radius:12px;margin-top:14px}
.result small,.result .tag{color:#b1ebd8}
.result strong{font-size:31px;margin:4px 0 8px}
.result p{font-size:14px;color:#e3f1eb}
.result hr{border:0;border-top:1px solid #426063;margin:15px 0}
.result b{color:#b1ebd8}
#promo{font-size:20px;display:block;margin-bottom:5px;line-height:1.25}
#why{margin-top:13px}
#pairs{margin-top:10px}
.pair{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 0;border-top:1px solid var(--line)}
.pair button{text-align:left;font-size:14px;border:none;padding:0;background:transparent;color:var(--teal);text-transform:capitalize}
.pair button:hover{text-decoration:underline}.pair small{display:block}
.lift{white-space:nowrap;background:var(--mint);color:#125c4d;border-radius:6px;padding:5px 9px;font-size:13px;font-weight:600}
.primary,.primary:hover{color:white;background:#007462;border-color:#007462}
.primary:hover{background:#005345}
summary{font-size:15px;font-weight:650;color:var(--ink)}
details p{font-size:14px;margin-top:12px}
details{margin-top:17px}
footer{padding:18px 0}
#notice{color:#903b08;background:#fff0d7;padding:10px;border-radius:8px;margin-bottom:15px}
#notice:empty{display:none}
#anchor{margin-top:6px}
#risk{color:#8d4b0c;font-weight:600}
[hidden]{display:none!important}
@media(max-width:850px){.grid{grid-template-columns:1fr}main,header>div{padding-left:15px;padding-right:15px}.finder{grid-template-columns:1fr auto}.finder input{grid-column:1/-1}.intro{align-items:start;flex-wrap:wrap}.intro button{font-size:13px}.brand{font-size:17px}header small{font-size:11px}section{padding:16px}.metrics strong{font-size:22px}.metrics div+div{padding-left:10px}.metrics small{font-size:12px}.row{flex-wrap:wrap;gap:6px}#name{font-size:20px}}
</style>
</head>
<body>
<header><div><div class="brand"><span class="mark"><i></i><i></i><i></i></span>NEXORIT</div><small>TEAM06 &nbsp; / &nbsp; CODE603</small></div></header>
<main>
<div class="row intro">
<div><h1>Merchandising desk</h1><p class="muted" id="period"></p></div>
<button class="primary" id="export">Download decision ↓</button>
</div>
<div class="finder">
<input type="search" id="query" aria-label="Search product" placeholder="Search SKU or product">
<select id="product" aria-label="Selected product"></select>
<button id="reset">Reset scenario</button>
</div>
<div id="notice" role="status"></div>
<div class="grid">
<div class="stack">
<section>
<div class="row"><span class="tag" id="sku"></span><small id="price"></small></div>
<h2 id="name"></h2>
<div class="metrics">
<div><small>Next week · ML</small><strong id="forecast"></strong></div>
<div><small>Last week sold</small><strong id="last"></strong></div>
<div><small>4-week average</small><strong id="average"></strong></div>
</div>
<canvas id="chart" width="1200" height="430" role="img" aria-label="Weekly unit sales and next week forecast"></canvas>
<div class="row"><small class="legend"><span><i class="dot"></i>Actual sales</span><span><i class="dot"></i>ML forecast</span></small><small id="error"></small></div>
<details><summary>Weekly values &amp; backtest</summary><p id="history"></p></details>
</section>
<section>
<h2>Frequently bought together</h2>
<p class="muted">Select a product to inspect its forecast. Pairing uses the last 26 complete weeks.</p>
<div id="pairs"></div>
<small id="pairNote"></small>
</section>
</div>
<section>
<div class="row"><h2>Merchandising agent</h2><span class="tag">What-if</span></div>
<p class="muted">Edit the sample assumptions below. Stock and cost are absent from the invoices.</p>
<div class="inputs">
<label>On hand · units<input id="stock" type="number" min="0" max="10000000" step="1"></label>
<label>Inbound · units<input id="inbound" type="number" min="0" max="10000000" step="1" value="0"></label>
<label>Unit cost · £<input id="cost" type="number" min="0.01" step="0.01" max="100000"></label>
<label>Margin floor · %<input id="floor" type="number" min="0" max="99" value="25" step="1"></label>
</div>
<label>Cost of missing one sale vs one leftover unit
<select id="penalty"><option value="1">Equal costs · 1:1</option><option value="2" selected>Stockout costs twice as much · 2:1</option><option value="4">Stockout costs four times as much · 4:1</option></select></label>
<div class="result" aria-live="polite">
<div class="tag">Suggested order</div><strong id="buy"></strong>
<p id="orderReason"></p><hr>
<b id="promo"></b><p id="offer"></p>
</div>
<div class="muted" id="why"></div>
<p id="risk"></p>
<div id="anchor"></div>
</section>
</div>
<details id="methods"><summary>Model performance &amp; decision rules</summary><div id="report"></div></details>
<footer class="muted">Online Retail II · Historical simulation · All prices in GBP · Review before acting</footer>
</main>
<script src="data.js"></script>
<script src="app.js"></script>
</body>
</html>
