import React,{useState} from 'react';
import {put} from '../../api';
import {useAuth} from '../../auth';
import {Msg,PortalHead,Pill} from '../../components/common';

export default function Profile(){
  const {user,setUser}=useAuth();
  const [f,setF]=useState({name:user.name,phone:user.phone||'',restaurantName:user.restaurantName||''}),[error,setError]=useState(''),[ok,setOk]=useState('');
  async function save(e){e.preventDefault();setError('');setOk('');try{const d=await put('/partner/profile',f);setUser(d.user);setOk(d.user.verification==='pending'?'Saved. Renaming the restaurant sends it for admin re-approval.':'Profile saved.')}catch(e){setError(e.message)}}
  return <><PortalHead eyebrow="RESTAURANT PROFILE" title="Profile" sub="Your public restaurant details."/>
    <form className="panel partner-form" onSubmit={save}><p>Verification status: <Pill value={user.verification}/></p><Msg error={error} ok={ok}/>
      <label>Restaurant name<input required value={f.restaurantName} onChange={e=>setF({...f,restaurantName:e.target.value})}/></label>
      <label>Owner / manager<input required value={f.name} onChange={e=>setF({...f,name:e.target.value})}/></label>
      <label>Contact phone<input required value={f.phone} onChange={e=>setF({...f,phone:e.target.value})}/></label>
      <label>Email<input disabled value={user.email}/></label>
      <button className="btn btn-primary">Save changes</button></form></>;
}
