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
const geometry=new THREE.BoxGeometry(.78,.78,.78),edges=new THREE.EdgesGeometry(geometry);
const material=new THREE.MeshStandardMaterial({color:0x354729,roughness:.8,metalness:.08});
const outline=new THREE.LineBasicMaterial({color:0xc8fa75,transparent:true,opacity:.85});
const pieces=[];
for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){const block=new THREE.Group();block.add(new THREE.Mesh(geometry,material),new THREE.LineSegments(edges,outline));const target=new THREE.Vector3(x*.91,0,z*.91);block.position.copy(target).multiplyScalar(1.65);group.add(block);pieces.push({block,target});}
scene.add(new THREE.AmbientLight(0xffffff,1.2));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(3,5,4);scene.add(light);const rim=new THREE.DirectionalLight(0xc8fa75,.65);rim.position.set(-4,2,-3);scene.add(rim);
group.rotation.set(.58,-.785,0);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');let px=0,py=0,visible=true,frame=0,elapsed=0,last=0,sx=0,sy=0;
function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=Math.max(9,9/camera.aspect);camera.updateProjectionMatrix();renderer.render(scene,camera);}
let lastRender=0;
function draw(t){frame=0;if(!visible||document.hidden||reduced.matches)return;if(t-lastRender<(mobile?32:16)){frame=requestAnimationFrame(draw);return;}lastRender=t;elapsed+=last?Math.min(t-last,100):0;last=t;sx+=(px-sx)*.045;sy+=(py-sy)*.045;const phase=Math.min(1,Math.max(0,(elapsed-700)/3300));const ease=phase*phase*(3-2*phase);for(const {block,target} of pieces)block.position.copy(target).multiplyScalar(1.65-.65*ease);group.rotation.y=-.785+sx*.45;group.rotation.x=.58+sy*.35;renderer.render(scene,camera);frame=requestAnimationFrame(draw);}
function start(){if(!frame&&visible&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(draw);}
host.addEventListener('pointermove',e=>{const r=host.getBoundingClientRect();px=(e.clientX-r.left)/r.width-.5;py=(e.clientY-r.top)/r.height-.5;});
host.addEventListener('pointerleave',()=>{px=py=0;});
new ResizeObserver(resize).observe(host);new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;start();}).observe(host);document.addEventListener('visibilitychange',start);reduced.addEventListener('change',start);resize();host.classList.add('ready');canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();host.classList.remove('ready');visible=false;if(frame)cancelAnimationFrame(frame);frame=0;});canvas.addEventListener('webglcontextrestored',()=>{visible=true;resize();host.classList.add('ready');start();});start();
}catch(e){console.warn('3D scene unavailable; static fallback retained.');}
}
// Keep the static fallback visible until the page has loaded and the browser is idle.
function schedule(){if('requestIdleCallback' in window)requestIdleCallback(initialize,{timeout:2500});else setTimeout(initialize,500);}
if(document.readyState==='complete')schedule();else addEventListener('load',schedule,{once:true});
