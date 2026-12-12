"""Rebuild a portable merchandising demo from the two original workbook tabs."""
import argparse
import json
from itertools import combinations
from collections import Counter
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from threadpoolctl import threadpool_limits

ROOT = Path(__file__).resolve().parent
HOLDOUT = 8
LIMIT = 200


def clean(sheets):
    first, second = sheets
    data = pd.concat(sheets, ignore_index=True)
    stats = {"raw": len(data)}
    # The next annual extract repeats the earlier extract's December invoices.
    shared = first.Invoice.isin(second.Invoice)
    stats["overlap"] = int(shared.sum())
    data = pd.concat([first.loc[~shared], second], ignore_index=True)
    data["sku"] = data.StockCode.astype(str).str.strip().str.upper()
    data["name"] = data.Description.fillna("").str.strip()
    data["date"] = pd.to_datetime(data.InvoiceDate)
    cancel = data.Invoice.astype(str).str.upper().str.startswith("C")
    stats["cancel"] = int(cancel.sum())
    valid = (~cancel & data.Quantity.gt(0) & data.Price.gt(0)
             & data.sku.str.fullmatch(r"\d{5}[A-Z]*") & data.name.ne("")
             & data.date.notna() & data.Invoice.notna())
    sales = data.loc[valid, ["sku","name","date","Invoice","Quantity","Price"]].copy()
    sales["week"] = sales.date.dt.to_period("W-SUN").dt.start_time
    end = sales.week.max()  # The last week ends partway through Friday.
    start = sales.week.min() + pd.Timedelta(weeks=1)
    sales = sales.loc[sales.week.between(start, end, inclusive="left")]
    stats.update(lines=len(sales), baskets=sales.Invoice.nunique(), products=sales.sku.nunique(),
                 start=str(start.date()), forecast=str(end.date()))
    return sales, stats, end


def features(matrix, t):
    past = matrix[:, :t]
    level = past[:, -4:].mean(1)
    # Relative features let the same tree learn from high and low volume products.
    scale = level + 10
    market = past.sum(0)
    trend = market[-1] / max(1,market[-4:].mean())
    yearly = market[-52] / max(1,market[-56:-52].mean())
    return np.column_stack([past[:, -1], past[:, -2], past[:, -4:].mean(1),
                            past[:, -8:].mean(1), past[:, -13:].mean(1),
                            past[:, -8:].std(1), (past[:, -8:] > 0).sum(1),
                            past[:, -52], past[:, -53:-50].mean(1),
                            past[:, -1]/scale, past[:, -8:].mean(1)/scale,
                            past[:, -52]/(10+past[:, -56:-52].mean(1)),
                            np.full(len(past),trend),np.full(len(past),yearly)])


def fit(x, y):
    model = HistGradientBoostingRegressor(loss="absolute_error", max_iter=110,
                max_leaf_nodes=12, min_samples_leaf=25, early_stopping=False, random_state=6)
    inputs = np.vstack(x)
    return model.fit(inputs, np.concatenate(y)/(inputs[:,2]+10))


def predict(model, inputs):
    return np.maximum(model.predict(inputs),0)*(inputs[:,2]+10)


def forecasts(sales, end, stats):
    cut = end - pd.Timedelta(weeks=HOLDOUT)
    window = sales[sales.week.between(cut-pd.Timedelta(weeks=26),cut,inclusive="left")]
    ids = window.groupby("sku").Invoice.nunique().nlargest(LIMIT).index
    weeks = pd.date_range(sales.week.min(), end, freq="7D", inclusive="left")
    units = sales.groupby(["sku","week"]).Quantity.sum().unstack()
    values = units.reindex(index=ids,columns=weeks).fillna(0).to_numpy(float)
    n = len(weeks)
    x = [features(values, t) for t in range(56,n)]
    y = [values[:, t] for t in range(56,n)]
    model = fit(x[:-HOLDOUT], y[:-HOLDOUT])
    actual = values[:, -HOLDOUT:]
    pred = predict(model,np.vstack(x[-HOLDOUT:])).reshape(HOLDOUT,-1).T
    base = np.column_stack([block[:,2] for block in x[-HOLDOUT:]])
    errors = actual - pred
    stats.update(mae=round(float(abs(errors).mean()),2),
                 baseline=round(float(abs(actual-base).mean()),2),
                 wape=round(100*float(abs(errors).sum()/actual.sum()),1),
                 test=str(cut.date()),weeks=n, count=len(ids),tests=int(actual.size))
    final = fit(x,y)
    next_week = predict(final,features(values,n))
    return ids, values, next_week, errors, pred


def pair_rules(sales, ids):
    # Each invoice votes once per product, even if it contains several order lines.
    baskets = sales.Invoice.nunique()
    chosen = sales.loc[sales.sku.isin(ids), ["Invoice","sku"]].drop_duplicates()
    counts = chosen.sku.value_counts()
    pairs = Counter()
    for _, codes in chosen.groupby("Invoice").sku:
        pairs.update(combinations(sorted(codes),2))
    rules = {code: [] for code in ids}
    for (a,b),joint in pairs.items():
        for src,dst in ((a,b),(b,a)):
            confidence = joint/counts[src]
            lift = confidence*baskets/counts[dst]
            if joint>=15 and lift>=1.5 and confidence>=0.05:
                rules[src].append(dict(code=dst, shared=joint, total=int(counts[src]),
                                  confidence=round(100*confidence,1),lift=round(lift,2)))
    for code, items in rules.items():
        items.sort(key=lambda p: (-p["confidence"],-p["shared"],p["code"]))
        rules[code] = items[:3]
    return rules


def build(sheets):
    sales,stats,end = clean(sheets)
    with threadpool_limits(limits=2):
        ids,values,pred,errors,backtest = forecasts(sales,end,stats)
    recent = sales[sales.week >= end-pd.Timedelta(weeks=26)]
    rules = pair_rules(recent,ids)
    stats["recent"] = recent.Invoice.nunique()
    stats["paired"] = sum(bool(items) for items in rules.values())
    items = []
    for i,code in enumerate(ids):
        rows = recent[recent.sku==code]
        if rows.empty:
            rows = sales[sales.sku==code]
        items.append(dict(code=code,name=rows.name.mode().iloc[0],price=round(float(rows.Price.median()),2),
                    units=values[i,-13:].astype(int).tolist(),forecast=round(float(pred[i]),1),
                    errors=errors[i].round(1).tolist(),backtest=backtest[i].round(1).tolist(),
                    rules=rules[code]))
    return {"stats":stats,"items":items}


if __name__=="__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("workbook", type=Path)
    args = parser.parse_args()
    tabs = pd.read_excel(args.workbook, sheet_name=[0,1], dtype={"Invoice":str,"StockCode":str})
    payload = build([tabs[0], tabs[1]])
    encoded = json.dumps(payload,ensure_ascii=True,separators=(",",":"),allow_nan=False)
    (ROOT/"data.js").write_text("const baseRetail = "+encoded+";\n",encoding="utf-8")
    print(payload["stats"])
