const reduced=matchMedia('(prefers-reduced-motion: reduce)');
if(!reduced.matches && 'IntersectionObserver' in window && typeof Element.prototype.animate==='function'){
 const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting)continue;observer.unobserve(entry.target);if(reduced.matches)continue;entry.target.animate([{opacity:.45,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}],{duration:650,easing:'cubic-bezier(.2,.8,.2,1)'});}},{threshold:.12});
 document.querySelectorAll('.section-head,.project,.about>div,.connect h2,.connect .links').forEach(el=>observer.observe(el));
}
const progress=document.querySelector('.reading-progress');
let pending=false;
function update(){pending=false;const max=document.documentElement.scrollHeight-innerHeight;progress.style.transform='scaleX('+Math.min(1,Math.max(0,max>0?scrollY/max:0))+')';}
function queue(){if(!pending){pending=true;requestAnimationFrame(update);}}
addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);queue();
