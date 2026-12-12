import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js";
const gltfLoader = new GLTFLoader();

const stage = document.querySelector("#stage");
const loading = document.querySelector("#stageLoading");
const state = { ageGroup:"child", gender:"masculino", skin:"#d99a72", hair:"#38251f", outfit:"#e8799a", hairStyle:"short", top:"hoodie", bottom:"pants", shoes:"sneakers", accessory:"none", eye:"#5b4438", expression:"smile", glasses:"none", hat:"none", background:"studio" };
const savedKey = "family-character-studio-avatar";
const skinNames = {"#d99a72":"Natural","#f0c49b":"Claro","#a96543":"Moreno","#70432f":"Escuro","#e7b58f":"Dourado"};
let scene, camera, renderer, avatar, hairGroup;
let wardrobeGroup=null, lowerGroup=null, glassesGroup=null, hatGroup=null;
let modularAvatarRoot=null, modularManifest=null;
const modularSlots=new Map();
const modularSlotLoadVersions=new Map();
function lathePart(name, profile, color, position, parent=avatar, materialOptions={}) {
  const points=profile.map(([r,y])=>new THREE.Vector2(r,y));
  const mesh=new THREE.Mesh(new THREE.LatheGeometry(points,64),mat(color,.62,materialOptions));
  mesh.name=name;mesh.position.set(...position);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function softLimb(name, points, radii, color, parent=avatar) {
  const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const frames=path.computeFrenetFrames(32,false), vertices=[], indices=[], normals=[], uvs=[];
  const radial=16, segments=32;
  for(let i=0;i<=segments;i++){
    const t=i/segments, point=path.getPointAt(t), idx=Math.min(radii.length-1,Math.floor(t*(radii.length-1)));
    const next=Math.min(radii.length-1,idx+1), f=t*(radii.length-1)-idx, radius=THREE.MathUtils.lerp(radii[idx],radii[next],f);
    for(let j=0;j<=radial;j++){
      const a=j/radial*Math.PI*2;
      const n=frames.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i],Math.sin(a));
      vertices.push(point.x+n.x*radius,point.y+n.y*radius,point.z+n.z*radius);normals.push(n.x,n.y,n.z);uvs.push(j/radial,t);
      if(i<segments&&j<radial){const a0=i*(radial+1)+j,b=a0+radial+1;indices.push(a0,b,a0+1,b,b+1,a0+1);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(normals,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);
  const mesh=new THREE.Mesh(g,mat(color));mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function disposeGroup(group){for(const o of [...group.children])o.traverse(n=>{if(n.geometry)n.geometry.dispose();if(n.material){if(Array.isArray(n.material))n.material.forEach(m=>m.dispose());else n.material.dispose();}});group.clear();}
function buildWardrobe(){
  if(!wardrobeGroup){wardrobeGroup=new THREE.Group();avatar.add(wardrobeGroup);}
  if(!lowerGroup){lowerGroup=new THREE.Group();avatar.add(lowerGroup);}
  disposeGroup(wardrobeGroup);disposeGroup(lowerGroup);
  const c=state.outfit, dark=new THREE.Color(c).multiplyScalar(.72).getStyle(), light=new THREE.Color(c).multiplyScalar(1.18).getStyle();
  const base=[[.19,.02],[.27,.08],[.34,.24],[.39,.5],[.35,.73],[.25,.88],[.18,.91]];
  const dress=state.top==="dress";
  let profile=base.map(([r,y])=>[r+(y>.15?.025:0),y]);
  if(dress)profile=[[.19,.02],[.29,.12],[.42,.3],[.48,.58],[.4,.8],[.26,.9],[.18,.91]];
  if(state.top==="jacket"||state.top==="sweater")profile=base.map(([r,y])=>[r+(state.top==="jacket"?.045:.02),y]);
  lathePart("garment",profile,c,[0,.91,0],wardrobeGroup,{roughness:.72});
  if(state.top==="hoodie"){
    ellipsoid("hood",[.24,.22,.16],dark,[0,1.82,-.17],wardrobeGroup);
    ellipsoid("pocket",[.22,.12,.025],dark,[0,1.22,.36],wardrobeGroup);
    curve("hoodie-string-left",[[-.07,1.72,.36],[-.08,1.55,.38]],.009,"#f3eaff",wardrobeGroup);
    curve("hoodie-string-right",[[.07,1.72,.36],[.08,1.55,.38]],.009,"#f3eaff",wardrobeGroup);
  } else if(state.top==="jacket"){
    ellipsoid("jacket-panel-left",[.09,.42,.035],light,[-.12,1.43,.36],wardrobeGroup);
    ellipsoid("jacket-panel-right",[.09,.42,.035],light,[.12,1.43,.36],wardrobeGroup);
    curve("jacket-zip",[[0,1.78,.365],[0,1.5,.4],[0,1.1,.36]],.009,"#eee9ff",wardrobeGroup);
  } else if(state.top==="shirt"){
    ellipsoid("shirt-collar-left",[.11,.07,.035],"#f4f0ff",[-.09,1.78,.25],wardrobeGroup);
    ellipsoid("shirt-collar-right",[.11,.07,.035],"#f4f0ff",[.09,1.78,.25],wardrobeGroup);
    for(let y=1.55;y>1.15;y-=.13)ellipsoid("shirt-button",[.018,.018,.012],"#fff3d9",[0,y,.39],wardrobeGroup);
  }
  if(state.top!=="dress"){
    const sleeveColor=c;
    for(const side of [-1,1]){
      softLimb("garment-sleeve",[[side*.29,1.72,0],[side*.43,1.57,0],[side*.48,1.42,.01]],[.145,.13,.105],sleeveColor,wardrobeGroup);
    }
  }
  const pantColor=state.bottom==="skirt"?c:"#34324f";
  if(state.bottom==="skirt"){
    lathePart("skirt",[[.2,0],[.28,.08],[.38,.32],[.35,.42],[.22,.44]],[c][0],[0,.68,0],lowerGroup);
  } else {
    for(const side of [-1,1]){
      const short=state.bottom==="shorts";
      softLimb("trouser-leg",[[side*.19,.98,0],[side*.2,.78,0],[side*.205,short?.55:.42,.015],[side*.205,short?.53:.23,.02]],[.145,.14,.115,.105],pantColor,lowerGroup);
    }
  }
  for(const side of [-1,1]){
    if(state.shoes==="boots"){
      lathePart("boot",[[.12,0],[.15,.05],[.15,.2],[.13,.31],[.1,.34]],[ "#4a3d39" ][0],[side*.205,.25,.05],lowerGroup);
    }else if(state.shoes==="sandals"){
      ellipsoid("sandal-sole",[.18,.045,.26],"#9a7258",[side*.205,.29,.075],lowerGroup);
      softLimb("sandal-strap",[[side*.12,.34,.2],[side*.205,.38,.19],[side*.29,.34,.2]],[.025,.025,.025],"#e5c6a1",lowerGroup);
    }else{
      ellipsoid("shoe",[.19,.115,.29],"#f5f0ff",[side*.205,.34,.075],lowerGroup);
      ellipsoid("shoe-sole",[.19,.035,.27],"#bcb4d9",[side*.205,.275,.08],lowerGroup);
    }
  }
  if(state.accessory==="cap"){
    ellipsoid("cap-crown",[.34,.12,.32],c,[0,2.82,-.01],wardrobeGroup);
    ellipsoid("cap-brim",[.32,.035,.2],dark,[0,2.76,.22],wardrobeGroup);
  }
}


const mat = (color, roughness=.58, extra={}) => new THREE.MeshPhysicalMaterial({
  color, roughness, metalness:0, clearcoat:.18, clearcoatRoughness:.42, ...extra
});
function ellipsoid(name, scale, color, position, parent=avatar, options={}) {
  const geometry = new THREE.SphereGeometry(1, 48, 36);
  const p = geometry.attributes.position;
  if (options.face) {
    for (let i=0;i<p.count;i++) {
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      const cheek = Math.exp(-Math.pow((Math.abs(x)-.55)*4.2,2))*Math.exp(-Math.pow((y+.12)*2.8,2));
      const jaw = Math.exp(-Math.pow((y+.48)*2.6,2));
      const chin = Math.exp(-Math.pow(y+0.76,2)*9);
      const forehead = Math.exp(-Math.pow((y-.48)*2.4,2));
      p.setXYZ(i, x*(1+.105*cheek-.035*jaw), y + .025*chin + .018*forehead, z + .045*cheek + .012*chin);
    }
    geometry.computeVertexNormals();
  }
  const mesh = new THREE.Mesh(geometry, mat(color, options.roughness ?? .58));
  mesh.name=name; mesh.scale.set(...scale); mesh.position.set(...position);
  mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}
function capsule(name, radius, length, color, position, parent=avatar) {
  const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(radius,length,8,24),mat(color));
  mesh.name=name; mesh.position.set(...position); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}
function curve(name, points, radius, color, parent=avatar) {
  const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const mesh=new THREE.Mesh(new THREE.TubeGeometry(path,32,radius,10,false),mat(color));
  mesh.name=name; parent.add(mesh); return mesh;
}
function clearGroup(group) {
  for (const child of [...group.children]) {
    child.traverse?.(o=>{ if(o.geometry)o.geometry.dispose(); if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});
  }
  group.clear();
}
function buildHair() {
  clearGroup(hairGroup);
  const c=state.hair, style=state.hairStyle;
  if(style==="none") return;
  // A soft sculpted hair cap and individually rounded locks create a toy-like silhouette.
  ellipsoid("hair-cap",[.505,.255,.455],c,[0,2.755,-.015],hairGroup);
  if(style==="long") {
    for(const side of [-1,1]) {
      const lock=ellipsoid("hair-lock",[.145,.58,.19],c,[side*.405,2.39,-.005],hairGroup);
      lock.rotation.z=side*-.055;
      ellipsoid("hair-tip",[.15,.19,.19],c,[side*.405,2.03,-.005],hairGroup);
    }
    ellipsoid("hair-fringe",[.36,.14,.19],c,[0,2.65,.32],hairGroup);
  } else if(style==="curly") {
    for(let row=0;row<2;row++) for(let i=0;i<7;i++) {
      const a=(i/7)*Math.PI*2, r=row===0?.34:.22;
      ellipsoid("curl",[.145,.15,.145],c,[Math.cos(a)*r,2.79+row*.12,Math.sin(a)*r*.72],hairGroup);
    }
    ellipsoid("curl-front",[.2,.14,.16],c,[0,2.72,.37],hairGroup);
  } else if(style==="braids") {
    for(const side of [-1,1]){for(let i=0;i<4;i++)ellipsoid("braid-link",[.095,.13,.105],c,[side*.39,2.48-i*.15,.015],hairGroup);ellipsoid("braid-tip",[.07,.09,.08],c,[side*.39,1.84,.015],hairGroup);}
    ellipsoid("braid-cap",[.49,.22,.43],c,[0,2.75,0],hairGroup);
  } else if(style==="ponytail") {
    ellipsoid("hair-fringe",[.37,.16,.2],c,[0,2.66,.32],hairGroup);ellipsoid("ponytail",[.15,.4,.15],c,[.36,2.55,-.28],hairGroup);ellipsoid("ponytail-tip",[.16,.16,.15],c,[.36,2.18,-.28],hairGroup);
  } else if(style==="spiky") {
    for(let i=0;i<5;i++) {
      const lock=ellipsoid("hair-spike",[.105,.27,.13],c,[(i-2)*.17,2.96,.015],hairGroup);
      lock.rotation.z=(i-2)*-.16;
    }
  } else {
    ellipsoid("hair-fringe",[.37,.16,.2],c,[0,2.66,.32],hairGroup);
    ellipsoid("hair-side",[.12,.25,.15],c,[-.405,2.57,.02],hairGroup);
    ellipsoid("hair-side",[.12,.25,.15],c,[.405,2.57,.02],hairGroup);
  }
}
function buildFaceAccessories(){
  if(!glassesGroup){glassesGroup=new THREE.Group();avatar.add(glassesGroup);}
  if(!hatGroup){hatGroup=new THREE.Group();avatar.add(hatGroup);}
  disposeGroup(glassesGroup);disposeGroup(hatGroup);
  if(state.glasses!=="none"){
    const frame=state.glasses==="round"?"#4a403d":"#25252b";
    for(const side of [-1,1]){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(state.glasses==="round"?.105:.115,.014,8,36),mat(frame));
      ring.position.set(side*.185,2.405,.44);glassesGroup.add(ring);
    }
    curve("glasses-bridge",[[-.08,2.405,.445],[0,2.42,.46],[.08,2.405,.445]],.012,frame,glassesGroup);
    curve("glasses-arm-left",[[-.29,2.42,.42],[-.48,2.4,.32]],.012,frame,glassesGroup);
    curve("glasses-arm-right",[[.29,2.42,.42],[.48,2.4,.32]],.012,frame,glassesGroup);
  }
  if(state.hat==="cap"||state.hat==="beanie"){
    const color=state.hat==="cap"?"#5b75a5":"#df7897";
    ellipsoid("hat-crown",[.35,.15,.34],color,[0,2.79,-.04],hatGroup);
    if(state.hat==="cap")ellipsoid("hat-brim",[.33,.035,.2],color,[0,2.75,.2],hatGroup);
    else ellipsoid("hat-pom",[.07,.07,.07],"#f5e5e9",[0,2.95,-.03],hatGroup);
  }
}
function applyStageBackground(){
  if(!scene)return;
  const colors={studio:"#f1efed",pink:"#f8e7ed",blue:"#e6f0f8",lavender:"#eee9fa"};
  scene.background=new THREE.Color(colors[state.background]||colors.studio);
}

const modularCategoryForState={hairStyle:"hair",top:"top",bottom:"bottom",shoes:"shoes",glasses:"glasses",hat:"hat",accessory:"accessories"};
function roleGroup(name, role, color, build){
  const group=new THREE.Group();group.name=name;build(group);
  group.traverse(node=>{if(node.isMesh&&node.material){node.material.name=role;node.material.color.set(color);node.castShadow=true;node.receiveShadow=true;}});
  return group;
}
function makeStylizedBase(){
  const root=new THREE.Group();root.name="Stylized3DCharacter";avatar=root;
  const skin=state.skin;
  ellipsoid("torso",[.34,.49,.23],skin,[0,1.34,0],root);
  capsule("neck",.14,.17,skin,[0,1.83,0],root);
  ellipsoid("head",[.49,.59,.445],skin,[0,2.35,0],root,{face:true});
  for(const side of [-1,1]){
    ellipsoid("ear",[.105,.155,.09],skin,[side*.475,2.34,-.005],root);
    ellipsoid("eye-white",[.105,.145,.055],"#fffaf5",[side*.185,2.405,.395],root);
    ellipsoid("iris",[.058,.078,.027],state.eye,[side*.185,2.397,.445],root);
    ellipsoid("pupil",[.031,.05,.018],"#171522",[side*.185,2.397,.466],root);
    ellipsoid("eye-glint",[.018,.023,.012],"#ffffff",[side*.205,2.43,.481],root);
    curve("eyebrow",[[side*.285,2.555,.408],[side*.19,2.59,.438],[side*.105,2.56,.43]],.022,state.hair,root);
    capsule("arm",.105,.22,skin,[side*.46,1.52,0],root);
    ellipsoid("hand",[.12,.12,.105],skin,[side*.50,.91,.02],root);
    softLimb("leg",[[side*.2,.98,0],[side*.2,.76,0],[side*.205,.52,.01],[side*.205,.38,.02]],[.145,.13,.105,.095],skin,root);
  }
  ellipsoid("nose",[.07,.085,.075],skin,[0,2.285,.445],root);
  curve("smile",[[-.115,2.16,.422],[-.06,2.13,.445],[0,2.125,.45],[.06,2.13,.445],[.115,2.16,.422]],.014,"#874b50",root);
  ellipsoid("cheek-left",[.075,.035,.012],"#d98278",[-.29,2.235,.372],root);
  ellipsoid("cheek-right",[.075,.035,.012],"#d98278",[.29,2.235,.372],root);
  root.traverse(node=>{
    if(!node.isMesh||!node.material)return;
    const n=node.name.toLowerCase();
    node.material.name=n.includes("iris")?"eye":n.includes("eyebrow")?"hair":n.includes("eye-white")?"eye-white":n.includes("cheek")?"blush":n.includes("smile")||n.includes("pupil")||n.includes("glint")?"accent":"skin";
    node.castShadow=true;node.receiveShadow=true;
  });
  return root;
}
function makeProceduralSlot(category,value){
  const color=category==="top"?state.outfit:category==="hair"?state.hair:category==="bottom"?"#526c9c":"#f5f0ff";
  if(category==="hair"){
    if(value==="none")return new THREE.Group();
    return roleGroup("hair-slot","hair",color,g=>{
      ellipsoid("hair-cap",[.505,.255,.455],color,[0,2.755,-.015],g);
      if(value==="long"){for(const side of [-1,1])ellipsoid("hair-lock",[.145,.58,.19],color,[side*.405,2.39,-.005],g);}
      else if(value==="curly"){for(let row=0;row<2;row++)for(let i=0;i<8;i++){const angle=i/8*Math.PI*2,r=row?.22:.34;ellipsoid("curl",[.145,.15,.145],color,[Math.cos(angle)*r,2.79+row*.12,Math.sin(angle)*r*.72],g);}}
      else if(value==="braids"){for(const side of [-1,1])for(let i=0;i<4;i++)ellipsoid("braid",[.095,.13,.105],color,[side*.39,2.48-i*.15,.015],g);}
      else if(value==="ponytail")ellipsoid("ponytail",[.15,.4,.15],color,[.36,2.42,-.28],g);
      else if(value==="spiky")for(let i=0;i<5;i++){const lock=ellipsoid("spike",[.105,.27,.13],color,[(i-2)*.17,2.96,.015],g);lock.rotation.z=(i-2)*-.16;}
      else ellipsoid("fringe",[.37,.16,.2],color,[0,2.66,.32],g);
    });
  }
  if(category==="top")return roleGroup("top-slot","outfit",color,g=>{
    ellipsoid("garment-body",[.37,.49,.255],color,[0,1.36,0],g);
    for(const side of [-1,1])softLimb("sleeve",[[side*.28,1.68,0],[side*.4,1.52,0],[side*.48,1.36,.01]],[.15,.13,.11],color,g);
    if(value==="hoodie"){ellipsoid("hood",[.23,.2,.15],color,[0,1.79,-.17],g);ellipsoid("pocket",[.22,.12,.025],new THREE.Color(color).multiplyScalar(.72),[0,1.22,.25],g);}
  });
  if(category==="bottom")return roleGroup("bottom-slot","bottom",color,g=>{
    if(value==="skirt")lathePart("skirt",[[.2,0],[.28,.08],[.38,.32],[.35,.42],[.22,.44]],color,[0,.68,0],g);
    else for(const side of [-1,1])softLimb("trouser-leg",[[side*.19,.98,0],[side*.2,.78,0],[side*.205,value==="shorts"?.55:.42,.015],[side*.205,value==="shorts"?.53:.23,.02]],[.145,.14,.115,.105],color,g);
  });
  if(category==="shoes")return roleGroup("shoes-slot","shoes",color,g=>{
    for(const side of [-1,1]){ellipsoid("shoe",[.19,.115,.29],color,[side*.205,.34,.075],g);ellipsoid("sole",[.19,.035,.27],"#bcb4d9",[side*.205,.275,.08],g);}
  });
  if(category==="glasses")return roleGroup("glasses-slot","accessory","#403b4a",g=>{
    if(value!=="none"){for(const side of [-1,1]){const ring=new THREE.Mesh(new THREE.TorusGeometry(.105,.018,10,32),mat("#403b4a"));ring.position.set(side*.185,2.405,.47);g.add(ring);}curve("bridge",[[-.08,2.405,.47],[0,2.42,.48],[.08,2.405,.47]],.014,"#403b4a",g);}
  });
  if(category==="hat")return roleGroup("hat-slot","hair",state.hair,g=>{
    if(value!=="none"){ellipsoid("hat-crown",[.35,.15,.32],state.hair,[0,2.83,-.02],g);ellipsoid("hat-brim",[.38,.035,.24],state.hair,[0,2.76,.16],g);}
  });
  if(category==="accessories")return roleGroup("accessory-slot","accessory",color,g=>{
    if(value==="cap"){ellipsoid("cap-crown",[.34,.12,.32],color,[0,2.82,-.01],g);ellipsoid("cap-brim",[.32,.035,.2],new THREE.Color(color).multiplyScalar(.72),[0,2.76,.22],g);}
  });
  return new THREE.Group();
}
function disposeObject(object){
  object.traverse(node=>{if(node.geometry)node.geometry.dispose();if(node.material){const materials=Array.isArray(node.material)?node.material:[node.material];materials.forEach(material=>material.dispose());}});
}
function stateValueForCategory(category){
  return category==="hair"?state.hairStyle:category==="top"?state.top:category==="bottom"?state.bottom:category==="shoes"?state.shoes:category==="glasses"?state.glasses:category==="hat"?state.hat:state.accessory;
}
function colorForCategory(category){
  return category==="hair"?state.hair:category==="top"?state.outfit:category==="bottom"?"#526c9c":category==="shoes"?"#f5f0ff":"#403b4a";
}
function prepareLoadedPart(root,category){
  const color=colorForCategory(category);
  root.traverse(node=>{
    if(!node.isMesh)return;
    node.castShadow=true;node.receiveShadow=true;
    const source=Array.isArray(node.material)?node.material:[node.material];
    const prepared=source.map(original=>{
      const material=original.clone();
      const originalName=(original.name||"").toLowerCase();
      const isTintable=category==="top"?originalName.startsWith("top_"):
        category==="hair"?originalName.startsWith("hair_"):
        category==="bottom"?originalName.startsWith("bottom"):
        category==="shoes"?originalName.startsWith("shoes"):
        category==="accessories";
      if(isTintable){
        material.name=category==="top"?"outfit":category==="hair"?"hair":category==="bottom"?"bottom":category==="shoes"?"shoes":"accessory";
        if(material.color)material.color.set(color);
      }
      return material;
    });
    node.material=Array.isArray(node.material)?prepared:prepared[0];
  });
  return root;
}
async function loadModularSlot(category){
  if(!modularAvatarRoot)return;
  const loadVersion=(modularSlotLoadVersions.get(category)||0)+1;
  modularSlotLoadVersions.set(category,loadVersion);
  const value=stateValueForCategory(category);
  const existing=modularSlots.get(category);
  if(existing){modularAvatarRoot.remove(existing);disposeObject(existing);modularSlots.delete(category);}
  const assetPath=modularManifest?.slots?.[category]?.[value];
  let part;
  try{
    if(assetPath){
      const loaded=await gltfLoader.loadAsync("./assets/characters/stylized-child/"+assetPath);
      part=prepareLoadedPart(loaded.scene,category);
    }else{
      part=makeProceduralSlot(category,value);
    }
  }catch(error){
    console.warn("Peça 3D não carregou; usando alternativa local:",category,value,error);
    part=makeProceduralSlot(category,value);
  }
  if(modularSlotLoadVersions.get(category)!==loadVersion){disposeObject(part);return;}
  part.name="modular-slot-"+category;
  modularAvatarRoot.add(part);modularSlots.set(category,part);renderScene();
}
function findFaceMesh(root,name){
  let match=null;
  root?.traverse(node=>{if(!match&&node.isMesh&&node.name.toLowerCase()===name.toLowerCase())match=node;});
  return match;
}
async function loadModularAvatar(){
  try{
    const response=await fetch("./assets/characters/stylized-child/manifest.json",{cache:"no-cache"});
    if(!response.ok)throw new Error("Manifesto 3D não encontrado.");
    const manifest=await response.json();
    if(!manifest.staticOnly||!manifest.base)throw new Error("Manifesto 3D incompatível.");
    const loaded=await gltfLoader.loadAsync("./assets/characters/stylized-child/"+manifest.base);
    const previous=avatar;
    const replacement=prepareLoadedPart(loaded.scene,"base");
    replacement.name="Stylized3DCharacter";
    // The GLB base already contains eyes, brows, nose, smile and catchlights; do not duplicate them.
    replacement.traverse(node=>{
      if(!node.isMesh||!node.material)return;
      const materials=Array.isArray(node.material)?node.material:[node.material];
      materials.forEach(material=>{
        const name=(material.name||"").toLowerCase();
        if(name.includes("skin")&&material.color)material.color.set(state.skin);
      });
    });
    scene.remove(previous);avatar=replacement;modularAvatarRoot=replacement;modularManifest=manifest;scene.add(avatar);applyAgeProfile();
    for(const category of new Set(Object.values(modularCategoryForState)))await loadModularSlot(category);
    disposeObject(previous);renderScene();
  }catch(error){
    modularAvatarRoot=null;modularManifest=null;
    console.warn("A base 3D modular não pôde ser carregada; mantendo a prévia anterior.",error);
  }
}
function updateModularColors(){
  if(!modularAvatarRoot)return;
  modularAvatarRoot.traverse(node=>{
    if(!node.isMesh||!node.material)return;
    const materials=Array.isArray(node.material)?node.material:[node.material];
    for(const material of materials){
      const role=(material.name||"").toLowerCase();
      if(role==="skin")material.color?.set(state.skin);
      else if(role.includes("hair"))material.color?.set(state.hair);
      else if(role==="outfit")material.color?.set(state.outfit);
      else if(role==="eye"||role==="iris")material.color?.set(state.eye);
      else if(role==="bottom")material.color?.set("#526c9c");
      else if(role==="shoes")material.color?.set("#f5f0ff");
    }
  });
}

function makeAvatar() {
  avatar=new THREE.Group(); scene.add(avatar);
  const skin=state.skin, outfit=state.outfit;
  // Proportions intentionally emphasize a large expressive head and compact toy body.
  lathePart("body-base",[[.16,0],[.25,.08],[.31,.28],[.35,.55],[.31,.78],[.2,.94]],skin,[0,.91,0]);
  buildWardrobe();
  capsule("neck",.145,.18,skin,[0,1.76,0]);
  ellipsoid("head",[.49,.59,.445],skin,[0,2.35,0],avatar,{face:true});
  for(const side of [-1,1]) {
    ellipsoid("ear",[.105,.155,.09],skin,[side*.475,2.34,-.005]);
    ellipsoid("ear-inner",[.045,.085,.018],new THREE.Color(skin).multiplyScalar(.78),[side*.49,2.34,.075]);
    // Large glossy eyes, iris, pupil and catchlights.
    ellipsoid("eye-white",[.105,.145,.055],"#fffaf5",[side*.185,2.405,.395]);
    ellipsoid("iris",[.058,.078,.027],state.eye,[side*.185,2.397,.445]);
    ellipsoid("pupil",[.031,.05,.018],"#171522",[side*.185,2.397,.466]);
    ellipsoid("eye-glint",[.018,.023,.012],"#ffffff",[side*.205,2.43,.481]);
    curve("eyebrow",[[side*.285,2.555,.408],[side*.19,2.59,.438],[side*.105,2.56,.43]],.022,state.hair);
  }
  ellipsoid("nose",[.07,.085,.075],new THREE.Color(skin).multiplyScalar(1.12),[0,2.285,.445]);
  curve("smile",[[-.115,2.16,.422],[-.06,2.13,.445],[0,2.125,.45],[.06,2.13,.445],[.115,2.16,.422]],.014,"#874b50");
  ellipsoid("cheek-left",[.075,.035,.012],"#d98278",[-.29,2.235,.372]);
  ellipsoid("cheek-right",[.075,.035,.012],"#d98278",[.29,2.235,.372]);
  hairGroup=new THREE.Group(); avatar.add(hairGroup); buildHair();
  buildFaceAccessories();

  for(const side of [-1,1]) {
    const arm=new THREE.Group(); arm.name=side===1?"rightArm":"leftArm";
    arm.position.set(side*.46,1.52,0); avatar.add(arm);
    capsule("forearm",.105,.22,skin,[side*.035,-.38,.015],arm);
    ellipsoid("hand",[.12,.12,.105],skin,[side*.035,-.56,.025],arm);
    for(let f=0;f<3;f++) ellipsoid("finger",[.025,.07,.027],skin,[side*.035+(f-1)*.045,-.65,.045],arm);
  }
  for(const side of [-1,1]) {
    softLimb("leg",[[side*.2,.95,0],[side*.2,.76,0],[side*.205,.52,.01],[side*.205,.38,.02]],[.145,.13,.105,.095],skin,avatar);
  }
  buildWardrobe();
  const platform=new THREE.Mesh(new THREE.CylinderGeometry(.82,.91,.12,64),mat("#8276c6"));
  platform.position.y=.12; platform.castShadow=true; avatar.add(platform);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.73,.018,12,80),mat("#c8bdff",.35));
  ring.rotation.x=Math.PI/2; ring.position.y=.19; avatar.add(ring);
}
function recolor() {
  if(!avatar)return;
  if(modularAvatarRoot){updateModularColors();applyStageBackground();renderScene();return;}
  avatar.traverse(o=>{
    if(!o.isMesh||!o.material?.color)return;
    if(["body","shirt-panel","sleeve"].includes(o.name)) o.material.color.set(state.outfit);
    if(["body-base","neck","head","ear","ear-inner","forearm","hand","finger","nose","leg"].includes(o.name)) o.material.color.set(o.name==="ear-inner"?new THREE.Color(state.skin).multiplyScalar(.78):state.skin);
    if(o.name==="eyebrow") o.material.color.set(state.hair);
    if(o.name==="iris") o.material.color.set(state.eye);
  });
  buildHair();
  buildWardrobe();
  buildFaceAccessories();
  applyStageBackground();
  renderScene();
}
function init() {
  scene=new THREE.Scene(); scene.background=new THREE.Color("#292541");
  camera=new THREE.PerspectiveCamera(32,stage.clientWidth/stage.clientHeight,.1,100);
  camera.position.set(0,2.15,7.4); camera.lookAt(0,1.55,0);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.setSize(stage.clientWidth,stage.clientHeight);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.12;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight("#e7e2ff","#514568",2.1));
  const key=new THREE.DirectionalLight("#fff3e7",3.0); key.position.set(-3,5,4); key.castShadow=true; key.shadow.mapSize.set(1024,1024); scene.add(key);
  const fill=new THREE.DirectionalLight("#d9d3ff",1.55); fill.position.set(3,2,4); scene.add(fill);
  const rim=new THREE.DirectionalLight("#b6a8ff",2.15); rim.position.set(3,3,-3); scene.add(rim);
  const front=new THREE.DirectionalLight("#ffffff",.55); front.position.set(0,1,6); scene.add(front);
  makeAvatar(); applyAgeProfile(); applyStageBackground(); loading.hidden=true;
  loadModularAvatar();

  const resize=new ResizeObserver(()=>{if(!stage.clientWidth||!stage.clientHeight)return;camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();renderer.setSize(stage.clientWidth,stage.clientHeight);});
  resize.observe(stage); renderScene();
}
function applyAgeProfile(){
  if(!avatar)return;
  const scale={child:1,teen:1.075,young:1.13,adult:1.16}[state.ageGroup]||1;
  avatar.scale.set(scale,scale,scale);
  renderScene();
}
function applyGenderPreset(){
  const feminine=state.gender==="feminino";
  state.hairStyle=feminine?"long":"short";
  state.top=feminine?"tee":"hoodie";
  document.querySelectorAll(".choice-card[data-key]").forEach(card=>{
    if(card.dataset.key==="hairStyle"||card.dataset.key==="top")card.classList.toggle("selected",card.dataset.value===state[card.dataset.key]);
  });
  if(modularAvatarRoot){loadModularSlot("hair");loadModularSlot("top");}
  else {buildHair();buildWardrobe();}
  renderScene();
}
function renderScene() {
  if(renderer && scene && camera) renderer.render(scene,camera);
}
function bindSwatches(id,key) {
  document.querySelectorAll(`#${id} .swatch`).forEach(btn=>btn.addEventListener("click",()=>{
    document.querySelectorAll(`#${id} .swatch`).forEach(x=>x.classList.remove("selected"));
    btn.classList.add("selected");state[key]=btn.dataset.color;
    if(key==="skin")document.querySelector("#skinValue").textContent=skinNames[state.skin]||"Personalizado";
    recolor();
  }));
}
function restoreSavedCharacter() {
  try {
    const saved=JSON.parse(localStorage.getItem(savedKey)||"null");if(!saved)return;
    ["skin","hair","outfit"].forEach(k=>{if(typeof saved[k]==="string"&&/^#[0-9a-f]{6}$/i.test(saved[k]))state[k]=saved[k];});
    if(["short","curly","long","spiky","braids","ponytail","none"].includes(saved.hairStyle))state.hairStyle=saved.hairStyle;
    if(["tee","shirt","hoodie","jacket","dress","sweater"].includes(saved.top))state.top=saved.top;
    if(["pants","shorts","skirt"].includes(saved.bottom))state.bottom=saved.bottom;
    if(["sneakers","boots","sandals"].includes(saved.shoes))state.shoes=saved.shoes;
    if(["none","cap"].includes(saved.accessory))state.accessory=saved.accessory;
    if(typeof saved.eye==="string"&&/^#[0-9a-f]{6}$/i.test(saved.eye))state.eye=saved.eye;
    for(const k of ["expression","glasses","hat","background"])if(typeof saved[k]==="string")state[k]=saved[k];
    if(["child","teen","young","adult"].includes(saved.ageGroup))state.ageGroup=saved.ageGroup;
    if(["masculino","feminino"].includes(saved.gender))state.gender=saved.gender;
    if(saved.name)document.querySelector("#characterName").value=saved.name;
    document.querySelectorAll("[data-age]").forEach(b=>b.classList.toggle("active",b.dataset.age===state.ageGroup));
    document.querySelectorAll("[data-gender]").forEach(b=>b.classList.toggle("active",b.dataset.gender===state.gender));
    ["topStyle","bottomStyle","shoeStyle","accessoryStyle"].forEach((id,i)=>{const key=["top","bottom","shoes","accessory"][i];const el=document.querySelector("#"+id);if(el)el.value=state[key];});
    [["skinSwatches","skin"],["hairSwatches","hair"],["outfitSwatches","outfit"]].forEach(([id,key])=>document.querySelectorAll(`#${id} .swatch`).forEach(b=>b.classList.toggle("selected",b.dataset.color===state[key])));
    document.querySelector("#skinValue").textContent=skinNames[state.skin]||"Personalizado";
    document.querySelectorAll(".choice-card[data-key]").forEach(card=>card.classList.toggle("selected",card.dataset.value===state[card.dataset.key]));
  } catch(error){console.warn("Não foi possível restaurar o personagem salvo.",error);}
}
bindSwatches("skinSwatches","skin");bindSwatches("hairSwatches","hair");bindSwatches("outfitSwatches","outfit");bindSwatches("eyeSwatches","eye");
for(const [id,key] of [["topStyle","top"],["bottomStyle","bottom"],["shoeStyle","shoes"],["accessoryStyle","accessory"]]){const el=document.querySelector("#"+id);if(el)el.addEventListener("change",e=>{state[key]=e.target.value;if(modularAvatarRoot&&modularCategoryForState[key])loadModularSlot(modularCategoryForState[key]);else buildWardrobe();renderScene();});}
document.querySelectorAll("[data-age]").forEach(button=>button.addEventListener("click",()=>{
  state.ageGroup=button.dataset.age;
  document.querySelectorAll("[data-age]").forEach(item=>item.classList.toggle("active",item===button));
  applyAgeProfile();
}));
document.querySelectorAll("[data-gender]").forEach(button=>button.addEventListener("click",()=>{
  state.gender=button.dataset.gender;
  document.querySelectorAll("[data-gender]").forEach(item=>item.classList.toggle("active",item===button));
  applyGenderPreset();
}));
document.querySelectorAll(".category-tab").forEach(tab=>tab.addEventListener("click",()=>{
  document.querySelectorAll(".category-tab").forEach(x=>x.classList.toggle("active",x===tab));
  document.querySelectorAll(".editor-section").forEach(panel=>panel.classList.toggle("active",panel.dataset.panel===tab.dataset.tab));
}));
document.querySelectorAll(".choice-card[data-key]").forEach(card=>card.addEventListener("click",()=>{
  const key=card.dataset.key,value=card.dataset.value;state[key]=value;
  document.querySelectorAll(`.choice-card[data-key="${key}"]`).forEach(x=>x.classList.toggle("selected",x===card));
  if(key==="hairStyle") { if(modularAvatarRoot)loadModularSlot("hair");else buildHair(); }
  else if(["glasses","hat"].includes(key)){if(modularAvatarRoot)loadModularSlot(modularCategoryForState[key]);else buildFaceAccessories();}
  else if(key==="background")applyStageBackground();
  else if(key==="expression"){const smile=findFaceMesh(avatar,"smile");if(smile)smile.visible=value!=="calm";}
  else if(modularAvatarRoot&&modularCategoryForState[key])loadModularSlot(modularCategoryForState[key]);
  else buildWardrobe();
  renderScene();
}));
document.querySelector("#resetCharacter").addEventListener("click",()=>{
  Object.assign(state,{ageGroup:"child",gender:"masculino",skin:"#d99a72",hair:"#38251f",outfit:"#e8799a",hairStyle:"short",top:"hoodie",bottom:"pants",shoes:"sneakers",accessory:"none",eye:"#5b4438",expression:"smile",glasses:"none",hat:"none",background:"studio"});
  document.querySelectorAll(".swatches").forEach(group=>{const key=group.id==="skinSwatches"?"skin":group.id==="hairSwatches"?"hair":"outfit";group.querySelectorAll(".swatch").forEach(b=>b.classList.toggle("selected",b.dataset.color===state[key]));});
  document.querySelectorAll(".choice-card[data-key]").forEach(card=>card.classList.toggle("selected",card.dataset.value===state[card.dataset.key]));
  document.querySelector("#skinValue").textContent="Natural";document.querySelector("#characterName").value="Meu personagem";
  document.querySelectorAll("[data-age]").forEach(b=>b.classList.toggle("active",b.dataset.age==="child"));
  document.querySelectorAll("[data-gender]").forEach(b=>b.classList.toggle("active",b.dataset.gender==="masculino"));
  if(avatar)avatar.scale.set(1,1,1);
  document.querySelectorAll("#eyeSwatches .swatch").forEach(b=>b.classList.toggle("selected",b.dataset.color===state.eye));
  const smile=findFaceMesh(avatar,"smile");if(smile)smile.visible=true;
  if(modularAvatarRoot){for(const category of new Set(Object.values(modularCategoryForState)))loadModularSlot(category);updateModularColors();}
  else buildFaceAccessories();
  applyStageBackground();recolor();renderScene();document.querySelector("#saveMessage").textContent="Personagem redefinido."
});
document.querySelector("#saveBtn").addEventListener("click",()=>{
  const character={name:document.querySelector("#characterName").value.trim()||"Meu personagem",...state,updatedAt:new Date().toISOString()};
  try{localStorage.setItem(savedKey,JSON.stringify(character));document.querySelector("#saveMessage").textContent="Personagem salvo neste dispositivo.";}
  catch{document.querySelector("#saveMessage").textContent="Não foi possível salvar neste navegador.";}
});
let installPrompt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;const b=document.querySelector("#installBtn");b.hidden=false;b.addEventListener("click",async()=>{installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;b.hidden=true;},{once:true});});
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
restoreSavedCharacter();
try{init();}catch(err){loading.textContent="Não foi possível iniciar o 3D neste navegador. Atualize a página ou tente outro navegador.";console.error(err);}
