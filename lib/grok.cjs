'use strict';
const models = Object.freeze(['grok-4.5', 'grok-4.6', 'grok-4.7']);
const url = 'https://direct.beatapi.io/v1/chat/completions';
function check(model) {
  if (!models.includes(model)) throw Error('Select grok-4.5, grok-4.6 or grok-4.7');
}
function count(value, max = 1e9) {
  if (!Number.isSafeInteger(value) || value < 0 || value > max) throw Error('Invalid token count');
  return value;
}
function estimate(model, prompt, completion, cached = 0) {
  check(model);
  count(prompt); count(completion); count(cached, prompt);
  const nano = (prompt - cached)*700 + cached*(model === models[0] ? 105 : 175) + completion*2100;
  const high = prompt >= 200000;
  const budget = nano*(high ? 2 : 1)/1e9;
  return {minimum_usd:budget,maximum_usd:budget,budget_usd:budget,
          tier:high ? '200k_plus' : 'standard',estimate_only:true};
}
function payload({model, prompt, max_tokens = 2000, confirm_paid}) {
  check(model);
  if (typeof prompt !== 'string' || !prompt.trim() || !count(max_tokens,8192)) throw Error('Invalid text or output limit');
  if (confirm_paid !== true) throw Error('Paid call disabled');
  return {model, messages:[{role:'user',content:prompt}],max_tokens,stream:false};
}
function parse(model, obj) {
  if (!obj || 'error' in Object(obj) || ('model' in Object(obj) && obj.model !== model)) throw Error('Unexpected response or returned model');
  const first = obj?.choices?.[0];
  if (first?.finish_reason !== 'stop') throw Error('Incomplete response. Check usage and output limit.');
  const text = first.message?.content;
  if (typeof text !== 'string' || !text.trim()) throw Error('Empty answer');
  const prompt = obj.usage?.prompt_tokens ?? null;
  const completion = obj.usage?.completion_tokens ?? null;
  const cached = obj.usage?.prompt_tokens_details?.cached_tokens ?? null;
  const cost = prompt == null || completion == null ? null : estimate(model,prompt,completion,cached ?? 0);
  return {model,text,prompt,completion,cached,estimate:cost};
}
module.exports = {models,url,estimate,payload,parse};
