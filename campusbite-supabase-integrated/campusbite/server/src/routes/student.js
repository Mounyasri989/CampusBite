import {Router} from 'express';
import Deal from '../models/Deal.js';
import Group from '../models/GroupOrder.js';
import User from '../models/User.js';
import {protect,allow,notify} from '../middleware/auth.js';
import {groupView} from './public.js';
import {supabase} from '../config/db.js';

// Everything here is STUDENT-ONLY
const router=Router();
router.use(protect,allow('student'));

const isMine=(g,uid)=>g.participants.some(p=>String(p.user)===String(uid));
const code=()=>String(Math.floor(1000+Math.random()*9000));

async function myReservations(userId){
  const deals=await Deal.find({'reservations.user':userId}).select('title restaurant dealPrice originalPrice pickupBy image reservations');
  const rows=[];
  deals.forEach(d=>d.reservations.filter(r=>String(r.user)===String(userId)).forEach(r=>rows.push({
    id:r._id,dealId:d._id,title:d.title,restaurant:d.restaurant,image:d.image,pickupBy:d.pickupBy,
    quantity:r.quantity,status:r.status,code:r.code,createdAt:r.createdAt,
    total:d.dealPrice*r.quantity,saved:(d.originalPrice-d.dealPrice)*r.quantity
  })));
  return rows.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
}

router.get('/summary',async(req,res)=>{
  const uid=req.user._id;
  const [openGroups,activeDeals,mine,reservations]=await Promise.all([
    Group.countDocuments({status:'open',deadline:{$gt:new Date()}}),
    Deal.countDocuments({status:'active',pickupBy:{$gt:new Date()}}),
    Group.find({'participants.user':uid,status:{$in:['open','placed','confirmed','ready']}}),
    myReservations(uid)
  ]);
  const live=reservations.filter(r=>['reserved','collected'].includes(r.status));
  res.json({
    openGroups,activeDeals,myActiveGroups:mine.length,
    mealsReserved:live.reduce((s,r)=>s+r.quantity,0),
    savings:live.reduce((s,r)=>s+r.saved,0),
    toCollect:reservations.filter(r=>r.status==='reserved').length
  });
});

/* ---------- CampusCircle (group orders) ---------- */
router.get('/groups/mine',async(req,res)=>{
  const groups=await Group.find({'participants.user':req.user._id}).sort({updatedAt:-1}).limit(50);
  res.json(groups.map(groupView));
});

router.post('/groups',async(req,res)=>{
  try{
    const {title,target,deadline,discount,partnerId}=req.body;
    let {restaurant}=req.body,partner=null;
    if(partnerId){
      partner=await User.findOne({_id:partnerId,role:'partner',verification:'approved',status:'active'});
      if(!partner) return res.status(400).json({message:'That restaurant is not available'});
      restaurant=partner.restaurantName;
    }
    if(!title||!restaurant||!deadline||new Date(deadline)<=new Date()) return res.status(400).json({message:'Add a title, restaurant and future deadline'});
    const group=await Group.create({title,restaurant,partner:partner?._id,target:Number(target)||1000,deadline,discount:Number(discount)||10,creator:req.user._id,creatorName:req.user.name,participants:[{user:req.user._id,name:req.user.name}]});
    notify(req,'group:updated',{id:group._id});
    res.status(201).json(group);
  }catch(e){res.status(400).json({message:'Could not create group order'});}
});

async function openGroup(req,res){
  const group=await Group.findById(req.params.id);
  if(!group){res.status(404).json({message:'Group not found'});return null;}
  if(group.status!=='open'||group.deadline<=new Date()){res.status(400).json({message:'This group is closed'});return null;}
  return group;
}

router.post('/groups/:id/join',async(req,res)=>{
  const group=await openGroup(req,res);if(!group)return;
  if(!isMine(group,req.user._id))group.participants.push({user:req.user._id,name:req.user.name});
  await group.save();notify(req,'group:updated',{id:group._id});res.json(group);
});

