import React from 'react';
import {Link} from 'react-router-dom';
import {Users,Flame,ShoppingBag,Wallet,ChevronRight,Ticket} from 'lucide-react';
import {api} from '../../api';
import {useAuth} from '../../auth';
import {useLoad} from '../../hooks';
import {Metrics,PortalHead,Msg,money} from '../../components/common';

export default function Dashboard(){
  const {user}=useAuth();const {data,error}=useLoad(()=>api('/student/summary'),[],['group:updated','deal:updated']);
  return <><PortalHead eyebrow="YOUR CAMPUSBITE" title={`Hey, ${user.name.split(' ')[0]} ✦`} sub="Here's what's happening in your campus food community."/>
    <Msg error={error}/>
    <Metrics items={[['Open group orders',data?.openGroups??'—',Users],['Live LastBite deals',data?.activeDeals??'—',Flame],['Meals you reserved',data?.mealsReserved??'—',ShoppingBag],['Your savings',money(data?.savings),Wallet]]}/>
    <div className="panel">
      {data?.toCollect>0&&<Link to="/student/reservations" className="dash-link"><span className="dash-icon green-bg"><Ticket/></span><span><b>{data.toCollect} reservation{data.toCollect>1?'s':''} waiting for pickup</b><small>Show your pickup code at the restaurant.</small></span><ChevronRight/></Link>}
      <Link to="/student/groups" className="dash-link"><span className="dash-icon orange-bg"><Users/></span><span><b>Join a CampusCircle</b><small>Team up with friends and unlock group savings.</small></span><ChevronRight/></Link>
      <Link to="/student/my-groups" className="dash-link"><span className="dash-icon blue-bg"><ShoppingBag/></span><span><b>My group orders ({data?.myActiveGroups??0} active)</b><small>Place, track or cancel your orders.</small></span><ChevronRight/></Link>
      <Link to="/student/deals" className="dash-link"><span className="dash-icon green-bg"><Flame/></span><span><b>Find a LastBite deal</b><small>Reserve a fresh meal at a student-friendly price.</small></span><ChevronRight/></Link>
    </div></>;
}
