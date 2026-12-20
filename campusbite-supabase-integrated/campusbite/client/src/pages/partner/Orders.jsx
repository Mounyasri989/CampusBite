import React from 'react';
import {api,patch} from '../../api';
import {useAuth} from '../../auth';
import {useLoad} from '../../hooks';
import {Empty,Msg,PortalHead,Pill,money,fmtTime} from '../../components/common';

const ACTIONS={placed:[['confirmed','Accept order','btn-primary'],['rejected','Decline','btn-light']],confirmed:[['ready','Mark ready','btn-primary']],ready:[['completed','Handed over','btn-primary']]};

export default function Orders(){
  const {user}=useAuth();const approved=user.verification==='approved';
  const {data:groups,error,reload,setError}=useLoad(()=>api('/partner/orders'),[],['group:updated']);
  const move=async(g,status)=>{if(status==='rejected'&&!confirm('Decline this group order?'))return;try{await patch(`/partner/orders/${g._id}`,{status});reload()}catch(e){setError(e.message)}};
  return <><PortalHead eyebrow="CAMPUSCIRCLE" title="Group orders" sub="Orders students placed with your restaurant. Accept, prepare and hand over."/>
    <Msg error={error}/>
    <div className="stack">{groups?.map(g=>{
      const byPerson={};g.items.forEach(i=>{(byPerson[i.userName]??=[]).push(`${i.quantity}× ${i.name}`)});
      return <div className="panel" key={g._id}>
        <div className="row-between"><div><h3>{g.title}</h3><p className="muted">Ordered by {g.creatorName} · {g.participants.length} students · {fmtTime(g.updatedAt)}</p></div><Pill value={g.status}/></div>
        <ul className="plain-list">{g.items.map(i=><li key={i._id}><b>{i.quantity}×</b> {i.name} <span className="muted">— {i.userName}</span><span className="right">{money(i.price*i.quantity)}</span></li>)}</ul>
        <div className="row-between"><b>Total {money(g.total)}</b>
          <div className="btn-row">{approved&&(ACTIONS[g.status]||[]).map(([s,l,c])=><button key={s} className={`btn ${c} btn-small`} onClick={()=>move(g,s)}>{l}</button>)}</div></div></div>})}
      {groups&&!groups.length&&<Empty icon="📦" title="No group orders yet" text="When students place a group order with your restaurant it shows up here."/>}</div></>;
}