router.post('/groups/:id/leave',async(req,res)=>{
  const group=await openGroup(req,res);if(!group)return;
  if(String(group.creator)===String(req.user._id)) return res.status(400).json({message:'The creator cannot leave. Cancel the group instead.'});
  group.participants=group.participants.filter(p=>String(p.user)!==String(req.user._id));
  group.items=group.items.filter(i=>String(i.user)!==String(req.user._id));
  await group.save();notify(req,'group:updated',{id:group._id});res.json(group);
});

router.post('/groups/:id/items',async(req,res)=>{
  const {name,price,quantity}=req.body;
  if(!name||Number(price)<=0||Number(quantity)<1)return res.status(400).json({message:'Enter a valid item, price and quantity'});
  const group=await openGroup(req,res);if(!group)return;
  if(!isMine(group,req.user._id))group.participants.push({user:req.user._id,name:req.user.name});
  group.items.push({user:req.user._id,userName:req.user.name,name,price:Number(price),quantity:Number(quantity)});
  await group.save();notify(req,'group:updated',{id:group._id});res.json(group);
});

router.delete('/groups/:id/items/:itemId',async(req,res)=>{
  const group=await openGroup(req,res);if(!group)return;
  const item=group.items.id(req.params.itemId);
  if(!item)return res.status(404).json({message:'Item not found'});
  if(String(item.user)!==String(req.user._id))return res.status(403).json({message:'You can only remove your own items'});
  item.deleteOne();await group.save();notify(req,'group:updated',{id:group._id});res.json(group);
});

// creator sends the finished order to the restaurant
router.post('/groups/:id/place',async(req,res)=>{
  const group=await openGroup(req,res);if(!group)return;
  if(String(group.creator)!==String(req.user._id))return res.status(403).json({message:'Only the group creator can place the order'});
  if(!group.items.length)return res.status(400).json({message:'Add at least one item before placing the order'});
  group.status='placed';await group.save();notify(req,'group:updated',{id:group._id});res.json(group);
});

router.post('/groups/:id/cancel',async(req,res)=>{
  const group=await Group.findById(req.params.id);
  if(!group)return res.status(404).json({message:'Group not found'});
  if(String(group.creator)!==String(req.user._id))return res.status(403).json({message:'Only the group creator can cancel'});
  if(!['open','placed'].includes(group.status))return res.status(400).json({message:'This order can no longer be cancelled'});
  group.status='cancelled';await group.save();notify(req,'group:updated',{id:group._id});res.json(group);
});

/* ---------- LastBite deals ---------- */
router.post('/deals/:id/reserve',async(req,res)=>{
  const qty=Math.max(1,Math.min(10,Number(req.body.quantity)||1));
  const {data:r,error}=await supabase.rpc('reserve_deal',{p_deal_id:req.params.id,p_user_id:req.user._id,p_user_name:req.user.name,p_quantity:qty,p_code:code()});
  if(error){
    const message=error.message||'Could not reserve deal';
    const status=message.toLowerCase().includes('not enough')?409:message.toLowerCase().includes('not available')?404:500;
    return res.status(status).json({message:status===409?'Not enough portions left':status===404?'Deal is no longer available':'Could not complete reservation'});
  }
  notify(req,'deal:updated',{id:req.params.id});
  res.json({message:'Reservation confirmed. Payment is simulated for this prototype.',code:r.code,reservationId:r.reservation_id});
});

router.get('/reservations',async(req,res)=>res.json(await myReservations(req.user._id)));

router.post('/reservations/:dealId/:rid/cancel',async(req,res)=>{
  const deal=await Deal.findById(req.params.dealId);
  const r=deal?.reservations.id(req.params.rid);
  if(!r||String(r.user)!==String(req.user._id))return res.status(404).json({message:'Reservation not found'});
  if(r.status!=='reserved')return res.status(400).json({message:'Only upcoming reservations can be cancelled'});
  r.status='cancelled';deal.reserved=Math.max(0,(deal.reserved||0)-r.quantity);
  if(deal.status==='soldout'&&deal.pickupBy>new Date())deal.status='active';
  await deal.save();notify(req,'deal:updated',{id:deal._id});res.json({message:'Reservation cancelled'});
});

export default router;
