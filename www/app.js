firebase.initializeApp(CONFIG.firebase);
const auth=firebase.auth(), db=firebase.firestore(), $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let me, products=[], cart={}, unsub, signing;
const isDealer=()=>me.role==='dealer';
const price=p=>isDealer()?p.dealerPrice:p.price;
const total=()=>Object.entries(cart).reduce((s,[id,q])=>s+price(products.find(p=>p.id===id))*q,0);
function show(html){ if(unsub){unsub();unsub=null} $('view').innerHTML=html; }

function loginView(mode='welcome'){
  $('nav').innerHTML='';
  if(mode==='welcome') return show(`<section class="landing-hero"><div class="landing-copy"><span class="eyebrow">WELCOME TO AQUASTORE</span><h1>Refresh your home.<br><em>Live a little lighter.</em></h1><p>Thoughtful water essentials, easy ordering, and helpful service in one place.</p><div class="landing-actions"><button class="landing-primary" onclick="loginView('signin')">Sign in <span>→</span></button><button class="landing-secondary" onclick="loginView('signup')">Create account</button></div><small>Already have an account? Sign in to continue shopping.</small></div><div class="landing-visual" aria-hidden="true"><div class="landing-orbit orbit-a"></div><div class="landing-orbit orbit-b"></div><div class="landing-waterdrop">A</div><span class="landing-spark spark-a">✦</span><span class="landing-spark spark-b">✧</span><div class="landing-stamp">A FRESH<br>START</div></div></section><section class="landing-features" id="features"><div class="landing-section-title"><span class="eyebrow">MADE FOR EVERYDAY LIFE</span><h2>Everything you need, in one place</h2></div><div class="feature-grid"><article class="feature-card"><span class="feature-icon">◉</span><h3>Find your essentials</h3><p>Browse a considered range of water and home care products.</p></article><article class="feature-card"><span class="feature-icon">↗</span><h3>Order with ease</h3><p>Search, compare, and place an order from your phone.</p></article><article class="feature-card"><span class="feature-icon">⌁</span><h3>Get help when needed</h3><p>Book installation, filter changes, or repair service.</p></article></div></section><footer class="site-footer"><a class="footer-brand" href="#" onclick="window.scrollTo({top:0,behavior:'smooth'});return false"><span class="brand-mark">A</span><span>Aqua<span class="brand-light">Store</span></span></a><p>Thoughtful essentials for a fresher everyday.</p><div class="footer-links" aria-label="Footer links"><a href="#" onclick="window.scrollTo({top:0,behavior:'smooth'});return false">Home</a><a href="#features">Features</a><a href="#" onclick="loginView('signin');return false">Sign in</a><a href="#" onclick="loginView('signup');return false">Create account</a></div><small>© ${new Date().getFullYear()} AquaStore</small></footer>`);
  const isSignup=mode==='signup';
  show(`<section class="auth-layout"><div class="auth-aside"><span class="eyebrow">AQUASTORE</span><h1>${isSignup?'A fresher routine starts here.':'Welcome back.'}</h1><p>${isSignup?'Create your account to explore essentials and manage your orders.':'Sign in to shop, track orders, and manage your services.'}</p></div><div class="auth-card"><button class="auth-back" onclick="loginView('welcome')">⌂ &nbsp; Back to Home</button><span class="eyebrow">${isSignup?'GET STARTED':'YOUR ACCOUNT'}</span><h2>${isSignup?'Create account':'Sign in'}</h2><p class="auth-intro">${isSignup?'Enter your details to get started.':'Enter your email and password to continue.'}</p><div id="authMessage" class="auth-message" role="alert" hidden></div>${isSignup?'<label for="nm">Your name</label><input id="nm" placeholder="Name"><label for="ph">Phone number</label><input id="ph" placeholder="Phone with +91">':''}<label for="em">Email address</label><input id="em" type="email" placeholder="you@example.com"><label for="pw">Password</label><input id="pw" type="password" placeholder="Password (6+ characters)">${!isSignup?'<a class="auth-forgot" href="#" onclick="resetPassword();return false">Forgot password?</a>':''}${isSignup?'<label for="rl">Account type</label><select id="rl" onchange="toggleDealerFields()"><option value="customer">Customer</option><option value="dealer">Dealer</option></select><section id="dealerFields" class="dealer-fields" hidden><div class="dealer-fields-heading"><span class="eyebrow">DEALER VERIFICATION</span><p>All fields below are required except GSTIN. Your account will be reviewed before dealer access is enabled.</p></div><label for="businessProofType">Business proof type</label><select id="businessProofType"><option value="">Select a document type</option><option>GST certificate</option><option>Shop &amp; Establishment certificate</option><option>Other suitable business document</option></select><small class="dealer-upload-help">Choose the business proof type for admin review. No file upload is required.</small><label for="businessAddress">Business address</label><textarea id="businessAddress" rows="3" placeholder="Registered business address"></textarea><label for="shopLocation">Shop location</label><input id="shopLocation" placeholder="Shop address, area, and city"><label for="gstin">GSTIN <span class="optional-label">(if applicable)</span></label><input id="gstin" placeholder="15 character GSTIN" maxlength="15" autocapitalize="characters"></section>':''}<button class="auth-submit" onclick="${isSignup?'signup()':'login()'}">${isSignup?'Create account':'Sign in'} <span>→</span></button><p class="auth-switch">${isSignup?'Already have an account? <a onclick="loginView(\'signin\')">Sign in</a>':'New to AquaStore? <a onclick="loginView(\'signup\')">Create an account</a>'}</p></div></section>`);
  $('view').querySelectorAll('input,select,textarea').forEach(field=>{field.addEventListener('input',clearAuthMessage);field.addEventListener('change',clearAuthMessage)});
}
function toggleDealerFields(){
  const fields=$('dealerFields');
  if(fields) fields.hidden=$('rl').value!=='dealer';
  clearAuthMessage();
}
function clearAuthMessage(){
  const message=$('authMessage');
  if(message){message.textContent='';message.hidden=true;message.classList.remove('success')}
}
function showAuthError(text,fieldId,kind='error'){
  const message=$('authMessage');
  if(message){message.textContent=text;message.hidden=false;message.classList.toggle('success',kind==='success')}
  const field=fieldId&&$(fieldId);
  if(field){field.focus();field.scrollIntoView({block:'nearest',behavior:'smooth'})}
}
const validEmail=email=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
function authErrorMessage(e){
  if(e.code==='auth/invalid-credential'||e.code==='auth/wrong-password'||e.code==='auth/user-not-found') return 'Email or password is incorrect, or this account has not been created in AquaStore. Check your details or use Forgot password.';
  if(e.code==='auth/invalid-email') return 'Enter a valid email address.';
  if(e.code==='auth/too-many-requests') return 'Too many sign-in attempts. Wait a little, then try again or reset your password.';
  return e.message||'Could not sign in. Please try again.';
}
async function login(){
  const email=$('em').value.trim(), password=$('pw').value;
  if(!email) return showAuthError('Enter your email address.','em');
  if(!validEmail(email)) return showAuthError('Enter a valid email address, such as name@example.com.','em');
  if(!password) return showAuthError('Enter your password.','pw');
  try{await auth.signInWithEmailAndPassword(email,password)}catch(e){showAuthError(authErrorMessage(e),e.code==='auth/invalid-email'?'em':'pw')}
}
async function resetPassword(){
  const email=$('em').value.trim();
  if(!email) return showAuthError('Enter your account email first, then choose Forgot password.','em');
  if(!validEmail(email)) return showAuthError('Enter a valid email address.','em');
  try{await auth.sendPasswordResetEmail(email);showAuthError('If an AquaStore account exists for that email, Firebase sent a password reset link. Check your inbox and spam folder.',undefined,'success')}
  catch(e){showAuthError(e.code==='auth/invalid-email'?'Enter a valid email address.':e.message,'em')}
}
async function signup(){
  const role=$('rl').value, d={name:$('nm').value.trim(),phone:$('ph').value.trim(),email:$('em').value.trim(),role,status:role==='dealer'?'pending':'approved'};
  const password=$('pw').value;
  if(!d.name) return showAuthError('Enter your name.','nm');
  if(d.name.length<2) return showAuthError('Name must be at least 2 characters.','nm');
  const phoneDigits=d.phone.replace(/\D/g,'');
  if(!d.phone) return showAuthError('Enter your phone number.','ph');
  if(phoneDigits.length<10||phoneDigits.length>15) return showAuthError('Enter a valid phone number with 10 to 15 digits.','ph');
  if(!d.email) return showAuthError('Enter your email address.','em');
  if(!validEmail(d.email)) return showAuthError('Enter a valid email address, such as name@example.com.','em');
  if(!password) return showAuthError('Create a password.','pw');
  if(password.length<6) return showAuthError('Password must be at least 6 characters.','pw');
  let createdUser;
  if(role==='dealer'){
    d.businessAddress=$('businessAddress').value.trim();
    d.shopLocation=$('shopLocation').value.trim();
    d.gstin=$('gstin').value.trim().toUpperCase();
    d.businessProofType=$('businessProofType').value;
    if(!d.businessProofType) return showAuthError('Select your business proof type.','businessProofType');
    if(!d.businessAddress) return showAuthError('Enter your business address.','businessAddress');
    if(!d.shopLocation) return showAuthError('Enter your shop location.','shopLocation');
    if(d.gstin&&!/^[A-Z0-9]{15}$/.test(d.gstin)) return showAuthError('GSTIN must contain 15 letters and numbers, or leave it blank if not applicable.','gstin');
  }
  try{
    signing=true;
    createdUser=await auth.createUserWithEmailAndPassword(d.email,password);
    await db.doc('users/'+createdUser.user.uid).set(d);
    location.reload();
  }
  catch(e){
    let accountRemoved=true;
    if(createdUser?.user) try{await createdUser.user.delete()}catch{accountRemoved=false}
    signing=false;
    const messages={
      'auth/email-already-in-use':'An account already uses this email. Sign in or reset its password.',
      'auth/invalid-email':'Enter a valid email address.',
      'auth/weak-password':'Password must be at least 6 characters.',
      'permission-denied':'Account creation was blocked by Firestore rules. Publish the latest firestore.rules, then try again.'
    };
    const message=messages[e.code]||e.message||'Account creation failed. Please try again.';
    showAuthError(message+(createdUser&&!accountRemoved?' The Firebase login may still exist without a dealer record; contact the administrator to remove it before retrying.':''),e.code==='auth/email-already-in-use'?'em':undefined);
  }
}
auth.onAuthStateChanged(async u=>{
  if(signing) return;
  if(!u) return loginView();
  me={uid:u.uid,...(await db.doc('users/'+u.uid).get()).data()};
  if(isDealer()&&me.status!=='approved') return show(`<div class="card">Dealer account is ${esc(me.status)}. Reopen the app after admin approval.<button onclick="auth.signOut()">Sign out</button></div>`);
  products=(await db.collection('products').get()).docs.map(d=>({id:d.id,...d.data()}));
  $('nav').innerHTML=['Shop:shop','Cart:cartView','Orders:orders','Service:service','Profile:profile']
    .filter(x=>!(isDealer()&&x.startsWith('Service'))).map(x=>{const[t,f]=x.split(':');return `<button data-screen="${f}" onclick="${f}()">${t}</button>`}).join('');
  shop(); push();
});
function shop(){
  setNavActive('shop');
  show(`<section class="welcome"><div class="welcome-copy"><span class="eyebrow">A BETTER WAY TO HYDRATE</span><h1>Make every drop<br><em>count.</em></h1><p>Find the right water essentials for a fresher, healthier home.</p><a class="browse-link" href="#catalog">Explore the collection <span>↓</span></a></div><div class="water-art" aria-hidden="true"><span class="art-sun"></span><span class="art-ripple ripple-one"></span><span class="art-ripple ripple-two"></span><span class="art-drop">A</span><span class="art-caption">REFRESH<br>YOUR ROUTINE</span></div></section><section class="catalog" id="catalog"><div class="section-heading"><div><span class="eyebrow">THOUGHTFULLY SELECTED</span><h2>Shop essentials</h2></div><span class="product-count">${products.length} products</span></div><div class="filters"><label class="search-box"><span>⌕</span><input id="q" placeholder="Search products" oninput="list()" aria-label="Search products"></label><select id="cat" onchange="list()" aria-label="Filter by category"><option value="">All categories</option>${[...new Set(products.map(p=>p.category))].map(c=>`<option>${c}</option>`).join('')}</select></div><p class="shop-note"><small>${isDealer()?'Wholesale prices · minimum 5 per item':'Quality picks for everyday living'}</small></p><div class="grid" id="list"></div></section>`);
  list();
}
function setNavActive(screen){
  document.querySelectorAll('#nav button').forEach(button=>button.classList.toggle('active',button.dataset.screen===screen));
}
function list(){
  $('list').innerHTML=products.filter(p=>p.name.toLowerCase().includes($('q').value.toLowerCase())&&(!$('cat').value||p.category===$('cat').value))
   .map(p=>`<div class="card"><img loading="lazy" src="${esc(p.image)}" alt="${esc(p.name)}" onclick="zoom(this.src)"><b>${esc(p.name)}</b><div class="product-price">₹${price(p)}</div><button onclick="add('${p.id}')">Add to cart</button></div>`).join('');
}
function zoom(src){$('zoom').firstChild.src=src;$('zoom').style.display='block'}
function add(id){cart[id]=(cart[id]||0)+(isDealer()?5:1);alert('Added to cart')}
function qty(id,d){cart[id]+=d*(isDealer()?5:1);if(cart[id]<=0)delete cart[id];cartView()}
function cartView(){
  setNavActive('cartView');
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
  setNavActive('orders');
  show('<h2>Your orders</h2><div id="rows"></div>');
  live('orders',(id,o)=>`<div class="card"><b>${esc(o.status)}</b>, ₹${o.total}<br><small>ID ${id}</small><br>${o.items.map(i=>esc(i.name)+' × '+i.qty).join('<br>')}</div>`);
}
function service(){
  setNavActive('service');
  show('<div class="card"><h2>Book a service</h2><select id="ty"><option>Installation</option><option>Filter change</option><option>Repair</option></select><input id="dt" type="date"><input id="nt" placeholder="Describe the problem"><button onclick="book()">Book service</button></div><div id="rows"></div>');
  live('bookings',(id,b)=>`<div class="card">${esc(b.type)} on ${esc(b.date)}: <b>${esc(b.status)}</b></div>`);
}
function book(){
  if(!$('dt').value) return alert('Pick a date');
  db.collection('bookings').add({uid:me.uid,name:me.name,phone:me.phone,type:$('ty').value,date:$('dt').value,note:$('nt').value,status:'Open',createdAt:Date.now()}).then(()=>alert('Service booked'));
}
function profile(){
  setNavActive('profile');
  show(`<div class="card"><h2>${esc(me.name)}</h2><small>${esc(me.email)}, ${me.role}</small><input id="ph" value="${esc(me.phone)}"><input id="ad" value="${esc(me.address)}" placeholder="Address"><button onclick="save()">Save profile</button><button onclick="auth.signOut()">Sign out</button></div>`);
}
function save(){me.phone=$('ph').value;me.address=$('ad').value;db.doc('users/'+me.uid).update({phone:me.phone,address:me.address}).then(()=>alert('Profile saved'))}
async function push(){
  const P=window.Capacitor?.Plugins?.PushNotifications; if(!P) return;
  await P.removeAllListeners();
  await P.addListener('registration',t=>db.doc('users/'+me.uid).update({fcmToken:t.value}));
  if((await P.requestPermissions()).receive==='granted') P.register();
}
