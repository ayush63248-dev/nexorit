"""Run stock and budget APIs together."""
from server import app, ROOT
from flask import request, jsonify
app.config['MAX_CONTENT_LENGTH']=160000

@app.post('/api/loss-plan')
def allocation():
    # Each block contains units with the same probability of selling.
    # The objective is separable with diminishing marginal benefits per SKU.
    if request.headers.get('Origin',request.host_url.rstrip('/')) != request.host_url.rstrip('/'):
        return '',403
    try:
        import numpy as np
        from scipy.optimize import Bounds, LinearConstraint, milp
    except ImportError:
        return jsonify(error='Install scipy for integer optimization'),503
    body=request.get_json(silent=True)
    if not isinstance(body,dict):
        return '',400
    budget,blocks=body.get('budget'),body.get('blocks')
    if type(budget)!=int or not 0<=budget<=10**9 or not isinstance(blocks,list) or not 1<=len(blocks)<=2000:
        return '',400
    if any(not isinstance(b,list) or len(b)!=3 or any(type(v)!=int or not 0<v<=10**10 for v in b) for b in blocks):
        return '',400
    costs,limits,gains=np.asarray(blocks,dtype=float).T
    result=milp(-gains,integrality=1,bounds=Bounds(0,limits),
        constraints=LinearConstraint(costs,0,budget),options={'time_limit':2,'mip_rel_gap':0})
    if not result.success:
        return jsonify(error='Use bounded fallback'),503
    return jsonify(counts=np.rint(result.x).astype(int).tolist())

if __name__=='__main__':
    print("Nexorit • http://127.0.0.1:5050/")
    app.run(host="127.0.0.1",port=5050,debug=False)
