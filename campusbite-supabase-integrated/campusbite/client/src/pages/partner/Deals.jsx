import React,{useState} from 'react';
import {Plus} from 'lucide-react';
import {api,post,patch,del} from '../../api';
import {useAuth} from '../../auth';
import {useLoad} from '../../hooks';
import {Msg,PortalHead,Pill,Table,money,fmtTime} from '../../components/common';

const blank={title:'',description:'',category:'Meals',originalPrice:'',dealPrice:'',quantity:5,pickupBy:'',image:''};

export default function Deals(){
  const {user}=useAuth();const approved=user.verification==='approved';
  const {data:deals,error,reload,setError}=useLoad(()=>api('/partner/deals'),[],['deal:updated']);
  const [form,setForm]=useState(blank),[show,setShow]=useState(false),[ok,setOk]=useState('');
  const set=k=>e=>setForm({...form,[k]:e.target.value});
  const run=async(fn,c)=>{if(c&&!confirm(c))return;try{await fn();reload()}catch(e){setError(e.message)}};
  const submit=e=>{e.preventDefault();setError('');run(async()=>{await post('/partner/deals',form);setForm(blank);setShow(false);setOk('Your LastBite deal is now live!')})};
  return <><PortalHead eyebrow="LASTBITE DEALS" title="My deals" sub="Publish limited-time offers and manage stock.">
      <button className="btn btn-primary" disabled={!approved} onClick={()=>{setShow(!show);setOk('')}}><Plus size={16}/> New deal</button></PortalHead>
    {!approved&&<div className="warn-box big">Publishing unlocks after an admin approves your restaurant.</div>}
    <Msg error={error} ok={ok}/>
    {show&&<form className="panel partner-form" onSubmit={submit}>
      <div className="form-row"><label>Deal title<input required value={form.title} onChange={set('title')}/></label><label>Category<select value={form.category} onChange={set('category')}><option>Meals</option><option>Snacks</option><option>Desserts</option><option>Beverages</option></select></label></div>
      <label>Description<input value={form.description} onChange={set('description')}/></label>
      <div className="form-row"><label>Original price (₹)<input required type="number" min="1" value={form.originalPrice} onChange={set('originalPrice')}/></label><label>LastBite price (₹)<input required type="number" min="1" value={form.dealPrice} onChange={set('dealPrice')}/></label></div>
      <div className="form-row"><label>Portions<input required type="number" min="1" value={form.quantity} onChange={set('quantity')}/></label><label>Pickup deadline<input required type="datetime-local" value={form.pickupBy} onChange={set('pickupBy')}/></label></div>
      <label>Image URL (optional)<input value={form.image} onChange={set('image')} placeholder="https://..."/></label>
      <p className="muted small">Listed under <b>{user.restaurantName}</b>.</p>
      <button className="btn btn-primary full">Publish LastBite deal</button></form>}
    <Table head={['Deal','Price','Portions','Pickup by','Status','Actions']} empty="No deals yet — publish your first one.">
      {deals?.map(d=><tr key={d._id}><td><b>{d.title}</b><br/><small className="muted">{d.category}</small></td><td>{money(d.dealPrice)} <del className="muted">{money(d.originalPrice)}</del></td>
        <td>{d.reserved}/{d.quantity} reserved</td><td>{fmtTime(d.pickupBy)}</td><td><Pill value={d.expired&&d.status==='active'?'expired':d.status}/></td>
        <td className="btn-row">
          {['active','soldout'].includes(d.status)&&!d.expired&&<button className="btn btn-light btn-small" onClick={()=>run(()=>patch(`/partner/deals/${d._id}`,{status:'closed'}),'Close this deal? Students will no longer see it.')}>Close</button>}
          {d.status==='closed'&&!d.expired&&<button className="btn btn-light btn-small" onClick={()=>run(()=>patch(`/partner/deals/${d._id}`,{status:'active'}))}>Reopen</button>}
          {['active','soldout'].includes(d.status)&&!d.expired&&<button className="btn btn-light btn-small" onClick={()=>{const q=prompt('Total portions',d.quantity);if(q)run(()=>patch(`/partner/deals/${d._id}`,{quantity:Number(q)}))}}>Stock</button>}
          {!d.reserved&&<button className="btn btn-light btn-small danger" onClick={()=>run(()=>del(`/partner/deals/${d._id}`),'Delete this deal?')}>Delete</button>}
        </td></tr>)}</Table></>;
}
