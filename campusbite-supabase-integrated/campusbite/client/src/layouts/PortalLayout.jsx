import React,{useState} from 'react';
import {NavLink,Outlet,Link} from 'react-router-dom';
import {LogOut,Menu as MenuIcon,X,Home} from 'lucide-react';
import {useAuth} from '../auth';
import {Brand} from './PublicLayout';

const LABEL={student:'Student portal',partner:'Restaurant partner portal',admin:'Admin console'};

// One layout, three looks: the accent colour and the menu come from the role.
export default function PortalLayout({role,links}){
  const {user,logout}=useAuth();const [open,setOpen]=useState(false);
  return <div className={`portal portal-${role}`}>
    <aside className={open?'sidebar open':'sidebar'}>
      <div className="sidebar-top"><Brand/><button className="sidebar-close" onClick={()=>setOpen(false)}><X/></button></div>
      <span className="role-badge">{LABEL[role]}</span>
      <nav onClick={()=>setOpen(false)}>
        {links.map(([to,label,Icon,end])=><NavLink key={to} to={to} end={end} className="side-link"><Icon size={18}/>{label}</NavLink>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="user-chip"><span className="avatar">{user.name?.[0]?.toUpperCase()}</span><div><b>{user.restaurantName||user.name}</b><small>{user.email}</small></div></div>
        <Link to="/" className="side-link"><Home size={17}/>Public site</Link>
        <button className="side-link" onClick={logout}><LogOut size={17}/>Sign out</button>
      </div>
    </aside>
    <div className="portal-body">
      <div className="portal-mobilebar"><button onClick={()=>setOpen(true)}><MenuIcon/></button><b>{LABEL[role]}</b></div>
      <main className="portal-main"><Outlet/></main>
    </div>
  </div>;
}
