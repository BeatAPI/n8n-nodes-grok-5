'use strict';
class BeatGrokApi {
  name = 'beatGrokApi';
  displayName = 'BeatAPI Grok API';
  properties = [{displayName:'API Key',name:'apiKey',type:'string',typeOptions:{password:true},default:'',required:true}];
  authenticate = {type:'generic',properties:{headers:{Authorization:'=Bearer {{$credentials.apiKey}}'}}};
}
module.exports = {BeatGrokApi};
