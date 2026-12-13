from pathlib import Path
from tempfile import TemporaryDirectory
import os
import json

if __name__ == '__main__':
    with TemporaryDirectory() as d:
        os.environ['NEXORIT_DB']=str(Path(d)/'test.db')
        from day2_server import app
        client=app.test_client()
        before=client.get('/api/products').json
        assert b'least-loss.html' in client.get('/').data
        assert client.get('/least-loss.html').status_code==200
        data=json.loads(Path('loss_data.js').read_text().split('=',1)[1].strip(';'))
        assert set(before)==set(data['outcomes'])
        assert all(len(ds)==10 and ds==sorted(ds) and min(ds)>=0 for ds in data['outcomes'].values())
        # Greedy returns 10, but an integer optimum buys two units for 16.
        result=client.post('/api/loss-plan',json={'budget':10,'blocks':[[6,1,10],[5,2,8]]})
        assert result.json['counts']==[0,2]
        assert client.post('/api/loss-plan',json={'budget':-1,'blocks':[]}).status_code==400
        assert client.get('/api/products').json==before
        print('PASS: 200 distributions, solver, unchanged stock')
