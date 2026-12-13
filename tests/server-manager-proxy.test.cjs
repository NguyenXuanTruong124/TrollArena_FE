const test=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const {createServerManagerProxy}=require('../server-runtime/server-manager-proxy.cjs');
const prefix='/api/admin/server-manager';
async function fixture(run) {
  const calls=[],audits=[];
  const handler=createServerManagerProxy({audit:(...args)=>audits.push(args),fetchImpl:async(url,init={})=>{
    calls.push({url,init});
    const headers={'Content-Type':'application/json'};
    const origin=init.headers?.Origin;
    if(origin==='https://admin.example')headers['Access-Control-Allow-Origin']=origin;
    if(init.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'authorization,content-type'}});
    if(url.endsWith('/api/users/me')){
      const role=init.headers?.Authorization==='Bearer admin'?'admin':'user';
      if(!['Bearer admin','Bearer player'].includes(init.headers?.Authorization))return Response.json({message:'invalid'},{status:401,headers});
      return Response.json({id:'test-id',role},{headers});
    }
    if(url.endsWith('/download'))return new Response('zip-bytes',{headers:{'Content-Type':'application/zip','Content-Length':'9'}});
    return Response.json(url.endsWith('/api/jobs')?{id:'a'.repeat(32)}:{vm:true,active:null});
  }});
  const server=http.createServer((req,res)=>void handler(req,res));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  try{await run({request:(route,init)=>fetch(origin+prefix+route,init),calls,audits});}
  finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
}
test('no token, forged token, and player role cannot reach management agent',()=>fixture(async({request,calls})=>{
  for(const [token,status] of [[undefined,401],['forged',401],['player',403]]){
    const response=await request('/overview',{headers:token?{Authorization:'Bearer '+token}:{}});
    assert.equal(response.status,status);
  }
  assert.ok(calls.every(call=>call.url.startsWith('http://127.0.0.1:3000/')));
}));
test('admin identity is verified through BE and browser CORS policy is preserved',()=>fixture(async({request,calls})=>{
  const response=await request('/overview',{headers:{Authorization:'Bearer admin',Origin:'https://admin.example'}});
  assert.equal(response.status,200);
  assert.equal(response.headers.get('access-control-allow-origin'),'https://admin.example');
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.equal((await response.json()).vm,true);
  assert.equal(calls[1].url,'http://127.0.0.1:8787/api/overview');
  assert.equal(calls[1].init.headers.Authorization,undefined);
}));
test('unapproved origins and redirects never authorize an agent request',()=>fixture(async({request,calls})=>{
  const response=await request('/overview',{headers:{Authorization:'Bearer admin',Origin:'https://evil.example'}});
  assert.equal(response.status,403);assert.equal(calls.length,1);
  assert.equal(calls[0].init.redirect,'error');
}));
test('preflight delegates to BE without authorizing a management action',()=>fixture(async({request,calls})=>{
  const response=await request('/jobs',{method:'OPTIONS',headers:{Origin:'https://admin.example','Access-Control-Request-Method':'POST'}});
  assert.equal(response.status,204);assert.equal(calls.length,1);
  assert.equal(calls[0].init.method,'OPTIONS');
}));
test('jobs carry only allowed fields, audit does not include environment or tokens',()=>fixture(async({request,calls,audits})=>{
  const response=await request('/jobs',{method:'POST',headers:{Authorization:'Bearer admin','Content-Type':'application/json'},
    body:JSON.stringify({target:'GAME',action:'Build',branch:'develop',duration:720,root:'unsafe',id:'unsafe'})});
  assert.equal(response.status,202);
  assert.deepEqual(JSON.parse(calls[1].init.body),{target:'GAME',action:'Build',branch:'develop',duration:720});
  assert.equal(calls[1].init.headers.Origin,'http://127.0.0.1:8787');
  assert.equal(calls[1].init.headers['X-Manager-Action'],'1');
  assert.equal(JSON.stringify(audits).includes('Bearer'),false);
}));
test('invalid worker action is rejected and is never sent to the agent',()=>fixture(async({request,calls})=>{
  const response=await request('/jobs',{method:'POST',headers:{Authorization:'Bearer admin','Content-Type':'application/json'},body:JSON.stringify({target:'BE',action:'RunShell'})});
  assert.equal(response.status,400);assert.equal(calls.length,1);
}));

test('backend configuration requires admin and token is excluded from audit',()=>fixture(async({request,calls,audits})=>{
  const input={target:'GAME',action:'SaveBackendConfig',backendUrl:'http://127.0.0.1:3000',serverToken:'private_test_token'};
  const headers={'Content-Type':'application/json',Authorization:'Bearer player'};
  assert.equal((await request('/jobs',{method:'POST',headers,body:JSON.stringify(input)})).status,403);
  assert.equal((await request('/jobs',{method:'POST',headers:{...headers,Authorization:'Bearer admin'},body:JSON.stringify(input)})).status,202);
  assert.equal(JSON.parse(calls.at(-1).init.body).serverToken,input.serverToken);
  assert.equal(JSON.stringify(audits).includes(input.serverToken),false);
}));
test('ZIP response is streamed after auth and includes its original media type',()=>fixture(async({request})=>{
  const response=await request('/client-builds/build-abc/download',{headers:{Authorization:'Bearer admin'}});
  assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'application/zip');
  assert.equal(await response.text(),'zip-bytes');
}));
test('environment access is admin-only and payload is not audited',()=>fixture(async({request,audits})=>{
  const denied=await request('/env?app=BE',{headers:{Authorization:'Bearer player'}});
  assert.equal(denied.status,403);
  const saved=await request('/jobs',{method:'POST',headers:{Authorization:'Bearer admin','Content-Type':'application/json'},body:JSON.stringify({target:'BE',action:'SaveEnv',env:'FAKE_SECRET=example'})});
  assert.equal(saved.status,202);assert.equal(JSON.stringify(audits).includes('FAKE_SECRET'),false);
}));
