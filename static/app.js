const $=id=>document.getElementById(id);
async function api(path,method='GET',body){const r=await fetch(path,{method,headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});if(!r.ok){const e=await r.json();throw new Error(e.detail||`Request failed (${r.status}).`);}return r.status===204?null:r.json();}
function node(tag,value,cls){const n=document.createElement(tag);n.textContent=value;if(cls)n.className=cls;return n;}
let busy=false;
async function run(work){if(busy)return;busy=true;document.querySelectorAll('button').forEach(b=>b.disabled=true);try{await work();}catch(e){$('message').textContent=e.message;$('message').className='error';}finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false);}}
function reset(){$('product-form').reset();$('id').value='';$('heading').textContent='Create product';}
function cards(target,products,editable){
 target.replaceChildren();if(!products.length)target.append(node('p','No products found.'));
 for(const p of products){const card=node('article','','card');card.append(node('h3',p.name),node('p',p.description),node('p',`${Number(p.price).toFixed(2)} PLN | Quantity: ${p.quantity}`));
 if(editable){const edit=node('button','Edit','secondary'),del=node('button','Delete','danger'),actions=node('div','','actions');edit.onclick=()=>{for(const key of ['id','name','description','price','quantity'])$(key).value=p[key];$('heading').textContent='Edit product';$('name').focus();};del.onclick=()=>{if(confirm(`Delete ${p.name}?`))run(async()=>{await api(`/api/products/${p.id}`,'DELETE');if($('id').value===String(p.id))reset();await local();$('message').className='';$('message').textContent='Product deleted.';});};actions.append(edit,del);card.append(actions);}
 target.append(card);}
}
async function local(){cards($('local-products'),await api('/api/products?'+new URLSearchParams({name:$('filter').value})),true);}
async function external(){const message=$('external-message');message.textContent='Contacting supplier...';try{const data=await api('/api/external-products');message.textContent=`${data.source}: ${data.message}`;message.className=data.available?'':'error';cards($('external-products'),data.products,false);}catch(e){message.textContent=e.message;message.className='error';$('external-products').replaceChildren();}}
$('product-form').onsubmit=e=>{e.preventDefault();run(async()=>{const id=$('id').value;await api('/api/products'+(id?`/${id}`:''),id?'PUT':'POST',{name:$('name').value.trim(),description:$('description').value.trim(),price:$('price').value,quantity:Number($('quantity').value)});reset();await local();$('message').className='';$('message').textContent=id?'Product updated.':'Product created.';});};
$('filter-form').onsubmit=e=>{e.preventDefault();run(local);};$('cancel').onclick=reset;$('refresh-external').onclick=()=>run(external);
run(async()=>{await local();});external();
