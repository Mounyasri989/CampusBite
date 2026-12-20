import React,{createContext,useContext,useEffect,useState} from 'react';
import {Navigate,useLocation} from 'react-router-dom';
import {api,getToken} from './api';

const Ctx=createContext(null);
export const useAuth=()=>useContext(Ctx);

export const portalHome=u=>u?`/${u.role}`:'/login';
export const loginPath=role=>role==='student'?'/login':`/login/${role}`;

export function AuthProvider({children}){
  const [user,setUserState]=useState(()=>{try{return JSON.parse(localStorage.getItem('cb_user'))}catch{return null}});
  const [ready,setReady]=useState(!getToken());
  const setUser=u=>{setUserState(u);u?localStorage.setItem('cb_user',JSON.stringify(u)):localStorage.removeItem('cb_user')};
  const logout=()=>{localStorage.removeItem('cb_token');setUser(null)};
  const saveSession=(token,u)=>{localStorage.setItem('cb_token',token);setUser(u)};
  // always re-check the session with the server so a suspended / changed account is caught
  useEffect(()=>{
    if(!getToken()){setReady(true);return}
    api('/auth/me').then(d=>setUser(d.user)).catch(()=>logout()).finally(()=>setReady(true));
  },[]);
  return <Ctx.Provider value={{user,setUser,logout,saveSession,ready}}>{children}</Ctx.Provider>;
}

// Wraps a whole portal. Wrong role -> sent to the portal they belong to.
export function RequireRole({role,children}){
  const {user,ready}=useAuth(),loc=useLocation();
  if(!ready)return <div className="page wrap"><p className="muted">Loading…</p></div>;
  if(!user)return <Navigate to={loginPath(role)} state={{from:loc.pathname}} replace/>;
  if(user.role!==role)return <Navigate to={portalHome(user)} replace/>;
  return children;
}
