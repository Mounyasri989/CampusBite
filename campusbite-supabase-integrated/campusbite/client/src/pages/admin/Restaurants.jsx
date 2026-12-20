import React from 'react';
import {api,patch} from '../../api';
import {useLoad} from '../../hooks';
import {Msg,PortalHead,Pill,Table,fmtTime} from '../../components/common';

export default function Restaurants(){
  const {data:users,error,reload,setError}=useLoad(()=>api('/admin/users?role=partner'),[]);
  const set=async(u,verification)=>{if(verification!=='approved'&&!confirm('Their active deals will be closed. Continue?'))return;try{await patch(`/admin/partners/${u.id}/verification`,{verification});reload()}catch(e){setError(e.message)}};
  const order={pending:0,approved:1,rejected:2};
  const list=users?.slice().sort((a,b)=>order[a.verification]-order[b.verification]);
  return <><PortalHead eyebrow="VERIFICATION" title="Restaurants" sub="Approve restaurants before they can publish deals or accept group orders."/>
    <Msg error={error}/>
    <Table head={['Restaurant','Owner','Phone','Applied','Status','Decision']}>
      {list?.map(u=><tr key={u.id}><td><b>{u.restaurantName}</b></td><td>{u.name}<br/><small className="muted">{u.email}</small></td><td>{u.phone}</td><td>{fmtTime(u.createdAt)}</td><td><Pill value={u.verification}/></td>
        <td className="btn-row">{u.verification!=='approved'&&<button className="btn btn-primary btn-small" onClick={()=>set(u,'approved')}>Approve</button>}{u.verification!=='rejected'&&<button className="btn btn-light btn-small danger" onClick={()=>set(u,'rejected')}>{u.verification==='approved'?'Revoke':'Reject'}</button>}</td></tr>)}</Table></>;
}
