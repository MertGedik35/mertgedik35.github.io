const canvas=document.querySelector('#world'), host=canvas.parentElement;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const connection=navigator.connection;
async function initialize(){
if(motion.matches||connection?.saveData)return;
try {
const THREE=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
const mobile=matchMedia('(max-width:760px)').matches;
const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:!mobile});
renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.15:1.5));
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,.1,100);
camera.position.z=9;
const group=new THREE.Group();scene.add(group);
const geo=new THREE.IcosahedronGeometry(1.65,1);
const wire=new THREE.LineSegments(new THREE.WireframeGeometry(geo),new THREE.LineBasicMaterial({color:0xc8fa75,transparent:true,opacity:.27}));group.add(wire);
const core=new THREE.Mesh(new THREE.IcosahedronGeometry(1.61,1),new THREE.MeshStandardMaterial({color:0x20271a,roughness:.48,metalness:.32,flatShading:true}));group.add(core);
const orbit=new THREE.Group();group.add(orbit);
for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(2.05+i*.15,.008,6,128),new THREE.MeshBasicMaterial({color:0xc8fa75,transparent:true,opacity:.23}));ring.rotation.set(.5+i*.7,.3+i*.6,i*.4);orbit.add(ring);}
scene.add(new THREE.AmbientLight(0xc8fa75,1.2));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(3,4,5);scene.add(light);
const rim=new THREE.DirectionalLight(0xa4bc76,2.4);rim.position.set(-4,1,-3);scene.add(rim);const fill=new THREE.DirectionalLight(0xc8fa75,.8);fill.position.set(-2,-3,2);scene.add(fill);
// Deterministic orbital field, rendered in one draw call.
const positions=[], colors=[], particleCount=mobile?180:420;
const tint=new THREE.Color(0xc8fa75), neutral=new THREE.Color(0x8a9187);
for(let i=0;i<particleCount;i++){
 const a=i*2.39996323, y=1-2*(i+.5)/particleCount, r=2.5+.65*(.5+.5*Math.sin(i*17.13)), q=Math.sqrt(1-y*y);
 positions.push(r*q*Math.cos(a),r*y,r*q*Math.sin(a));
 const c=i%5===0?tint:neutral;colors.push(c.r,c.g,c.b);
}
const fieldGeometry=new THREE.BufferGeometry();
fieldGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
fieldGeometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
const field=new THREE.Points(fieldGeometry,new THREE.PointsMaterial({size:.025,vertexColors:true,transparent:true,opacity:.65,depthWrite:false}));
scene.add(field);
// A deterministic constellation: connected nodes orbit the central system.
const nodes=[], links=[], nodeCount=mobile?24:48;
for(let i=0;i<nodeCount;i++){
 const a=i*2.39996323,y=1-2*(i+.5)/nodeCount,q=Math.sqrt(1-y*y),r=2.35+.35*Math.sin(i*4.1);
 nodes.push(new THREE.Vector3(r*q*Math.cos(a),r*y,r*q*Math.sin(a)));
}
for(let i=0;i<nodes.length;i++){
 const nearest=nodes.map((v,j)=>({j,d:nodes[i].distanceToSquared(v)})).filter(x=>x.j!==i).sort((a,b)=>a.d-b.d).slice(0,3);
 for(const {j} of nearest){if(j>i)links.push(...nodes[i].toArray(),...nodes[j].toArray());}
}
const network=new THREE.Group();
const linkGeometry=new THREE.BufferGeometry();
linkGeometry.setAttribute('position',new THREE.Float32BufferAttribute(links,3));
network.add(new THREE.LineSegments(linkGeometry,new THREE.LineBasicMaterial({color:0xa4bc76,transparent:true,opacity:.38})));
const nodeGeometry=new THREE.BufferGeometry().setFromPoints(nodes);
network.add(new THREE.Points(nodeGeometry,new THREE.PointsMaterial({color:0xc8fa75,size:.075,transparent:true,opacity:.9,depthWrite:false})));
group.add(network);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');let px=0,py=0,visible=true,frame=0,elapsed=0,last=0,sx=0,sy=0;
function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=Math.max(9,9/camera.aspect);camera.updateProjectionMatrix();renderer.render(scene,camera);}
let lastRender=0;
function draw(t){frame=0;if(!visible||document.hidden||reduced.matches)return;if(t-lastRender<(mobile?32:16)){frame=requestAnimationFrame(draw);return;}lastRender=t;elapsed+=last?Math.min(t-last,100):0;last=t;sx+=(px-sx)*.045;sy+=(py-sy)*.045;group.rotation.y=elapsed*.00022+sx*.55;group.rotation.x=.2+sy*.55;orbit.rotation.z=elapsed*.0001;network.rotation.y=-elapsed*.00012;network.rotation.z=.15*Math.sin(elapsed*.0003);field.rotation.y=-elapsed*.00006+sx*.12;field.rotation.x=sy*.12;renderer.render(scene,camera);frame=requestAnimationFrame(draw);}
function start(){if(!frame&&visible&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(draw);}
host.addEventListener('pointermove',e=>{const r=host.getBoundingClientRect();px=(e.clientX-r.left)/r.width-.5;py=(e.clientY-r.top)/r.height-.5;});
host.addEventListener('pointerleave',()=>{px=py=0;});
new ResizeObserver(resize).observe(host);new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;start();}).observe(host);document.addEventListener('visibilitychange',start);reduced.addEventListener('change',start);resize();host.classList.add('ready');canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();host.classList.remove('ready');visible=false;if(frame)cancelAnimationFrame(frame);frame=0;});canvas.addEventListener('webglcontextrestored',()=>{visible=true;resize();host.classList.add('ready');start();});start();
}catch(e){console.warn('3D scene unavailable; static fallback retained.');}
}
// Keep the static fallback visible until the page has loaded and the browser is idle.
function schedule(){if('requestIdleCallback' in window)requestIdleCallback(initialize,{timeout:2500});else setTimeout(initialize,500);}
if(document.readyState==='complete')schedule();else addEventListener('load',schedule,{once:true});
