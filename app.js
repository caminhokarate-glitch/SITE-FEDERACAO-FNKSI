import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
import {url,key} from './config.js';
const db=url&&key?createClient(url,key):null, app=document.querySelector('#app');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=x=>/^(https:\/\/|data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$)/i.test(x||'')?esc(x):'';
const schemas={banners:['titulo','texto','imagem','ordem','situacao'],paginas:['titulo','texto','imagem','logo'],dojos:['nome','cidade','mestre','graduacao','descricao','logo','foto','biografia'],alunos:['nome','dojo','graduacao','situacao','historico','publico'],eventos:['titulo','data','local','texto','imagem'],honras:['titulo','texto','imagem'],solicitacoes:['nome','email','telefone','dojo','texto','situacao']};
let rows=[],session=null,section='dojos';
const demo=[{id:'demo',tipo:'dojos',dados:{nome:'Dojo Exemplo (fictício)',cidade:'Barcarena – PA',mestre:'Sensei Exemplo',graduacao:'5º Dan',descricao:'Cadastro demonstrativo.'}}];
const list=t=>rows.filter(r=>t==='banners'?r.tipo==='paginas'&&r.dados.chave==='banner':r.tipo===t&&!(t==='paginas'&&r.dados.chave==='banner'));
const pic=x=>safe(x)?'<img src="'+safe(x)+'" alt="">':'';
const galleryPhotos=d=>Array.isArray(d.galeria)?d.galeria.filter(x=>typeof x==='string'&&safe(x)):[];
function homeGalleryData(){
  const home=list('paginas').find(r=>r.dados.chave==='inicio')?.dados||{};
  return {nome:'FNKSI',galeria:galleryPhotos(home)};
}
const dojoCard=r=>'<article class="card dojo-card"><div class="dojo-logo">'+(safe(r.dados.logo)?'<img src="'+safe(r.dados.logo)+'" alt="" loading="lazy">':'<span aria-hidden="true">FNKSI</span>')+'</div><h2>'+esc(r.dados.nome)+'</h2><a class="dojo-open" href="#dojo/'+esc(r.id)+'">Conhecer dojo →</a></article>';
let galleryCleanup=()=>{};
function mountGallery(d,selector,label){
  const el=document.querySelector(selector),photos=galleryPhotos(d);
  if(!el||!photos.length)return;
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,repeatCount=0;
  el.innerHTML='<div class="dojo-gallery-heading"><h2>Galeria de fotos</h2><button type="button" data-pause></button></div><div class="dojo-gallery-window" aria-label="'+esc(label)+'"><div class="dojo-gallery-track"></div></div>';
  const viewport=el.querySelector('.dojo-gallery-window'),track=el.querySelector('.dojo-gallery-track'),pause=el.querySelector('[data-pause]');
  let observer;
  function setSpeed(){
    const group=track.firstElementChild;
    if(group)track.style.setProperty('--gallery-duration',Math.max(8,group.getBoundingClientRect().width/48)+'s');
  }
  function rebuild(){
    const width=document.documentElement.clientWidth;
    viewport.style.setProperty('--gallery-width',width+'px');
    // Each photo is at least 140px wide, plus a 12px gap.
    // A complete group must be at least as wide as the visible window.
    const count=Math.max(1,Math.ceil((width+152)/(photos.length*152)));
    if(count===repeatCount){setSpeed();return}
    repeatCount=count;
    observer?.disconnect();
    const group=hidden=>'<div class="dojo-gallery-group"'+(hidden?' aria-hidden="true"':'')+'>'+Array.from({length:count},(_,copy)=>photos.map((src,i)=>'<img src="'+safe(src)+'" alt="'+(hidden||copy?'':esc('Foto '+(i+1)+' de '+(d.nome||'Dojo')))+'"'+(!hidden&&copy?' aria-hidden="true"':'')+' decoding="async">').join('')).join('')+'</div>';
    track.innerHTML=group(false)+group(true);
    setSpeed();
    if(typeof ResizeObserver==='function'){observer=new ResizeObserver(setSpeed);observer.observe(track.firstElementChild)}
  }
  function toggle(){
    el.classList.toggle('is-paused',paused);
    pause.textContent=paused?'Reproduzir':'Pausar';
    pause.setAttribute('aria-pressed',String(paused));
    if(!paused)viewport.scrollLeft=0;
  }
  pause.addEventListener('click',()=>{paused=!paused;toggle()});
  rebuild();toggle();
  window.addEventListener('resize',rebuild);
  galleryCleanup=()=>{observer?.disconnect();window.removeEventListener('resize',rebuild);galleryCleanup=()=>{}};
}
const card=r=>'<article class="card">'+pic(r.dados.imagem||r.dados.logo)+'<h2>'+esc(r.dados.titulo||r.dados.nome)+'</h2><p>'+esc(r.dados.texto||r.dados.descricao||r.dados.cidade)+'</p><p>'+esc(r.dados.data)+' '+esc(r.dados.local)+'</p>'+(r.tipo==='dojos'?'<a href="#dojo/'+esc(r.id)+'">Conhecer dojo →</a>':'')+'</article>';
async function load(){if(db){const {data,error}=await db.from('conteudo').select('*');if(error)throw error;rows=data||[];const home=rows.find(r=>r.tipo==='paginas'&&r.dados.chave==='inicio')?.dados||{};const brand=[home.logo,home.imagem].find(x=>safe(x));const headerLogo=document.querySelector('#logo');if(headerLogo&&brand)headerLogo.src=brand;}else rows=demo;}
function mountSlider(){const el=document.querySelector('#home-slider');if(!el)return;const slides=list('banners').filter(r=>r.dados.situacao==='ativo').sort((a,b)=>(Number(a.dados.ordem)||0)-(Number(b.dados.ordem)||0));if(!slides.length){const home=list('paginas').find(r=>r.dados.chave==='inicio')?.dados||{};slides.push({dados:{titulo:'Destaques FNKSI',texto:'Acompanhe as novidades e atividades da federação.',imagem:home.logo||home.imagem}},{dados:{titulo:'Faça parte da FNKSI',texto:'Conheça nossos dojos e participe das atividades da federação.'}})}let i=0,paused=false;el.className='slider';el.setAttribute('aria-label','Destaques da federação');function show(){const d=slides[i].dados;el.innerHTML='<div class="slide">'+pic(d.imagem)+'<div class="slide-copy"><h2>'+esc(d.titulo)+'</h2><p>'+esc(d.texto)+'</p></div></div>'+(slides.length>1?'<div class="slide-controls"><button aria-label="Anterior" data-prev>‹</button><span>'+(i+1)+' / '+slides.length+'</span><button aria-label="Próximo" data-next>›</button><button data-pause>'+(paused?'Reproduzir':'Pausar')+'</button></div>':'');el.querySelector('[data-prev]')?.addEventListener('click',()=>{i=(i+slides.length-1)%slides.length;show()});el.querySelector('[data-next]')?.addEventListener('click',()=>{i=(i+1)%slides.length;show()});el.querySelector('[data-pause]')?.addEventListener('click',()=>{paused=!paused;show()})}paused=matchMedia('(prefers-reduced-motion: reduce)').matches;show();if(slides.length>1)sliderTimer=setInterval(()=>{if(!el.isConnected){clearInterval(sliderTimer);return}if(!paused&&!el.matches(':hover')&&!el.contains(document.activeElement)){i=(i+1)%slides.length;show()}},5000)}
function page(t, fallback){let r=list('paginas').find(x=>x.dados.chave===t);return r?'<h1>'+esc(r.dados.titulo)+'</h1>'+pic(r.dados.imagem)+'<p>'+esc(r.dados.texto)+'</p>':'<h1>'+fallback+'</h1>';}
let sliderTimer;function render(){clearInterval(sliderTimer);galleryCleanup();let route=location.hash.slice(1)||'inicio';if(route==='admin'){admin();return}if(route.startsWith('dojo/')){let r=list('dojos').find(x=>x.id===route.slice(5));if(!r){app.textContent='Dojo não encontrado';return}let d=r.dados;app.innerHTML='<a href="#dojos">← Dojos</a><h1>'+esc(d.nome)+'</h1>'+pic(d.logo)+'<p>'+esc(d.cidade)+'</p><p>'+esc(d.descricao)+'</p><div class="card">'+pic(d.foto)+'<h2>'+esc(d.mestre)+'</h2><p>'+esc(d.graduacao)+'</p><p>'+esc(d.biografia)+'</p></div>'+(galleryPhotos(d).length?'<section id="dojo-gallery" class="dojo-gallery" aria-label="Galeria de fotos"></section>':'')+'<h2>Alunos filiados</h2>'+list('alunos').filter(a=>a.dados.dojo===r.id&&a.dados.publico==='sim'&&a.dados.situacao==='ativo').map(a=>'<div class="card">'+esc(a.dados.nome)+' · '+esc(a.dados.graduacao)+'</div>').join('');mountGallery(d,'#dojo-gallery','Fotos do dojo');return}
if(route==='dojos'){app.innerHTML=page('dojos','Dojos filiados')+'<div class="dojo-grid">'+list('dojos').map(dojoCard).join('')+'</div>';return}
if(route==='inicio'){const gallery=homeGalleryData();app.innerHTML='<div id="home-slider"></div><section class="hero">'+page('inicio','Tradição. Disciplina. União.')+'<p>Federação Nacional de Karatê Shorin-Ryu Interestilos</p><a href="#dojos">Conheça nossos dojos →</a></section>'+(gallery.galeria.length?'<section id="home-gallery" class="dojo-gallery" aria-label="Galeria de fotos da FNKSI"></section>':'')+'<h2>Eventos</h2><div class="grid">'+list('eventos').map(card).join('')+'</div>';mountSlider();mountGallery(gallery,'#home-gallery','Fotos da FNKSI');return}
if(route==='filie'){app.innerHTML=page('filie','Filie-se')+'<form id="join"><label>Nome<input name="nome" required></label><label>E-mail<input name="email" type="email" required></label><label>Telefone / WhatsApp (obrigatório)<input name="telefone" type="tel" autocomplete="tel" placeholder="(00) 90000-0000" required></label><label>Dojo<input name="dojo" required></label><label>Mensagem<textarea name="texto"></textarea></label><button>Enviar solicitação</button></form>';document.querySelector('#join').onsubmit=async e=>{e.preventDefault();if(!db)return alert('Banco de dados ainda não configurado');let dados=Object.fromEntries(new FormData(e.target));if(dados.telefone.replace(/\D/g,'').length<10||dados.telefone.replace(/\D/g,'').length>13){alert('Informe um telefone válido com DDD.');return}dados.situacao='pendente';dados.recebido_em=new Date().toISOString();let {error}=await db.from('conteudo').insert({tipo:'solicitacoes',dados});alert(error?error.message:'Solicitação enviada');if(!error)e.target.reset()};return}
app.innerHTML=page(route,({dojos:'Dojos filiados',eventos:'Eventos',honras:'Menções honrosas'})[route]||'FNKSI')+'<div class="grid">'+list(route).map(card).join('')+'</div>';}
const labels={banners:'Banners / Slider',ordem:'Ordem de exibição',paginas:'Páginas',dojos:'Dojos',alunos:'Alunos',eventos:'Eventos',honras:'Menções honrosas',solicitacoes:'Solicitações',nome:'Nome',cidade:'Cidade / UF',mestre:'Mestre responsável',graduacao:'Graduação',descricao:'Descrição',logo:'Logo (federação na página inicial ou dojo no cadastro)',foto:'Foto do mestre',biografia:'Biografia',titulo:'Título',texto:'Texto',imagem:'Imagem',chave:'Página',dojo:'Dojo',situacao:'Situação',historico:'Histórico de graduações',publico:'Exibir publicamente',data:'Data',local:'Local',email:'E-mail',telefone:'Telefone / WhatsApp'};
const statuses=['pendente','em atendimento','aguardando documentação','aprovada','recusada'];function contact(d){let n=String(d.telefone||'').replace(/\D/g,'');if(n.length===10||n.length===11)n='55'+n;return /^55\d{10,11}$/.test(n)?'<a href="https://wa.me/'+n+'" target="_blank" rel="noopener noreferrer">Conversar pelo WhatsApp</a>':''}function inbox(){app.innerHTML='<h1>Caixa de solicitações</h1><p>Secretaria de Filiações · Consulta e atualização de situação</p><button id="logout">Sair</button> <button id="refresh-inbox">Atualizar caixa</button><h2>Solicitações recebidas</h2><div id="inbox-list"></div>';document.querySelector('#logout').onclick=()=>db.auth.signOut();document.querySelector('#refresh-inbox').onclick=async()=>{try{await load();inbox()}catch(e){alert(e.message)}};const el=document.querySelector('#inbox-list');const items=list('solicitacoes').slice().sort((a,b)=>String(b.dados.recebido_em||'').localeCompare(String(a.dados.recebido_em||'')));el.innerHTML=items.map((r,i)=>'<details class="card" style="margin:12px 0"><summary style="cursor:pointer;color:#e4c77d;font-weight:bold">✉ Solicitação de filiação — '+esc(r.dados.nome)+'</summary><p><strong>De:</strong> '+esc(r.dados.nome)+' &lt;'+esc(r.dados.email)+'&gt;</p><p><strong>Telefone / WhatsApp:</strong> '+esc(r.dados.telefone||'Não informado')+' '+contact(r.dados)+'</p><p><strong>Dojo:</strong> '+esc(r.dados.dojo)+'</p><p><strong>Situação:</strong> '+esc(r.dados.situacao)+'</p><label>Nova situação<select data-status="'+i+'">'+[...new Set([r.dados.situacao||'pendente',...statuses])].map(v=>'<option '+(v===r.dados.situacao?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label><button data-save-status="'+i+'">Atualizar situação</button><p><strong>Recebida:</strong> '+esc(r.dados.recebido_em?new Date(r.dados.recebido_em).toLocaleString('pt-BR'):'Data não registrada')+'</p><hr><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(r.dados.texto)+'</p></details>').join('')||'<p>Nenhuma solicitação recebida.</p>';el.querySelectorAll('[data-save-status]').forEach(b=>b.onclick=async()=>{const i=Number(b.dataset.saveStatus),v=el.querySelector('[data-status="'+i+'"]').value;b.disabled=true;try{const {error}=await db.rpc('secretaria_atualizar_situacao',{p_id:items[i].id,p_situacao:v});if(error)throw error;await load();inbox()}catch(e){alert(e.message);b.disabled=false}});}
function admin(){if(session?.user?.app_metadata?.role==='secretaria'){inbox();return}if(!db){app.innerHTML='<h1>Painel administrativo</h1><p>Configure o Supabase para ativar o painel seguro.</p>';return}if(session&&session.user.app_metadata.role!=='admin'){app.innerHTML='<h1>Acesso restrito</h1><button id="logout">Sair</button>';document.querySelector('#logout').onclick=()=>db.auth.signOut();return}if(!session){app.innerHTML='<h1>Acesso administrativo</h1><form id="login"><input name="email" type="email" placeholder="E-mail" required><input name="password" type="password" placeholder="Senha" required><button>Entrar</button></form>';document.querySelector('#login').onsubmit=async e=>{e.preventDefault();let {error}=await db.auth.signInWithPassword(Object.fromEntries(new FormData(e.target)));if(error)alert(error.message)};return}app.innerHTML='<h1>Painel FNKSI</h1><div class="grid metrics">'+['dojos','alunos','eventos'].map(t=>'<div class="card"><small>'+labels[t]+'</small><h2>'+list(t).length+'</h2></div>').join('')+'</div><button id="logout">Sair</button><div class="admin-nav">'+['banners','galeria-principal',...Object.keys(schemas).filter(t=>t!=='banners')].map(t=>'<button data-section="'+t+'"'+(section===t?' aria-current="page"':'')+'>'+(t==='galeria-principal'?'Galeria Principal':labels[t]||t)+'</button>').join('')+'</div>'+(section==='galeria-principal'?'<h2>Galeria Principal</h2><div id="editor"></div>':'<h2>'+(labels[section]||section)+'</h2><button id="new">Novo cadastro</button><div id="editor"></div>'+list(section).map(r=>'<div class="card">'+esc(r.dados.nome||r.dados.titulo||r.id)+' <button data-edit="'+r.id+'">Editar</button><button class="danger" data-delete="'+r.id+'">Excluir</button></div>').join(''));document.querySelector('#logout').onclick=()=>db.auth.signOut();app.querySelectorAll('[data-section]').forEach(b=>b.onclick=()=>{section=b.dataset.section;admin()});if(section==='galeria-principal'){editHomeGallery();return}document.querySelector('#new').onclick=()=>edit();app.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>edit(rows.find(r=>r.id===b.dataset.edit)));app.querySelectorAll('[data-delete]').forEach(b=>b.onclick=async()=>{if(confirm('Excluir cadastro?')){let {error}=await db.from('conteudo').delete().eq('id',b.dataset.delete);if(error)alert(error.message);else{await load();admin()}}})}
const MAX_GALLERY=30;
function mountGalleryEditor(form,d){
  const photos=galleryPhotos(d).slice(),box=form.querySelector('#gallery-editor'),input=box.querySelector('[type=file]'),preview=box.querySelector('[data-preview]'),status=box.querySelector('[data-status]'),save=form.querySelector('[type=submit]');
  let busy=false;
  function refresh(){
    status.textContent=photos.length+' foto(s) cadastrada(s) • até '+MAX_GALLERY+' fotos';
    preview.innerHTML=photos.map((p,i)=>'<div class="gallery-thumb"><img src="'+safe(p)+'" alt="Foto '+(i+1)+'"><button type="button" class="danger" data-remove="'+i+'" aria-label="Remover foto '+(i+1)+'">Remover</button></div>').join('');
    input.disabled=busy||photos.length>=MAX_GALLERY;
    preview.querySelectorAll('[data-remove]').forEach(b=>{b.disabled=busy;b.onclick=()=>{photos.splice(Number(b.dataset.remove),1);refresh()}});
  }
  input.onchange=async()=>{
    if(busy)return;
    const files=Array.from(input.files);if(!files.length)return;
    if(photos.length+files.length>MAX_GALLERY){alert('Selecione até '+(MAX_GALLERY-photos.length)+' foto(s).');input.value='';return}
    busy=true;save.disabled=true;form.querySelectorAll('[data-image]').forEach(x=>x.disabled=true);refresh();status.textContent='Preparando fotos…';
    try{
      const added=[];
      for(const file of files){
        if(file.size>12000000)throw Error('Cada foto deve ter até 12 MB.');
        if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Use fotos JPG, PNG ou WebP.');
        const bmp=await createImageBitmap(file);
        try{
          const canvas=document.createElement('canvas'),scale=Math.min(1,900/Math.max(bmp.width,bmp.height));
          canvas.width=Math.max(1,Math.round(bmp.width*scale));canvas.height=Math.max(1,Math.round(bmp.height*scale));canvas.getContext('2d').drawImage(bmp,0,0,canvas.width,canvas.height);
          let encoded=canvas.toDataURL('image/webp',0.72);
          for(let quality=0.60;encoded.length>220000&&quality>=0.2;quality-=0.12)encoded=canvas.toDataURL('image/webp',quality);
          if(!safe(encoded)||encoded.length>300000)throw Error('Não foi possível compactar uma foto. Tente uma imagem menor.');
          added.push(encoded);
        }finally{bmp.close()}
      }
      photos.push(...added);
    }catch(e){alert(e.message||'Não foi possível adicionar as fotos.')}finally{busy=false;save.disabled=false;form.querySelectorAll('[data-image]').forEach(x=>x.disabled=false);input.value='';refresh()}
  };
  refresh();return {photos,isBusy:()=>busy};
}
function editHomeGallery(){
  const home=list('paginas').find(r=>r.dados.chave==='inicio')?.dados||{};
  const editor=document.querySelector('#editor');
  editor.innerHTML='<form id="edit-home-gallery"><fieldset id="gallery-editor"><legend>Fotos da página inicial</legend><label>Adicionar fotos (JPG, PNG ou WebP)<input type="file" accept="image/jpeg,image/png,image/webp" multiple></label><small>Até '+MAX_GALLERY+' fotos exclusivas desta galeria. Selecione fotos autorizadas para exibição pública. As galerias dos dojos e os banners são independentes.</small><p data-status role="status"></p><div class="gallery-thumbs" data-preview></div></fieldset><button type="submit">Salvar galeria</button><p data-save-result role="status" aria-live="polite"></p></form>';
  const form=editor.querySelector('form'),gallery=mountGalleryEditor(form,home),save=form.querySelector('[type=submit]'),field=form.querySelector('#gallery-editor'),result=form.querySelector('[data-save-result]');
  form.onsubmit=async e=>{
    e.preventDefault();if(save.disabled||gallery.isBusy())return;
    save.disabled=true;field.disabled=true;result.textContent='Salvando galeria…';
    try{
      // Fetch the current record so editing only the gallery preserves all other home fields.
      await load();
      const current=list('paginas').find(r=>r.dados.chave==='inicio');
      const dados={...(current?.dados||{chave:'inicio',titulo:'Tradição. Disciplina. União.',texto:''}),galeria:gallery.photos.slice()};
      const q=current?db.from('conteudo').update({dados}).eq('id',current.id):db.from('conteudo').insert({tipo:'paginas',dados});
      const {error}=await q;if(error)throw error;
      result.textContent='Galeria salva com sucesso.';
      try{await load()}catch{result.textContent='Galeria salva. Não foi possível atualizar a lista agora.'}
    }catch(e){result.textContent='Não foi possível salvar: '+(e.message||'Tente novamente.')}
    finally{save.disabled=false;field.disabled=false}
  };
}
function edit(r){let d=r?.dados||{},fields=schemas[section],hasGallery=section==='dojos'||section==='paginas';if(section==='paginas')fields=['chave',...fields.filter(f=>f!=='logo'||!r||d.chave==='inicio')];document.querySelector('#editor').innerHTML='<form id="edit">'+fields.map(f=>'<label>'+(labels[f]||f)+(f==='dojo'&&section==='alunos'?'<select name="dojo">'+list('dojos').map(x=>'<option value="'+esc(x.id)+'" '+(d.dojo===x.id?'selected':'')+'>'+esc(x.dados.nome)+'</option>').join('')+'</select>':f==='chave'?'<select name="chave">'+['inicio','dojos','eventos','honras','filie'].map(x=>'<option '+(d.chave===x?'selected':'')+'>'+x+'</option>').join('')+'</select>':f==='publico'?'<select name="publico"><option>nao</option><option '+(d.publico==='sim'?'selected':'')+'>sim</option></select>' :['logo','foto','imagem'].includes(f)?'<input name="'+f+'" value="'+esc(d[f])+'" placeholder="URL opcional"><input type="file" accept="image/jpeg,image/png,image/webp" data-image="'+f+'">'+pic(d[f]):f==='situacao'?'<select name="situacao">'+(section==='solicitacoes'?statuses:['ativo','inativo']).map(v=>'<option '+(d[f]===v?'selected':'')+'>'+v+'</option>').join('')+'</select>':f==='graduacao'&&section==='alunos'?'<select name="graduacao">'+[...new Set([d[f]||'Branca','Branca','Amarela','Vermelha','Laranja','Verde','Azul','Roxa','Marrom','Preta',...Array.from({length:10},(_,i)=>(i+1)+'º Dan')])].map(v=>'<option '+(d[f]===v?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select>':'<textarea name="'+f+'">'+esc(d[f])+'</textarea>')+'</label>').join('')+(hasGallery?'<fieldset id="gallery-editor"><legend>'+ (section==='dojos'?'Galeria de fotos do dojo':'Galeria de fotos da página inicial')+'</legend><label>Adicionar fotos (JPG, PNG ou WebP)<input type="file" accept="image/jpeg,image/png,image/webp" multiple></label><small>Selecione várias fotos autorizadas para exibição pública. As alterações serão gravadas ao clicar em Salvar.'+(section==='paginas'?' Esta galeria é independente dos dojos. Somente as fotos adicionadas aqui serão exibidas na página inicial.':'')+'</small><p data-status role="status"></p><div class="gallery-thumbs" data-preview></div></fieldset>':'')+'<button type="submit">Salvar</button></form>';const form=document.querySelector('#edit'),gallery=hasGallery?mountGalleryEditor(form,d):null;if(section==='paginas'){const key=form.elements.chave,field=form.querySelector('#gallery-editor');const sync=()=>{field.hidden=key.value!=='inicio'};key.addEventListener('change',sync);sync()}document.querySelectorAll('[data-image]').forEach(input=>input.onchange=async()=>{let file=input.files[0];if(!file)return;let form=input.form,button=form.querySelector('[type=submit]');button.disabled=true;const galleryInput=form.querySelector('#gallery-editor input');if(galleryInput)galleryInput.disabled=true;form.querySelectorAll('[data-image]').forEach(x=>x.disabled=true);try{if(file.size>12000000)throw Error('Imagem muito grande (máximo 12 MB)');let bmp=await createImageBitmap(file),canvas=document.createElement('canvas'),scale=Math.min(1,900/Math.max(bmp.width,bmp.height));canvas.width=Math.max(1,Math.round(bmp.width*scale));canvas.height=Math.max(1,Math.round(bmp.height*scale));canvas.getContext('2d').drawImage(bmp,0,0,canvas.width,canvas.height);form.elements[input.dataset.image].value=canvas.toDataURL('image/webp',0.78);bmp.close();}catch(e){alert(e.message)}finally{button.disabled=false;form.querySelectorAll('[data-image]').forEach(x=>x.disabled=false);if(galleryInput)galleryInput.disabled=gallery.photos.length>=MAX_GALLERY}});document.querySelector('#edit').onsubmit=async e=>{e.preventDefault();if(form.querySelector('[type=submit]').disabled||gallery?.isBusy())return;let dados=Object.fromEntries(new FormData(e.target));if(gallery&&(section==='dojos'||(section==='paginas'&&dados.chave==='inicio')))dados.galeria=gallery.photos.slice();if(section==='banners'){dados.chave='banner';if(!safe(dados.imagem)){alert('Selecione uma imagem válida.');return}}if(section==='alunos'&&dados.publico==='sim'&&!confirm('Confirma autorização para publicar nome, graduação e demais dados deste registro?'))return;if(section==='paginas'&&list('paginas').some(x=>x.id!==r?.id&&x.dados.chave===dados.chave)){alert('Esta página já existe. Use Editar.');return}if(r)dados={...r.dados,...dados};let q=r?db.from('conteudo').update({dados}).eq('id',r.id):db.from('conteudo').insert({tipo:section==='banners'?'paginas':section,dados});let {error}=await q;if(error)alert(error.message);else{await load();admin()}}}
window.addEventListener('hashchange',render);if(db)db.auth.onAuthStateChange((event,s)=>{session=s;setTimeout(async()=>{try{await load();render()}catch(e){app.textContent=e.message}},0)});try{await load();render()}catch(e){app.textContent=e.message}