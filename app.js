const stage=document.querySelector("#stage");
const loading=document.querySelector("#stageLoading");
const savedKey="family-character-studio-avatar";
const defaults={ageGroup:"child",gender:"masculino",skin:"#d99a72",hair:"#38251f",outfit:"#e8799a",hairStyle:"short",top:"hoodie",bottom:"pants",shoes:"sneakers",accessory:"none",eye:"#5b4438",expression:"smile",glasses:"none",hat:"none",background:"studio"};
const state={...defaults};
const skinNames={"#d99a72":"Natural","#f0c49b":"Claro","#a96543":"Moreno","#70432f":"Escuro","#e7b58f":"Dourado"};
const backgrounds={studio:"#edf0f5",pink:"#f8e7ed",blue:"#e6f0f8",lavender:"#eee9fa"};
const safeColor=v=>/^#[0-9a-f]{6}$/i.test(v||"")?v:"#000000";
function hairMarkup(){
 const c=safeColor(state.hair);
 const styles={
 short:`<path d="M120 164Q107 87 169 72Q238 54 279 105Q300 132 281 183Q267 155 249 143Q205 166 150 146L130 184Z" fill="${c}"/>`,
 long:`<path d="M119 167Q103 80 174 67Q250 54 284 119Q302 160 280 280L257 291L248 171Q206 146 150 151L143 285L116 272Z" fill="${c}"/>`,
 curly:`<path d="M119 173Q105 92 157 82Q166 51 197 68Q222 48 243 79Q284 79 287 132L276 186Q260 145 244 143Q190 160 147 146L128 190Z" fill="${c}"/><g fill="${c}"><circle cx="137" cy="104" r="24"/><circle cx="171" cy="78" r="25"/><circle cx="209" cy="75" r="25"/><circle cx="247" cy="94" r="24"/><circle cx="275" cy="125" r="21"/></g>`,
 spiky:`<path d="M119 168L111 113L145 132L151 75L184 112L211 63L228 113L270 82L278 150Q220 130 149 151Z" fill="${c}"/>`,
 braids:`<path d="M120 166Q109 83 174 70Q250 53 281 121L270 180Q241 137 149 150Z" fill="${c}"/><path d="M125 155Q94 198 125 250Q140 266 146 239M275 155Q306 198 275 250Q260 266 254 239" fill="none" stroke="${c}" stroke-width="19" stroke-linecap="round"/>`,
 ponytail:`<path d="M120 166Q108 84 174 70Q250 54 281 121L270 180Q241 137 149 150Z" fill="${c}"/><path d="M266 111Q317 106 302 176Q295 210 276 220" fill="none" stroke="${c}" stroke-width="24" stroke-linecap="round"/>`,
 none:""
 };
 return styles[state.hairStyle]||styles.short;
}
function outfitMarkup(){
 const c=safeColor(state.outfit);
 if(state.top==="dress")return `<path d="M154 300Q174 282 196 288L216 288Q240 282 258 301L291 433Q208 461 119 433Z" fill="${c}" stroke="#8d526c" stroke-opacity=".22" stroke-width="4"/><path d="M177 296Q207 326 237 296" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5"/>`;
 const shape=state.top==="tee"||state.top==="shirt"?
 `<path d="M155 300Q172 285 193 291L222 291Q242 285 259 301L302 335L281 375L259 360L261 434L153 434L155 360L133 375L112 335Z"`:
 `<path d="M153 298Q174 280 195 290L222 290Q245 280 262 300L309 336L284 381L261 363L263 435L151 435L153 363L130 381L105 336Z"`;
 return `${shape} fill="${c}" stroke="#754b62" stroke-opacity=".22" stroke-width="4"/>`+
 (state.top==="hoodie"?`<path d="M177 296Q207 339 239 296" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="8"/><path d="M181 359L232 359L241 390L173 390Z" fill="#000" opacity=".08"/>`:"");
}
function bottomMarkup(){
 const c=state.bottom==="skirt"?safeColor(state.outfit):"#526c9c";
 if(state.bottom==="skirt")return `<path d="M151 418Q207 434 263 418L281 527Q208 551 132 527Z" fill="${c}" stroke="#35496f" stroke-opacity=".25" stroke-width="4"/>`;
 const end=state.bottom==="shorts"?478:553;
 return `<path d="M151 416L207 425L203 ${end}L164 ${end}L151 416Z M207 425L263 416L250 ${end}L211 ${end}Z" fill="${c}" stroke="#35496f" stroke-opacity=".28" stroke-width="4"/>`;
}
function render(){
 const bg=backgrounds[state.background]||backgrounds.studio;
 const headScale={child:1.09,teen:1.035,young:1,adult:.97}[state.ageGroup]||1;
 const bodyScale={child:.94,teen:.98,young:1,adult:1.02}[state.ageGroup]||1;
 const feminine=state.gender==="feminino";
 const isChild=state.ageGroup==="child";
 const eyeScale=isChild?1.08:state.ageGroup==="adult"?.94:1;
 const lashes=feminine?"<path d=\"M156 183L150 174M165 179L163 169M244 179L247 169M253 183L260 174\" stroke=\"#49343a\" stroke-width=\"3.5\" stroke-linecap=\"round\"/>":"";
 const cheekColor=feminine?"#e98791":"#d98278";
 const noseColor=state.ageGroup==="adult"?"#98634f":"#a56f5a";
 const headTransform="translate(200 180) scale("+headScale+") translate(-200 -180)";
 const hair=hairMarkup();
 const glasses=state.glasses==="none"?"":`<g fill="none" stroke="#39343b" stroke-width="7"><circle cx="172" cy="191" r="25"/><circle cx="228" cy="191" r="25"/><path d="M197 190H203M147 185L128 180M253 185L272 180"/></g>`;
 const hat=state.hat==="none"?"":state.hat==="beanie"?`<path d="M128 117Q131 61 202 61Q270 61 273 117Z" fill="#df7897"/><path d="M128 113Q200 126 273 113" stroke="#fff" stroke-width="10" fill="none"/>`:`<path d="M126 121Q137 62 203 66Q261 65 278 121Z" fill="#5b75a5"/><path d="M197 120Q245 111 294 132Q245 148 197 132Z" fill="#465e8c"/>`;
 const expression=state.expression==="calm"?"M183 231Q202 237 221 231":state.expression==="happy"?"M177 220Q201 258 227 220":"M179 225Q201 249 225 225";
 const shoes=state.shoes==="boots"?"#51423e":state.shoes==="sandals"?"#b58a62":"#f5f0ff";
 const accessory=state.accessory==="cap"?`<path d="M128 120Q139 73 202 72Q264 72 277 120L297 135Q242 148 196 130Q158 142 110 131Z" fill="#5b75a5"/>`:"";
 stage.style.background=bg;
 stage.innerHTML=`<svg class="character-art" viewBox="0 0 400 620" role="img" aria-label="Prévia ilustrada do personagem" xmlns="http://www.w3.org/2000/svg">
 <defs><linearGradient id="skinShade" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${safeColor(state.skin)}"/><stop offset="1" stop-color="${safeColor(state.skin)}" stop-opacity=".78"/></linearGradient><filter id="softShadow" x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur stdDeviation="13"/></filter></defs>
 <ellipse cx="202" cy="568" rx="104" ry="19" fill="#56516a" opacity=".16" filter="url(#softShadow)"/>
 <g transform="translate(200 310) scale(${bodyScale}) translate(-200 -310)">
 <path d="M164 282Q200 266 236 282L251 321Q207 344 149 321Z" fill="url(#skinShade)"/>
 <path d="M153 304Q169 286 194 292L222 292Q245 286 262 304L307 342L282 384L261 365L264 527L137 527L153 365L130 384L104 342Z" fill="#d99a72" opacity="0"/>
 ${outfitMarkup()}
 <path d="M164 424L207 433L202 552L165 552Z M207 433L250 424L246 552L210 552Z" fill="${state.bottom==="skirt"?"#d99a72":"#526c9c"}" opacity=".98"/>
 ${bottomMarkup()}
 <path d="M163 540Q183 532 203 544L205 566Q183 576 151 566Q146 550 163 540ZM211 544Q235 532 252 540Q270 550 263 566Q235 576 210 566Z" fill="${shoes}" stroke="#514b5b" stroke-opacity=".18" stroke-width="4"/>
 <path d="M164 557Q183 563 202 557M216 557Q238 563 258 557" fill="none" stroke="#b7b0c2" stroke-width="4"/>
 <path d="M124 342Q105 377 120 427Q127 440 141 430L159 372M276 342Q295 377 280 427Q273 440 259 430L241 372" fill="none" stroke="url(#skinShade)" stroke-width="27" stroke-linecap="round"/>
 <path d="M120 421Q111 442 128 450Q145 452 148 430M280 421Q289 442 272 450Q255 452 252 430" fill="none" stroke="${safeColor(state.skin)}" stroke-width="20" stroke-linecap="round"/>
 <g transform="${headTransform}">
 <path d="M122 164Q115 104 157 83Q202 54 248 80Q288 105 279 171L272 221Q263 283 204 294Q145 286 132 222Z" fill="url(#skinShade)" stroke="#8a594b" stroke-opacity=".12" stroke-width="3"/>
 <ellipse cx="122" cy="202" rx="13" ry="22" fill="${safeColor(state.skin)}"/><ellipse cx="280" cy="202" rx="13" ry="22" fill="${safeColor(state.skin)}"/>
 <path d="M127 176Q111 158 119 139Q103 119 126 103Q137 71 174 73Q203 52 236 73Q280 71 286 119Q299 148 278 178Q271 144 247 135Q203 157 151 139Z" fill="${state.hair}" opacity="0"/>
 ${hair}
 <path d="M147 187Q169 169 188 187M214 187Q235 169 255 187" fill="none" stroke="${state.hair}" stroke-width="8" stroke-linecap="round"/>
 <g transform="translate(200 198) scale(${eyeScale}) translate(-200 -198)">
 <ellipse cx="172" cy="198" rx="17" ry="22" fill="#fff"/><ellipse cx="228" cy="198" rx="17" ry="22" fill="#fff"/>
 <ellipse cx="174" cy="201" rx="10" ry="14" fill="${safeColor(state.eye)}"/><ellipse cx="226" cy="201" rx="10" ry="14" fill="${safeColor(state.eye)}"/>
 <ellipse cx="176" cy="202" rx="5" ry="9" fill="#201c24"/><ellipse cx="224" cy="202" rx="5" ry="9" fill="#201c24"/>
 <circle cx="178" cy="194" r="4" fill="#fff"/><circle cx="226" cy="194" r="4" fill="#fff"/>
 ${lashes}
 </g>
 <path d="M200 203Q188 220 200 223Q209 223 211 216" fill="none" stroke="${noseColor}" stroke-width="4" stroke-linecap="round"/>
 <path d="${expression}" fill="none" stroke="#8c4d54" stroke-width="5" stroke-linecap="round"/>
 <ellipse cx="148" cy="222" rx="14" ry="7" fill="${cheekColor}" opacity=".34"/><ellipse cx="252" cy="222" rx="14" ry="7" fill="#e98b86" opacity=".34"/>
 ${glasses}${hat}${accessory}
 </g></g></svg>`;
 if(loading)loading.hidden=true;
}
function setSelected(selector,value,keyAttr){
 document.querySelectorAll(selector).forEach(el=>el.classList.toggle("selected",el.dataset[keyAttr]===value));
}
function bindSwatches(id,key){
 document.querySelectorAll(`#${id} .swatch`).forEach(btn=>btn.addEventListener("click",()=>{
 document.querySelectorAll(`#${id} .swatch`).forEach(x=>x.classList.remove("selected"));btn.classList.add("selected");state[key]=safeColor(btn.dataset.color);
 if(key==="skin")document.querySelector("#skinValue").textContent=skinNames[state.skin]||"Personalizado";render();
 }));
}
function restore(){
 try{
 const saved=JSON.parse(localStorage.getItem(savedKey)||"null");if(!saved)return;
 for(const key of Object.keys(defaults)){if(typeof saved[key]==="string")state[key]=saved[key];}
 for(const key of ["skin","hair","outfit","eye"])state[key]=safeColor(state[key]);
 if(saved.name)document.querySelector("#characterName").value=saved.name;
 document.querySelectorAll("[data-age]").forEach(b=>b.classList.toggle("active",b.dataset.age===state.ageGroup));
 document.querySelectorAll("[data-gender]").forEach(b=>b.classList.toggle("active",b.dataset.gender===state.gender));
 document.querySelectorAll(".choice-card[data-key]").forEach(card=>card.classList.toggle("selected",card.dataset.value===state[card.dataset.key]));
 [["skinSwatches","skin"],["hairSwatches","hair"],["outfitSwatches","outfit"],["eyeSwatches","eye"]].forEach(([id,key])=>setSelected(`#${id} .swatch`,state[key],"color"));
 document.querySelector("#skinValue").textContent=skinNames[state.skin]||"Personalizado";
 }catch(error){console.warn("Não foi possível restaurar o personagem.",error);}
}
bindSwatches("skinSwatches","skin");bindSwatches("hairSwatches","hair");bindSwatches("outfitSwatches","outfit");bindSwatches("eyeSwatches","eye");
document.querySelectorAll("[data-age]").forEach(button=>button.addEventListener("click",()=>{state.ageGroup=button.dataset.age;document.querySelectorAll("[data-age]").forEach(b=>b.classList.toggle("active",b===button));render();}));
document.querySelectorAll("[data-gender]").forEach(button=>button.addEventListener("click",()=>{state.gender=button.dataset.gender;document.querySelectorAll("[data-gender]").forEach(b=>b.classList.toggle("active",b===button));render();}));
document.querySelectorAll(".category-tab").forEach(tab=>tab.addEventListener("click",()=>{document.querySelectorAll(".category-tab").forEach(x=>x.classList.toggle("active",x===tab));document.querySelectorAll(".editor-section").forEach(p=>p.classList.toggle("active",p.dataset.panel===tab.dataset.tab));}));
document.querySelectorAll(".choice-card[data-key]").forEach(card=>card.addEventListener("click",()=>{const {key,value}=card.dataset;state[key]=value;document.querySelectorAll(`.choice-card[data-key="${key}"]`).forEach(c=>c.classList.toggle("selected",c===card));render();}));
document.querySelector("#resetCharacter").addEventListener("click",()=>{Object.assign(state,defaults);document.querySelectorAll("[data-age]").forEach(b=>b.classList.toggle("active",b.dataset.age==="child"));document.querySelectorAll("[data-gender]").forEach(b=>b.classList.toggle("active",b.dataset.gender==="masculino"));document.querySelectorAll(".choice-card[data-key]").forEach(c=>c.classList.toggle("selected",c.dataset.value===state[c.dataset.key]));[["skinSwatches","skin"],["hairSwatches","hair"],["outfitSwatches","outfit"],["eyeSwatches","eye"]].forEach(([id,key])=>setSelected(`#${id} .swatch`,state[key],"color"));document.querySelector("#skinValue").textContent="Natural";document.querySelector("#characterName").value="Meu personagem";document.querySelector("#saveMessage").textContent="Personagem redefinido.";render();});
document.querySelector("#saveBtn").addEventListener("click",()=>{const character={name:document.querySelector("#characterName").value.trim()||"Meu personagem",...state,updatedAt:new Date().toISOString()};try{localStorage.setItem(savedKey,JSON.stringify(character));document.querySelector("#saveMessage").textContent="Personagem salvo neste dispositivo.";}catch{document.querySelector("#saveMessage").textContent="Não foi possível salvar neste navegador.";}});
let installPrompt=null;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;const b=document.querySelector("#installBtn");if(!b)return;b.hidden=false;b.addEventListener("click",async()=>{installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;b.hidden=true;},{once:true});});
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
restore();render();
