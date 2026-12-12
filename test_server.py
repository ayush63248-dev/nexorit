"""Run against an isolated, disposable database."""
from tempfile import TemporaryDirectory
from pathlib import Path
from io import BytesIO
from openpyxl import load_workbook
import os
import importlib

def test_ledger():
    with TemporaryDirectory() as temp:
        os.environ['NEXORIT_DB']=str(Path(temp)/'test.sqlite3')
        import server
        client=server.app.test_client()
        path='/api/stock/47566'
        assert len(client.get('/api/products').json)==200
        assert client.get('/instance/inventory.sqlite3').status_code==404
        payload=dict(qty=62,action='restock',version=0)
        assert client.post(path,json=payload).json['units']==150
        assert client.post(path,json=payload).status_code==409
        client=importlib.reload(server).app.test_client()
        assert client.get('/api/products').json['47566']['units']==150
        for invalid in [-1,0,False,'20',1.5,151]:
            assert client.post(path,json=dict(qty=invalid,action='remove',version=1)).status_code in (400,422)
        assert client.post(path,json=dict(qty=62,action='remove',version=1)).json['units']==88
        assert len(client.get('/api/history/47566').json)==2
        book=load_workbook(BytesIO(client.get('/api/export.xlsx').data))
        assert book['History'].max_row==3 and book['Inventory'].max_row==201
        print('PASS: stock updates, duplicate rejection, independent reload, history and Excel')

if __name__=='__main__':
    test_ledger()
