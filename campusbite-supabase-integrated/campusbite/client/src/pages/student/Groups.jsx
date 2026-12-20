import React,{useState} from 'react';
import {Users,Clock3,Plus,ArrowRight} from 'lucide-react';
import {api,post} from '../../api';
import {useLoad} from '../../hooks';
import {Empty,Msg,PortalHead,money} from '../../components/common';

const blank={title:'',partnerId:'',restaurant:'',target:1000,deadline:'',discount:10};

export default function Groups(){
  const {data:groups,error,reload,setError}=useLoad(()=>api('/public/groups'),[],['group:updated']);
  const {data:partners}=useLoad(()=>api('/public/partners'),[]);
  const [show,setShow]=useState(false),[form,setForm]=useState(blank),[add,setAdd]=useState({});
  const run=async fn=>{try{await fn();reload()}catch(e){setError(e.message)}};
  const create=e=>{e.preventDefault();run(async()=>{await post('/student/groups',form);setShow(false);setForm(blank)})};
  return <><PortalHead eyebrow="CAMPUSCIRCLE / ORDER TOGETHER" title="Good food is better shared." sub="Join your campus crew, add your favourite bites and unlock group rewards.">
      <button className="btn btn-primary" onClick={()=>setShow(true)}><Plus size={17}/> Start a group</button></PortalHead>
    <Msg error={error}/>
    {show&&<div className="modal-backdrop"><form className="modal" onSubmit={create}><button type="button" className="modal-close" onClick={()=>setShow(false)}>×</button>
      <span className="eyebrow">START SOMETHING DELICIOUS</span><h2>Create a group order</h2>
      <label>Group name<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. Hostel movie night"/></label>
      <label>Restaurant<select value={form.partnerId} onChange={e=>setForm({...form,partnerId:e.target.value})}><option value="">Other restaurant (type below)</option>{partners?.map(p=><option key={p.id} value={p.id}>{p.restaurantName}</option>)}</select></label>
      {!form.partnerId&&<label>Restaurant name<input required value={form.restaurant} onChange={e=>setForm({...form,restaurant:e.target.value})}/></label>}
      <div className="form-row"><label>Target (₹)<input type="number" min="100" value={form.target} onChange={e=>setForm({...form,target:e.target.value})}/></label><label>Group reward (%)<input type="number" min="1" max="50" value={form.discount} onChange={e=>setForm({...form,discount:e.target.value})}/></label></div>
      <label>Order closes at<input required type="datetime-local" value={form.deadline} onChange={e=>setForm({...form,deadline:e.target.value})}/></label>
      <button className="btn btn-primary full">Create group <ArrowRight size={16}/></button></form></div>}
    <div className="group-grid">{groups?.map(g=><div className="group-card-ui" key={g._id}>
      <div className="group-card-top"><span className="restaurant-avatar">🍽️</span><span className="open-tag">● OPEN</span></div>
      <h3>{g.title}</h3><p className="muted">{g.restaurant} · by {g.creatorName}</p>
      <div className="group-meta"><span><Users size={15}/>{g.participants?.length||0} joined</span><span><Clock3 size={15}/>{new Date(g.deadline).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})} cutoff</span></div>
      <div className="progress-label"><span>Group total</span><b>{money(g.total)} <small>/ {money(g.target)}</small></b></div>
      <div className="progress-track"><span style={{width:`${g.progress}%`}}/></div>
      <div className="reward-line"><span>🎉 {g.discount}% group reward at target</span><b>{g.progress}%</b></div>
      <button className="btn btn-dark full" onClick={()=>run(()=>post(`/student/groups/${g._id}/join`))}>Join this group <ArrowRight size={15}/></button>
      <div className="add-item"><input placeholder="Your food item" value={add[g._id]?.name||''} onChange={e=>setAdd({...add,[g._id]:{...add[g._id],name:e.target.value}})}/>
        <input type="number" min="1" placeholder="₹ price" value={add[g._id]?.price||''} onChange={e=>setAdd({...add,[g._id]:{...add[g._id],price:e.target.value}})}/>
        <button title="Add item" onClick={()=>run(async()=>{await post(`/student/groups/${g._id}/items`,{...add[g._id],quantity:1});setAdd({...add,[g._id]:{}})})}><Plus size={17}/></button></div>
    </div>)}
    {groups&&!groups.length&&<Empty icon={<Users/>} title="Your campus circle starts here" text="Create the first group order and invite your friends."/>}</div></>;
}
