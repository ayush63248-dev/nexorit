# Nexorit | E-Commerce Dynamic Pricing & Inventory Agent

**TRIGON 2.0 · Doomsday Data Hackathon 2026 · Team Nexorit (TEAM06) · Code603**

A retailer has £300 to replenish 200 products. Which items should they buy, how many units can they afford, and what changes if they prioritise avoiding shortages over profit?

Nexorit turns historical invoices into demand forecasts, stock targets, promotional suggestions and a downloadable purchase list. The retailer reviews each recommendation and confirms physical stock movements separately.

## Run the six-page prototype

[Download the latest main branch](https://github.com/ayush63248-dev/nexorit/archive/refs/heads/main.zip), extract it and open **the folder containing `day2_server.py`** in VS Code. Use Python 3.12. The repository includes precomputed model outputs, so the demo runs without the raw workbook or retraining.

```powershell
python -m pip install -r day2-requirements.txt
python -m flask --app day2_server run --port 7070
```

Keep the terminal running and open [Nexorit on this computer](http://127.0.0.1:7070/). This local link works only after starting Flask. Stop the server with **Ctrl+C**.

**Quick check** — The navigation should contain six pages, including **Least Loss** and **Analytics**. If you still see separate Inventory and Research tabs, close the old server and check the project folder and port. Running `python day2_server.py` directly uses port 5050. VS Code Live Server serves a static preview without SQLite or the server-side optimiser.

## Live demo for judges

| Page | What to try |
| --- | --- |
| Home | Filter 200 SKUs across 10 manually assigned categories. Search for **47566** (Party Bunting). |
| Dashboard | Filter stockouts, low stock, optimal stock and overstock. Inspect a product, record received units and export the stock ledger to Excel. |
| Forecast | Compare weekly, 30-day and seasonal demand. Change the buffer or expected opening stock for a future season. |
| Pricing | Preview a discount, raise the minimum margin and inspect frequently purchased pairs. |
| Analytics | Review data cleaning, sales trends and basket patterns. Weekly model scores appear on Forecast. |
| Least Loss | Select **All 200 products**, enter **£300** and click **Calculate plan**. Repeat for each goal and download the recommended orders as CSV. |

### Two decisions to demonstrate

**How much should we buy?** With the Original model, 88 units of Party Bunting on hand and zero inbound, weekly demand rounds to 148 units. The default shortage cost ratio gives a target of 150, so the suggested order is **62 units**. The 30-day forecast is 692 units, giving a separate recommendation of 604 with zero buffer. These periods overlap. Do not add the orders together.

**Which products should we prioritise?** The weekly planner compares each proposed purchase with buying nothing. The list below the summary includes only positive order quantities, with SKU, unit cost, line total, stock, inbound, estimated loss avoided and profit change.

| Goal | Decision rule |
| --- | --- |
| Minimize loss | Reduce expected shortage and leftover holding costs. |
| Balanced | Give equal weight to loss reduction and profit improvement. |
| Maximize contribution | Maximise expected gross profit after holding costs. |

For constrained catalogue plans, Flask calls SciPy's mixed-integer optimiser. If the solver is unavailable or cannot finish, the app labels the fallback **Approximate plan** and ranks units by estimated benefit per pound. Recommendations never place supplier orders or change stock automatically.

## Data and model evidence

**Online Retail II** contains 1,067,371 invoice lines across two sheets. The pipeline removes overlapping records, excludes cancellations and invalid sales, and keeps 983,456 sales lines across 104 complete weeks. The simulation starts **5 December 2011**. Prices and costs are in GBP.

### Weekly demand backtest

The team compared 200 SKUs over eight weeks, giving 1,600 product-week predictions. MAE measures average absolute error in units. WAPE divides total absolute error by total observed units. Lower values are better for both.

| Method | MAE (units) | WAPE |
| --- | ---: | ---: |
| Four-week mean | 119.61 | 51.81% |
| Histogram Gradient Boosting (Original) | 117.67 | 50.97% |
| Extra Trees | 117.08 | 50.72% |
| 50/50 blend | **116.43** | **50.44%** |

The blend reduced MAE by 2.66% relative to the four-week mean on this comparison. The remaining error is substantial. A fresh holdout is needed to confirm the improvement.

- **Weekly targets** use backtest errors to turn the point forecast into demand scenarios. The shortage-to-leftover cost ratio determines the stock target.
- **Monthly and seasonal planning** combines Extra Trees with the recent four-week average. Features include variability, time of year and sales 52 weeks earlier. Partial weeks are prorated. The UK winter view counts only the remaining days. A single development check gave 30-day MAE of 327.1 vs 364.5 for the baseline and 91-day MAE of 1,094.7 vs 1,172.4. Catalogue selection used later observations, so these results are exploratory.
- **Least Loss** uses a separate quantile gradient boosting model with ten demand scenarios per SKU. Its median forecast MAE was 113.99 units. The 5th–95th percentile interval covered 89.9% of observed sales in the backtest.
- **Product affinity** uses shared invoices, confidence and lift to identify pairs. Stock coverage and the merchant's margin floor limit promotional discounts. Basket associations alone cannot establish that a discount increases sales.

## Implementation and limits

Python, pandas, NumPy and scikit-learn prepare sales data and train models. HTML, CSS and JavaScript render the interface. Flask serves the app and APIs, SQLite records inventory movements, and OpenPyXL exports the ledger.

Starting inventory is simulated from last week's sales, with Party Bunting set to 88 for the demo. Unit cost defaults to 60% of the reference price. Actual sales may understate demand during stockouts. Financial results are scenario estimates. The prototype has no live supplier connection and does not model delivery lead times.

Confirmed movements persist in `instance/inventory.sqlite3`. To retain earlier records, stop both servers, back up the previous instance folder and copy it into the new project before first launch. Keep the database and raw workbook out of Git.

## Verification and optional rebuilding

Run these checks from the project root. They use temporary databases.

```powershell
python test_server.py
python test_loss.py
```

For optional retraining, provide the original two-sheet workbook locally.

```powershell
python -m pip install -r requirements.txt
python train_calendar.py "path/to/online_retail_II.xlsx"
python train_loss.py "path/to/online_retail_II.xlsx"
```

See [weekly training](train.py), [calendar forecasts](train_calendar.py), [loss scenarios](train_loss.py), [budget optimisation](day2_server.py) and [inventory APIs](server.py). Run `python generate.py` after editing the page templates.
