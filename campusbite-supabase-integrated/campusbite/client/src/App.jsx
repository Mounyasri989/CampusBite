import React from 'react';
import {Routes,Route,Navigate} from 'react-router-dom';
import {LayoutDashboard,Users,Flame,ShoppingBag,Ticket,Store,PackageCheck,ClipboardList,UserRound,ShieldCheck,UtensilsCrossed,UsersRound} from 'lucide-react';
import {RequireRole} from './auth';
import PublicLayout from './layouts/PublicLayout';
import PortalLayout from './layouts/PortalLayout';
import Home from './pages/public/Home';
import Auth from './pages/public/Auth';
import Impact from './pages/public/Impact';
import SDash from './pages/student/Dashboard';import SGroups from './pages/student/Groups';import SMyGroups from './pages/student/MyGroups';import SDeals from './pages/student/Deals';import SRes from './pages/student/Reservations';
import PDash from './pages/partner/Dashboard';import PDeals from './pages/partner/Deals';import PPickups from './pages/partner/Pickups';import POrders from './pages/partner/Orders';import PProfile from './pages/partner/Profile';
import ADash from './pages/admin/Dashboard';import AUsers from './pages/admin/Users';import ARest from './pages/admin/Restaurants';import ADeals from './pages/admin/Deals';import AGroups from './pages/admin/Groups';

// [path, label, icon, exact?] — each role gets its OWN menu
const STUDENT=[['/student','Dashboard',LayoutDashboard,true],['/student/groups','CampusCircle',Users],['/student/my-groups','My group orders',ShoppingBag],['/student/deals','LastBite deals',Flame],['/student/reservations','My reservations',Ticket]];
const PARTNER=[['/partner','Dashboard',LayoutDashboard,true],['/partner/deals','My deals',Flame],['/partner/pickups','Pickups',PackageCheck],['/partner/orders','Group orders',ClipboardList],['/partner/profile','Restaurant profile',UserRound]];
const ADMIN=[['/admin','Overview',LayoutDashboard,true],['/admin/restaurants','Restaurants',Store],['/admin/users','Users',UsersRound],['/admin/deals','Deals',UtensilsCrossed],['/admin/groups','Group orders',ShieldCheck]];

export default function App(){
  return <Routes>
    <Route element={<PublicLayout/>}>
      <Route path="/" element={<Home/>}/>
      <Route path="/impact" element={<Impact/>}/>
      <Route path="/login" element={<Auth portal="student" mode="login"/>}/>
      <Route path="/register" element={<Auth portal="student" mode="register"/>}/>
      <Route path="/login/partner" element={<Auth portal="partner" mode="login"/>}/>
      <Route path="/register/partner" element={<Auth portal="partner" mode="register"/>}/>
      <Route path="/login/admin" element={<Auth portal="admin" mode="login"/>}/>
    </Route>

    <Route path="/student" element={<RequireRole role="student"><PortalLayout role="student" links={STUDENT}/></RequireRole>}>
      <Route index element={<SDash/>}/><Route path="groups" element={<SGroups/>}/><Route path="my-groups" element={<SMyGroups/>}/><Route path="deals" element={<SDeals/>}/><Route path="reservations" element={<SRes/>}/>
    </Route>
    <Route path="/partner" element={<RequireRole role="partner"><PortalLayout role="partner" links={PARTNER}/></RequireRole>}>
      <Route index element={<PDash/>}/><Route path="deals" element={<PDeals/>}/><Route path="pickups" element={<PPickups/>}/><Route path="orders" element={<POrders/>}/><Route path="profile" element={<PProfile/>}/>
    </Route>
    <Route path="/admin" element={<RequireRole role="admin"><PortalLayout role="admin" links={ADMIN}/></RequireRole>}>
      <Route index element={<ADash/>}/><Route path="restaurants" element={<ARest/>}/><Route path="users" element={<AUsers/>}/><Route path="deals" element={<ADeals/>}/><Route path="groups" element={<AGroups/>}/>
    </Route>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>;
}
