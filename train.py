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


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("workbook", type=Path)
    args = parser.parse_args()
    tabs = pd.read_excel(args.workbook, sheet_name=[0,1], dtype={"Invoice":str,"StockCode":str})
    sales, stats, end = clean([tabs[0], tabs[1]])
    with threadpool_limits(limits=2):
        forecasts(sales, end, stats)
    print(stats)
