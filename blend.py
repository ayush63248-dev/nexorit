import train as t
from sklearn.ensemble import ExtraTreesRegressor
import sys
import numpy as np
import pandas as pd
import json
original=t.fit
def fit(x,y):
    trees=ExtraTreesRegressor(n_estimators=120,min_samples_leaf=12,random_state=6,n_jobs=2)
    return original(x,y), trees.fit(np.vstack(x),np.log1p(np.concatenate(y)))
def predict(models,x):
    return (np.maximum(models[0].predict(x),0)*(x[:,2]+10)+np.expm1(models[1].predict(x)))/2
def run(tabs):
    t.fit,t.predict=fit,predict
    payload=t.build([tabs[0],tabs[1]])
    (t.ROOT/'blend.js').write_text('const altRetail = '+json.dumps(payload)+';')
    print(payload['stats'],payload['items'][0])
if __name__=='__main__':
    run(pd.read_excel(sys.argv[1],sheet_name=[0,1],dtype={'Invoice':str,'StockCode':str}))
