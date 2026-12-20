import React from 'react';

export const money=n=>`₹${Number(n||0).toLocaleString('en-IN')}`;
export const fmtTime=d=>new Date(d).toLocaleString([],{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});

export function Empty({icon,title,text}){return <div className="empty-state"><span>{icon}</span><h3>{title}</h3><p>{text}</p></div>}

export function Metrics({items}){
  return <div className="metric-grid">{items.map(([label,value,Icon])=><div className="metric-card" key={label}><span className="metric-icon"><Icon size={19}/></span><small>{label}</small><b>{value}</b></div>)}</div>;
}

const TONE={active:'green',approved:'green',open:'orange',reserved:'orange',placed:'orange',pending:'orange',confirmed:'blue',ready:'blue',collected:'green',completed:'green',soldout:'grey',closed:'grey',expired:'grey',cancelled:'grey',no_show:'red',rejected:'red',suspended:'red'};
export const Pill=({value})=><span className={`pill pill-${TONE[value]||'grey'}`}>{String(value).replace('_',' ')}</span>;

export function PortalHead({eyebrow,title,sub,children}){
  return <div className="portal-head"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{sub&&<p>{sub}</p>}</div><div className="portal-head-actions">{children}</div></div>;
}

export function Msg({error,ok}){return <>{error&&<div className="error-box">{error}</div>}{ok&&<div className="ok-box">{ok}</div>}</>}

export function Table({head,children,empty}){
  const rows=React.Children.toArray(children);
  return <div className="table-wrap"><table className="table"><thead><tr>{head.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.length?rows:<tr><td colSpan={head.length} className="table-empty">{empty||'Nothing here yet.'}</td></tr>}</tbody></table></div>;
}
