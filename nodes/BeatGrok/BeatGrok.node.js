'use strict';
const {models, url, estimate, parse, payload} = require('../../lib/grok.cjs');
const show = operation => ({show:{operation:[operation]}});
const number = (displayName,name,value) => ({
  displayName,name,type:'number',default:value,displayOptions:show('estimate'),
  typeOptions:{minValue:0,maxValue:1e9,numberPrecision:0}
});

class BeatGrok {
  description = {
    displayName:'BeatAPI Grok', name:'beatGrok', group:['transform'], version:1,
    description:'Estimate a budget locally (double all rates at 200,000 prompt tokens or more) or send a paid Grok 4 text request',
    defaults:{name:'BeatAPI Grok'}, inputs:['main'], outputs:['main'],
    credentials:[{name:'beatGrokApi',required:true,displayOptions:show('chat')}],
    properties:[
      {displayName:'Operation',name:'operation',type:'options',noDataExpression:true,
       options:[{name:'Estimate Cost',value:'estimate',action:'Estimate cost locally'},
                {name:'Send Chat',value:'chat',action:'Send a paid chat request'}],default:'estimate'},
      {displayName:'Model',name:'model',type:'options',options:models.map(value=>({name:value,value})),default:'grok-4.7'},
      number('Prompt Tokens','inputTokens',1000),number('Cached Prompt Tokens','cached',0),
      number('Completion Tokens','outputTokens',200),
      {displayName:'Prompt',name:'prompt',type:'string',default:'',required:true,displayOptions:show('chat')},
      {displayName:'Max Tokens',name:'maxTokens',type:'number',default:2000,typeOptions:{minValue:1,maxValue:8192},displayOptions:show('chat')},
      {displayName:'Allow Paid Request per Item',name:'confirmPaid',type:'boolean',default:false,
       noDataExpression:true,description:'Whether to charge your BeatAPI account for each input item',displayOptions:show('chat')}
    ]
  };
  async execute() {
    const items = this.getInputData(), out = [];
    for (let i=0; i<items.length; i++) {
      const read = name => this.getNodeParameter(name,i);
      try {
        const model = read('model'), operation = read('operation');
        let result;
        if (operation === 'estimate') {
          result = {model,estimate:estimate(model,read('inputTokens'),read('outputTokens'),read('cached'))};
        } else if (operation === 'chat') {
          const body = payload({model,prompt:read('prompt'),max_tokens:read('maxTokens'),confirm_paid:read('confirmPaid')});
          let response;
          try {
            response = await this.helpers.httpRequestWithAuthentication.call(this,'beatGrokApi',{
              method:'POST',url,body,json:true,timeout:150000,disableFollowRedirect:true,maxRedirects:0,
              returnFullResponse:true,ignoreHttpStatusErrors:true
            });
          } catch { throw Error('Credential or transport error. Check usage before retrying.'); }
          if (response.statusCode !== 200) throw Error('BeatAPI HTTP '+Number(response.statusCode));
          result = parse(model,response.body);
        } else throw Error('Unknown operation');
        out.push({json:result,pairedItem:{item:i}});
      } catch (error) {
        if (!this.continueOnFail()) throw error;
        out.push({json:{error:error.message},pairedItem:{item:i}});
      }
    }
    return [out];
  }
}
module.exports = {BeatGrok};
