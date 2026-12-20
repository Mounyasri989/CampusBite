import React,{useState} from 'react';
import {Link,NavLink,Outlet} from 'react-router-dom';
import {Utensils,Leaf,MapPin,ArrowRight,Menu as MenuIcon,X,Store,GraduationCap,ShieldCheck} from 'lucide-react';
import {useAuth,portalHome} from '../auth';

export function Brand(){return <Link to="/" className="brand"><span className="brand-mark"><Utensils size={21}/></span><span>campus<span className="brand-accent">bite</span><small>GOOD FOOD. GOOD CAMPUS.</small></span></Link>}

export default function PublicLayout(){
  const {user}=useAuth();const [open,setOpen]=useState(false);
  return <div className="app">
    <header className="topbar"><Brand/>
      <button className="mobile-toggle" onClick={()=>setOpen(!open)}>{open?<X/>:<MenuIcon/>}</button>
      <nav className={open?'nav-links show':'nav-links'} onClick={()=>setOpen(false)}>
        <NavLink to="/impact"><Leaf size={16}/> Our impact</NavLink>
        <NavLink to="/register/partner"><Store size={16}/> For restaurants</NavLink>
      </nav>
      <div className="top-actions"><span className="campus-pill"><MapPin size={13}/> RGUKT RK Valley</span>
        {user?<Link to={portalHome(user)} className="btn btn-dark btn-small">Open my {user.role} portal <ArrowRight size={15}/></Link>:<Link to="/login" className="btn btn-dark btn-small">Sign in <ArrowRight size={15}/></Link>}
      </div>
    </header>
    <Outlet/>
    <footer className="footer"><div className="wrap footer-inner"><Brand/><p>Made for campus cravings, community and a little less food waste.</p>
      <div><Link to="/login"><GraduationCap size={13}/> Student portal</Link><Link to="/login/partner"><Store size={13}/> Partner portal</Link><Link to="/login/admin"><ShieldCheck size={13}/> Admin portal</Link></div>
      <small className="copyright">© 2026 CampusBite · Independent hackathon prototype</small></div></footer>
  </div>;
}
