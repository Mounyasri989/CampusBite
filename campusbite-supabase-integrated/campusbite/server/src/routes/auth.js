import {Router} from 'express';
import {supabase, supabaseAuth} from '../config/db.js';
import User from '../models/User.js';
import {protect} from '../middleware/auth.js';

const router=Router();
const safe=u=>({id:u.id||u._id,name:u.name,email:u.email,role:u.role,college:u.college,status:u.status,verification:u.verification,restaurantName:u.restaurantName,phone:u.phone});

router.post('/register',async(req,res)=>{
  try {
    const {name,password,college,role='student',restaurantName,phone}=req.body;
    const email=req.body.email?.toLowerCase().trim();
    if(!name||!email||!password||password.length<8) return res.status(400).json({message:'Name, email and password (8+ characters) are required'});
    if(!['student','partner'].includes(role)) return res.status(400).json({message:'Public registration is for students and restaurant partners only'});
    if(role==='partner'&&(!restaurantName?.trim()||!phone?.trim())) return res.status(400).json({message:'Restaurant name and contact phone are required for partners'});
    const {data:authData,error:authError}=await supabaseAuth.auth.signUp({email,password,options:{data:{name}}});
    if(authError) return res.status(400).json({message:authError.message});
    if(!authData.user) return res.status(400).json({message:'Could not create authentication account'});
    const profile={id:authData.user.id,name,email,role,college:college||'RGUKT RK Valley',status:'active',verification:role==='partner'?'pending':'approved',restaurantName:role==='partner'?restaurantName.trim():'',phone:role==='partner'?phone.trim():'',avatar:'',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
    const {error:profileError}=await supabase.from('users').insert(profile);
    if(profileError){await supabase.auth.admin.deleteUser(authData.user.id);return res.status(500).json({message:'Account created but profile could not be saved: '+profileError.message});}
    if(!authData.session) return res.status(201).json({message:'Account created. Verify your email, then sign in.'});
    res.status(201).json({token:authData.session.access_token,user:safe(profile)});
  } catch(e){res.status(500).json({message:'Could not create account'});}
});

router.post('/login',async(req,res)=>{
  try {
    const {password,portal}=req.body;
    const {data,error}=await supabaseAuth.auth.signInWithPassword({email:req.body.email?.toLowerCase().trim(),password:password||''});
    if(error||!data.user) return res.status(401).json({message:'Email or password is incorrect'});
    const user=await User.findById(data.user.id);
    if(!user) return res.status(401).json({message:'Account profile not found'});
    if(user.status==='suspended') return res.status(403).json({message:'This account has been suspended. Contact the campus admin.'});
    if(portal&&portal!==user.role) return res.status(403).json({message:`This is a ${user.role} account. Please use the ${user.role} sign-in page.`});
    res.json({token:data.session.access_token,user:safe(user)});
  } catch {res.status(500).json({message:'Could not sign in'});}
});
router.get('/me',protect,(req,res)=>res.json({user:safe(req.user)}));
router.post('/logout',protect,async(req,res)=>{res.json({message:'Signed out. Clear the local session token.'});});
export default router;
