import * as T from 'three';
import { rng } from './rules.js';
import { person } from './people.js';
const box=new T.BoxGeometry(), drum=new T.CylinderGeometry(1,1,1,14), rock=new T.IcosahedronGeometry(1,2), cone=new T.ConeGeometry(1,1,12);
const make=(color,roughness=.77,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const asphalt=make(0x39434b), curb=make(0xb2ada2), rubber=make(0x1d2024), zinc=make(0x9ea4a8,.4,.5);
const glass=make(0x344f66,.22,.37), head=make(0xffe2a6,.31), tail=make(0xd02926,.33);
const trunk=make(0x67503d), leaf=[0x4a6038,0x67824d,0x78894f].map(v=>make(v)), rust=make(0xcd8246);
const painted=[0xa24239,0x537d9d,0xd7d8d2,0x37485b,0xafa084,0x41665f].map(v=>make(v,.32,.35));
const roads=[-57,-19,19,57];
const blocks=[-38,0,38];

function part(g,geo,mat,x,y,z,w,h,d,shadow=false){
  const m=new T.Mesh(geo,mat);
  m.position.set(x,y,z); m.scale.set(w,h,d); m.castShadow=shadow; m.receiveShadow=true;g.add(m);return m;
}
function imageTexture(size, draw) {
  const c=document.createElement('canvas');c.width=c.height=size;
  draw(c.getContext('2d'),size);
  const texture=new T.CanvasTexture(c); texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return texture;
}
function asphaltTexture(district, random){
  return imageTexture(1024,(c,size)=>{
    c.translate(size/2,size/2);c.scale(size/154,size/154);c.fillStyle=district.street;c.fillRect(-77,-77,154,154);
    for(let i=0;i<17000;i++){
      c.fillStyle=i%2?'#c8c9bf24':'#0e182332';
      c.fillRect(random()*154-77,random()*154-77,.09+random()*.31,.13);
    }
    for(const r of roads){
      c.fillStyle='#dfad67';
      for(let i=-74;i<74;i+=4.3){
        if(roads.some(o=>Math.abs(o-i)<7))continue;
        c.fillRect(r-.08,i,.16,2.15);c.fillRect(i,r-.08,2.15,.16);
      }
      c.fillStyle='#d8d8cb';
      for(const o of roads)for(let i=-3.2;i<3.2;i+=.8){
        for(const edge of [-6.9,5.3]){
          c.fillRect(r+i,o+edge,.43,1.58);
          c.fillRect(o+edge,r+i,1.58,.43);
        }
      }
    }
  });
}
function windowTexture(district,index){
  return imageTexture(256,(c,s)=>{
    const rows=3+index*2,height=s/rows;
    c.fillStyle=[district.masonry,'#8297a4','#b7a593'][index];c.fillRect(0,0,s,s);
    for(let y=0;y<rows;y++)for(let x=0;x<6;x++){
      const left=7+x*42.7,top=y*height+6;
      c.fillStyle='#525550';c.fillRect(left-2,top-2,26,height*.62+4);
      const g=c.createLinearGradient(left,top,left+22,top+height*.62);
      const warm=(x*11+y*13+index)%9<2;
      g.addColorStop(0,warm?'#d9cc9f':'#90a9b9');g.addColorStop(1,warm?'#998861':'#354c60');
      c.fillStyle=g;c.fillRect(left,top,22,height*.62);
      c.fillStyle='#cbd8dc88';c.fillRect(left+10,top,1,height*.62);
      c.fillRect(left-2,top+height*.62,26,2);
    }
  });
}
function building(w,h,d,wall,index){
  const g=new T.Group();
  part(g,box,[wall,wall,asphalt,asphalt,wall,wall],0,h/2,0,w,h,d,true);
  part(g,box,curb,0,.14,0,w+.2,.28,d+.2);
  for(const s of [-1,1]){
    part(g,box,zinc,0,h+.13,s*d/2,w,.27,.18);
    part(g,box,zinc,s*w/2,h+.13,0,.18,.27,d);
  }
  part(g,box,zinc,w*.2,h+.32,-d*.21,1.2,.65,1.04,true);
  part(g,box,rubber,w*.2,h+.66,-d*.21,.78,.035,.69);
  part(g,box,glass,0,.79,d*.5+.04,1.23,1.54,.1);
  part(g,box,index%2?rust:curb,0,1.68,d*.5+.28,2.18,.13,.69);
  return g;
}
function car(index,truck){
  const g=new T.Group(), paint=painted[index%painted.length], l=truck?5.6:4.22;
  part(g,box,paint,0,.64,0,1.78,.54,l,true);
  part(g,box,rubber,0,.42,0,1.76,.16,l+.08);
  if(truck){
    part(g,box,curb,0,1.59,-.59,1.82,1.42,3.65,true);
    part(g,box,zinc,0,1.6,-2.43,.07,1.4,.035);
  }
  part(g,box,glass,0,1.05,truck?1.85:-.18,1.49,.52,truck?1.1:1.92,true);
  part(g,box,paint,0,1.32,truck?1.83:-.23,1.39,.10,truck?1.08:1.58);
  for(const side of [-1,1]){
    part(g,box,head,side*.62,.65,l/2+.012,.33,.13,.055);
    part(g,box,tail,side*.61,.62,-l/2-.014,.30,.13,.055);
    part(g,box,paint,side*.92,1.04,truck?2.12:.57,.2,.10,.18);
    for(const axle of [-1,1]){
      part(g,drum,rubber,side*.86,.34,axle*l*.33,.34,.235,.34,true).rotation.z=Math.PI/2;
      part(g,drum,zinc,side*.988,.34,axle*l*.33,.20,.028,.20).rotation.z=Math.PI/2;
    }
  }
  return g;
}
function prop(kind){
  const g=new T.Group();
  if(kind===0){
    part(g,drum,trunk,0,1,0,.12,2,.12,true);part(g,drum,curb,0,.18,0,.51,.36,.51);
    for(let i=0;i<4;i++)part(g,rock,leaf[i%3],Math.sin(i*2.4)*.44,2.10+i*.18,Math.cos(i*2.4)*.40,.75,.82,.79,i===0);
  }else if(kind===1){
    part(g,box,painted[3],0,.53,0,.69,1.03,.66,true);part(g,box,rubber,0,1.08,0,.75,.08,.72);part(g,box,zinc,.15,.7,.334,.25,.1,.02);
  }else if(kind===2){
    part(g,cone,rust,0,.40,0,.25,.74,.25,true);part(g,box,rubber,0,.05,0,.63,.10,.63);
  }else if(kind===3){
    for(const s of [-1,1])part(g,box,zinc,s*.6,.27,0,.13,.54,.60);
    for(let i=0;i<4;i++)part(g,box,rust,0,.55,i*.13-.19,1.63,.086,.10,i===0);
    part(g,box,rust,0,.88,-.24,1.63,.24,.086);
  }else{
    part(g,drum,zinc,0,1.35,0,.084,2.7,.084,true);part(g,box,curb,.24,2.75,0,.69,.12,.25);part(g,box,head,.43,2.67,0,.24,.04,.13);
  }
  return g;
}

export function buildCity(stage,district){
  const random=rng(stage*73427), group=new T.Group(), objects=[];
  const textures=[asphaltTexture(district,random),...Array.from({length:3},(_,i)=>windowTexture(district,i))];
  const materials=textures.map(map=>new T.MeshStandardMaterial({map,roughness:.87}));
  part(group,box,[asphalt,asphalt,materials[0],asphalt,asphalt,asphalt],0,-.05,0,154,.1,154);
  const add=(mesh,x,z,size,value,motion,height=2.8)=>{
    mesh.position.set(x,.08,z);
    group.add(mesh);
    objects.push({mesh,size,value,motion,height,fall:null,swallowed:false});
  };
  for(const [i,x] of blocks.entries())for(const [j,z] of blocks.entries()){
    const cell=i*3+j;
    const green=district.type==='garden' ? cell%2===0 : district.type==='downtown' && cell===4;
    const plaza=cell===4 && (district.type==='market'||district.type==='port');
    part(group,box,curb,x,.04,z,29,.08,29);
    if(green)part(group,box,leaf[0],x,.085,z,23,.01,23);
    if(plaza){
      for(let slot=0;slot<6;slot++){
        const stall=new T.Group();
        const isPort=district.type==='port', paint=painted[(slot+1)%painted.length];
        if(isPort){
          part(stall,box,paint,0,1.3,0,5.5,2.6,2.4,true);
          for(let rib=-2.4;rib<2.6;rib+=.42)part(stall,box,zinc,rib,1.3,1.21,.045,2.4,.04);
        }else{
          part(stall,box,trunk,0,.7,0,2.6,1.1,1.6,true);
          for(const dx of [-1.12,1.12])for(const dz of [-.65,.65])part(stall,box,zinc,dx,1.15,dz,.08,2.1,.08);
          for(let stripe=0;stripe<6;stripe++)part(stall,box,stripe%2?paint:zinc,-1.15+stripe*.46,2.18,0,.46,.12,2.1,true);
        }
        add(stall,x+(slot%2?5:-5),z+(Math.floor(slot/2)-1)*6,isPort?3.1:1.55,isPort?31:14,undefined,isPort?2.6:2.3);
      }
    }
    if(!green&&!plaza)for(let slot=0;slot<4;slot++){
      if((cell+stage+slot)%6===0)continue;
      const w=5.4+random()*(district.type==='port'?5.6:4.5),d=5.5+random()*4.1;
      const h=3.2+random()*(district.type==='downtown'?12:district.type==='port'?3.2:7.5);
      const mesh=building(w,h,d,materials[1+(slot+cell)%3],slot);
      add(mesh,x+(slot%2?6.25:-6.25),z+(slot>1?6.25:-6.25),Math.max(w,d)*.66,45+Math.round(h*4),undefined,h+1.6);
      mesh.rotation.y=(stage+cell+slot)%4*Math.PI/2;
    }
    for(let k=0;k<8;k++){
      const kind=green && k%2===0 ? 0 : (k+cell+stage)%5;
      add(prop(kind),x+(k<4?-13:13),z-10+k%4*6.35,[1.05,.57,.38,.83,.65][kind],[11,8,5,9,8][kind]);
    }
    for(let k=0;k<2;k++){
      const px=x+(k?10.5:-10.5);
      add(person(cell*2+k+stage),px,z,.49,7,{walk:true,x:px,z,phase:random()*6.28,speed:.78+random()*.37});
    }
  }
  for(const [i,r] of roads.entries())for(let j=0;j<(district.type==='downtown'?5:4);j++){
    const truck=(stage+i+j)%(district.type==='port'?2:5)===0,vertical=(stage+i+j)%2===0;
    const offset=r+(j%2?2.25:-2.25), phase=-57+j*23+random()*8;
    add(car(i+j+stage,truck),vertical?offset:phase,vertical?phase:offset,truck?2.83:2.28,truck?39:25,{vertical,offset,phase,speed:(j%2?1:-1)*(4+random()*3)});
  }
  return {group,objects,dispose(){textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());}};
}

export function animateObject(o,time){
  const m=o.motion;if(!m)return;
  if(m.walk){
    const a=time*m.speed*.23+m.phase;
    o.mesh.position.set(m.x,.08,m.z+Math.sin(a)*9.7);
    o.mesh.rotation.y=Math.cos(a)>0?0:Math.PI;
    o.mesh.userData.walk(time*m.speed*6+m.phase);
  }else{
    const travel=((m.phase+time*m.speed+66)%132+132)%132-66;
    o.mesh.position.set(m.vertical?m.offset:travel,.08,m.vertical?travel:m.offset);
    o.mesh.rotation.y=(m.vertical?0:Math.PI/2)+(m.speed<0?Math.PI:0);
  }
}
