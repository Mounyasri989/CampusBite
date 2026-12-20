import React from 'react';
import {api,patch,del} from '../../api';
import {useLoad} from '../../hooks';
import {Msg,PortalHead,Pill,Table,money,fmtTime} from '../../components/common';

export default function Deals(){
  const {data:deals,error,reload,setError}=useLoad(()=>api('/admin/deals'),[],['deal:updated']);
  const run=async(fn,c)=>{if(c&&!confirm(c))return;try{await fn();reload()}catch(e){setError(e.message)}};
  return <><PortalHead eyebrow="MODERATION" title="All LastBite deals" sub="Take down unsafe or misleading listings."/>
    <Msg error={error}/>
    <Table head={['Deal','Restaurant','Price','Reserved','Pickup by','Status','']}>
      {deals?.map(d=><tr key={d._id}><td><b>{d.title}</b></td><td>{d.restaurant}</td><td>{money(d.dealPrice)} <del className="muted">{money(d.originalPrice)}</del></td><td>{d.reserved}/{d.quantity}</td><td>{fmtTime(d.pickupBy)}</td><td><Pill value={d.status}/></td>
        <td className="btn-row">{d.status==='closed'?<button className="btn btn-light btn-small" onClick={()=>run(()=>patch(`/admin/deals/${d._id}`,{status:'active'}))}>Reopen</button>:<button className="btn btn-light btn-small" onClick={()=>run(()=>patch(`/admin/deals/${d._id}`,{status:'closed'}),'Take this deal down?')}>Take down</button>}
          <button className="btn btn-light btn-small danger" onClick={()=>run(()=>del(`/admin/deals/${d._id}`),'Permanently delete this deal?')}>Delete</button></td></tr>)}</Table></>;
}
