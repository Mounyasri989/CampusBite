import React,{useState} from 'react';
import {api,patch} from '../../api';
import {useLoad} from '../../hooks';
import {Msg,PortalHead,Pill,Table,money,fmtTime} from '../../components/common';

export default function Pickups(){
  const {data:rows,error,reload,setError}=useLoad(()=>api('/partner/pickups'),[],['deal:updated']);
  const [q,setQ]=useState('');
  const mark=async(r,status)=>{try{await patch(`/partner/pickups/${r.dealId}/${r.id}`,{status});reload()}catch(e){setError(e.message)}};
  const list=rows?.filter(r=>!q||r.code===q.trim()||r.student.toLowerCase().includes(q.toLowerCase()));
  return <><PortalHead eyebrow="PICKUPS" title="Student pickups" sub="Match the student's 4-digit code, hand over the food, then mark it collected."/>
    <Msg error={error}/>
    <div className="toolbar"><input placeholder="Search pickup code or student name" value={q} onChange={e=>setQ(e.target.value)}/></div>
    <Table head={['Code','Student','Deal','Qty','Amount','Pickup by','Status','']} empty="No reservations yet.">
      {list?.map(r=><tr key={r.id}><td><b className="code">{r.code}</b></td><td>{r.student}</td><td>{r.title}</td><td>{r.quantity}</td><td>{money(r.total)}</td><td>{fmtTime(r.pickupBy)}</td><td><Pill value={r.status}/></td>
        <td className="btn-row">{r.status==='reserved'&&<><button className="btn btn-primary btn-small" onClick={()=>mark(r,'collected')}>Collected</button><button className="btn btn-light btn-small" onClick={()=>mark(r,'no_show')}>No-show</button></>}</td></tr>)}</Table></>;
}
