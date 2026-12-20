import React from 'react';
import {Trash2,Send,XCircle,LogOut} from 'lucide-react';
import {api,post,del} from '../../api';
import {useAuth} from '../../auth';
import {useLoad} from '../../hooks';
import {Empty,Msg,PortalHead,Pill,money,fmtTime} from '../../components/common';

const STEP={open:'Collecting items',placed:'Sent — waiting for restaurant',confirmed:'Restaurant confirmed',ready:'Ready for pickup!',completed:'Completed',rejected:'Restaurant declined',cancelled:'Cancelled'};

export default function MyGroups(){
  const {user}=useAuth();
  const {data:groups,error,reload,setError}=useLoad(()=>api('/student/groups/mine'),[],['group:updated']);
  const run=async(fn,confirmText)=>{if(confirmText&&!confirm(confirmText))return;try{await fn();reload()}catch(e){setError(e.message)}};
  return <><PortalHead eyebrow="MY ORDERS" title="My group orders" sub="Add or remove your items, send the order to the restaurant and follow its progress."/>
    <Msg error={error}/>
    <div className="stack">{groups?.map(g=>{
      const creator=String(g.creator)===String(user.id),open=g.status==='open';
      return <div className="panel" key={g._id}>
        <div className="row-between"><div><h3>{g.title}</h3><p className="muted">{g.restaurant} · closes {fmtTime(g.deadline)} · {g.participants.length} people</p></div><Pill value={g.status}/></div>
        <p className="status-line">{STEP[g.status]}</p>
        <table className="table mini"><tbody>{g.items.map(i=><tr key={i._id}><td>{i.name}</td><td>{i.userName}</td><td>{i.quantity} × {money(i.price)}</td>
          <td>{open&&String(i.user)===String(user.id)&&<button className="icon-btn" title="Remove" onClick={()=>run(()=>del(`/student/groups/${g._id}/items/${i._id}`))}><Trash2 size={15}/></button>}</td></tr>)}
          {!g.items.length&&<tr><td className="table-empty">No items yet.</td></tr>}</tbody></table>
        <div className="row-between"><b>Total {money(g.total)} <small className="muted">/ target {money(g.target)} · {g.progress}%</small></b>
          <div className="btn-row">
            {creator&&open&&<button className="btn btn-primary btn-small" onClick={()=>run(()=>post(`/student/groups/${g._id}/place`),'Send this order to the restaurant? Nobody can add items after this.')}><Send size={14}/> Place order</button>}
            {creator&&['open','placed'].includes(g.status)&&<button className="btn btn-light btn-small" onClick={()=>run(()=>post(`/student/groups/${g._id}/cancel`),'Cancel this group order?')}><XCircle size={14}/> Cancel</button>}
            {!creator&&open&&<button className="btn btn-light btn-small" onClick={()=>run(()=>post(`/student/groups/${g._id}/leave`),'Leave this group? Your items will be removed.')}><LogOut size={14}/> Leave</button>}
          </div></div></div>})}
      {groups&&!groups.length&&<Empty icon="🍽️" title="No group orders yet" text="Join one from CampusCircle or start your own."/>}</div></>;
}
