import { DatabaseSync } from 'node:sqlite';
import mysql from 'mysql2/promise';
import fs from 'node:fs';
import path from 'node:path';
export async function openDB(env=process.env){
 const isMySQL=env.DB_DRIVER==='mysql'; let mysqlConn, sqlite;
 if(isMySQL){mysqlConn=await mysql.createConnection({host:env.DB_HOST||'127.0.0.1',port:Number(env.DB_PORT||3306),user:env.DB_USER||'buildtrack',password:env.DB_PASSWORD,database:env.DB_NAME||'buildtrack'});}
 else {let p=env.DB_FILE||'data/buildtrack.sqlite';if(p!==':memory:')fs.mkdirSync(path.dirname(p),{recursive:true});sqlite=new DatabaseSync(p);sqlite.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');}
 const run=async(q,a=[])=>isMySQL?(await mysqlConn.execute(q,a))[0]:sqlite.prepare(q).run(...a);
 const all=async(q,a=[])=>isMySQL?(await mysqlConn.execute(q,a))[0]:sqlite.prepare(q).all(...a);
 const db={run,all,one:async(q,a=[]) => (await all(q,a))[0], close:()=>isMySQL?mysqlConn.end():sqlite.close(),isMySQL};
 await run('CREATE TABLE IF NOT EXISTS users (id VARCHAR(64) PRIMARY KEY, email VARCHAR(180) UNIQUE NOT NULL, name VARCHAR(120) NOT NULL, password VARCHAR(255) NOT NULL, role VARCHAR(30) NOT NULL, projects TEXT NOT NULL)');
 await run('CREATE TABLE IF NOT EXISTS records (id VARCHAR(64) PRIMARY KEY, project_id VARCHAR(64) NOT NULL, kind VARCHAR(40) NOT NULL, body TEXT NOT NULL, created_at VARCHAR(30) NOT NULL)');
 await run('CREATE TABLE IF NOT EXISTS events (id VARCHAR(64) PRIMARY KEY, project_id VARCHAR(64) NOT NULL, kind VARCHAR(40) NOT NULL, body TEXT NOT NULL, created_at VARCHAR(30) NOT NULL, status VARCHAR(20) NOT NULL)');
 // Additive ownership mapping: absence means legacy/demo workspace.
 await run('CREATE TABLE IF NOT EXISTS account_workspaces (user_id VARCHAR(64) PRIMARY KEY, workspace_id VARCHAR(64) NOT NULL)');
 await run('CREATE TABLE IF NOT EXISTS project_workspaces (project_id VARCHAR(64) PRIMARY KEY, workspace_id VARCHAR(64) NOT NULL)');
 // Serialize all API work on the single connection to isolate transactions and reads.
 let queue=Promise.resolve();
 db.serial=fn=>{const p=queue.then(fn);queue=p.catch(()=>{});return p};
 db.tx=async fn=>{await run(isMySQL?'START TRANSACTION':'BEGIN IMMEDIATE');try{const v=await fn();await run('COMMIT');return v}catch(e){await run('ROLLBACK');throw e}};
 return db;
}
