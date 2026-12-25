firebase.initializeApp(CONFIG.firebase);
const auth=firebase.auth(), db=firebase.firestore(), $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let me, products=[], cart={}, unsub, signing;
const isDealer=()=>me.role==='dealer';
const price=p=>isDealer()?p.dealerPrice:p.price;
const total=()=>Object.entries(cart).reduce((s,[id,q])=>s+price(products.find(p=>p.id===id))*q,0);
function show(html){ if(unsub){unsub();unsub=null} $('view').innerHTML=html; }

function loginView(){
  $('nav').innerHTML='';
  show(`<div class="card"><h2>Sign in</h2><input id="em" type="email" placeholder="Email"><input id="pw" type="password" placeholder="Password (6+ characters)">
  <button onclick="login()">Sign in</button><h3 style="margin-top:20px">New here?</h3><input id="nm" placeholder="Name"><input id="ph" placeholder="Phone with +91">
  <select id="rl"><option value="customer">Customer</option><option value="dealer">Dealer</option></select><button onclick="signup()">Create account</button></div>`);
}
const login=()=>auth.signInWithEmailAndPassword($('em').value,$('pw').value).catch(e=>alert(e.message));
async function signup(){
  const d={name:$('nm').value,phone:$('ph').value,email:$('em').value,role:$('rl').value,status:$('rl').value==='dealer'?'pending':'approved'};
  if(!d.name||!d.phone) return alert('Enter name and phone');
  try{ signing=true; const c=await auth.createUserWithEmailAndPassword(d.email,$('pw').value);
    await db.doc('users/'+c.user.uid).set(d); location.reload(); }
  catch(e){signing=false;alert(e.message)}
}
auth.onAuthStateChanged(async u=>{
  if(signing) return;
  if(!u) return loginView();
  me={uid:u.uid,...(await db.doc('users/'+u.uid).get()).data()};
  if(isDealer()&&me.status!=='approved') return show(`<div class="card">Dealer account is ${esc(me.status)}. Reopen the app after admin approval.<button onclick="auth.signOut()">Sign out</button></div>`);
  products=(await db.collection('products').get()).docs.map(d=>({id:d.id,...d.data()}));
  $('nav').innerHTML=['Shop:shop','Cart:cartView','Orders:orders','Service:service','Profile:profile']
    .filter(x=>!(isDealer()&&x.startsWith('Service'))).map(x=>{const[t,f]=x.split(':');return `<button onclick="${f}()">${t}</button>`}).join('');
  shop(); push();
});
function shop(){
  show(`<input id="q" placeholder="Search products" oninput="list()"><select id="cat" onchange="list()"><option value="">All categories</option>${[...new Set(products.map(p=>p.category))].map(c=>`<option>${c}</option>`).join('')}</select><p><small>${isDealer()?'Wholesale prices, minimum 5 per item':''}</small></p><div class="grid" id="list"></div>`);
  list();
}
function list(){
  $('list').innerHTML=products.filter(p=>p.name.toLowerCase().includes($('q').value.toLowerCase())&&(!$('cat').value||p.category===$('cat').value))
   .map(p=>`<div class="card"><img loading="lazy" src="${esc(p.image)}" alt="${esc(p.name)}" onclick="zoom(this.src)"><b>${esc(p.name)}</b><br>₹${price(p)}<button onclick="add('${p.id}')">Add to cart</button></div>`).join('');
}
function zoom(src){$('zoom').firstChild.src=src;$('zoom').style.display='block'}
function add(id){cart[id]=(cart[id]||0)+(isDealer()?5:1);alert('Added to cart')}
function qty(id,d){cart[id]+=d*(isDealer()?5:1);if(cart[id]<=0)delete cart[id];cartView()}
function cartView(){
  if(!Object.keys(cart).length) return show('<div class="card">Your cart is empty. Add products from Shop.</div>');
  show(Object.entries(cart).map(([id,q])=>{const p=products.find(x=>x.id===id);return `<div class="card">${esc(p.name)}<br>${q} × ₹${price(p)}<div style="display:flex;gap:8px"><button onclick="qty('${id}',-1)">−</button><button onclick="qty('${id}',1)">+</button></div></div>`}).join('')+
  `<div class="card"><b>Total ₹${total()}</b><input id="addr" placeholder="Delivery address" value="${esc(me.address)}"><small>Tap the map to set the delivery point</small><div id="map"></div><button onclick="checkout()">Pay ₹${total()}</button></div>`);
  let pin; me.geo=null;
  const map=L.map('map').setView([13.0213,80.2231],13);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap'}).addTo(map);
  map.on('click',e=>{me.geo={lat:e.latlng.lat,lng:e.latlng.lng};pin?pin.setLatLng(e.latlng):pin=L.circleMarker(e.latlng).addTo(map)});
}
function checkout(){
  const address=$('addr').value; if(!address||!me.geo) return alert('Enter the address and tap the map');
  new Razorpay({key:CONFIG.razorpayKey,amount:total()*100,currency:'INR',name:'AquaStore',prefill:{email:me.email,contact:me.phone},
    handler:async r=>{
      const items=Object.entries(cart).map(([id,q])=>{const p=products.find(x=>x.id===id);return{name:p.name,qty:q,price:price(p)}});
      const ref=await db.collection('orders').add({uid:me.uid,name:me.name,phone:me.phone,email:me.email,role:me.role,items,total:total(),address,geo:me.geo,paymentId:r.razorpay_payment_id,status:'Placed',createdAt:Date.now()});
      cart={}; orders(); notify(ref.id);
      emailjs.send(CONFIG.emailjs.serviceId,CONFIG.emailjs.templateId,{to_email:me.email,name:me.name,order_id:ref.id},{publicKey:CONFIG.emailjs.publicKey}).catch(e=>console.log(e));
    }}).open();
}
async function notify(orderId){
  fetch(CONFIG.apiUrl+'/api/notify',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+await auth.currentUser.getIdToken()},body:JSON.stringify({orderId})}).catch(e=>console.log(e));
}
function live(col,render){
  unsub=db.collection(col).where('uid','==',me.uid).onSnapshot(s=>$('rows').innerHTML=s.docs.sort((a,b)=>b.data().createdAt-a.data().createdAt).map(d=>render(d.id,d.data())).join('')||'<small>Nothing yet.</small>');
}
function orders(){
  show('<h2>Your orders</h2><div id="rows"></div>');
  live('orders',(id,o)=>`<div class="card"><b>${esc(o.status)}</b>, ₹${o.total}<br><small>ID ${id}</small><br>${o.items.map(i=>esc(i.name)+' × '+i.qty).join('<br>')}</div>`);
}
function service(){
  show('<div class="card"><h2>Book a service</h2><select id="ty"><option>Installation</option><option>Filter change</option><option>Repair</option></select><input id="dt" type="date"><input id="nt" placeholder="Describe the problem"><button onclick="book()">Book service</button></div><div id="rows"></div>');
  live('bookings',(id,b)=>`<div class="card">${esc(b.type)} on ${esc(b.date)}: <b>${esc(b.status)}</b></div>`);
}
function book(){
  if(!$('dt').value) return alert('Pick a date');
  db.collection('bookings').add({uid:me.uid,name:me.name,phone:me.phone,type:$('ty').value,date:$('dt').value,note:$('nt').value,status:'Open',createdAt:Date.now()}).then(()=>alert('Service booked'));
}
function profile(){
  show(`<div class="card"><h2>${esc(me.name)}</h2><small>${esc(me.email)}, ${me.role}</small><input id="ph" value="${esc(me.phone)}"><input id="ad" value="${esc(me.address)}" placeholder="Address"><button onclick="save()">Save profile</button><button onclick="auth.signOut()">Sign out</button></div>`);
}
function save(){me.phone=$('ph').value;me.address=$('ad').value;db.doc('users/'+me.uid).update({phone:me.phone,address:me.address}).then(()=>alert('Profile saved'))}
async function push(){
  const P=window.Capacitor?.Plugins?.PushNotifications; if(!P) return;
  await P.removeAllListeners();
  await P.addListener('registration',t=>db.doc('users/'+me.uid).update({fcmToken:t.value}));
  if((await P.requestPermissions()).receive==='granted') P.register();
}
