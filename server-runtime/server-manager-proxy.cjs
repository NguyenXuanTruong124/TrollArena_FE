'use strict';
const {Readable} = require('node:stream');
const {pipeline} = require('node:stream/promises');
const {ManagerAgentClient} = require('./manager-agent-client.cjs');
const PREFIX = '/api/admin/server-manager';
function json(res, status, value) {
  if (res.destroyed || res.headersSent) return;
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(value));
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    let bytes=0;const parts=[];
    req.on('data', chunk => {
      bytes+=chunk.length;
      if(bytes>70000) { const error=new Error('Request too large');error.status=413;reject(error); }
      else parts.push(chunk);
    });
    req.on('end',()=>{try{resolve(JSON.parse(Buffer.concat(parts).toString('utf8')||'{}'));}catch{reject(new Error('Invalid JSON'));}});
    req.on('error',reject);
    req.on('aborted',()=>reject(new Error('Request aborted')));
  });
}
function createServerManagerProxy({backendOrigin='http://127.0.0.1:3000',
  agentOrigin='http://127.0.0.1:8787',fetchImpl=globalThis.fetch,audit=()=>{}}={}) {
  const backend=new URL(backendOrigin);
  if(backend.hostname!=='127.0.0.1'||backend.protocol!=='http:'||backend.pathname!=='/'||backend.search||backend.hash||backend.username||backend.password) {
    throw new Error('Backend must be a loopback origin');
  }
  const agent=new ManagerAgentClient({baseUrl:agentOrigin,allowEnvironmentAccess:true,fetchImpl});
  return async function handle(req,res) {
    res.setHeader('Cache-Control','no-store');
    const url=new URL(req.url,'http://127.0.0.1');
    if(!url.pathname.startsWith(PREFIX+'/'))return json(res,404,{message:'Không tìm thấy thao tác.'});
    try {
      const origin=req.headers.origin;
      const corsHeaders=origin?{Origin:origin}:{};
      if(req.method==='OPTIONS') {
        const response=await fetchImpl(backend.origin+url.pathname,{
          method:'OPTIONS',redirect:'error',signal:AbortSignal.timeout(8000),
          headers:{...corsHeaders,'Access-Control-Request-Method':req.headers['access-control-request-method']||'GET',
            'Access-Control-Request-Headers':req.headers['access-control-request-headers']||'authorization,content-type'},
        });
        if(origin&&response.headers.get('access-control-allow-origin')!==origin)return json(res,403,{message:'Origin không được phép.'});
        for(const key of ['access-control-allow-origin','access-control-allow-methods','access-control-allow-headers','access-control-allow-credentials','vary']) {
          const value=response.headers.get(key);if(value)res.setHeader(key,value);
        }
        res.writeHead(response.ok?204:response.status);res.end();return;
      }
      // BE validates the JWT, session, account status and reads the role from DB.
      // No client-supplied role, decoded-but-unverified JWT, or stored admin token is trusted.
      const authorization=req.headers.authorization;
      const response=await fetchImpl(backend.origin+'/api/users/me',{
        redirect:'error',signal:AbortSignal.timeout(8000),
        headers:{...corsHeaders,...(/^Bearer [^\s]{1,8192}$/.test(authorization||'')?{Authorization:authorization}:{})},
      });
      if(origin) {
        if(response.headers.get('access-control-allow-origin')!==origin)return json(res,403,{message:'Origin không được phép.'});
        res.setHeader('Access-Control-Allow-Origin',origin);
        res.setHeader('Vary','Origin');
      }
      if(!response.ok)return json(res,response.status===401||response.status===403?response.status:503,
        {message:response.status===401?'Phiên đăng nhập không hợp lệ.':'Không xác minh được quyền quản trị.'});
      const user=await response.json();
      if(String(user.role||'').toLowerCase()!=='admin')return json(res,403,{message:'Chỉ quản trị viên được sử dụng chức năng này.'});
      const route=url.pathname.slice(PREFIX.length);
      let result;
      if(req.method==='GET'&&route==='/overview')result=await agent.overview();
      else if(req.method==='GET'&&/^\/jobs\/[a-f0-9]{32}$/.test(route))result=await agent.job(route.split('/')[2]);
      else if(req.method==='POST'&&route==='/jobs') {
        const body=await readJson(req);result=await agent.submit(body);
        audit('manager-job-request',{user:user.id,target:body.target,action:body.action,id:result.id});
        return json(res,202,result);
      } else if(req.method==='POST'&&/^\/rooms\/[A-Z0-9]{6}\/close$/.test(route)) {
        const id=route.split('/')[2];result=await agent.closeRoom(id);
        audit('manager-room-close',{user:user.id,room:id});
      } else if(req.method==='GET'&&route==='/env')result=await agent.environment(url.searchParams.get('app'));
      else if(req.method==='GET'&&/^\/client-builds\/[a-zA-Z0-9_-]{1,90}\/download$/.test(route)) {
        const download=await agent.download(route.split('/')[2]);
        if(!download.body)return json(res,502,{message:'Không đọc được bản build.'});
        for(const key of ['content-type','content-length','content-disposition']) {
          const value=download.headers.get(key);if(value)res.setHeader(key,value);
        }
        res.writeHead(200);
        await pipeline(Readable.fromWeb(download.body),res);return;
      } else return json(res,404,{message:'Không tìm thấy thao tác.'});
      json(res,200,result);
    } catch(error) {
      if(res.headersSent){res.destroy();return;}
      const status=Number(error.status);
      const unavailable=error.name==='TimeoutError'||error.name==='TypeError';
      json(res,status>=400&&status<600?status:unavailable?503:400,
        {message:unavailable?'Dịch vụ quản lý server tạm thời không kết nối được.':'Không thực hiện được yêu cầu. Kiểm tra dữ liệu hoặc log tác vụ.'});
    }
  };
}
module.exports={createServerManagerProxy,PREFIX};
