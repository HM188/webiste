import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import {rateLimit} from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {randomUUID} from 'node:crypto';
import {resolve} from 'node:path';

const categories=['Frontend','Deployment','Backend','Database'], levels=['Beginner','Intermediate','Advanced'];
const trim=(v)=>typeof v==='string'?v.trim():'';
const emailValid=v=>v.length<=254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const courseFields='id,title,category,description,level,lessons,topics,created_at';
const bad=(message)=>Object.assign(new Error(message),{status:400});
const notFound=()=>Object.assign(new Error('Resource not found'),{status:404});
function validateCourse(body) {
 const title=trim(body.title),description=trim(body.description),category=trim(body.category),level=trim(body.level),lessons=body.lessons;
 const topics=Array.isArray(body.topics)?body.topics.map(trim):[];
 if(title.length<3||title.length>100||description.length<10||description.length>2000||!categories.includes(category)||!levels.includes(level)||!Number.isInteger(lessons)||lessons<1||lessons>200||topics.length>30||topics.some(t=>!t||t.length>100)) throw bad('Provide valid title, description, category, level, lessons (1–200), and topics.');
 return [title,category,description,level,lessons,topics];
}
const validId=id=>{if(!/^[1-9]\d{0,17}$/.test(id))throw bad('Invalid resource ID');return id;};
export async function bootstrapAdmin(db, name, email, password) {
 if(!email&&!password) return;
 email=trim(email).toLowerCase();
 if(!emailValid(email)||typeof password!=='string'||password.length<12||Buffer.byteLength(password)>72) throw Error('ADMIN_EMAIL and ADMIN_PASSWORD (12–72 bytes) must be valid.');
 const hash=await bcrypt.hash(password,12);
 // Never silently elevate an existing registered user. Configure admin before opening public registration.
 await db.query("INSERT INTO users(name,email,password_hash,role) VALUES ($1,$2,$3,'admin') ON CONFLICT(email) DO NOTHING",[name||'Administrator',email,hash]);
 const result=await db.query('SELECT role FROM users WHERE email=$1',[email]);
 if(result.rows[0]?.role!=='admin') throw Error('Configured admin email already belongs to a user.');
}
export function createApp({db,jwtSecret,allowedOrigins=[],staticDir,production=false}) {
 if(!jwtSecret||jwtSecret.length<32) throw Error('JWT_SECRET must contain at least 32 characters.');
 const app=express();
 if(production) app.set('trust proxy',1);
 app.disable('x-powered-by');
 app.use(helmet({crossOriginResourcePolicy:{policy:'same-site'}}));
 app.use(express.json({limit:'32kb'}));
 app.use((req,res,next)=>{req.body=req.body||{};next();});
 app.use((req,res,next)=>{
  const origin=req.get('origin');
  const same=origin && [`https://${req.get('host')}`,`http://${req.get('host')}`].includes(origin);
  if(origin&&!same&&!allowedOrigins.includes(origin)) return res.status(403).json({error:'Origin is not allowed'});
  cors({origin:origin||false,methods:['GET','POST','PUT','DELETE','OPTIONS'],allowedHeaders:['Content-Type','Authorization']})(req,res,next);
 });
 const authLimiter=rateLimit({windowMs:15*60*1000,limit:30,standardHeaders:'draft-8',legacyHeaders:false,message:{error:'Too many authentication attempts. Try again later.'}});
 const contactLimiter=rateLimit({windowMs:60*60*1000,limit:20,standardHeaders:'draft-8',legacyHeaders:false,message:{error:'Too many messages. Try again later.'}});
 app.use('/api/auth',authLimiter);
 app.get('/api/health',async(req,res)=>{await db.query('SELECT 1');res.json({status:'ok',database:'postgresql'});});
 async function authenticate(req,res,next) {
  const match=/^Bearer (\S+)$/.exec(req.get('authorization')||'');
  if(!match) return res.status(401).json({error:'Authentication required'});
  let claims;
  try{claims=jwt.verify(match[1],jwtSecret,{algorithms:['HS256'],issuer:'skillsprint',audience:'skillsprint-web'});}catch{return res.status(401).json({error:'Invalid or expired token'});}
  const result=await db.query('SELECT u.id,u.name,u.email,u.role,s.id AS session_id FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id=$1 AND u.id=$2 AND s.expires_at>now()',[claims.jti,claims.sub]);
  if(!result.rows.length)return res.status(401).json({error:'Session expired or revoked'});
  req.user=result.rows[0];next();
 }
 function adminOnly(req,res,next){if(req.user.role!=='admin')return res.status(403).json({error:'Admin access required'});next();}
 function publicUser(u){return {id:u.id,name:u.name,email:u.email,role:u.role};}
 app.post('/api/auth/register',async(req,res)=>{
  const name=trim(req.body.name),email=trim(req.body.email).toLowerCase(),password=req.body.password;
  if(name.length<2||name.length>80||!emailValid(email)||typeof password!=='string'||password.length<12||Buffer.byteLength(password)>72)throw bad('Name (2–80), valid email and password (12–72 bytes) required.');
  const hash=await bcrypt.hash(password,12);
  const result=await db.query("INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,'user') RETURNING id,name,email,role",[name,email,hash]);
  res.status(201).json({user:result.rows[0]});
 });
 app.post('/api/auth/login',async(req,res)=>{
  const email=trim(req.body.email).toLowerCase(), password=req.body.password;
  if(!emailValid(email)||typeof password!=='string'||Buffer.byteLength(password)>72)throw bad('Valid email and password required.');
  const result=await db.query('SELECT id,name,email,password_hash,role FROM users WHERE email=$1',[email]);
  const u=result.rows[0];
  if(!u||!await bcrypt.compare(password,u.password_hash))return res.status(401).json({error:'Invalid email or password'});
  await db.query('DELETE FROM sessions WHERE expires_at<=now()');
  const jti=randomUUID();
  await db.query("INSERT INTO sessions(id,user_id,expires_at) VALUES($1,$2,now()+interval '1 hour')",[jti,u.id]);
  const token=jwt.sign({},jwtSecret,{algorithm:'HS256',issuer:'skillsprint',audience:'skillsprint-web',subject:String(u.id),jwtid:jti,expiresIn:'1h'});
  res.json({token,user:publicUser(u)});
 });
 app.get('/api/auth/me',authenticate,(req,res)=>res.json({user:publicUser(req.user)}));
 app.post('/api/auth/logout',authenticate,async(req,res)=>{await db.query('DELETE FROM sessions WHERE id=$1',[req.user.session_id]);res.status(204).end();});
 app.get('/api/courses',async(req,res)=>{
  const params=[],where=[];
  const q=trim(req.query.q),category=trim(req.query.category),level=trim(req.query.level),sort=trim(req.query.sort)||'title';
  if(q.length>100||category&&!categories.includes(category)||level&&!levels.includes(level))throw bad('Invalid filters');
  if(q){params.push('%'+q+'%');where.push(`(title ILIKE $${params.length} OR description ILIKE $${params.length})`);}
  if(category){params.push(category);where.push(`category=$${params.length}`);}
  if(level){params.push(level);where.push(`level=$${params.length}`);}
  const orders={title:'title ASC',newest:'created_at DESC,id DESC',lessons:'lessons DESC,title ASC'};const order=Object.hasOwn(orders,sort)?orders[sort]:null;
  if(!order)throw bad('Invalid sort');
  const result=await db.query(`SELECT ${courseFields} FROM courses ${where.length?'WHERE '+where.join(' AND '):''} ORDER BY ${order} LIMIT 200`,params);
  res.json({courses:result.rows});
 });
 app.get('/api/courses/stats',async(req,res)=>{
  const totals=await db.query('SELECT COUNT(*)::int AS total,COALESCE(SUM(lessons),0)::int AS total_lessons,COALESCE(ROUND(AVG(lessons),2),0)::float AS average_lessons FROM courses');
  const groups=await db.query('SELECT category,COUNT(*)::int AS count FROM courses GROUP BY category ORDER BY category');
  res.json({ ...totals.rows[0],by_category:groups.rows});
 });
 app.get('/api/courses/:id',async(req,res)=>{const result=await db.query(`SELECT ${courseFields} FROM courses WHERE id=$1`,[validId(req.params.id)]);if(!result.rows.length)throw notFound();res.json({course:result.rows[0]});});
 app.post('/api/courses',authenticate,adminOnly,async(req,res)=>{
  const result=await db.query(`INSERT INTO courses(title,category,description,level,lessons,topics) VALUES($1,$2,$3,$4,$5,$6) RETURNING ${courseFields}`,validateCourse(req.body));res.status(201).json({course:result.rows[0]});
 });
 app.put('/api/courses/:id',authenticate,adminOnly,async(req,res)=>{
  const result=await db.query(`UPDATE courses SET title=$1,category=$2,description=$3,level=$4,lessons=$5,topics=$6 WHERE id=$7 RETURNING ${courseFields}`,[...validateCourse(req.body),validId(req.params.id)]);if(!result.rows.length)throw notFound();res.json({course:result.rows[0]});
 });
 app.delete('/api/courses/:id',authenticate,adminOnly,async(req,res)=>{const r=await db.query('DELETE FROM courses WHERE id=$1 RETURNING id',[validId(req.params.id)]);if(!r.rows.length)throw notFound();res.status(204).end();});
 app.get('/api/enrollments',authenticate,async(req,res)=>{const r=await db.query('SELECT c.id,c.title,c.category,c.level,c.lessons,e.enrolled_at FROM enrollments e JOIN courses c ON c.id=e.course_id WHERE e.user_id=$1 ORDER BY e.enrolled_at DESC',[req.user.id]);res.json({courses:r.rows});});
 app.post('/api/enrollments/:id',authenticate,async(req,res)=>{const id=validId(req.params.id);const r=await db.query('INSERT INTO enrollments(user_id,course_id) SELECT $1,id FROM courses WHERE id=$2 ON CONFLICT DO NOTHING RETURNING course_id',[req.user.id,id]);if(!r.rows.length){const exists=await db.query('SELECT id FROM courses WHERE id=$1',[id]);if(!exists.rows.length)throw notFound();}res.status(r.rows.length?201:200).json({message:'Enrolled'});});
 app.delete('/api/enrollments/:id',authenticate,async(req,res)=>{await db.query('DELETE FROM enrollments WHERE user_id=$1 AND course_id=$2',[req.user.id,validId(req.params.id)]);res.status(204).end();});
 app.post('/api/contact',contactLimiter,async(req,res)=>{
  const name=trim(req.body.name),email=trim(req.body.email).toLowerCase(),subject=trim(req.body.subject),message=trim(req.body.message);
  if(name.length<2||name.length>80||!emailValid(email)||subject.length<3||subject.length>120||message.length<10||message.length>3000)throw bad('Please provide valid name, email, subject and message.');
  const r=await db.query('INSERT INTO contacts(name,email,subject,message) VALUES($1,$2,$3,$4) RETURNING id',[name,email,subject,message]);
  res.status(201).json({id:r.rows[0].id,message:'Message saved successfully'});
 });
 app.get('/api/contact',authenticate,adminOnly,async(req,res)=>{const r=await db.query('SELECT id,name,email,subject,message,created_at FROM contacts ORDER BY created_at DESC LIMIT 100');res.json({messages:r.rows});});
 app.use('/api',(req,res)=>res.status(404).json({error:'API route not found'}));
 if(staticDir)app.use(express.static(resolve(staticDir),{dotfiles:'deny',index:'index.html'}));
 app.use((err,req,res,next)=>{
  if(err.code==='23505')return res.status(409).json({error:'A record with that email or title already exists'});
  if(err.code==='23503')return res.status(400).json({error:'Referenced record does not exist'});
  if(err.status>=400&&err.status<500)return res.status(err.status).json({error:err.message});
  console.error('Request failed:',err.code||err.name);res.status(500).json({error:'Internal server error'});
 });
 return app;
}
