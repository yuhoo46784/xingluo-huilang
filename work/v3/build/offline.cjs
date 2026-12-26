const path=require('node:path'),fs=require('node:fs');
const base=path.resolve(__dirname,'..','corridor');
let esbuild;
try { esbuild = require('esbuild'); }
catch { esbuild = require(path.join(process.env.APPDATA || '', 'npm/node_modules/wrangler/node_modules/esbuild')); }
const dest=path.resolve(__dirname,'../../../outputs/星落回廊-加强版.html');
const media={};
for(const d of ['assets','detail/assets','detail/audio','fonts']){
  for(const n of fs.readdirSync(path.join(base,d))){
    const type = {'.mp3':'audio/mpeg','.png':'image/png','.ttf':'font/ttf'}[path.extname(n)];
    if(type && n!=='waypoint.png'){
      const key=d+'/'+n; media[key]='data:'+type+';base64,'+fs.readFileSync(path.join(base,key)).toString('base64');
    }
  }
}
const boot=fs.readFileSync(path.join(__dirname,'offline-shell.js'),'utf8');
const license=fs.readFileSync(path.join(base,'fonts/OFL-NotoSansSC.txt'),'utf8');
const replace={
 'cloud-progress.js': s=>s.replace('const interval = 3000;', 'const interval = 0;'),
 'media.js': s=>s.replace('function assetURL(path) { return path; }','function assetURL(path){return window.CORRIDOR_MEDIA[path];}'),
 'main.js':s=>s.replace('window.innerWidth','window.corridorBox().width').replace('window.innerHeight','window.corridorBox().height')
 .replace("title: '星落回廊',","title: '星落回廊', desktop:!window.corridorTouch,")
 .replaceAll('const p = { x: uv.x * view.w, y: uv.y * view.h };',
  'const p = window.corridorBox().rotated ? {x:uv.y * view.w, y:(1-uv.x)*view.h} : {x:uv.x * view.w, y:uv.y*view.h};'),
};
(async()=>{
  const out=await esbuild.build({absWorkingDir:base, entryPoints:['main.js'],target:['chrome93','safari15'], write:false, bundle:true, minify:true,
    charset:'utf8',format:'iife', plugins:[{name:'portable',setup(build){
      build.onLoad({filter:/(?:media|main|cloud-progress)\.js$/},args=>({contents:replace[path.basename(args.path)](fs.readFileSync(args.path,'utf8')),loader:'js'}));
    }}]});
  const script=out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
  const html=fs.readFileSync(path.join(__dirname,'desktop.html'),'utf8').replace('<!--boot-->',()=>'<script>window.CORRIDOR_MEDIA='+JSON.stringify(media)+';\n'+boot+'\n'+script+'</script><template id="license">'+license.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</template>');
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,html,'utf8'); console.log('Wrote',dest,fs.statSync(dest).size);
})().catch(e=>{console.error(e);process.exit(1)});

