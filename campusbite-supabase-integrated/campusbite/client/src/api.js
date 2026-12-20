const API=import.meta.env.VITE_API_URL||'http://localhost:5000/api';
export const SOCKET_URL=import.meta.env.VITE_SOCKET_URL||'http://localhost:5000';
export function getToken(){return localStorage.getItem('cb_token')}
export async function api(path,options={}){
  const res=await fetch(`${API}${path}`,{...options,headers:{'Content-Type':'application/json',...(getToken()?{Authorization:`Bearer ${getToken()}`}:{}),...options.headers}});
  const data=await res.json().catch(()=>({}));
  if(!res.ok)throw new Error(data.message||'Something went wrong');
  return data;
}
export const post=(path,body)=>api(path,{method:'POST',body:JSON.stringify(body||{})});
export const patch=(path,body)=>api(path,{method:'PATCH',body:JSON.stringify(body||{})});
export const put=(path,body)=>api(path,{method:'PUT',body:JSON.stringify(body||{})});
export const del=path=>api(path,{method:'DELETE'});
