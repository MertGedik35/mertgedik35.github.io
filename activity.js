const projects=[['awesome-agent-skills','skills-metrics'],['awesome-python-ecosystem','python-metrics']];
const grid=document.querySelector('#activity-grid'), status=document.querySelector('#activity-status');
const records=new Map();
const api='https://api.github.com/repos/MertGedik35/';
async function get(path){const r=await fetch(api+path,{credentials:'omit'});if(!r.ok)throw Error(String(r.status));return r.json();}
function render(){
 const tr=document.documentElement.lang==='tr';document.querySelector('#activity-title').textContent=tr?'Açık kaynak hareket halinde.':'Open source in motion.';
 grid.replaceChildren();
 for(const [name,id] of projects){
 const record=records.get(name);if(!record){document.getElementById(id).textContent=tr?'Depoyu görüntüle →':'View repository →';continue;}
 const {data,release,pulls}=record;
 document.getElementById(id).textContent=data.stargazers_count+(tr?' yıldız · ':' stars · ')+data.forks_count+(tr?' çatallama →':' forks →');
 const card=document.createElement('article');card.className='activity-card';
 const title=document.createElement('h3');title.textContent=name;card.append(title);
 const metrics=document.createElement('p');metrics.textContent=data.stargazers_count+(tr?' yıldız · ':' stars · ')+data.forks_count+(tr?' çatallama':' forks');card.append(metrics);
 const label=document.createElement('p');label.textContent=tr?'Son sürüm: ':'Latest release: ';
 if(release){const link=document.createElement('a');link.href='https://github.com/MertGedik35/'+name+'/releases';link.textContent=release.tag_name;label.append(link);}else label.append('—');card.append(label);
 const heading=document.createElement('p');heading.textContent=tr?'Yakın tarihli topluluk katkıları':'Recent community contributions';card.append(heading);
 const list=document.createElement('ul');
 for(const p of pulls){const li=document.createElement('li'),link=document.createElement('a');link.href='https://github.com/MertGedik35/'+name+'/pull/'+Number(p.number);link.textContent='#'+p.number+' · '+p.title;li.append(link);list.append(li);}
 if(!pulls.length){const li=document.createElement('li');li.textContent=tr?'Gösterilecek katkı yok veya veri alınamadı.':'No contributions available to display.';list.append(li);}card.append(list);grid.append(card);
 }
 status.textContent=records.size===2?(tr?'Herkese açık GitHub verileri':'Public GitHub data'):records.size?(tr?'Bazı veriler alınamadı.':'Some data is unavailable.'):(tr?'GitHub verileri şu anda kullanılamıyor.':'GitHub data is currently unavailable.');
}
async function load(){await Promise.allSettled(projects.map(async ([name])=>{const data=await get(name);if(data.private!==false||data.visibility!=='public'||data.full_name!=='MertGedik35/'+name)return;const [release,pulls]=await Promise.all([get(name+'/releases/latest').catch(()=>null),get(name+'/pulls?state=closed&sort=updated&direction=desc&per_page=30').catch(()=>[])]);records.set(name,{data,release,pulls:pulls.filter(p=>p.merged_at&&p.user?.type==='User'&&p.user.login.toLowerCase()!=='mertgedik35').slice(0,3)});}));render();}
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});load();
