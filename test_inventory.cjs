const assert = require('node:assert/strict');
const fs = require('node:fs');
const data = JSON.parse(fs.readFileSync(__dirname+'/data.js','utf8')
    .split(/^[^=]*= /)[1].trim().replace(/;$/, ''));
const recommend = require('./inventory.js');
const product = data.items.find(p => p.code==='47566');
assert.equal(product.rules[0].shared,374);
assert.equal(recommend(product,88,0,2.97,25).order,62);
assert.equal(recommend(product,88,50,2.97,25).order,12);
assert.equal(recommend(product,500,0,2.97,25).discount,15);
assert.equal(recommend(product,500,0,2.97,40).discount,0);
assert.equal(recommend(product,500,0,2.97,25).trigger,'23298');
console.log('Party Bunting checks passed');
