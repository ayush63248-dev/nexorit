<section id="ledgerPanel"><div class="row"><h2>Saved inventory</h2><a href="/api/export.xlsx" id="downloadBook">Export Excel ↓</a></div>
<p id="savedItem"></p>
<div class="row"><strong id="savedUnits"></strong><span id="savedStatus"></span></div>
<p class="muted">Record units physically received or removed. No supplier order is placed. The planner below is a preview only.</p>
<form id="moveForm"><label>Movement<select id="moveType"><option value="restock">Restock · received</option><option value="remove">Remove · sold or issued</option></select></label>
<label>Quantity<input id="moveQty" type="number" required="" min="1" max="10000000" step="1"></label>
<button class="primary" id="saveMove" type="submit">Confirm restock</button></form>
<p role="status" id="moveNote"></p>
<details open=""><summary>Recent transactions · last 25 for this SKU</summary><div class="stockScroll"><table><thead><tr><th>Local time</th><th>Action</th><th>Qty</th><th>Before</th><th>After</th></tr></thead><tbody id="movements"></tbody></table></div><small id="historyNote"></small></details></section>
