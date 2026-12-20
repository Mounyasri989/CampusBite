import {Router} from 'express';
import Deal from '../models/Deal.js';
import Group from '../models/GroupOrder.js';
import User from '../models/User.js';

const router=Router();
const groupView=g=>{const total=g.items.reduce((s,i)=>s+i.price*i.quantity,0);return {...g.toJSON(),total,progress:Math.min(100,Math.round(total/(g.target||1)*100))};};
export const dealView=d=>({...d.toJSON(),available:Math.max(0,d.quantity-(d.reserved||0)),discountPercent:Math.round((1-d.dealPrice/d.originalPrice)*100)});
export {groupView};

router.get('/deals',async(req,res)=>{
  const deals=await Deal.find({status:'active',pickupBy:{$gt:new Date()}}).select('-reservations').sort({pickupBy:1}).limit(100);
  res.json(deals.map(dealView).filter(d=>d.available>0));
});
router.get('/groups',async(req,res)=>{
  const groups=await Group.find({status:'open',deadline:{$gt:new Date()}}).sort({createdAt:-1}).limit(50);
  res.json(groups.map(groupView));
});
// approved restaurants students can start a group order with
router.get('/partners',async(req,res)=>{
  const partners=await User.find({role:'partner',verification:'approved',status:'active'}).select('restaurantName');
  res.json(partners.map(p=>({id:p._id,restaurantName:p.restaurantName})));
});
// real numbers for the public impact page
router.get('/stats',async(req,res)=>{
  const deals=await Deal.find({}).select('originalPrice dealPrice reservations');
  let meals=0,saved=0;
  deals.forEach(d=>d.reservations.forEach(r=>{if(r.status==='collected'){meals+=r.quantity;saved+=r.quantity*(d.originalPrice-d.dealPrice);}}));
  const groups=await Group.countDocuments({status:{$in:['placed','confirmed','ready','completed']}});
  res.json({mealsRescued:meals,studentSavings:saved,groupOrders:groups});
});
export default router;
