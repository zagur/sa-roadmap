import {readFileSync,writeFileSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const configPath='.wrangler-deploy.jsonc';
const config=JSON.parse(readFileSync('wrangler.jsonc','utf8'));
const databaseId=process.env.SA_D1_DATABASE_ID?.trim();
const syncKey=process.env.SA_SYNC_KEY?.trim();
if((databaseId||syncKey)&&!(databaseId&&syncKey))throw new Error('Для облачной синхронизации нужны SA_D1_DATABASE_ID и SA_SYNC_KEY');
if(syncKey&&syncKey.length<24)throw new Error('SA_SYNC_KEY должен содержать не менее 24 символов');
if(databaseId){
 if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(databaseId))throw new Error('SA_D1_DATABASE_ID должен быть UUID базы D1');
 config.d1_databases=[{binding:'DB',database_name:'sa-roadmap-progress',database_id:databaseId,migrations_dir:'migrations'}];
}
if(syncKey)config.vars={...config.vars,SA_SYNC_KEY_HASH:createHash('sha256').update(syncKey).digest('hex')};
writeFileSync(configPath,JSON.stringify(config,null,2));

const run=(args)=>{
 const child=spawnSync(process.platform==='win32'?'npx.cmd':'npx',['wrangler',...args],{stdio:'inherit',shell:process.platform==='win32'});
 if(child.error)throw child.error;
 if(child.status!==0)throw new Error(`Wrangler завершился с кодом ${child.status}`);
};
try{
 if(databaseId)run(['d1','migrations','apply','DB','--remote','--config',configPath]);
 run(['deploy','--config',configPath]);
}finally{rmSync(configPath,{force:true})}
