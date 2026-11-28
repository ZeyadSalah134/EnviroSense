module.exports = async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if(req.method !== 'GET') return res.status(405).json({error:'Method not allowed'});
  const token=process.env.BLYNK_AUTH_TOKEN;
  const host=process.env.BLYNK_SERVER || 'blynk.cloud';
  if(!token || !/^(?:[a-z0-9-]+\.)*blynk\.cloud$/i.test(host)) return res.status(503).json({error:'Server configuration missing or invalid'});
  try {
    async function get(path){
      const u=new URL('https://'+host+'/external/api/'+path);u.searchParams.set('token',token);
      const r=await fetch(u,{signal:AbortSignal.timeout(8000)});
      if(!r.ok)throw Error('Upstream error');return r.json();
    }
    const [raw,online]=await Promise.all([get('getAll'),get('isHardwareConnected')]);
    if(!raw || typeof raw!=='object' || Array.isArray(raw) || raw.error || typeof online!=='boolean') throw Error('Unexpected response');
    const values=Array.from({length:6},(_,i)=>{const v=raw['v'+i]??raw['V'+i];return (typeof v==='number'||(typeof v==='string'&&v.trim()!==''))&&Number.isFinite(Number(v))?Number(v):null;});
    return res.status(200).json({online,values,checkedAt:new Date().toISOString()});
  } catch {return res.status(502).json({error:'Blynk unavailable'});}
};
