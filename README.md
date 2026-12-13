# Nexorit | TEAM06 | Code603

Extract to a separate writable folder. Open the folder containing day2_server.py in VS Code. Use Python 3.12 and run in the terminal.

    python -m pip install -r day2-requirements.txt
    python day2_server.py

Open http://127.0.0.1:5050/ in the browser. Stop with Ctrl+C. Local demo only. Close the old server first. To preserve earlier stock and transactions, back up and copy the previous instance folder into this folder before the first launch. Otherwise the server creates a new simulated inventory. Never commit the database.

## Demo

1. Home filters the 200 SKUs by ten categories manually assigned from product descriptions in categories.js. Images are illustrative.
2. Dashboard shows stock health. Confirm only units physically received or removed. This updates SQLite history and Excel export. Scenario inputs are previews.
3. Forecast shows weekly demand, rolling 30 days and a selected UK season. Weekly uses the selected model plus backtest errors to set the stock target. With Party Bunting, original, 88 units and no inbound, order 62 for the week. The default 30-day estimate is 692 units, so 604 more units would cover that period. These alternatives overlap. Do not add them.
4. Pricing displays simulated discounts subject to margin limits and related products found on shared invoices.
5. Least Loss uses separate weekly demand scenarios and a budget constraint. Compare estimated loss and gross profit with no new purchase. Unit cost defaults to 60% of price. No supplier orders are placed.
6. Analytics covers data cleaning, sales and basket patterns. Weekly model comparison is on Forecast. The separate Excel dashboard covers the original weekly model.

## Calendar method

Online Retail II ends midweek. The replay starts Monday 5 December 2011 after 104 full weeks. Sales can understate demand during stockouts. Extra Trees pools SKUs and forecast offsets, using prior sales, variability, activity, week of year and a 52-week lag. Training targets are scaled by recent volume with extreme ratios capped at eight. We average predictions equally with the last four weeks’ mean and prorate partial weeks. December through February is winter. Only its remaining days count. For later seasons enter anticipated opening inventory including inbound. Default zero assumes nothing is available. Replenishment = max(0, ceiling(expected units × (1 + buffer/100)) − available). This estimates total coverage, without lead times or purchasing constraints.

The blend was chosen after inspecting development errors. For 200 selected products from 5 September 2011, 30-day MAE was 327.1 units vs 364.5 for the recent average. At 91 days it was 1094.7 vs 1172.4. The product list uses later observations. This single check cannot establish performance on unseen seasons. Refresh forecasts with new sales before operational use.

## Reproduction

Forecast outputs are precomputed. For optional rebuilding use python -m pip install -r requirements.txt and python train_calendar.py "path/to/online_retail_II.xlsx" with the original workbook. Rebuild weekly loss scenarios with train_loss.py and the same workbook argument. Run python generate.py after editing templates. Run python test_server.py and python test_loss.py to test temporary databases.
