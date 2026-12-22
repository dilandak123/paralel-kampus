"use strict";
const $=s=>document.querySelector(s);
const world=$("#world"),ctx=world.getContext("2d"),map=$("#map"),mctx=map.getContext("2d");
const {sites,buildings,bounds}=Campus3D;
const tasks=[
 {id:"library",name:"Kütüphane",short:"Bellek kodu",image:"library.png",story:"Zaman kırılması bilgi arşivini bozdu. Holografik bellekte gösterilen beş sembolü doğru sırayla gir."},
 {id:"lab",name:"Laboratuvar",short:"Enerji devresi",image:"lab.png",story:"Dokuz enerji hücresi birbirine bağlı. Bir hücreye dokunmak onu ve komşularını değiştirir. Tüm hücreleri yak."},
 {id:"sports",name:"Spor merkezi",short:"Frekans ayarı",image:"sports.png",story:"Saha çevresindeki üç sinyal halkasını belirtilen hedef frekanslara getir."}
];
const keys=new Set(),touch=new Set(),turn=new Set();
let state="home",era=0,activated=false,done=[],score=0,elapsed=0,yaw=0,overview=false,player={x:0,z:61},route=[],near=null,last=0,t=0,toastTime=0,frame=0,lastView=null,puzzleToken=0,previousFocus=null;
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
function readBest(){try{return JSON.parse(localStorage.getItem("paralel-kampus-rekor")||"null")}catch(e){return null}}
function showBest(){let v=readBest();$("#bestText").textContent=v?"En iyi puan: "+v.score+" · "+clock(v.elapsed):""}
function saveBest(){let b=readBest();if(!b||score>b.score||score===b.score&&elapsed<b.elapsed)try{localStorage.setItem("paralel-kampus-rekor",JSON.stringify({score,elapsed}));}catch(e){}}
function clock(n){return String(Math.floor(n/60)).padStart(2,"0")+":"+String(Math.floor(n%60)).padStart(2,"0")}
function toast(msg){$("#toast").textContent=msg;$("#toast").classList.add("show");toastTime=3}
function dist(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
function clearKeys(){keys.clear();touch.clear();turn.clear()}
function openModal(signal,title,text,actions,image=null){previousFocus=document.activeElement;clearKeys();puzzleToken++;$("#dialogSignal").innerHTML="<i></i> "+signal;$("#dialogTitle").textContent=title;$("#dialogText").textContent=text;$("#puzzle").replaceChildren();$("#feedback").textContent="";$("#dialogImage").hidden=!image;$("#dialogImage").style.backgroundImage=image?"url('resimler/"+image+"')":"";let a=$("#dialogActions");a.replaceChildren();for(let [i,item] of actions.entries()){let b=document.createElement("button");b.className=i===0?"primary":"quiet";b.textContent=item.label;b.onclick=item.run;a.appendChild(b)}$("#modal").hidden=false;a.querySelector("button")?.focus()}
function closeModal(){puzzleToken++;$("#modal").hidden=true;if(state==="playing")world.focus();else previousFocus?.focus()}
function returnGame(){state="playing";closeModal();hud()}
function goHome(){state="home";clearKeys();route=[];closeModal();$("#game").hidden=true;$("#home").hidden=false;$("#pauseBtn").hidden=true;showBest();$("#startBtn").focus()}
function start(){era=0;activated=false;done=[];score=0;elapsed=0;yaw=0;overview=false;player={x:0,z:61};route=[];near=null;state="playing";clearKeys();$("#home").hidden=true;$("#game").hidden=false;$("#pauseBtn").hidden=false;closeModal();hud();draw();toast("Merkez meydana ulaş. W ile ileri git veya haritaya dokun.")}
function hud(){
 $("#eraLabel").textContent=era?"2097":"2026";$("#eraName").textContent=era?"PARALEL EVREN":"GÜNÜMÜZ";$("#sceneLabel").innerHTML="<i></i> "+(era?"PARALEL KAMPÜS · 2097":"GÜNÜMÜZ KAMPÜSÜ · 2026");
 $("#progressLabel").textContent=Math.round(done.length/3*100)+"%";$("#progressFill").style.width=done.length/3*100+"%";
 $("#score").textContent=String(score).padStart(3,"0");$("#clock").textContent=clock(elapsed);$("#eraBtn").disabled=!activated;$("#eraBtn").textContent=era?"2026'ya dön":"2097'ye geç";
 $("#currentGoal").textContent=!activated?"Merkez meydana git; zamanda açılmış geçidi etkinleştir.":done.length===3?"Tüm görevler tamamlandı. Meydandaki geçide geri dön.":!era?"Görevleri çözmek için 2097 boyutuna geç.":"Üç kampüs bölgesini ziyaret et ve enerji parçalarını topla.";
 $("#missionList").innerHTML=tasks.map((m,i)=>'<button class="mission-item '+(done.includes(m.id)?"done":activated?"available":"")+'" data-site="'+m.id+'" '+(!activated?"disabled":"")+'><span>'+(done.includes(m.id)?"✓":"0"+(i+1))+'</span><span><b>'+m.name+'</b><small>'+(done.includes(m.id)?"Tamamlandı":m.short)+'</small></span></button>').join("");
 $("#missionList").querySelectorAll("[data-site]").forEach(b=>b.onclick=()=>{let site=sites.find(s=>s.id===b.dataset.site);navigate(site.marker[0],site.marker[1]);world.focus();toast(site.name+" rotası seçildi")});
 $("#cameraBtn").textContent=overview?"Kamera: Genel":"Kamera: Takip";renderMini();
}
function toggleEra(){if(!activated||state!=="playing")return;era=1-era;route=[];hud();toast(era?"Zaman 2097'ye kaydırıldı.":"2026 boyutuna dönüldü.")}
function pause(){if(state!=="playing")return;state="paused";openModal("SİSTEM","Keşif duraklatıldı","Kampüste kaldığın yerden devam edebilirsin.",[{label:"Devam et",run:returnGame},{label:"Ana ekrana dön",run:goHome}])}
function help(){const old=state;if(old==="playing")state="help";openModal("KEŞİF REHBERİ","Kontroller","WASD ve yön tuşlarıyla yürü. Q/E veya fareyle sürükleyerek kamerayı döndür. Haritaya ya da görev satırına tıklarsan kaşif otomatik rota izler. F ile yakındaki kapıya gir.",[{label:"Tamam",run:()=>{state=old;closeModal()}}]);$("#puzzle").innerHTML='<div class="puzzle-title">HEDEF</div><p>Önce merkez meydandaki geçidi etkinleştir; sonra üç binadaki görevleri tamamla. Son olarak geçide geri dön.</p>'}
function renderMini(){const w=map.width,h=map.height,pad=12,sx=(w-2*pad)/(bounds.maxX-bounds.minX),sz=(h-2*pad)/(bounds.maxZ-bounds.minZ),mx=x=>pad+(x-bounds.minX)*sx,mz=z=>pad+(z-bounds.minZ)*sz;mctx.clearRect(0,0,w,h);mctx.fillStyle="#102d31";mctx.fillRect(0,0,w,h);
 mctx.strokeStyle="#3d6670";mctx.lineWidth=3;for(let z of [-30,0,28]){mctx.beginPath();mctx.moveTo(pad,mz(z));mctx.lineTo(w-pad,mz(z));mctx.stroke()}mctx.beginPath();mctx.moveTo(mx(0),pad);mctx.lineTo(mx(0),h-pad);mctx.stroke();
 buildings.forEach(b=>{mctx.fillStyle="#48637a";mctx.fillRect(mx(b.x-b.w/2),mz(b.z-b.d/2),b.w*sx,b.d*sz)});sites.forEach(s=>{let [x,z]=s.marker;mctx.fillStyle=s.id==="portal"?"#fbd698":done.includes(s.id)?"#63f5d6":"#a18bff";mctx.beginPath();mctx.arc(mx(x),mz(z),3,0,Math.PI*2);mctx.fill()});if(route.length){mctx.strokeStyle="#73e9d0";mctx.lineWidth=1;mctx.beginPath();mctx.moveTo(mx(player.x),mz(player.z));for(let p of route)mctx.lineTo(mx(p.x),mz(p.z));mctx.stroke()}
 mctx.fillStyle="#fff";mctx.beginPath();mctx.arc(mx(player.x),mz(player.z),3.5,0,Math.PI*2);mctx.fill();mctx.strokeStyle="#63f5d6";mctx.lineWidth=1;mctx.stroke();mctx.fillStyle="#c5e8eb";mctx.font="9px Arial";mctx.fillText("N",5,10);
}
function navigate(tx,tz){
 // Breadth-first grid routing around buildings with 2-unit cells.
 const step=2,minX=-72,minZ=-66,nx=73,nz=69,key=(x,z)=>z*nx+x,px=x=>minX+x*step,pz=z=>minZ+z*step;
 const cell=(x,z)=>[Math.max(0,Math.min(nx-1,Math.round((x-minX)/step))),Math.max(0,Math.min(nz-1,Math.round((z-minZ)/step)))];
 function nearest(x,z){let [a,b]=cell(x,z);for(let r=0;r<7;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;let ix=a+dx,iz=b+dz;if(ix>=0&&ix<nx&&iz>=0&&iz<nz&&!Campus3D.blocked(px(ix),pz(iz)))return [ix,iz]}return null}
 let startCell=nearest(player.x,player.z),endCell=nearest(tx,tz);if(!startCell||!endCell)return false;
 let startKey=key(...startCell),goalKey=key(...endCell),prev=new Int32Array(nx*nz).fill(-1),queue=new Int32Array(nx*nz),head=0,tail=0;queue[tail++]=startKey;prev[startKey]=startKey;
 while(head<tail){let k=queue[head++];if(k===goalKey)break;let x=k%nx,z=Math.floor(k/nx);for(let [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){let a=x+dx,b=z+dz;if(a<0||a>=nx||b<0||b>=nz)continue;let n=key(a,b);if(prev[n]>=0||Campus3D.blocked(px(a),pz(b)))continue;if(dx&&dz&&(Campus3D.blocked(px(a),pz(z))||Campus3D.blocked(px(x),pz(b))))continue;prev[n]=k;queue[tail++]=n;}}
 if(prev[goalKey]<0){toast("Bu noktaya yürünebilir rota bulunamadı.");return false}
 let list=[];for(let k=goalKey;k!==startKey;k=prev[k])list.push({x:px(k%nx),z:pz(Math.floor(k/nx))});route=list.reverse();if(!route.length)route=[{x:px(endCell[0]),z:pz(endCell[1])}];return true;
}
function walk(dx,dz,step){let nx=player.x+dx*step,nz=player.z+dz*step;if(!Campus3D.blocked(nx,player.z))player.x=nx;if(!Campus3D.blocked(player.x,nz))player.z=nz;}
function update(dt){t+=dt;elapsed+=dt;let x=0,z=0;if(keys.has("w")||keys.has("arrowup")||touch.has("up"))z--;if(keys.has("s")||keys.has("arrowdown")||touch.has("down"))z++;if(keys.has("a")||keys.has("arrowleft")||touch.has("left"))x--;if(keys.has("d")||keys.has("arrowright")||touch.has("right"))x++;if(keys.has("q")||turn.has("-1"))yaw-=dt*1.4;if(keys.has("e")||turn.has("1"))yaw+=dt*1.4;
 let max=21*dt;if(x||z){route=[];let len=Math.hypot(x,z);walk((x*Math.cos(yaw)+z*Math.sin(yaw))/len,(-x*Math.sin(yaw)+z*Math.cos(yaw))/len,max);}else if(route.length){let p=route[0],dx=p.x-player.x,dz=p.z-player.z,l=Math.hypot(dx,dz);if(l<Math.max(.25,max)){route.shift();if(!Campus3D.blocked(p.x,p.z)){player.x=p.x;player.z=p.z;}}else walk(dx/l,dz/l,max);}
 near=null;let best=8.5;for(let s of sites){let d=dist(player,{x:s.marker[0],z:s.marker[1]});if(d<best){best=d;near=s}}
 $("#interactBtn").hidden=!near;$("#interactLabel").textContent=near?(near.id==="portal"?(activated?done.length===3?"Geçidi tamamla":"Zaman geçidi":"Geçidi etkinleştir"):""+near.name+" girişine gir"):"";$("#positionLabel").textContent="KAMPÜS / "+(player.z< -22?"KUZEY":player.z>22?"GÜNEY":player.x< -22?"BATI":player.x>22?"DOĞU":"MERKEZ");$("#clock").textContent=clock(elapsed);
 if(toastTime>0){toastTime-=dt;if(toastTime<=0)$("#toast").classList.remove("show")}
}
function interact(){if(state!=="playing"||!near)return;route=[];let site=near;if(site.id==="portal"){
 if(!activated){state="dialog";openModal("GEÇİT TESPİT EDİLDİ","İkinci kampüs","Meydandaki geçit, aynı kampüsün 2097 yılındaki paralel haline açılıyor.",[{label:"2097 boyutuna geç",run:()=>{activated=true;era=1;score+=50;returnGame();toast("Üç görev binası artık açık.")}},{label:"Bekle",run:returnGame}],"portal.png");return}
 if(done.length===3){state="won";score+=350;saveBest();openModal("GEÇİT DENGELENDİ","Zaman birleşti.","Üç kampüs görevinin enerjisini topladın. 2026 ve 2097 kampüsleri dengede.",[{label:"Yeniden oyna",run:start},{label:"Ana ekran",run:goHome}],"portal.png");$("#puzzle").innerHTML='<div class="victory"><div><small>TOPLAM PUAN</small><b>'+score+'</b></div><div><small>KEŞİF SÜRESİ</small><b>'+clock(elapsed)+'</b></div></div>';return}
 toggleEra();return;
 }
 if(!activated||!era){toast("Bu bina 2097 boyutunda aktif. Önce geçidi kullan.");return}
 if(done.includes(site.id)){toast("Bu bölgenin enerjisi zaten toplandı.");return}
 const task=tasks.find(a=>a.id===site.id);state="mission";if(task.id==="library")libraryPuzzle(task);else if(task.id==="lab")labPuzzle(task);else sportsPuzzle(task);
}
function completedTask(id){if(!done.includes(id)){done.push(id);score+=200}returnGame();toast(done.length===3?"Tüm görevler bitti. Merkez meydana dön.":"Enerji çekirdeği kazanıldı! +200 puan")}
function libraryPuzzle(task){const symbols=["◈","△","◎","✦"],sequence=[2,0,3,1,2];let entered=[],shown=false,watching=false;state="mission";openModal("KÜTÜPHANE / İÇ MEKÂN","Bellek kodu",task.story,[{label:"Kodu göster",run:reveal},{label:"Kampüse dön",run:returnGame}],"library.png");let token=puzzleToken;let p=$("#puzzle");p.innerHTML='<div class="puzzle-title">BELLEK DİZİSİ</div><div class="memory-seq" id="memorySeq">— — — — —</div><div class="memory-row">'+symbols.map((s,i)=>'<button class="memory-btn" data-symbol="'+i+'" disabled>'+s+'</button>').join("")+'</div>';
 function reveal(){if(watching)return;entered=[];shown=false;watching=true;$("#feedback").textContent="Diziyi ezberle…";$("#memorySeq").textContent=sequence.map(i=>symbols[i]).join("　");p.querySelectorAll("[data-symbol]").forEach(b=>b.disabled=true);setTimeout(()=>{if(puzzleToken!==token)return;watching=false;shown=true;$("#memorySeq").textContent="— — — — —";$("#feedback").textContent="Şimdi sırayı gir.";p.querySelectorAll("[data-symbol]").forEach(b=>b.disabled=false);},2800);}
 p.querySelectorAll("[data-symbol]").forEach(b=>b.onclick=()=>{if(!shown||watching)return;entered.push(Number(b.dataset.symbol));$("#memorySeq").textContent=entered.map(i=>symbols[i]).join("　");if(entered.length===5){shown=false;p.querySelectorAll("[data-symbol]").forEach(x=>x.disabled=true);if(entered.join()===sequence.join())completedTask("library");else $("#feedback").textContent="Kod eşleşmedi. Kodu tekrar gösterip dene."}});
}
function toggleCells(board,i){let x=i%3,y=Math.floor(i/3);for(let [a,b] of [[x,y],[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(a>=0&&a<3&&b>=0&&b<3)board[b*3+a]=!board[b*3+a];return board;}
function labPuzzle(task){let board=[],moves=0;function reset(){board=Array(9).fill(true);for(let i of [0,4,7])toggleCells(board,i);moves=0;renderGrid();$("#feedback").textContent="";}
 openModal("LABORATUVAR / İÇ MEKÂN","Enerji devresi",task.story,[{label:"Devreyi sıfırla",run:reset},{label:"Kampüse dön",run:returnGame}],"lab.png");$("#puzzle").innerHTML='<div class="puzzle-title">DOKUZ HÜCREYİ DE YAK</div><div id="lightsGrid" class="lights-grid"></div><p id="moveCount"></p>';
 function renderGrid(){let box=$("#lightsGrid");box.replaceChildren();board.forEach((on,i)=>{let b=document.createElement("button");b.className="light-cell"+(on?" on":"");b.textContent=on?"●":"○";b.setAttribute("aria-label","Hücre "+(i+1)+(on?" açık":" kapalı"));b.onclick=()=>{toggleCells(board,i);moves++;renderGrid();if(board.every(Boolean))completedTask("lab");else box.children[i]?.focus()};box.appendChild(b)});$("#moveCount").textContent="Hamle: "+moves+" · Açık hücre: "+board.filter(Boolean).length+"/9"}reset();
}
function sportsPuzzle(task){let values=[50,50,50],target=[24,63,81];openModal("SPOR MERKEZİ / İÇ MEKÂN","Frekans ayarı",task.story,[{label:"Frekansları eşleştir",run:()=>{if(values.every((v,i)=>Math.abs(v-target[i])<=2))completedTask("sports");else $("#feedback").textContent="Henüz hizalanmadı. Her frekans hedefinden en fazla 2 birim uzak olmalı."}},{label:"Kampüse dön",run:returnGame}],"sports.png");$("#puzzle").innerHTML='<div class="frequency"><span>HEDEFLER</span><b>24</b><b>63</b><b>81</b></div>'+values.map((v,i)=>'<label class="tune">Kanal 0'+(i+1)+'<input type="range" min="0" max="100" value="50" data-channel="'+i+'"><strong id="value'+i+'">50</strong></label>').join("");$("#puzzle").querySelectorAll("[data-channel]").forEach(el=>el.oninput=()=>{let i=Number(el.dataset.channel);values[i]=Number(el.value);$("#value"+i).textContent=el.value;$("#feedback").textContent=""})}
const labels=new Map();
function draw(){lastView=Campus3D.draw(ctx,player,yaw,overview,era,reduced?0:t,done,activated);for(let s of sites){let label=labels.get(s.id);if(!label){label=document.createElement("div");label.className="world-label";$("#worldLabels").appendChild(label);labels.set(s.id,label)}let height=s.id==="portal"?13.5:s.h+3.5;let pos=lastView.project([s.x,height,s.z]);if(!pos||pos.x<20||pos.x>world.width-20||pos.y<20||pos.y>world.height-20){label.hidden=true;continue}label.hidden=false;label.classList.toggle("done",done.includes(s.id));label.textContent=s.id==="portal"?(activated?"Zaman geçidi":"Merkez meydan"):s.name+(done.includes(s.id)?" ✓":"");label.style.left=pos.x/world.width*100+"%";label.style.top=pos.y/world.height*100+"%"}if(frame++%4===0)renderMini()}
function loop(now){let dt=last?Math.min((now-last)/1000,.045):0;last=now;if(state==="playing"){update(dt);draw()}requestAnimationFrame(loop)}
$("#startBtn").onclick=start;$("#helpBtn").onclick=()=>{if($("#modal").hidden)help()};$("#pauseBtn").onclick=pause;$("#interactBtn").onclick=interact;$("#eraBtn").onclick=toggleEra;$("#cameraBtn").onclick=()=>{overview=!overview;hud();draw()};
document.addEventListener("keydown",e=>{let k=e.key.toLowerCase();if(k==="escape"){if(state==="playing")pause();else if(state==="paused")returnGame();return}if(state!=="playing")return;if(k==="f"){e.preventDefault();interact();return}if(["w","a","s","d","q","e","arrowup","arrowdown","arrowleft","arrowright"].includes(k)){e.preventDefault();keys.add(k)}});
document.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));window.addEventListener("blur",()=>{clearKeys()});
let pointer=null;
world.addEventListener("pointerdown",e=>{if(state!=="playing")return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,initial:e.clientX,yaw};world.setPointerCapture?.(e.pointerId);world.focus()});
world.addEventListener("pointermove",e=>{if(pointer?.id===e.pointerId){let dx=e.clientX-pointer.initial;if(Math.abs(dx)>6)yaw=pointer.yaw-dx*.008}});
world.addEventListener("pointerup",e=>{if(!pointer)return;let d=Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y);pointer=null;if(d<9&&lastView){let r=world.getBoundingClientRect(),cx=(e.clientX-r.left)*world.width/r.width,cy=(e.clientY-r.top)*world.height/r.height,cam=lastView.cam,ray=cam.forward.map((v,i)=>v+cam.right[i]*(cx-cam.w/2)/cam.f-cam.up[i]*(cy-cam.h/2)/cam.f);if(ray[1]<-.01){let a=-cam.pos[1]/ray[1];navigate(cam.pos[0]+ray[0]*a,cam.pos[2]+ray[2]*a)}}});
world.addEventListener("pointercancel",()=>pointer=null);
map.addEventListener("pointerdown",e=>{if(state!=="playing")return;let r=map.getBoundingClientRect(),px=(e.clientX-r.left)*map.width/r.width,pz=(e.clientY-r.top)*map.height/r.height,x=bounds.minX+(px-12)/(map.width-24)*(bounds.maxX-bounds.minX),z=bounds.minZ+(pz-12)/(map.height-24)*(bounds.maxZ-bounds.minZ);navigate(x,z);world.focus()});
document.querySelectorAll("[data-dir],[data-turn]").forEach(b=>{let value=b.dataset.dir||b.dataset.turn,set=b.dataset.dir?touch:turn;b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);set.add(value)});for(let action of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(action,()=>set.delete(value))});
showBest();requestAnimationFrame(loop);
