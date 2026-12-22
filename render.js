"use strict";
/* Real 3D geometry projected by a perspective camera onto a Canvas 2D surface.
   Building meshes are original schematic models, not a measured campus scan. */
const Campus3D=(()=>{
 const bounds={minX:-74,maxX:74,minZ:-68,maxZ:72};
 const sites=[
  {id:"library",name:"Kütüphane",x:-25,z:-45,w:24,d:15,h:12,marker:[-25,-32],color:"blue"},
  {id:"lab",name:"Laboratuvar",x:-47,z:3,w:23,d:18,h:10,marker:[-32,3],color:"orange"},
  {id:"sports",name:"Spor merkezi",x:45,z:-33,w:22,d:14,h:8,marker:[30,-30],color:"blue"},
  {id:"portal",name:"Merkez meydan",x:0,z:0,w:0,d:0,h:0,marker:[0,0]},
 ];
 const buildings=[
  ...sites.filter(s=>s.w>0),
  {id:"ders",name:"Derslikler",x:-23,z:24,w:23,d:12,h:11,color:"cream"},
  {id:"idare",name:"Akademik birimler",x:37,z:12,w:23,d:15,h:12,color:"cream"},
  {id:"yurt1",name:"Yurtlar",x:49,z:41,w:19,d:12,h:9,color:"orange"},
  {id:"yurt2",name:"Yurtlar",x:49,z:56,w:19,d:10,h:9,color:"orange"},
  {id:"dil",name:"Yabancı diller",x:-43,z:44,w:19,d:15,h:10,color:"cream"},
  {id:"konferans",name:"Konferans",x:11,z:-46,w:20,d:15,h:10,color:"cream"},
  {id:"kafe",name:"Sosyal merkez",x:34,z:30,w:17,d:11,h:7,color:"cream"},
  {id:"yurt3",name:"Yurtlar",x:-53,z:-43,w:18,d:12,h:8,color:"orange"}
 ];
 const v=(x,y,z)=>[x,y,z],sub=(a,b)=>a.map((q,i)=>q-b[i]),dot=(a,b)=>a.reduce((s,q,i)=>s+q*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{let n=Math.hypot(...a);return a.map(x=>x/n)};
 const face=(arr,verts,color,stroke=null)=>arr.push({verts,color,stroke});
 function rect(arr,x,z,w,d,y,color){face(arr,[v(x-w/2,y,z-d/2),v(x+w/2,y,z-d/2),v(x+w/2,y,z+d/2),v(x-w/2,y,z+d/2)],color);arr[arr.length-1].ground=y;}
 function box(arr,x,y,z,w,h,d,colors){const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,t=y+h;const f=Array.isArray(colors)?colors:[colors,colors,colors,colors,colors];face(arr,[v(a,y,c),v(b,y,c),v(b,t,c),v(a,t,c)],f[0]);face(arr,[v(b,y,c),v(b,y,e),v(b,t,e),v(b,t,c)],f[1]);face(arr,[v(b,y,e),v(a,y,e),v(a,t,e),v(b,t,e)],f[2]);face(arr,[v(a,y,e),v(a,y,c),v(a,t,c),v(a,t,e)],f[3]);face(arr,[v(a,t,c),v(b,t,c),v(b,t,e),v(a,t,e)],f[4]);}
 function roof(arr,b,future){let {x,z,w,d,h}=b,a=x-w/2-.3,r=x+w/2+.3,c=z-d/2-.3,e=z+d/2+.3,t=h+(future?1.4:3);let col=future?["#406f8b","#225169","#71b5c9"]:["#b86f4d","#8b493d","#c47c57"];face(arr,[v(a,h,c),v(r,h,c),v(r,t,z),v(a,t,z)],col[0]);face(arr,[v(a,t,z),v(r,t,z),v(r,h,e),v(a,h,e)],col[1]);face(arr,[v(a,h,c),v(a,t,z),v(a,h,e)],col[2]);face(arr,[v(r,h,c),v(r,h,e),v(r,t,z)],col[2]);}
 function circle(arr,x,y,z,r,color,n=22){face(arr,Array.from({length:n},(_,i)=>v(x+Math.cos(i*Math.PI*2/n)*r,y,z+Math.sin(i*Math.PI*2/n)*r)),color);arr[arr.length-1].ground=y;}
 function tree(arr,x,z,seed,future){let h=2.8+(seed%3)*.5;box(arr,x,0,z,.55,h,.55,future?"#223c51":"#695c46");let r=1.7+(seed%2)*.4,y=h+2,color=future?["#18717a","#1b9995","#246881","#426f95"]:["#628449","#4d713c","#72914e","#3e683d"];for(let i=0;i<5;i++){let a=i*2*Math.PI/5,b=(i+1)*2*Math.PI/5;face(arr,[v(x+Math.cos(a)*r,h,z+Math.sin(a)*r),v(x+Math.cos(b)*r,h,z+Math.sin(b)*r),v(x,y,z)],color[i%4]);} }
 function flatBuilding(arr,b,future){let wall=future?["#244864","#172e48","#325976","#102c41","#52738b"]:["#d2d5cd","#acb4b5","#e5ddc8","#c1bbb1","#d1cabd"];box(arr,b.x,0,b.z,b.w,b.h,b.d,wall);roof(arr,b,future);
  // Window rows are shallow physical bands with separate glass surfaces.
  let floors=Math.max(2,Math.round(b.h/3.3)),cols=Math.max(3,Math.floor(b.w/3.1)),z1=b.z-b.d/2-.02,z2=b.z+b.d/2+.02;
  for(let f=0;f<floors;f++){let y=1.55+f*(b.h-1.5)/floors;for(let i=0;i<cols;i++){let x=b.x-b.w/2+1.5+i*(b.w-3)/(cols-1),cw=1.22,c=future?(i%3===0?"#72f7d9":"#37648d"):"#426c79";
   face(arr,[v(x-cw/2,y,z1),v(x+cw/2,y,z1),v(x+cw/2,y+1.15,z1),v(x-cw/2,y+1.15,z1)],c);
   face(arr,[v(x-cw/2,y,z2),v(x+cw/2,y,z2),v(x+cw/2,y+1.15,z2),v(x-cw/2,y+1.15,z2)],c);
  }}
  let sideCols=Math.max(2,Math.floor(b.d/3)),x1=b.x-b.w/2-.025,x2=b.x+b.w/2+.025;for(let f=0;f<floors;f++){let y=1.55+f*(b.h-1.5)/floors;for(let i=0;i<sideCols;i++){let z=b.z-b.d/2+1.5+i*(b.d-3)/(sideCols-1),cw=1.2,c=future?"#4ea0c4":"#466a73";face(arr,[v(x1,y,z-cw/2),v(x1,y,z+cw/2),v(x1,y+1.1,z+cw/2),v(x1,y+1.1,z-cw/2)],c);face(arr,[v(x2,y,z-cw/2),v(x2,y,z+cw/2),v(x2,y+1.1,z+cw/2),v(x2,y+1.1,z-cw/2)],c)}}
  // Entry door and accent strip.
  face(arr,[v(b.x-1.5,.05,z2+.015),v(b.x+1.5,.05,z2+.015),v(b.x+1.5,2.6,z2+.015),v(b.x-1.5,2.6,z2+.015)],future?"#63f5d6":"#334d51");
  if(future){for(let side of [-1,1])box(arr,b.x+b.w/2*side,0,b.z,.15,b.h,.16,"#54c9d7");box(arr,b.x,b.h-.3,b.z+b.d/2+.06,b.w,.25,.14,"#63f5d6");}
 }
 function road(arr,x,z,w,d,future){rect(arr,x,z,w,d,.03,future?"#304d60":"#a9b1ae");}
 function staticWorld(future){let arr=[];rect(arr,0,0,215,218,-.16,future?"#164043":"#71965d");rect(arr,0,-114,320,80,-.21,future?"#174767":"#3e8fa3");rect(arr,-111,-5,66,238,-.2,future?"#194b64":"#458fa3");rect(arr,110,-5,66,240,-.2,future?"#17445d":"#428ca0");
  // Fictional broad road and interlinked pathways.
  road(arr,0,0,10,140,future);road(arr,0,0,130,9,future);road(arr,0,-30,126,7,future);road(arr,0,28,120,7,future);road(arr,28,4,7,116,future);road(arr,-32,1,7,110,future);
  circle(arr,0,.05,0,13,future?"#28546b":"#c8c2ae",36);circle(arr,0,.08,0,9,future?"#1b394d":"#8ab2ad",36);circle(arr,0,.09,0,6.5,future?"#436a88":"#4c9aab",32);
  rect(arr,0,64,7,10,.08,future?"#46778a":"#d2cab9");
  // Stadium playing field.
  rect(arr,50,-54,29,18,.04,future?"#28596c":"#5f8d52");let fc=future?"#83f9e7":"#e5f0d9";for(let i of [-1,1]){rect(arr,50+i*14,-54,.25,18,.08,fc);rect(arr,50,-54+i*9,28,.25,.08,fc);}rect(arr,50,-54,.2,18,.09,fc);circle(arr,50,.10,-54,3,future?"#356c75":"#7ba164",24);
  buildings.forEach(b=>flatBuilding(arr,b,future));
  for(let i=0;i<35;i++){let x=(i*29%148)-74,z=(i*41%135)-65;if(Math.abs(x)<8||Math.abs(z)<7||Math.abs(z+30)<5||Math.abs(z-28)<4||buildings.some(b=>Math.abs(x-b.x)<b.w/2+3&&Math.abs(z-b.z)<b.d/2+3))continue;tree(arr,x,z,i,future);}
  // entrance pylons, plaza lighting
  box(arr,-6,0,67,1.5,5,1.5,future?"#42758a":"#bdc5bd");box(arr,6,0,67,1.5,5,1.5,future?"#42758a":"#bdc5bd");box(arr,0,4.7,67,13,.8,1,future?"#63f5d6":"#798c8b");
  for(let x of [-15,15])for(let z of [-15,15]){box(arr,x,0,z,.22,4,.22,future?"#477787":"#56675f");box(arr,x,4,z,.75,.3,.75,future?"#8dffe9":"#f8e9ba")}
  return arr;}
 const worlds=[staticWorld(false),staticWorld(true)];
 function camera(player,yaw,overview,w,h){let target=overview?[0,0,0]:[player.x,1,player.z],r=overview?116:64,alt=overview?108:49,pos=[target[0]+Math.sin(yaw)*r,alt,target[2]+Math.cos(yaw)*r],forward=norm(sub(target,pos)),right=norm(cross(forward,[0,1,0])),up=cross(right,forward),f=(Math.min(w,h)*.96);return {pos,forward,right,up,f,w,h};}
 function project(cam,p){let q=sub(p,cam.pos),z=dot(q,cam.forward);if(z<1)return null;return {x:cam.w/2+dot(q,cam.right)*cam.f/z,y:cam.h/2-dot(q,cam.up)*cam.f/z,z};}
 function clipNear(cam,verts){let out=[];let a=verts[verts.length-1],az=dot(sub(a,cam.pos),cam.forward);for(let b of verts){let bz=dot(sub(b,cam.pos),cam.forward),aIn=az>1.5,bIn=bz>1.5;if(aIn!==bIn){let t=(1.5-az)/(bz-az);out.push(a.map((value,i)=>value+(b[i]-value)*t));}if(bIn)out.push(b);a=b;az=bz;}return out;}
 function dynamic(player,era,t,done,unlocked){let arr=[]; // player model
  box(arr,player.x,.2,player.z,1.5,2,1.2,["#4ab1c3","#173b58","#69ece5","#2e6f86","#b3f1ed"]);box(arr,player.x,2.2,player.z,.95,.85,.95,"#d6f9f7");box(arr,player.x,2.39,player.z+.49,.74,.36,.04,"#12445f");circle(arr,player.x,.12,player.z,1.7,"#4ad1d0",18);
  // floating marker diamond at each task location
  sites.forEach((s,i)=>{let [x,z]=s.marker;if(s.id==="portal")return;let h=3.2+(era?Math.sin(t*2+i)*.35:0),color=done.includes(s.id)?"#72ffc5":era?"#aa8dff":"#e1d9a4";let points=[v(x-.85,h,z),v(x,h,z-.85),v(x+.85,h,z),v(x,h,z+.85)];for(let j=0;j<4;j++){face(arr,[points[j],points[(j+1)%4],v(x,h+1.05,z)],color);face(arr,[points[j],points[(j+1)%4],v(x,h-1.05,z)],"#53b7be")};circle(arr,x,.13,z,2.5,era?"#4b8f9b":"#d7bf82",18);});
  let col=unlocked?"#ffd691":era?"#63f5d6":"#657e99",ringR=5.6,y=6.2;for(let i=0;i<36;i++){let a=i*2*Math.PI/36,b=(i+1)*2*Math.PI/36;face(arr,[v(Math.cos(a)*ringR,y+Math.sin(a)*ringR,0),v(Math.cos(b)*ringR,y+Math.sin(b)*ringR,0),v(Math.cos(b)*(ringR+.55),y+Math.sin(b)*(ringR+.55),0),v(Math.cos(a)*(ringR+.55),y+Math.sin(a)*(ringR+.55),0)],col);}
  return arr;}
 function draw(ctx,player,yaw,overview,era,time,done,activated){let w=ctx.canvas.width,h=ctx.canvas.height,cam=camera(player,yaw,overview,w,h);let g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,era?"#101a3a":"#78a8c5");g.addColorStop(.57,era?"#293a57":"#bfd2cb");g.addColorStop(1,era?"#132c39":"#93ac9a");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  if(era){ctx.fillStyle="#c4d9f2";for(let i=0;i<46;i++){let x=(i*197)%w,y=(i*47)%Math.round(h*.33);ctx.globalAlpha=.3+(i%3)*.2;ctx.fillRect(x,y,1.5,1.5)}ctx.globalAlpha=1;}
  let faces=worlds[era?1:0].concat(dynamic(player,era,time,done,done.length===3)),sortable=[];
  faces.forEach(f=>{let clipped=clipNear(cam,f.verts);if(clipped.length<3)return;let pts=clipped.map(p=>project(cam,p));if(pts.some(p=>!p))return;let depth=pts.reduce((sum,p)=>sum+p.z,0)/pts.length;sortable.push({pts,color:f.color,depth,stroke:f.stroke,ground:f.ground})});
  sortable.sort((a,b)=>{if(a.ground!==undefined&&b.ground!==undefined)return a.ground-b.ground;if(a.ground!==undefined)return -1;if(b.ground!==undefined)return 1;return b.depth-a.depth;});for(let f of sortable){ctx.beginPath();f.pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=f.color;ctx.fill();if(f.stroke){ctx.strokeStyle=f.stroke;ctx.stroke()}}
  // Portal emissive center outline in screen space (always valid position, no collisions).
  let pc=project(cam,[0,6.2,0]);if(pc&&era){let r=Math.max(8,cam.f*3.7/pc.z);ctx.save();ctx.shadowColor="#63f5d6";ctx.shadowBlur=18;ctx.strokeStyle="#63f5d6aa";ctx.lineWidth=2;ctx.beginPath();ctx.arc(pc.x,pc.y,r,0,Math.PI*2);ctx.stroke();ctx.restore()}
  return {cam,project:p=>project(cam,p)};
 }
 function blocked(x,z){return x<bounds.minX||x>bounds.maxX||z<bounds.minZ||z>bounds.maxZ||buildings.some(b=>Math.abs(x-b.x)<b.w/2+.65&&Math.abs(z-b.z)<b.d/2+.65);}
 return {sites,buildings,bounds,draw,blocked,project,camera};
})();
