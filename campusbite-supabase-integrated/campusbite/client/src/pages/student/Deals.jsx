import React,{useState} from 'react';
import {Clock3,Timer,Leaf,CheckCircle2} from 'lucide-react';
import {api,post} from '../../api';
import {useLoad} from '../../hooks';
import {Empty,Msg,PortalHead,money} from '../../components/common';

export default function Deals(){
  const {data:deals,error,reload,setError}=useLoad(()=>api('/public/deals'),[],['deal:updated']);
  const [qty,setQty]=useState({}),[got,setGot]=useState(null);
  async function reserve(d){
    try{const r=await post(`/student/deals/${d._id}/reserve`,{quantity:Number(qty[d._id]||1)});setGot({title:d.title,code:r.code});reload()}catch(e){setError(e.message)}
  }
  return <><PortalHead eyebrow="LASTBITE / LIMITED-TIME GOODNESS" title="Too good to go to waste." sub="Fresh food, last-call prices. When they're gone, they're gone."/>
    <div className="deal-promise-bar"><span><CheckCircle2 size={15}/> Restaurant-listed</span><span><Timer size={15}/> Limited portions</span><span><Leaf size={15}/> Less food waste</span></div>
    <Msg error={error}/>
    {got&&<div className="ok-box big">✅ Reserved <b>{got.title}</b>. Your pickup code is <b className="code">{got.code}</b> — also saved under "My reservations". <button className="link-btn" onClick={()=>setGot(null)}>Dismiss</button></div>}
    <div className="deal-grid">{deals?.map(d=><article className="deal-card" key={d._id}>
      <div className="deal-image"><img src={d.image||'https://images.unsplash.com/photo-1547592180-85f173990554?w=700'} alt={d.title}/><span className="discount-badge">{d.discountPercent}% OFF</span><span className="stock-badge">{d.available} left</span></div>
      <div className="deal-body"><span className="deal-category">{d.category}</span><h3>{d.title}</h3><p className="muted">{d.restaurant}</p><p className="deal-description">{d.description}</p>
        <div className="price-row"><b>{money(d.dealPrice)}</b><del>{money(d.originalPrice)}</del><span>Save {money(d.originalPrice-d.dealPrice)}</span></div>
        <div className="pickup-line"><Clock3 size={14}/> Pickup by {new Date(d.pickupBy).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</div>
        <div className="reserve-row"><select value={qty[d._id]||1} onChange={e=>setQty({...qty,[d._id]:e.target.value})}>{Array.from({length:Math.min(5,d.available)},(_,i)=><option value={i+1} key={i}>{i+1} portion{i?'s':''}</option>)}</select>
          <button className="btn btn-primary" onClick={()=>reserve(d)}>Reserve now</button></div></div></article>)}
      {deals&&!deals.length&&<Empty icon="🔥" title="No live deals right now" text="Check back soon — restaurant partners add fresh deals daily."/>}</div></>;
}
