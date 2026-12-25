import {start} from './app.mjs';
const s=await start(); console.log('BuildTrack: http://localhost:'+s.port); 
for (const signal of ['SIGTERM','SIGINT']) process.on(signal,async()=>{await s.close();process.exit(0)});
