import React from 'react';
import {Link} from 'react-router-dom';
import {GraduationCap,Store,Flame,PackageCheck,Users,Wallet,ShieldAlert,Hourglass} from 'lucide-react';
import {api} from '../../api';
import {useLoad} from '../../hooks';
import {Metrics,PortalHead,Msg,Pill,Table,money} from '../../components/common';

export default function Dashboard(){
  const {data:s,error}=useLoad(()=>api('/admin/summary'),[],['deal:updated','group:updated']);
  return <><PortalHead eyebrow="ADMIN CONSOLE" title="Platform overview" sub="Everything happening across CampusBite."/>
    <Msg error={error}/>
    {s?.pendingPartners>0&&<Link to="/admin/restaurants" className="warn-box big">⏳ {s.pendingPartners} restaurant{s.pendingPartners>1?'s':''} waiting for approval — review now →</Link>}
    <Metrics items={[['Students',s?.students??'—',GraduationCap],['Approved restaurants',s?.partners??'—',Store],['Pending approvals',s?.pendingPartners??'—',Hourglass],['Suspended accounts',s?.suspendedUsers??'—',ShieldAlert],
      ['Live deals',s?.liveDeals??'—',Flame],['Meals rescued',s?.mealsRescued??'—',PackageCheck],['Student savings',money(s?.studentSavings),Wallet],['Group order value',money(s?.groupOrderValue),Users]]}/>
    <div className="panel"><h3>Latest sign-ups</h3><Table head={['Name','Email','Role','Status']}>
      {s?.recentSignups.map(u=><tr key={u.id}><td>{u.restaurantName||u.name}</td><td>{u.email}</td><td>{u.role}</td><td><Pill value={u.role==='partner'?u.verification:u.status}/></td></tr>)}</Table></div></>;
}
