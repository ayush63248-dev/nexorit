from train import clean,forecasts,features,threadpool_limits,ROOT
import sys,pandas as pd,numpy as np,json
from sklearn.ensemble import ExtraTreesRegressor

def report(tabs):
    a,b=tabs[0],tabs[1]
    raw=pd.concat([a,b])
    unique=pd.concat([a[~a.Invoice.isin(b.Invoice)],b],ignore_index=True)
    sales,s,end=clean([a,b])
    sales['country']=unique.loc[sales.index,'Country']
    sales['gbp']=sales.Price*sales.Quantity
    months=sales.groupby(sales.date.dt.strftime('%Y-%m')).gbp.sum().iloc[1:-1]
    products=sales.groupby('sku').Quantity.sum().nlargest(10)
    names=sales.drop_duplicates('sku',keep='last').set_index('sku').name
    countries=sales.groupby('country').gbp.sum().nlargest(8)
    cancel=unique.Invoice.str.upper().str.startswith('C',na=False)
    with threadpool_limits(limits=2):
        ids,v,_,_,pred=forecasts(sales,end,s)
        blocks=[features(v,t) for t in range(56,104)]
        train=np.vstack(blocks[:-8])
        test=np.vstack(blocks[-8:])
        y=v[:,56:-8].T.flatten()
        actual=v[:,-8:].T.flatten()
        model=ExtraTreesRegressor(n_estimators=120,min_samples_leaf=12,random_state=6,n_jobs=2)
        model.fit(train,np.log1p(y))
        alt=np.expm1(model.predict(test))
        scores=[]
        for name,p in [('4-week mean',test[:,2]),('Prototype',pred.T.flatten()),('Extra Trees',alt),('50/50 blend',(pred.T.flatten()+alt)/2)]:
            err=abs(actual-p)
            scores.append([name,round(err.mean(),2),round(100*err.sum()/actual.sum(),2)])
    return dict(months=months.round().astype(int).to_dict(),top={str(i)+' '+names[i]:int(n) for i,n in products.items()},countries=countries.round().astype(int).to_dict(),missing=raw.isna().sum().to_dict(),cancel={'Cancelled invoices':unique[ cancel].Invoice.nunique(),'Other invoices':unique[~cancel].Invoice.nunique()},scores=scores,stats=s)
if __name__=='__main__':
    data=report(pd.read_excel(sys.argv[1],sheet_name=[0,1],dtype={'Invoice':str,'StockCode':str}))
    (ROOT/'review.js').write_text('const review='+json.dumps(data)+';')
    print(data)
