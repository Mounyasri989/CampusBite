import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import morgan from 'morgan';
import {Server} from 'socket.io';
import {connectDB, supabase} from './config/db.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import studentRoutes from './routes/student.js';
import partnerRoutes from './routes/partner.js';
import adminRoutes from './routes/admin.js';

const app=express(),server=http.createServer(app);
const origin=process.env.CLIENT_URL||'http://localhost:5173';
const io=new Server(server,{cors:{origin,methods:['GET','POST']}});
app.set('io',io);
app.use(cors({origin}));app.use(express.json({limit:'1mb'}));app.use(morgan('dev'));

app.get('/api/health',async(req,res)=>{try{const {error}=await supabase.from('users').select('id').limit(1);if(error)throw error;res.json({status:'ok',service:'CampusBite API',database:'connected',provider:'Supabase PostgreSQL'});}catch(e){res.status(503).json({status:'degraded',service:'CampusBite API',database:'disconnected'});}});
app.use('/api/auth',authRoutes);
app.use('/api/public',publicRoutes);    // anyone: browse deals, groups, restaurants, impact stats
app.use('/api/student',studentRoutes);  // students only
app.use('/api/partner',partnerRoutes);  // restaurant partners only
app.use('/api/admin',adminRoutes);      // admins only
app.use((err,req,res,next)=>{console.error(err);res.status(500).json({message:'Unexpected server error'});});

const PORT=process.env.PORT||5000;
connectDB().then(()=>server.listen(PORT,()=>console.log(`CampusBite API running on ${PORT}`))).catch(e=>{console.error('Database connection failed:',e.message);process.exit(1)});
