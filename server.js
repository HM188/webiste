import pg from 'pg';
import {readFile} from 'node:fs/promises';
import {createApp,bootstrapAdmin} from './app.js';
const {DATABASE_URL,JWT_SECRET,PORT='3000',ADMIN_EMAIL,ADMIN_PASSWORD,ADMIN_NAME,FRONTEND_ORIGINS='',NODE_ENV}=process.env;
if(!DATABASE_URL||!JWT_SECRET)throw Error('Set DATABASE_URL and JWT_SECRET before starting.');
const db=new pg.Pool({connectionString:DATABASE_URL,max:10,connectionTimeoutMillis:5000});
db.on('error',e=>console.error('Database pool error',e.code||e.name));
await db.query(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
await bootstrapAdmin(db,ADMIN_NAME,ADMIN_EMAIL,ADMIN_PASSWORD);
const app=createApp({db,jwtSecret:JWT_SECRET,allowedOrigins:FRONTEND_ORIGINS.split(',').map(x=>x.trim()).filter(Boolean),staticDir:'dist',production:NODE_ENV==='production'});
const server=app.listen(Number(PORT),'0.0.0.0',()=>console.log('SkillSprint listening on port '+PORT));
function stop(){server.close(()=>db.end().then(()=>process.exit(0)));}
process.on('SIGTERM',stop);process.on('SIGINT',stop);
