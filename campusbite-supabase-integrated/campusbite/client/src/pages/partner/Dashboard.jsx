import React from 'react';
import {Link} from 'react-router-dom';
import {Flame,PackageCheck,Wallet,ClipboardList,Hourglass} from 'lucide-react';
import {api} from '../../api';
import {useLoad} from '../../hooks';
import {Metrics,PortalHead,Msg,money} from '../../components/common';

export function VerifyBanner({v}){
  if(v==='approved')return null;
  return <div className={v==='rejected'?'error-box big':'warn-box big'}>{v==='rejected'?'Your restaurant application was rejected. Contact the campus admin.':'⏳ Your restaurant is awaiting admin approval. You can set up your profile now; publishing deals and handling orders unlocks once approved.'}</div>;
}

export default function Dashboard(){
  const {data,error}=useLoad(()=>api('/partner/summary'),[],['deal:updated','group:updated']);
  return <><PortalHead eyebrow="RESTAURANT PARTNER STUDIO" title={data?.restaurantName||'Your restaurant'} sub="Your LastBite deals, pickups and group orders at a glance."/>
    <VerifyBanner v={data?.verification}/><Msg error={error}/>
    <Metrics items={[['Live deals',data?.liveDeals??'—',Flame],['Portions waiting pickup',data?.portionsWaiting??'—',Hourglass],['Portions collected',data?.portionsCollected??'—',PackageCheck],['LastBite revenue',money(data?.revenue),Wallet]]}/>
    <div className="panel"><h3>Group orders</h3>
      <p><b>{data?.newGroupOrders??0}</b> new order{data?.newGroupOrders===1?'':'s'} waiting for your confirmation · <b>{data?.activeGroupOrders??0}</b> in progress.</p>
      <Link to="/partner/orders" className="btn btn-dark btn-small"><ClipboardList size={14}/> Open group orders</Link></div></>;
}
