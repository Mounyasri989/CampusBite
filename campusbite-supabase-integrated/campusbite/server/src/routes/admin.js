import {Router} from 'express';
import User from '../models/User.js';
import Deal from '../models/Deal.js';
import Group from '../models/GroupOrder.js';
import {protect,allow,notify} from '../middleware/auth.js';
import {groupView} from './public.js';

// Everything here is ADMIN-ONLY: platform oversight and moderation
const router=Router();
router.use(protect,allow('admin'));

const userRow=u=>({id:u._id,name:u.name,email:u.email,role:u.role,status:u.status,verification:u.verification,restaurantName:u.restaurantName,phone:u.phone,college:u.college,createdAt:u.createdAt});

router.get('/summary',async(req,res)=>{
  const [students,partners,pending,suspended,deals,groups,recent]=await Promise.all([
    User.countDocuments({role:'student'}),User.countDocuments({role:'partner',verification:'approved'}),
    User.countDocuments({role:'partner',verification:'pending'}),User.countDocuments({status:'suspended'}),
    Deal.find({}).select('status originalPrice dealPrice pickupBy reservations'),Group.find({}).select('status items'),
    User.find({role:{$ne:'admin'}}).sort({createdAt:-1}).limit(5)
  ]);
  let mealsRescued=0,studentSavings=0,reservations=0;
  deals.forEach(d=>d.reservations.forEach(r=>{reservations++;if(r.status==='collected'){mealsRescued+=r.quantity;studentSavings+=r.quantity*(d.originalPrice-d.dealPrice);}}));
  const value=g=>g.items.reduce((s,i)=>s+i.price*i.quantity,0);
  const by=s=>groups.filter(g=>g.status===s).length;
  res.json({
    students,partners,pendingPartners:pending,suspendedUsers:suspended,
    liveDeals:deals.filter(d=>d.status==='active'&&d.pickupBy>new Date()).length,totalDeals:deals.length,reservations,mealsRescued,studentSavings,
    openGroups:by('open'),placedGroups:by('placed')+by('confirmed')+by('ready'),completedGroups:by('completed'),
    groupOrderValue:groups.filter(g=>['placed','confirmed','ready','completed'].includes(g.status)).reduce((s,g)=>s+value(g),0),
    recentSignups:recent.map(userRow)
  });
});

/* ---------- Users & partner verification ---------- */
router.get('/users',async(req,res)=>{
  const {role,q}=req.query,filter={};
  if(['student','partner','admin'].includes(role))filter.role=role;
  if(q)filter.$or=['name','email','restaurantName'].map(f=>({[f]:new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i')}));
  res.json((await User.find(filter).sort({createdAt:-1}).limit(200)).map(userRow));
});

router.patch('/users/:id/status',async(req,res)=>{
  const {status}=req.body;
  if(!['active','suspended'].includes(status))return res.status(400).json({message:'Invalid status'});
  const user=await User.findById(req.params.id);
  if(!user)return res.status(404).json({message:'User not found'});
  if(user.role==='admin')return res.status(403).json({message:'Admin accounts cannot be suspended here'});
  user.status=status;await user.save();res.json(userRow(user));
});

router.patch('/partners/:id/verification',async(req,res)=>{
  const {verification}=req.body;
  if(!['approved','rejected','pending'].includes(verification))return res.status(400).json({message:'Invalid verification status'});
  const user=await User.findOne({_id:req.params.id,role:'partner'});
  if(!user)return res.status(404).json({message:'Partner not found'});
  user.verification=verification;await user.save();
  // an un-approved restaurant must not keep selling
  if(verification!=='approved')await Deal.updateMany({partner:user._id,status:'active'},{status:'closed'});
  notify(req,'deal:updated');res.json(userRow(user));
});

/* ---------- Moderation ---------- */
router.get('/deals',async(req,res)=>{
  const deals=await Deal.find({}).select('-reservations.userName').sort({createdAt:-1}).limit(200);
  res.json(deals.map(d=>({...d.toJSON(),reservations:undefined,reservationCount:d.reservations.length,available:Math.max(0,d.quantity-(d.reserved||0))})));
});
router.patch('/deals/:id',async(req,res)=>{
  const deal=await Deal.findById(req.params.id);
  if(!deal)return res.status(404).json({message:'Deal not found'});
  if(req.body.status==='closed')deal.status='closed';
  else if(req.body.status==='active'&&deal.pickupBy>new Date())deal.status=deal.reserved>=deal.quantity?'soldout':'active';
  else return res.status(400).json({message:'Invalid status'});
  await deal.save();notify(req,'deal:updated',{id:deal._id});res.json({message:'Updated'});
});
router.delete('/deals/:id',async(req,res)=>{
  const deal=await Deal.findByIdAndDelete(req.params.id);
  if(!deal)return res.status(404).json({message:'Deal not found'});
  notify(req,'deal:updated');res.json({message:'Deal removed'});
});

router.get('/groups',async(req,res)=>{
  const groups=await Group.find({}).sort({createdAt:-1}).limit(200);
  res.json(groups.map(groupView));
});
router.patch('/groups/:id',async(req,res)=>{
  const group=await Group.findById(req.params.id);
  if(!group)return res.status(404).json({message:'Group not found'});
  if(req.body.status!=='cancelled')return res.status(400).json({message:'Admins can only cancel a group order'});
  group.status='cancelled';await group.save();notify(req,'group:updated',{id:group._id});res.json({message:'Group cancelled'});
});
router.delete('/groups/:id',async(req,res)=>{
  const group=await Group.findByIdAndDelete(req.params.id);
  if(!group)return res.status(404).json({message:'Group not found'});
  notify(req,'group:updated');res.json({message:'Group removed'});
});

export default router;
