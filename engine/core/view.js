import * as T from '../vendor/three-r128.js';
const palettes={
  morning:[0xfff9ed,0xe4dcdf,0xffe8b4,0xc5e7ec,.72,.51],
  day:[0xf2fbff,0xe3dee6,0xfff4ce,0xc0ebfe,.78,.52],
  sunset:[0xffc8c1,0xbd9db8,0xffaa6e,0xffc8ad,.72,.76],
  night:[0x8ea7ea,0x747ba5,0xb8ccff,0x243669,.69,.58]
};
export class View {
  constructor(canvas,scene,signal,{flat=false,quality='auto',onLoss}){
    this.canvas=canvas;this.scene=scene;this.yaw=0;this.pitch=.57;this.first=false;
    this.ortho=new T.OrthographicCamera(-1,1,1,-1,.1,140);
    this.pov=new T.PerspectiveCamera(67,1,.045,110);
    this.hemi=new T.HemisphereLight();this.sun=new T.DirectionalLight();
    this.sun.position.set(-8,13,6);scene.add(this.hemi,this.sun);
    this.quality=['auto','low','medium','high'].includes(quality)?quality:'auto';this.level=2;this.slow=this.fast=0;
    const attr={antialias:true,alpha:false,preserveDrawingBuffer:false};
    const gl=!flat && (canvas.getContext('webgl2',attr)||canvas.getContext('webgl',attr));
    if(gl){
      this.renderer=new T.WebGLRenderer({canvas,context:gl,...attr});
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onLoss?.(true);},{signal});
      canvas.addEventListener('webglcontextrestored',()=>onLoss?.(false),{signal});
    }else this.ctx=canvas.getContext('2d');
    this.resize();this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas);
    signal.addEventListener('abort',()=>{this.observer.disconnect();this.renderer?.dispose();});
  }
  phase(p){const [sky,ground,sun,bg,h,d]=palettes[p];
    this.hemi.color.setHex(sky);this.hemi.groundColor.setHex(ground);this.hemi.intensity=h;
    this.sun.color.setHex(sun);this.sun.intensity=d;
    this.scene.background=new T.Color(bg);this.scene.fog=new T.Fog(bg,37,61);
  }
  get camera(){return this.first?this.pov:this.ortho;}
  get tier(){return this.quality==='auto'?this.level:['low','medium','high'].indexOf(this.quality);}
  setQuality(q){if(!['low','medium','high','auto'].includes(q))return;this.quality=q;this.slow=this.fast=0;this.resize();}
  sample(fps){
    if(this.quality!=='auto')return;
    this.slow=fps<32?this.slow+1:0;this.fast=fps>53?this.fast+1:0;
    if(this.slow>=2 && this.level>0){this.level--;this.setQuality('auto');}
    if(this.fast>=8 && this.level<2){this.level++;this.setQuality('auto');}
  }
  resize(){
    this.layout=(this.layout||0)+1;
    const w=this.w=Math.max(1,this.canvas.clientWidth),h=this.h=Math.max(1,this.canvas.clientHeight);
    this.dpr=Math.min(devicePixelRatio,[.75,1.15,1.8][this.tier],Math.sqrt(2700000/(w*h)));
    if(this.renderer){this.renderer.setPixelRatio(this.dpr);this.renderer.setSize(w,h,false);}
    else {this.canvas.width=Math.round(w*this.dpr);this.canvas.height=Math.round(h*this.dpr);}
    this.span=Math.max(16.6,Math.min(29,w/h*15.2));
    this.scale=w/this.span;
    const a=this.ortho;a.left=-this.span/2;a.right=-a.left;a.top=h/this.scale/2;a.bottom=-a.top;a.updateProjectionMatrix();
    this.pov.aspect=w/h;this.pov.updateProjectionMatrix();
  }
  toggle(){if(!this.renderer)return;this.first=!this.first;this.pitch=this.first?.07:.57;}
  look(dx,dy){if(!this.renderer)return;this.yaw+=dx;this.pitch=T.MathUtils.clamp(this.pitch+dy,this.first?-1.15:.3,this.first?1.2:1.32);}
  follow(p,seated){
    const cam=this.camera;
    if(this.first){cam.position.set(p.x,p.y+(seated?.94:1.54),p.z);cam.rotation.set(-this.pitch,this.yaw,0,'YXZ');}
    else {
      const a=Math.cos(this.pitch)*30;
      const lead=Math.min(3.2,this.h/this.scale*.21);
      this.focusX=p.x-lead*Math.sin(this.yaw);this.focusZ=p.z-lead*Math.cos(this.yaw);
      cam.position.set(this.focusX+a*Math.sin(this.yaw),Math.sin(this.pitch)*30,this.focusZ+a*Math.cos(this.yaw));
      cam.lookAt(this.focusX,0,this.focusZ);
    }
    cam.updateMatrixWorld();
  }
  project(x,y,z){const v=new T.Vector3(x,y,z).project(this.camera);return {x:(v.x+1)*this.w/2,y:(1-v.y)*this.h/2,visible:Math.abs(v.z)<=1};}
  ground(x,y){
    const r=this.canvas.getBoundingClientRect(),ray=new T.Raycaster();
    ray.setFromCamera({x:2*(x-r.left)/r.width-1,y:1-2*(y-r.top)/r.height},this.camera);
    return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
  }
}
