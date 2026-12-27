const {chromium}=require('playwright'),fs=require('fs');const [mode,dir,...L]=process.argv.slice(2);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage(mode==='w'?{viewport:{width:1280,height:720},deviceScaleFactor:1.25}:{viewport:{width:390,height:693},deviceScaleFactor:1.8462});
p.on('pageerror',e=>console.log('ERR',e.message.slice(0,400)));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,500)));
await p.goto('http://127.0.0.1:8211/rf/film.html');await p.waitForFunction('window.ok',null,{timeout:20000});fs.mkdirSync(dir,{recursive:true});
let want;if(L[0]==='seq'){const [,a,z]=L;want=new Set();for(let i=+a;i<+z;i++)want.add(i)}else want=new Set(L.map(x=>Math.round(x*30)));const last=Math.max(...want),t0=Date.now();
for(let i=0;i<=last;i++){const r=want.has(i)&&!fs.existsSync(`${dir}/${String(i).padStart(4,'0')}.jpg`);await p.evaluate(([i,r])=>step(i,r),[i,r||want.has(i+1)]);if(r)await p.screenshot({path:`${dir}/${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:95})}
console.log(mode,want.size,'frames',Date.now()-t0,'ms');await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,400));process.exit(1)})
