"""Rebuild monthly and seasonal demand from the two Online Retail II sheets."""
from train import clean,ROOT,pd,np,json
from sklearn.ensemble import ExtraTreesRegressor

def build(tabs):
    sales,_,end=clean([tabs[0],tabs[1]])
    products=json.loads((ROOT/'data.js').read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';'))['items']
    codes=[p['code'] for p in products]
    x=sales.groupby(['sku','week']).Quantity.sum().unstack().reindex(index=codes,columns=pd.date_range(end=end-pd.Timedelta(days=7),periods=104,freq='7D')).fillna(0).to_numpy(float)
    assert str(end.date())=='2011-12-05' and np.array_equal(x[:,-13:],[p['units'] for p in products])
    def features(t,h):
        recent=x[:,t-13:t]
        ref=x[:,t+h-52]
        scale=recent.mean(1)+10
        phase=2*np.pi*(t+h)/52
        return np.column_stack([np.log1p(scale),recent[:,-1]/scale,recent[:,-4:].mean(1)/scale,
          recent.std(1)/scale,(recent>0).mean(1),ref/scale,np.log1p(ref),np.full(len(x),h),
          np.full(len(x),np.sin(phase)),np.full(len(x),np.cos(phase))]),scale
    def forecast(n,count):
        X,Y=[],[]
        for t in range(13,n,2):
            for h in [0,1,2,3,4,6,9,12,16,21,26,32,39,45,51]:
                if 52<=t+h<n:
                    f,s=features(t,h)
                    X.append(f)
                    Y.append(np.minimum(x[:,t+h]/s,8))
        model=ExtraTreesRegressor(n_estimators=56,min_samples_leaf=25,random_state=6,n_jobs=2)
        model.fit(np.vstack(X),np.concatenate(Y))
        inputs,scales=zip(*(features(n,h) for h in range(count)))
        return model.predict(np.vstack(inputs)).reshape(count,-1).T*np.array(scales).T
    test=forecast(91,13)
    scores=[]
    for d in (30,91):
        weights=np.clip(d/7-np.arange(13),0,1)
        actual=sales.loc[sales.date.between(end-pd.Timedelta(days=91),end-pd.Timedelta(days=91-d),inclusive='left')].groupby('sku').Quantity.sum().reindex(codes,fill_value=0).to_numpy()
        baseline=x[:,87:91].mean(1)*d/7
        scores.append([d,*[round(float(np.abs(actual-y).mean()),1) for y in ((test@weights+baseline)/2,baseline,test@weights)]])
    weekly=(forecast(104,52)+x[:,-4:].mean(1,keepdims=True))/2
    dates=pd.date_range(end,periods=364)
    daily=np.repeat(weekly,7,axis=1)/7
    intervals=[('2011-12-05','2012-01-03'),('2011-12-05','2012-02-29'),('2012-03-01','2012-05-31'),('2012-06-01','2012-08-31'),('2012-09-01','2012-11-30')]
    totals=np.column_stack([daily[:,(dates>=a)&(dates<=b)].sum(1) for a,b in intervals]).round().astype(int)
    payload=dict(scores=scores,units=dict(zip(codes,totals.tolist())))
    print(scores,totals[0])
    (ROOT/'horizons.js').write_text('const horizons='+json.dumps(payload)+';',encoding='utf8')

if __name__=='__main__':
    import sys
    build(pd.read_excel(sys.argv[1],sheet_name=[0,1],dtype={'Invoice':str,'StockCode':str}))
