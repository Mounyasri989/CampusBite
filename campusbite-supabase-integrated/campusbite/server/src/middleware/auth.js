import { supabase } from '../config/db.js';
import User from '../models/User.js';

export async function protect(req,res,next){
  try {
    const token=req.headers.authorization?.split(' ')[1];
    if(!token) return res.status(401).json({message:'Authentication required'});
    const { data, error } = await supabase.auth.getUser(token);
    if(error || !data?.user) return res.status(401).json({message:'Invalid or expired session'});
    req.user=await User.findById(data.user.id);
    if(!req.user) return res.status(401).json({message:'Account profile not found'});
    if(req.user.status==='suspended') return res.status(403).json({message:'This account has been suspended. Contact the campus admin.'});
    next();
  } catch { return res.status(401).json({message:'Invalid or expired session'}); }
}
export const allow=(...roles)=>(req,res,next)=>roles.includes(req.user?.role)?next():res.status(403).json({message:'You do not have permission for this action'});
export const approvedPartner=(req,res,next)=>req.user.verification==='approved'?next():res.status(403).json({message:req.user.verification==='rejected'?'Your partner application was rejected. Contact the campus admin.':'Your restaurant is awaiting admin approval.'});
export const notify=(req,event,payload={})=>req.app.get('io')?.emit(event,payload);
