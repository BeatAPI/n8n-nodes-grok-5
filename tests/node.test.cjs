const test = require('node:test'), assert = require('node:assert/strict');
const pkg = require('../package.json');
const node = new (require('../'+pkg.n8n.nodes[0]).BeatGrok)();
const cred = new (require('../'+pkg.n8n.credentials[0]).BeatGrokApi)();
const example = require('../examples/estimate.json').nodes[1];
const models = ['grok-4.5','grok-4.6','grok-4.7'];
const paid = {operation:'chat',model:models[2],prompt:'test',confirmPaid:true,maxTokens:128};
function run(rows,send,soft=false) {
  return node.execute.call({getInputData:()=>rows,getNodeParameter:(name,i)=>rows[i][name],
    helpers:{httpRequestWithAuthentication:send},continueOnFail:()=>soft});
}
test('manifest and password credential',()=>{
  assert.equal(example.type,pkg.name+'.'+node.description.name);
  assert.ok(require('../examples/estimate.json').id);
  assert.equal(require('../examples/estimate.json').active,false);
  assert.equal(cred.name,node.description.credentials[0].name);
  assert.equal(cred.properties[0].typeOptions.password,true);
  assert.equal(cred.authenticate.properties.headers.Authorization,'=Bearer {{$credentials.apiKey}}');
  assert.equal(node.description.properties.find(p=>p.name==='confirmPaid').default,false);
});
test('offline workflow',async()=>{
  const [[out]]=await run([example.parameters]);
  assert.equal(out.json.estimate.maximum_usd,0.00112);
});
test('authenticated helper receives only approved requests and pairs items',async()=>{
  let n=0;
  const [out]=await run(models.map(model=>({...paid,model})),async (name,opts)=>{
    assert.equal(name,cred.name);assert.equal(opts.url,'https://direct.beatapi.io/v1/chat/completions');
    assert.equal(opts.disableFollowRedirect,true);assert.equal(opts.method,'POST');
    assert.deepEqual(opts.body,{model:models[n++],messages:[{role:'user',content:'test'}],stream:false,max_tokens:128});
    return {statusCode:200,body:{choices:[{message:{content:'ok'},finish_reason:'stop'}]}};
  });
  assert.equal(n,3);assert.equal(out[2].json.estimate,null);assert.equal(out[2].pairedItem.item,2);
});
test('bad model, disabled template, missing consent and invalid input never call helper',async()=>{
  let calls=0;
  for(const invalid of [{model:require('../migration.disabled.json').template},{model:'grok-5'},{prompt:' '},{confirmPaid:'true'},{maxTokens:0},{operation:'other'}])
    await assert.rejects(run([{...paid,...invalid}],()=>{calls++}));
  assert.equal(calls,0);
});
test('status redaction and continue-on-fail',async()=>{
  for(const statusCode of [302,401,402,429,500]){
    const [[out]]=await run([paid],async()=>({statusCode,body:'secret'}),true);
    assert.equal(out.json.error,'BeatAPI HTTP '+statusCode);
  }
  await assert.rejects(run([paid],async()=>{throw Error('secret')}),/transport error/);
});
