import 'dotenv/config';
import {randomUUID} from 'node:crypto';
import {supabase, connectDB} from './config/db.js';
import User from './models/User.js';
import Group from './models/GroupOrder.js';
import Deal from './models/Deal.js';

await connectDB();
const password='Campus123!';
async function ensureUser(email,name,role,extra={}) {
  let authUser;
  const created=await supabase.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{name}});
  if(created.error) {
    const listed=await supabase.auth.admin.listUsers({page:1,perPage:1000});
    authUser=listed.data?.users?.find(u=>u.email?.toLowerCase()===email.toLowerCase());
    if(!authUser) throw created.error;
    await supabase.auth.admin.updateUserById(authUser.id,{password,email_confirm:true,user_metadata:{name}});
  } else authUser=created.data.user;
  const profile={id:authUser.id,name,email,role,college:'RGUKT RK Valley',status:'active',verification:role==='partner'?(extra.verification||'pending'):'approved',restaurantName:'',phone:'',avatar:'',...extra,updatedAt:new Date().toISOString()};
  const {data,error}=await supabase.from('users').upsert(profile).select().single();
  if(error) throw error;
  return data;
}

if(process.argv.includes('--fresh')) {
  const {error:e1}=await supabase.from('deals').delete().neq('id','00000000-0000-0000-0000-000000000000');
  const {error:e2}=await supabase.from('group_orders').delete().neq('id','00000000-0000-0000-0000-000000000000');
  if(e1||e2) throw (e1||e2);
  console.log('Existing deals and group orders cleared; user accounts retained.');
}
const student=await ensureUser('student@campusbite.demo','Aarav Student','student');
await ensureUser('student2@campusbite.demo','Meera Student','student');
const partner=await ensureUser('partner@campusbite.demo','FreshBowl Owner','partner',{restaurantName:'FreshBowl Kitchen',phone:'9000000001',verification:'approved'});
await ensureUser('pending@campusbite.demo','Oven Story Owner','partner',{restaurantName:'Oven Story Pizza',phone:'9000000002',verification:'pending'});
await ensureUser('admin@campusbite.demo','CampusBite Admin','admin');

if(await Group.countDocuments()===0) await Group.create([
  {title:'Hostel Lunch Squad 🍛',restaurant:'FreshBowl Kitchen',partner:partner.id,creator:student.id,creatorName:student.name,target:1200,discount:15,deadline:new Date(Date.now()+7200000).toISOString(),participants:[{user:student.id,name:student.name}],items:[{_id:randomUUID(),user:student.id,userName:student.name,name:'Paneer Biryani Bowl',price:180,quantity:2}]},
  {title:'Evening Snacks Squad',restaurant:'Chai Point',creator:student.id,creatorName:student.name,target:600,discount:10,deadline:new Date(Date.now()+3600000).toISOString(),participants:[{user:student.id,name:student.name}],items:[{_id:randomUUID(),user:student.id,userName:student.name,name:'Masala Chai',price:40,quantity:3}]},
  {title:'Exam Night Feast',restaurant:'FreshBowl Kitchen',partner:partner.id,status:'placed',creator:student.id,creatorName:student.name,target:800,discount:10,deadline:new Date(Date.now()+1800000).toISOString(),participants:[{user:student.id,name:student.name}],items:[{_id:randomUUID(),user:student.id,userName:student.name,name:'Veg Thali',price:150,quantity:4}]}
]);
if(await Deal.countDocuments()===0) await Deal.create([
  {title:'Paneer Biryani Bowl',description:'Freshly prepared meal box. Collect within the pickup window.',restaurant:'FreshBowl Kitchen',category:'Meals',originalPrice:180,dealPrice:99,quantity:12,reserved:0,pickupBy:new Date(Date.now()+7200000).toISOString(),partner:partner.id,image:'https://images.unsplash.com/photo-1563379091339-03246963d96c?w=900'},
  {title:'Veggie Loaded Sandwich',description:'End-of-day fresh batch, packed for takeaway.',restaurant:'FreshBowl Kitchen',category:'Snacks',originalPrice:120,dealPrice:59,quantity:8,reserved:0,pickupBy:new Date(Date.now()+3600000).toISOString(),partner:partner.id,image:'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=900'},
  {title:'Classic Brownie Box',description:'Three rich brownies, limited batch.',restaurant:'FreshBowl Kitchen',category:'Desserts',originalPrice:150,dealPrice:75,quantity:10,reserved:0,pickupBy:new Date(Date.now()+10800000).toISOString(),partner:partner.id,image:'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=900'}
]);
console.log('Supabase seed complete. Demo password for all accounts: Campus123!');
