import {useCallback,useEffect,useState} from 'react';
import {io} from 'socket.io-client';
import {SOCKET_URL} from './api';

// Loads data from an API call and reloads it when the server says something changed (Socket.IO).
export function useLoad(fn,deps=[],events=[]){
  const [data,setData]=useState(null),[error,setError]=useState('');
  const load=useCallback(()=>fn().then(d=>{setData(d);setError('')}).catch(e=>setError(e.message)),deps);
  useEffect(()=>{load()},[load]);
  useEffect(()=>{
    if(!events.length)return;
    const s=io(SOCKET_URL,{transports:['websocket','polling']});
    events.forEach(e=>s.on(e,load));
    return()=>s.disconnect();
  },[load]);
  return {data,error,reload:load,setError};
}
