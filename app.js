import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const stage=document.querySelector("#stage");
const loading=document.querySelector("#stageLoading");
const errorBox=document.querySelector("#stageError");
const state={type:"male",hair:"#ffffff",eyes:"#ffffff",height:100};
const savedKey="family-character-studio-avatar-v2";
const hairNames={"#ffffff":"Original","#3b241b":"Castanho","#171717":"Preto","#c88a43":"Loiro","#a84f42":"Ruivo","#7565c9":"Roxo"};
let scene,camera,renderer,clock,avatar,mixer,activeModel,rootHeight=1,waving=false,waveStart=0;
let hairMaterials=[],eyeMaterials=[],waveBone=null,forearmBone=null,baseWave=null,baseForearm=null;
const modelUrls={
  male:"https://raw.githubusercontent.com/olccamy/CanvasPro/master/assets/characters/quaternius/universal-base/Superhero_Male_FullBody.gltf",
  female:"https://raw.githubusercontent.com/olccamy/CanvasPro/master/assets/characters/quaternius/universal-base/Superhero_Female_FullBody.gltf"
};

function initScene(){
  scene=new THREE.Scene();
  scene.background=new THREE.Color("#27233f");
  camera=new THREE.PerspectiveCamera(34,stage.clientWidth/stage.clientHeight,.1,100);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
  renderer.setSize(stage.clientWidth,stage.clientHeight);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.15;
  stage.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight("#e7e3ff","#665b79",2.1));
  const key=new THREE.DirectionalLight("#fff0dd",3.1);key.position.set(-3,5,4);scene.add(key);
  const fill=new THREE.DirectionalLight("#9c91ff",1.8);fill.position.set(3,3,-3);scene.add(fill);
  const rim=new THREE.PointLight("#f2c8a2",.8,10);rim.position.set(0,3,-2);scene.add(rim);
  const floor=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.18,.13,64),new THREE.MeshStandardMaterial({color:"#7770a6",roughness:.82}));
  floor.position.y=-.07;scene.add(floor);
  clock=new THREE.Clock();
  const resize=new ResizeObserver(()=>{
    if(!camera||!renderer)return;
    camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();
    renderer.setSize(stage.clientWidth,stage.clientHeight);
  });
  resize.observe(stage);
  bindOrbit(renderer.domElement);
  animate();
}
function bindOrbit(canvas){
  const pointers=new Map();let lastX=0,lastY=0,lastPinch=0;
  canvas.addEventListener("pointerdown",e=>{
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);
    if(pointers.size===1){lastX=e.clientX;lastY=e.clientY;}
    if(pointers.size===2){const p=[...pointers.values()];lastPinch=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);}
  });
  canvas.addEventListener("pointermove",e=>{
    if(!pointers.has(e.pointerId)||!avatar)return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===1){avatar.rotation.y+=(e.clientX-lastX)*.008;avatar.rotation.x=THREE.MathUtils.clamp(avatar.rotation.x+(e.clientY-lastY)*.0015,-.12,.12);lastX=e.clientX;lastY=e.clientY;}
    else if(pointers.size===2){const p=[...pointers.values()];const d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);if(lastPinch)camera.position.z=THREE.MathUtils.clamp(camera.position.z+(lastPinch-d)*.012,2.7,6.5);lastPinch=d;}
  });
  const end=e=>{pointers.delete(e.pointerId);if(pointers.size<2)lastPinch=0;if(pointers.size===1){const p=[...pointers.values()][0];lastX=p.x;lastY=p.y;}};
  canvas.addEventListener("pointerup",end);canvas.addEventListener("pointercancel",end);
  canvas.addEventListener("wheel",e=>{camera.position.z=THREE.MathUtils.clamp(camera.position.z+e.deltaY*.006,2.7,6.5);},{passive:true});
}
function fitModel(model){
  const box=new THREE.Box3().setFromObject(model);
  const size=box.getSize(new THREE.Vector3());
  const center=box.getCenter(new THREE.Vector3());
  rootHeight=size.y||2;
  model.position.x-=center.x;
  model.position.z-=center.z;
  model.position.y-=box.min.y;
  const targetY=rootHeight*.48;
  camera.position.set(0,rootHeight*.55,rootHeight*2.65);
  camera.lookAt(0,targetY,0);
}
function collectMaterials(model){
  hairMaterials=[];eyeMaterials=[];waveBone=null;forearmBone=null;
  model.traverse(o=>{
    if(o.isMesh){
      o.castShadow=true;o.receiveShadow=true;
      const mats=Array.isArray(o.material)?o.material:[o.material];
      for(const m of mats){
        if(m.name?.startsWith("MI_Hair"))hairMaterials.push(m);
        if(m.name==="MI_Eyes")eyeMaterials.push(m);
      }
    }
    if(o.isBone){
      if(o.name==="upperarm_r")waveBone=o;
      if(o.name==="lowerarm_r")forearmBone=o;
    }
  });
  baseWave=waveBone?.rotation.clone()||null;
  baseForearm=forearmBone?.rotation.clone()||null;
  applyColors();
}
function applyColors(){
  for(const m of hairMaterials)m.color.set(state.hair);
  for(const m of eyeMaterials)m.color.set(state.eyes);
}
async function loadCharacter(type){
  document.querySelector("#stageStatus").textContent="CARREGANDO MODELO";
  loading.hidden=false;loading.textContent="Preparando o personagem 3D…";errorBox.hidden=true;
  const loader=new GLTFLoader();
  try{
    const gltf=await loader.loadAsync(modelUrls[type]);
    if(avatar){scene.remove(avatar);avatar.traverse(o=>{if(o.isMesh){o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();}});}
    avatar=gltf.scene;
    avatar.rotation.set(0,0,0);
    avatar.scale.setScalar(state.height/100);
    scene.add(avatar);
    activeModel=type;
    collectMaterials(avatar);
    fitModel(avatar);
    avatar.scale.setScalar(state.height/100);
    document.querySelector("#stageStatus").textContent="ESTÚDIO 3D";
    loading.hidden=true;
  }catch(err){
    console.error("Falha ao carregar modelo 3D:",err);
    loading.hidden=true;errorBox.hidden=false;
    document.querySelector("#stageStatus").textContent="MODELO INDISPONÍVEL";
  }
}
function animate(){
  requestAnimationFrame(animate);
  const t=clock?.getElapsedTime()||0;
  if(avatar){
    avatar.position.y=Math.sin(t*1.35)*.012;
    if(waving&&waveBone&&baseWave){
      const elapsed=t-waveStart;
      if(elapsed<2.4){
        waveBone.rotation.z=baseWave.z+Math.sin(elapsed*10)*.52;
        waveBone.rotation.x=baseWave.x-.72;
        if(forearmBone&&baseForearm){forearmBone.rotation.x=baseForearm.x-.35;forearmBone.rotation.z=baseForearm.z+.18;}
      }else{
        waveBone.rotation.copy(baseWave);if(forearmBone&&baseForearm)forearmBone.rotation.copy(baseForearm);waving=false;
      }
    }
  }
  renderer?.render(scene,camera);
}
function bindSwatches(id,key){
  document.querySelectorAll("#"+id+" .swatch").forEach(btn=>btn.addEventListener("click",()=>{
    document.querySelectorAll("#"+id+" .swatch").forEach(x=>x.classList.remove("selected"));
    btn.classList.add("selected");state[key]=btn.dataset.color;applyColors();
    if(key==="hair")document.querySelector("#hairValue").textContent=hairNames[state.hair]||"Personalizado";
  }));
}
function restoreSaved(){
  try{
    const saved=JSON.parse(localStorage.getItem(savedKey)||"null");if(!saved)return;
    if(["male","female"].includes(saved.type))state.type=saved.type;
    if(typeof saved.hair==="string")state.hair=saved.hair;
    if(typeof saved.eyes==="string")state.eyes=saved.eyes;
    if(Number.isFinite(saved.height))state.height=THREE.MathUtils.clamp(saved.height,85,115);
    if(saved.name)document.querySelector("#characterName").value=saved.name;
    document.querySelector("#characterType").value=state.type;
    document.querySelector("#heightRange").value=state.height;
    document.querySelector("#heightValue").textContent=state.height+"%";
    for(const [id,key] of [["hairSwatches","hair"],["eyeSwatches","eyes"]])document.querySelectorAll("#"+id+" .swatch").forEach(b=>b.classList.toggle("selected",b.dataset.color===state[key]));
    document.querySelector("#hairValue").textContent=hairNames[state.hair]||"Personalizado";
  }catch(err){console.warn("Não foi possível restaurar o personagem salvo.",err);}
}
bindSwatches("hairSwatches","hair");bindSwatches("eyeSwatches","eyes");
document.querySelector("#characterType").addEventListener("change",e=>{state.type=e.target.value;loadCharacter(state.type);});
document.querySelector("#heightRange").addEventListener("input",e=>{
  state.height=Number(e.target.value);document.querySelector("#heightValue").textContent=state.height+"%";
  if(avatar)avatar.scale.setScalar(state.height/100);
});
document.querySelector("#waveBtn").addEventListener("click",()=>{if(!waveBone){document.querySelector("#saveMessage").textContent="A animação ainda não está disponível para este modelo.";return;}waving=true;waveStart=clock.getElapsedTime();});
document.querySelector("#resetView").addEventListener("click",()=>{if(avatar){avatar.rotation.set(0,0,0);fitModel(avatar);avatar.scale.setScalar(state.height/100);}});
document.querySelector("#saveBtn").addEventListener("click",()=>{
  const data={name:document.querySelector("#characterName").value.trim()||"Meu personagem",...state,updatedAt:new Date().toISOString()};
  try{localStorage.setItem(savedKey,JSON.stringify(data));document.querySelector("#saveMessage").textContent="Personagem salvo neste dispositivo.";}
  catch{document.querySelector("#saveMessage").textContent="Não foi possível salvar neste navegador.";}
});
let installPrompt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;const b=document.querySelector("#installBtn");b.hidden=false;b.addEventListener("click",async()=>{installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;b.hidden=true;},{once:true});});
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(err=>console.warn("PWA indisponível:",err)));
restoreSaved();
try{initScene();loadCharacter(state.type);}catch(err){console.error(err);loading.textContent="Não foi possível iniciar o estúdio 3D neste navegador.";}
