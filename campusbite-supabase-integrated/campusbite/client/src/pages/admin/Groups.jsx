import React from 'react';
import {api,patch,del} from '../../api';
import {useLoad} from '../../hooks';
import {Msg,PortalHead,Pill,Table,money,fmtTime} from '../../components/common';

export default function Groups(){
  const {data:groups,error,reload,setError}=useLoad(()=>api('/admin/groups'),[],['group:updated']);
  const run=async(fn,c)=>{if(!confirm(c))return;try{await fn();reload()}catch(e){setError(e.message)}};
  return <><PortalHead eyebrow="MODERATION" title="All group orders" sub="Cancel or remove abusive or stuck group orders."/>
    <Msg error={error}/>
    <Table head={['Group','Restaurant','Created by','People','Total','Closes','Status','']}>
      {groups?.map(g=><tr key={g._id}><td><b>{g.title}</b></td><td>{g.restaurant}</td><td>{g.creatorName}</td><td>{g.participants.length}</td><td>{money(g.total)}</td><td>{fmtTime(g.deadline)}</td><td><Pill value={g.status}/></td>
        <td className="btn-row">{['open','placed'].includes(g.status)&&<button className="btn btn-light btn-small" onClick={()=>run(()=>patch(`/admin/groups/${g._id}`,{status:'cancelled'}),'Cancel this group order?')}>Cancel</button>}
          <button className="btn btn-light btn-small danger" onClick={()=>run(()=>del(`/admin/groups/${g._id}`),'Permanently delete this group?')}>Delete</button></td></tr>)}</Table></>;
}
