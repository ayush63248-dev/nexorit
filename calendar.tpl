<section id="planning">
<small>DEMAND PLANNER　 /　 HISTORICAL SIMULATION</small>
<h2 id="planName"></h2>
<p>From 5 Dec 2011 · Forecast units sold and plan replenishment. Compare periods separately. They overlap.</p>
<div class="planInputs">
<label>Season · UK calendar<select id="season"><option value="1">Winter · remaining</option><option value="2">Spring 2012</option><option value="3">Summer 2012</option><option value="4">Autumn 2012</option></select></label>
<label>Extra buffer % · month &amp; season<input id="buffer" type="number" min="0" max="100" step="1" value="0"></label>
<label id="openingLabel" hidden>Expected units at season start, incl. inbound<input id="opening" type="number" min="0" max="10000000" value="0"></label>
</div>
<div id="planCards" aria-live="polite"></div>
<p id="planNote"></p>
<a data-page="dashboard" href="dashboard.html">Manage stock on Dashboard →</a>
<details><summary>How we estimate demand · model check</summary>
<p>Weekly uses the selected model and its error-based target. Monthly and seasonal use a fixed 50/50 blend of Extra Trees and the last four weeks’ average. Features include recent sales, variability, forecast distance, time of year and the same week 52 weeks earlier. Boundary weeks are split evenly across days.</p>
<p>One development check on 200 SKUs from 5 Sep 2011. Mean absolute error in units per product, lower is better. The catalogue was selected using later data. This is not independent validation.</p>
<div id="planScores"></div>
<p>Two years of sales give limited seasonal evidence. The 91-day check does not measure accuracy a year ahead. Review long-range estimates regularly. No lead time, supplier minimum or spending limit is applied here.</p></details>
</section>
