import React from 'react';
import {api,post} from '../../api';
import {useLoad} from '../../hooks';
import {Empty,Msg,PortalHead,Pill,money,fmtTime} from '../../components/common';

export default function Reservations(){
  const {data:rows,error,reload,setError}=useLoad(()=>api('/student/reservations'),[],['deal:updated']);
  const cancel=async r=>{if(!confirm('Cancel this reservation?'))return;try{await post(`/student/reservations/${r.dealId}/${r.id}/cancel`);reload()}catch(e){setError(e.message)}};
  return <><PortalHead eyebrow="LASTBITE" title="My reservations" sub="Show the pickup code to the restaurant before the pickup deadline."/>
    <Msg error={error}/>
    <div className="stack">{rows?.map(r=><div className="panel res-card" key={r.id}>
      <div><h3>{r.title}</h3><p className="muted">{r.restaurant} · pickup by {fmtTime(r.pickupBy)}</p><p>{r.quantity} portion{r.quantity>1?'s':''} · {money(r.total)} <small className="muted">(saved {money(r.saved)})</small></p></div>
      <div className="res-side"><Pill value={r.status}/>{r.status==='reserved'&&<><div className="pickup-code"><small>PICKUP CODE</small><b>{r.code}</b></div><button className="btn btn-light btn-small" onClick={()=>cancel(r)}>Cancel</button></>}</div></div>)}
      {rows&&!rows.length&&<Empty icon="🎟️" title="No reservations yet" text="Reserve a LastBite deal and your pickup code will show up here."/>}</div></>;
}
