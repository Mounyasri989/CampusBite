import React from 'react';
import {useLoad} from '../../hooks';
import {api} from '../../api';
import {money} from '../../components/common';

export default function Impact(){
  const {data}=useLoad(()=>api('/public/stats'),[]);
  return <main className="page wrap"><div className="impact-hero"><span className="eyebrow">OUR CAMPUS. OUR IMPACT.</span><h1>Every bite can <em>do a little good.</em></h1><p>CampusBite brings students and local food partners together to make campus eating more affordable and reduce avoidable food waste.</p></div>
    <div className="impact-grid">
      <div className="impact-card"><span>🌱</span><b>{data?data.mealsRescued:'—'} meals rescued</b><p>Portions students actually collected instead of going unsold.</p></div>
      <div className="impact-card"><span>💸</span><b>{data?money(data.studentSavings):'—'} saved</b><p>The difference between menu price and LastBite price.</p></div>
      <div className="impact-card"><span>👯</span><b>{data?data.groupOrders:'—'} group orders</b><p>Group orders sent to restaurants through CampusCircle.</p></div>
    </div>
    <div className="impact-disclaimer">Pilot numbers are calculated from real collected reservations and placed group orders. Environmental impact claims should be quantified only after a verified measurement methodology is established.</div></main>;
}
