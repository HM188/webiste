import {mkdir,copyFile,writeFile,rm} from 'node:fs/promises';
const files=['index.html','about.html','courses.html','contact.html','login.html','dashboard.html','style.css','main.js','.nojekyll'];
await rm('dist',{recursive:true,force:true});await mkdir('dist',{recursive:true});
for(const file of files)await copyFile(file,'dist/'+file);
const base=process.env.API_BASE_URL||'';
if(base && !/^https?:\/\/[^\s/]+\/?$/.test(base))throw Error('API_BASE_URL must be an origin (e.g. https://app.onrender.com)');
await writeFile('dist/config.js','window.SKILLSPRINT_API_BASE = '+JSON.stringify(base.replace(/\/$/,''))+';\n');
