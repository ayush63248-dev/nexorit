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
