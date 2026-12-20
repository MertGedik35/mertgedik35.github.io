import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
const canvas=document.querySelector('#world'), host=canvas.parentElement;
try {
const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,.1,100);
camera.position.z=7;
const group=new THREE.Group();scene.add(group);
const geo=new THREE.IcosahedronGeometry(1.65,2);
const wire=new THREE.LineSegments(new THREE.WireframeGeometry(geo),new THREE.LineBasicMaterial({color:0xc8fa75,transparent:true,opacity:.37}));group.add(wire);
const core=new THREE.Mesh(new THREE.IcosahedronGeometry(1.61,1),new THREE.MeshStandardMaterial({color:0x20271a,roughness:.65,metalness:.25,flatShading:true}));group.add(core);
const orbit=new THREE.Group();group.add(orbit);
for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(2.05+i*.15,.008,6,128),new THREE.MeshBasicMaterial({color:0xc8fa75,transparent:true,opacity:.35}));ring.rotation.set(.5+i*.7,.3+i*.6,i*.4);orbit.add(ring);}
scene.add(new THREE.AmbientLight(0xc8fa75,1.2));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(3,4,5);scene.add(light);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');let px=0,py=0,visible=true,frame=0;
function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera);}
function draw(t){frame=0;if(!visible||document.hidden||reduced.matches)return;group.rotation.y=t*.00022+px*.25;group.rotation.x=.2+py*.25;orbit.rotation.z=t*.0001;renderer.render(scene,camera);frame=requestAnimationFrame(draw);}
function start(){if(!frame&&visible&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(draw);}
host.addEventListener('pointermove',e=>{const r=host.getBoundingClientRect();px=(e.clientX-r.left)/r.width-.5;py=(e.clientY-r.top)/r.height-.5;});
host.addEventListener('pointerleave',()=>{px=py=0;});
new ResizeObserver(resize).observe(host);new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;start();}).observe(host);document.addEventListener('visibilitychange',start);reduced.addEventListener('change',start);resize();host.classList.add('ready');start();
}catch(e){console.warn('3D scene unavailable; static fallback retained.');}
