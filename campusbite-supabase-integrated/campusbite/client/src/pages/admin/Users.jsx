import React,{useState} from 'react';
import {api,patch} from '../../api';
import {useLoad} from '../../hooks';
import {Msg,PortalHead,Pill,Table,fmtTime} from '../../components/common';

export default function Users(){
  const [role,setRole]=useState(''),[q,setQ]=useState('');
  const {data:users,error,reload,setError}=useLoad(()=>api(`/admin/users?role=${role}&q=${encodeURIComponent(q)}`),[role,q]);
  const toggle=async u=>{const next=u.status==='active'?'suspended':'active';if(next==='suspended'&&!confirm(`Suspend ${u.name}? They will be signed out and blocked.`))return;try{await patch(`/admin/users/${u.id}/status`,{status:next});reload()}catch(e){setError(e.message)}};
  return <><PortalHead eyebrow="ACCOUNTS" title="Users" sub="Search every account and suspend or restore access."/>
    <Msg error={error}/>
    <div className="toolbar"><input placeholder="Search name, email or restaurant" value={q} onChange={e=>setQ(e.target.value)}/>
      <select value={role} onChange={e=>setRole(e.target.value)}><option value="">All roles</option><option value="student">Students</option><option value="partner">Partners</option><option value="admin">Admins</option></select></div>
    <Table head={['Name','Email','Role','Joined','Status','']}>
      {users?.map(u=><tr key={u.id}><td><b>{u.restaurantName||u.name}</b>{u.restaurantName&&<><br/><small className="muted">{u.name}</small></>}</td><td>{u.email}</td><td>{u.role}</td><td>{fmtTime(u.createdAt)}</td><td><Pill value={u.status}/></td>
        <td>{u.role!=='admin'&&<button className={`btn btn-light btn-small ${u.status==='active'?'danger':''}`} onClick={()=>toggle(u)}>{u.status==='active'?'Suspend':'Restore'}</button>}</td></tr>)}</Table></>;
}
