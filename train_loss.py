"""Fit a one-week sales distribution from Online Retail II. No observed profit labels."""
from pathlib import Path
import json, sys
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from threadpoolctl import threadpool_limits
from train import clean, features

ROOT = Path(__file__).resolve().parent

def run(tabs):
    sales, stats, end = clean([tabs[0],tabs[1]])
    cutoff=end-pd.Timedelta(weeks=8)
    past=sales[sales.week.between(cutoff-pd.Timedelta(weeks=26),cutoff,inclusive="left")]
    ids=past.groupby("sku").Invoice.nunique().nlargest(200).index
    weeks=pd.date_range(sales.week.min(),end,freq="7D",inclusive="left")
    v=sales.groupby(['sku','week']).Quantity.sum().unstack().reindex(index=ids,columns=weeks).fillna(0).to_numpy(float)
    n=v.shape[1]
    blocks=[features(v,t) for t in range(56,n+1)]
    x=np.vstack(blocks[:-1])
    y=v[:,56:].T.ravel()
    hold=8*len(ids)
    def forecast(X,Y,Z):
        # Normalize SKUs of very different scales using only prior sales.
        out=[]
        for q in np.arange(5,100,10)/100:
            model=HistGradientBoostingRegressor(loss='quantile',quantile=float(q),max_iter=60,
                  learning_rate=.07,max_leaf_nodes=10,min_samples_leaf=40,early_stopping=False,random_state=6)
            model.fit(X,Y/(10+X[:,2]))
            out.append(model.predict(Z)*(10+Z[:,2]))
        return np.sort(np.maximum(0,np.column_stack(out)),axis=1)
    with threadpool_limits(limits=2):
        pred=forecast(x[:-hold],y[:-hold],x[-hold:])
        actual=y[-hold:]
        mae=np.abs(actual-np.median(pred,axis=1)).mean()
        coverage=((actual>=pred[:,0])&(actual<=pred[:,-1])).mean()
        base=np.abs(actual-x[-hold:,2]).mean()
        future=forecast(x,y,blocks[-1])
    result=dict(week=str(end.date()),mae=round(float(mae),2),baseline=round(float(base),2),
       coverage=round(100*float(coverage),1),tests=hold,
       outcomes=dict(zip(ids,np.rint(future).astype(int).tolist())))
    assert len(result['outcomes'])==200
    (ROOT/'loss_data.js').write_text('const lossData='+json.dumps(result,allow_nan=False)+';',encoding='utf8')
    print(mae,base,coverage,result['outcomes']['47566'])

if __name__=='__main__':
    run(pd.read_excel(sys.argv[1],sheet_name=[0,1],dtype={'Invoice':str,'StockCode':str}))
