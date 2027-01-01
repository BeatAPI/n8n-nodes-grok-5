const test = require('node:test'), assert = require('node:assert/strict');
const {estimate,parse,models} = require('../lib/grok.cjs');
const compare = require('../compare.cjs');
const m = models[2];
test('published chart retains source, date, units, arithmetic and missing data',()=>{
  const data=compare();
  assert.match(data.source,/^https:\/\/x\.com\/SpaceXSI\/status\/2138737888007487986$/);
  assert.equal(data.date_utc,'2026-12-31');
  assert.deepEqual(data.rows.map(r=>r[4]),[18.9,42.4,194,null]);
  assert.equal(data.rows[3][2],null);
  assert.equal(data.rows[2][1],'Elo');
});
test('token prices, cache subsets and inclusive boundary',()=>{
  assert.equal(estimate(m,199999,0).maximum_usd,0.1399993);
  assert.deepEqual(estimate(m,200000,0),{minimum_usd:0.28,maximum_usd:0.28,budget_usd:0.28,tier:"200k_plus",estimate_only:true});
  for(const model of models) {
    assert.equal(estimate(model,200001,10).minimum_usd,0.2800434);
    assert.equal(estimate(model,1000,0,1000).maximum_usd,model===models[0]?0.000105:0.000175);
  }
  for(const args of [[m,-1,0],[m,1,0,2],[m,1,0.2],[m,0,NaN],['grok-5',1,1]]) assert.throws(()=>estimate(...args));
});
test('response shape, reasoning included once and truncation',()=>{
  const obj={choices:[{finish_reason:'stop',message:{content:'ok'}}],usage:{prompt_tokens:1000,completion_tokens:200,completion_tokens_details:{reasoning_tokens:100},prompt_tokens_details:{cached_tokens:400}}};
  assert.equal(parse(m,obj).estimate.minimum_usd,0.00091);
  for(const x of [{}, {...obj,error:{}},{...obj,model:'wrong'},{choices:[{finish_reason:'length',message:{content:'partial'}}]}])assert.throws(()=>parse(m,x));
});
test('all model, boundary, cache and output combinations use the documented budget',()=>{
  for(const model of models) for(const [n,k] of [[199999,1],[200000,2],[200001,2]])
    for(const cache of [0,157,n]) for(const out of [0,333]) {
      const budget=((n-cache)*700+cache*(model===models[0]?105:175)+out*2100)*k/1e9;
      const cost=estimate(model,n,out,cache);
      assert.deepEqual(cost,{minimum_usd:budget,maximum_usd:budget,budget_usd:budget,
        tier:k===1?'standard':'200k_plus',estimate_only:true});
    }
});
