"""Nexorit local stock ledger. Run python server.py from an extracted copy."""
from contextlib import closing
from pathlib import Path
from io import BytesIO
import json
import os
import sqlite3
import webbrowser
from threading import Timer
from flask import Flask, abort, jsonify, request, send_file
from openpyxl import Workbook

ROOT = Path(__file__).resolve().parent
DB = Path(os.getenv('NEXORIT_DB', ROOT / 'instance' / 'inventory.sqlite3'))
DB.parent.mkdir(parents=True, exist_ok=True)
app = Flask(__name__, static_folder=None)
app.config.update(MAX_CONTENT_LENGTH=4096, TRUSTED_HOSTS=['127.0.0.1','localhost'])
items = json.loads((ROOT/'data.js').read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';'))['items']
assets = {p.name for p in ROOT.iterdir() if p.suffix in {'.html','.css','.svg','.js'}}

def connect():
    db = sqlite3.connect(DB, timeout=5)
    db.row_factory = sqlite3.Row
    db.execute('PRAGMA foreign_keys=ON')
    return db

with closing(connect()) as db, db:
    db.executescript("""
    CREATE TABLE IF NOT EXISTS stock(
      sku TEXT PRIMARY KEY, name TEXT NOT NULL, price REAL NOT NULL,
      units INTEGER NOT NULL CHECK(units BETWEEN 0 AND 10000000), version INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS movements(
      id INTEGER PRIMARY KEY, time_utc TEXT DEFAULT CURRENT_TIMESTAMP,
      sku TEXT NOT NULL REFERENCES stock(sku), action TEXT NOT NULL,
      qty INTEGER NOT NULL, before_qty INTEGER NOT NULL, after_qty INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS by_sku ON movements(sku,id);
    """)
    db.executemany('INSERT OR IGNORE INTO stock(sku,name,price,units) VALUES(?,?,?,?)',
        [(p['code'],p['name'],p['price'],88 if p['code']=='47566' else p['units'][-1]) for p in items])

@app.after_request
def headers(response):
    response.headers['Cache-Control']='no-store'
    response.headers['X-Frame-Options']='DENY'
    response.headers['X-Content-Type-Options']='nosniff'
    return response

def snapshot():
    with closing(connect()) as db:
        return {row['sku']:dict(row) for row in db.execute('SELECT * FROM stock')}

@app.get('/')
@app.get('/<name>')
def website(name='index.html'):
    if name not in assets:
        abort(404)
    if name.endswith('.html'):
        page=(ROOT/name).read_text(encoding='utf8')
        state=json.dumps(snapshot()).replace('<',r'\u003c')
        return page.replace('</head>',f'<script>window.ledger={state};</script></head>',1)
    return send_file(ROOT/name)

@app.get('/api/products')
def products():
    return jsonify(snapshot())

@app.get('/api/history/<sku>')
def history(sku):
    with closing(connect()) as db:
        return jsonify([dict(r) for r in db.execute(
            'SELECT * FROM movements WHERE sku=? ORDER BY id DESC LIMIT 25',(sku,))])

@app.post('/api/stock/<sku>')
def change(sku):
    if request.headers.get('Origin',request.host_url.rstrip('/'))!=request.host_url.rstrip('/'):
        abort(403)
    body=request.get_json(silent=True)
    if not isinstance(body,dict):
        return jsonify(error='Expected a JSON object.'),400
    qty,action,version=(body.get(k) for k in ('qty','action','version'))
    if (type(qty) is not int or not 1<=qty<=10000000 or action not in ('restock','remove')
            or type(version) is not int):
        return jsonify(error='Use a positive whole quantity and a valid action.'),400
    with closing(connect()) as db, db:
        db.execute('BEGIN IMMEDIATE')
        row=db.execute('SELECT * FROM stock WHERE sku=?',(sku,)).fetchone()
        if not row:
            return jsonify(error='Unknown SKU.'),404
        if row['version']!=version:
            return jsonify(error='Stock changed. Refresh before recording another movement.'),409
        before=row['units']
        after=before+(qty if action=='restock' else -qty)
        if not 0<=after<=10000000:
            return jsonify(error='Stock must stay between 0 and 10,000,000.'),422
        db.execute('UPDATE stock SET units=?, version=version+1 WHERE sku=?',(after,sku))
        db.execute('INSERT INTO movements(sku,action,qty,before_qty,after_qty) VALUES(?,?,?,?,?)',
                   (sku,action,qty,before,after))
        return jsonify(sku=sku,units=after,version=version+1)

@app.get('/api/export.xlsx')
def export():
    book=Workbook()
    book.active.title='Inventory'
    with closing(connect()) as db:
        db.execute('BEGIN')
        for sheet,sql in [(book.active,'SELECT sku,name,price,units,version FROM stock ORDER BY sku'),
                         (book.create_sheet('History'),'SELECT * FROM movements ORDER BY id DESC')]:
            rows=db.execute(sql)
            sheet.append([x[0] for x in rows.description])
            for row in rows:
                sheet.append(list(row))
            sheet.freeze_panes='A2'
            sheet.auto_filter.ref=sheet.dimensions
            for col in sheet.columns:
                sheet.column_dimensions[col[0].column_letter].width=min(65,max(len(str(c.value)) for c in col)+4)
    out=BytesIO()
    book.save(out)
    out.seek(0)
    return send_file(out,as_attachment=True,download_name='Nexorit_Inventory.xlsx',
                     mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')

if __name__=='__main__':
    print('Database:',DB)
    if '--open' in __import__('sys').argv:
        Timer(1.3,lambda:webbrowser.open('http://127.0.0.1:5050/')).start()
    app.run(host='127.0.0.1',port=5050,debug=False)
