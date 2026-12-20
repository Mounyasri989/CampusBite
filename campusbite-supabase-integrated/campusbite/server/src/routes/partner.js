import {Router} from 'express';
import Deal from '../models/Deal.js';
import Group from '../models/GroupOrder.js';
import User from '../models/User.js';
import {protect,allow,approvedPartner,notify} from '../middleware/auth.js';
import {groupView} from './public.js';

// Everything here is RESTAURANT-PARTNER-ONLY. Partners only ever see their own deals and orders.
const router=Router();
router.use(protect,allow('partner'));

const mine=req=>({partner:req.user._id});
const dealRow=d=>({...d.toJSON(),available:Math.max(0,d.quantity-(d.reserved||0)),expired:d.pickupBy<=new Date()});

router.get('/summary',async(req,res)=>{
  const deals=await Deal.find({partner:req.user._id});
  const groups=await Group.find({...mine(req),status:{$ne:'open'}});
  let revenue=0,collected=0,waiting=0;
  deals.forEach(d=>d.reservations.forEach(r=>{
    if(r.status==='collected'){revenue+=r.quantity*d.dealPrice;collected+=r.quantity;}
    if(r.status==='reserved')waiting+=r.quantity;
  }));
  res.json({
    verification:req.user.verification,restaurantName:req.user.restaurantName,
    liveDeals:deals.filter(d=>d.status==='active'&&d.pickupBy>new Date()).length,
    portionsListed:deals.reduce((s,d)=>s+d.quantity,0),
    portionsWaiting:waiting,portionsCollected:collected,revenue,
    newGroupOrders:groups.filter(g=>g.status==='placed').length,
    activeGroupOrders:groups.filter(g=>['confirmed','ready'].includes(g.status)).length
  });
});

/* ---------- Deals ---------- */
router.get('/deals',async(req,res)=>{
  const deals=await Deal.find({partner:req.user._id}).sort({createdAt:-1}).limit(100);
  res.json(deals.map(dealRow));
});

router.post('/deals',approvedPartner,async(req,res)=>{
  try{
    const {title,description,category,originalPrice,dealPrice,quantity,pickupBy,image}=req.body;
    if(!title||!pickupBy||new Date(pickupBy)<=new Date()||!(Number(dealPrice)>0)||Number(dealPrice)>=Number(originalPrice)||!(Number(quantity)>=1))
      return res.status(400).json({message:'Enter valid details, a future pickup time and a discounted price below the original price'});
    // restaurant name always comes from the verified partner account, never from the request
    const deal=await Deal.create({title,description,category,originalPrice,dealPrice,quantity,pickupBy,image,restaurant:req.user.restaurantName,partner:req.user._id});
    notify(req,'deal:updated',{id:deal._id});
    res.status(201).json(deal);
  }catch(e){res.status(400).json({message:'Could not publish deal'});}
});

router.patch('/deals/:id',async(req,res)=>{
  const deal=await Deal.findOne({_id:req.params.id,partner:req.user._id});
  if(!deal)return res.status(404).json({message:'Deal not found'});
  const {status,quantity}=req.body;
  if(quantity!==undefined){
    if(Number(quantity)<(deal.reserved||0))return res.status(400).json({message:`Portions cannot go below the ${deal.reserved} already reserved`});
    deal.quantity=Number(quantity);
    if(deal.status==='soldout'&&deal.quantity>deal.reserved)deal.status='active';
  }
  if(status==='closed')deal.status='closed';
  if(status==='active'){
    if(deal.pickupBy<=new Date())return res.status(400).json({message:'Pickup time has passed'});
    deal.status=deal.reserved>=deal.quantity?'soldout':'active';
  }
  await deal.save();notify(req,'deal:updated',{id:deal._id});res.json(dealRow(deal));
});

router.delete('/deals/:id',async(req,res)=>{
  const deal=await Deal.findOne({_id:req.params.id,partner:req.user._id});
  if(!deal)return res.status(404).json({message:'Deal not found'});
  if(deal.reservations.some(r=>r.status==='reserved'||r.status==='collected'))return res.status(400).json({message:'This deal has reservations. Close it instead of deleting.'});
  await deal.deleteOne();notify(req,'deal:updated',{id:deal._id});res.json({message:'Deal deleted'});
});

/* ---------- Pickups (reservations on my deals) ---------- */
router.get('/pickups',async(req,res)=>{
  const deals=await Deal.find({partner:req.user._id,'reservations.0':{$exists:true}}).select('title dealPrice pickupBy reservations');
  const rows=[];
  deals.forEach(d=>d.reservations.forEach(r=>rows.push({id:r._id,dealId:d._id,title:d.title,pickupBy:d.pickupBy,student:r.userName,quantity:r.quantity,total:r.quantity*d.dealPrice,code:r.code,status:r.status,createdAt:r.createdAt})));
  res.json(rows.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)));
});

router.patch('/pickups/:dealId/:rid',async(req,res)=>{
  const {status}=req.body;
  if(!['collected','no_show'].includes(status))return res.status(400).json({message:'Status must be collected or no_show'});
  const deal=await Deal.findOne({_id:req.params.dealId,partner:req.user._id});
  const r=deal?.reservations.id(req.params.rid);
  if(!r)return res.status(404).json({message:'Reservation not found'});
  if(r.status!=='reserved')return res.status(400).json({message:'This reservation is already closed'});
  r.status=status;await deal.save();notify(req,'deal:updated',{id:deal._id});res.json({message:'Updated'});
});

/* ---------- Group orders sent to my restaurant ---------- */
router.get('/orders',async(req,res)=>{
  const groups=await Group.find({...mine(req),status:{$nin:['open','cancelled']}}).sort({updatedAt:-1}).limit(100);
  res.json(groups.map(groupView));
});

const NEXT={placed:['confirmed','rejected'],confirmed:['ready'],ready:['completed']};
router.patch('/orders/:id',approvedPartner,async(req,res)=>{
  const group=await Group.findOne({_id:req.params.id,...mine(req)});
  if(!group)return res.status(404).json({message:'Order not found'});
  const {status}=req.body;
  if(!(NEXT[group.status]||[]).includes(status))return res.status(400).json({message:`An order that is "${group.status}" cannot move to "${status}"`});
  group.status=status;await group.save();notify(req,'group:updated',{id:group._id});res.json(groupView(group));
});

/* ---------- Profile ---------- */
router.put('/profile',async(req,res)=>{
  const {name,phone,restaurantName}=req.body;
  const user=await User.findById(req.user._id);
  if(name?.trim())user.name=name.trim();
  if(phone!==undefined)user.phone=String(phone).trim();
  // renaming the restaurant needs a fresh admin review
  if(restaurantName?.trim()&&restaurantName.trim()!==user.restaurantName){user.restaurantName=restaurantName.trim();user.verification='pending';}
  await user.save();
  res.json({user:{id:user._id,name:user.name,email:user.email,role:user.role,college:user.college,status:user.status,verification:user.verification,restaurantName:user.restaurantName,phone:user.phone}});
});

export default router;
