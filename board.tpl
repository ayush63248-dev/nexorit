<section class="board">
<div class="row"><h2>Stock overview</h2><small>200 SKUs · Saved stock with scenario previews</small></div>
<div id="healthCards"></div>
<div class="row"><input type="search" aria-label="Filter stock list" placeholder="Filter by SKU or product" id="lookup"><button id="csvStock">Export filtered CSV ↓</button></div>
<div class="stockScroll"><table><thead><tr><th>Product</th><th>Status</th><th>On hand</th><th>Inbound</th><th>Forecast</th><th>Target</th><th>Order</th><th>Action</th></tr></thead><tbody id="stockRows"></tbody></table></div>
<div class="row"><small id="rangeText" aria-live="polite"></small><div><button id="back6">Previous</button> <button id="more6">Next</button></div></div>
<details><summary>How we classify simulated stock</summary>
<p>Invoices contain sales, not live inventory. Starting stock equals last week’s units sold, except Party Bunting starts at 88 for the demo. Inbound starts at zero. Adjusted values follow internal links during this scenario.</p>
<p>Stockout means zero on hand, even when an incoming shipment covers the target. Low stock means available units (on hand plus inbound) fall below target. Overstock means above target with at least 1.5 weeks of demand or zero forecast. Optimal covers the remaining in-range stock. A discount still requires a margin and basket check.</p></details>
</section>
