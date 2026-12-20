import React,{useState} from 'react';
import {Link,useNavigate,useLocation,Navigate} from 'react-router-dom';
import {ArrowRight,GraduationCap,Store,ShieldCheck} from 'lucide-react';
import {api} from '../../api';
import {useAuth,portalHome} from '../../auth';

const META={
  student:{icon:GraduationCap,title:'Student sign in',sub:'Order together, grab LastBite deals and save.',demo:'student@campusbite.demo'},
  partner:{icon:Store,title:'Restaurant partner sign in',sub:'Publish deals, manage pickups and group orders.',demo:'partner@campusbite.demo'},
  admin:{icon:ShieldCheck,title:'Admin sign in',sub:'Platform oversight and restaurant verification.',demo:'admin@campusbite.demo'}
};

// portal = which portal this page belongs to; mode = login | register
export default function Auth({portal='student',mode='login'}){
  const {user,saveSession}=useAuth();const nav=useNavigate(),loc=useLocation();
  const [form,setForm]=useState({name:'',email:'',password:'',college:'RGUKT RK Valley',restaurantName:'',phone:''}),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
  const m=META[portal],Icon=m.icon,set=k=>e=>setForm({...form,[k]:e.target.value});
  if(user)return <Navigate to={portalHome(user)} replace/>;

  async function submit(e){
    e.preventDefault();setBusy(true);setError('');setNotice('');
    try{
      const body=mode==='login'?{email:form.email,password:form.password,portal}:{...form,role:portal};
      const d=await api(`/auth/${mode}`,{method:'POST',body:JSON.stringify(body)});
      if(!d.token||!d.user){setNotice(d.message||'Account created. Check your email to verify your account, then sign in.');return;}
      saveSession(d.token,d.user);
      const back=loc.state?.from;
      nav(back&&back.startsWith(`/${d.user.role}`)?back:portalHome(d.user),{replace:true});
    }catch(err){setError(err.message)}finally{setBusy(false)}
  }

  const other=[['student','/login'],['partner','/login/partner'],['admin','/login/admin']].filter(([p])=>p!==portal);
  return <main className="auth-page"><div className="auth-card">
    <div className="auth-brand"><span className="brand-mark"><Icon/></span>
      <h2>{mode==='login'?m.title:portal==='partner'?'List your restaurant':'Find your food people.'}</h2>
      <p>{mode==='login'?m.sub:portal==='partner'?'Apply as a restaurant partner. An admin reviews every application.':'Create your free student account to get started.'}</p></div>
    <form onSubmit={submit}>
      {mode==='register'&&<label>{portal==='partner'?'Owner / manager name':'Your name'}<input required value={form.name} onChange={set('name')}/></label>}
      {mode==='register'&&portal==='partner'&&<><label>Restaurant name<input required value={form.restaurantName} onChange={set('restaurantName')}/></label><label>Contact phone<input required value={form.phone} onChange={set('phone')}/></label></>}
      <label>{portal==='student'?'College email':'Email'}<input type="email" required value={form.email} onChange={set('email')}/></label>
      {mode==='register'&&portal==='student'&&<label>College / campus<input required value={form.college} onChange={set('college')}/></label>}
      <label>Password<input type="password" minLength="8" required value={form.password} onChange={set('password')} placeholder="At least 8 characters"/></label>
      {error&&<div className="error-box">{error}</div>}
      {notice&&<div className="success-box">{notice}</div>}
      <button className="btn btn-primary full" disabled={busy}>{busy?'Please wait...':mode==='login'?'Sign in':portal==='partner'?'Submit application':'Create account'} <ArrowRight size={17}/></button>
    </form>
    {portal!=='admin'&&<p className="auth-switch">{mode==='login'?'New here? ':'Already registered? '}<Link to={mode==='login'?(portal==='partner'?'/register/partner':'/register'):(portal==='partner'?'/login/partner':'/login')}>{mode==='login'?(portal==='partner'?'Apply as a restaurant':'Create an account'):'Sign in'}</Link></p>}
    {mode==='login'&&<button type="button" className="demo-fill" onClick={()=>setForm({...form,email:m.demo,password:'Campus123!'})}>Fill demo {portal} account</button>}
    <div className="portal-switch">Not a {portal}? {other.map(([p,to],i)=><span key={p}>{i>0&&' · '}<Link to={to}>{p} portal</Link></span>)}</div>
  </div></main>;
}
