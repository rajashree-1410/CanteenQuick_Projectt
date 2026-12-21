const STORAGE = {users:"cq_users", foods:"cq_foods", orders:"cq_orders", cart:"cq_cart", session:"cq_session"};
const starterFoods = [
  {id:1,name:"Classic Burger",category:"Snacks",price:60,emoji:"🍔",image:""},
  {id:2,name:"Veg Pizza",category:"Snacks",price:100,emoji:"🍕",image:""},
  {id:3,name:"Veg Sandwich",category:"Snacks",price:45,emoji:"🥪",image:""},
  {id:4,name:"French Fries",category:"Snacks",price:50,emoji:"🍟",image:""},
  {id:5,name:"Veg Meals",category:"Meals",price:90,emoji:"🍛",image:""},
  {id:6,name:"Masala Dosa",category:"Meals",price:55,emoji:"🥞",image:""},
  {id:7,name:"Cold Coffee",category:"Drinks",price:50,emoji:"🥤",image:""},
  {id:8,name:"Fresh Lime Soda",category:"Drinks",price:35,emoji:"🍋",image:""},
  {id:9,name:"Chocolate Brownie",category:"Desserts",price:45,emoji:"🍫",image:""}
];
let foods = read(STORAGE.foods, starterFoods);
let users = read(STORAGE.users, []);
let orders = read(STORAGE.orders, []);
let cart = read(STORAGE.cart, []);
let currentUser = read(STORAGE.session, null);
let selectedCategory = "All";
let authMode = "login";

function read(key, fallback){ try { const value=localStorage.getItem(key); return value ? JSON.parse(value) : structuredClone(fallback); } catch { return structuredClone(fallback); } }
function save(){ localStorage.setItem(STORAGE.foods,JSON.stringify(foods));localStorage.setItem(STORAGE.users,JSON.stringify(users));localStorage.setItem(STORAGE.orders,JSON.stringify(orders));localStorage.setItem(STORAGE.cart,JSON.stringify(cart));localStorage.setItem(STORAGE.session,JSON.stringify(currentUser)); }
function money(value){return "₹"+Number(value).toFixed(0);}
function escapeHTML(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function showToast(message){const el=document.getElementById("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2300);}
function foodVisual(food){return food.image ? `<img src="${escapeHTML(food.image)}" alt="${escapeHTML(food.name)}" onerror="this.parentElement.innerHTML='🍽️'">` : food.emoji || "🍽️";}
function foodCard(food){return `<article class="food-card"><div class="food-image">${foodVisual(food)}</div><div class="food-info"><div class="food-meta"><span>${escapeHTML(food.category)}</span><span>● Available</span></div><h3>${escapeHTML(food.name)}</h3><div class="food-bottom"><span class="food-price">${money(food.price)}</span><button class="add-button" onclick="addToCart(${food.id})">+ Add</button></div></div></article>`;}
function renderHome(){document.getElementById("popularFoods").innerHTML=foods.slice(0,4).map(foodCard).join("") || empty("No food items yet.");}
function renderMenu(){
  const search=(document.getElementById("searchInput")?.value||"").toLowerCase();
  const categories=["All",...new Set(foods.map(f=>f.category))];
  document.getElementById("categoryFilters").innerHTML=categories.map(c=>`<button class="filter-button ${selectedCategory===c?"active":""}" onclick="chooseCategory('${escapeHTML(c)}')">${escapeHTML(c)}</button>`).join("");
  const filtered=foods.filter(f=>(selectedCategory==="All"||f.category===selectedCategory)&&f.name.toLowerCase().includes(search));
  document.getElementById("menuFoods").innerHTML=filtered.map(foodCard).join("")||empty("No matching food items.");
}
function chooseCategory(category){selectedCategory=category;renderMenu();}
function empty(message){return `<div class="empty-state"><div class="empty-icon">🍽️</div>${message}</div>`;}
function addToCart(id){const food=foods.find(f=>f.id===id);if(!food)return;const existing=cart.find(i=>i.id===id);if(existing)existing.quantity++;else cart.push({...food,quantity:1});save();renderCart();updateHeader();showToast(food.name+" added to cart");}
function changeQuantity(id,amount){const item=cart.find(i=>i.id===id);if(!item)return;item.quantity+=amount;if(item.quantity<=0)cart=cart.filter(i=>i.id!==id);save();renderCart();updateHeader();}
function removeFromCart(id){cart=cart.filter(i=>i.id!==id);save();renderCart();updateHeader();}
function cartSum(){return cart.reduce((sum,item)=>sum+item.price*item.quantity,0);}
function renderCart(){
  const holder=document.getElementById("cartItems");
  if(!cart.length){holder.innerHTML=empty("Your cart is empty. Browse the menu to add something tasty.");}
  else holder.innerHTML=cart.map(item=>`<div class="cart-row"><div class="cart-emoji">${item.emoji||"🍽️"}</div><div class="cart-row-info"><b>${escapeHTML(item.name)}</b><small>${money(item.price)} each</small></div><div class="quantity"><button onclick="changeQuantity(${item.id},-1)">−</button><b>${item.quantity}</b><button onclick="changeQuantity(${item.id},1)">+</button></div><button class="remove-button" onclick="removeFromCart(${item.id})">Remove</button></div>`).join("");
  document.getElementById("subtotal").textContent=money(cartSum());document.getElementById("cartTotal").textContent=money(cartSum());
}
function checkout(){
  if(!currentUser){openAuth();showToast("Please log in before placing an order.");return;}
  if(currentUser.role==="admin"){showToast("Use a student account to place an order.");return;}
  if(!cart.length){showToast("Your cart is empty.");return;}
  const order={id:"CQ"+Date.now().toString().slice(-7),userEmail:currentUser.email,userName:currentUser.name,items:cart.map(i=>({id:i.id,name:i.name,price:i.price,quantity:i.quantity})),total:cartSum(),status:"Received",createdAt:new Date().toLocaleString()};
  orders.unshift(order);cart=[];save();renderCart();updateHeader();showToast("Order placed successfully!");showPage("orders");
}
function renderMyOrders(){
  const mine=orders.filter(o=>o.userEmail===currentUser?.email);
  document.getElementById("myOrders").innerHTML=mine.length?mine.map(o=>`<div class="order-card"><div><b>Order ${o.id}</b><p>${o.createdAt} · ${o.items.map(i=>escapeHTML(i.name)+" × "+i.quantity).join(", ")}</p><p><b>${money(o.total)}</b></p></div><span class="status ${o.status}">${o.status}</span></div>`).join(""):empty("You haven't placed any orders yet.");
}
function showPage(page){
  if(page==="admin"&&currentUser?.role!=="admin"){openAuth();return;}
  if(page==="orders"&&!currentUser){openAuth();return;}
  document.querySelectorAll(".page").forEach(p=>p.classList.add("hidden"));
  const target=document.getElementById(page+"Page");if(target)target.classList.remove("hidden");
  document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
  if(page==="home")renderHome();if(page==="menu")renderMenu();if(page==="cart")renderCart();if(page==="orders")renderMyOrders();if(page==="admin")renderAdmin();
  window.scrollTo({top:0,behavior:"smooth"});
}
function updateHeader(){
  document.getElementById("cartCount").textContent=cart.reduce((s,i)=>s+i.quantity,0);
  const btn=document.getElementById("accountButton");
  btn.textContent=currentUser?(currentUser.role==="admin"?"Admin panel":"Hi, "+currentUser.name.split(" ")[0]):"Login";
  btn.onclick=()=>currentUser?(currentUser.role==="admin"?showPage("admin"):logout()):openAuth();
}
function handleAccount(){if(!currentUser)openAuth();else if(currentUser.role==="admin")showPage("admin");else logout();}
function openAuth(){document.getElementById("authMessage").textContent="";document.getElementById("authModal").classList.remove("hidden");}
function closeModal(id){document.getElementById(id).classList.add("hidden");}
function setAuthMode(mode){authMode=mode;document.getElementById("authTitle").textContent=mode==="login"?"Student login":"Create student account";document.getElementById("authSubmit").textContent=mode==="login"?"Login":"Create account";document.getElementById("nameLabel").classList.toggle("hidden",mode==="login");document.getElementById("authName").required=mode==="register";document.getElementById("loginTab").classList.toggle("selected",mode==="login");document.getElementById("registerTab").classList.toggle("selected",mode==="register");document.getElementById("authMessage").textContent="";}
function submitAuth(event){
  event.preventDefault();const email=document.getElementById("authEmail").value.trim().toLowerCase(),password=document.getElementById("authPassword").value;
  const message=document.getElementById("authMessage");
  if(email==="admin@canteen.com"&&password==="admin123"){currentUser={name:"Administrator",email,role:"admin"};save();closeModal("authModal");updateHeader();showPage("admin");showToast("Welcome, admin!");return;}
  if(authMode==="register"){
    const name=document.getElementById("authName").value.trim();if(!name){message.textContent="Please enter your name.";return;}
    if(users.some(u=>u.email===email)){message.textContent="An account with this email already exists.";return;}
    users.push({name,email,password,role:"student"});currentUser={name,email,role:"student"};save();closeModal("authModal");updateHeader();showToast("Account created. Welcome!");showPage("menu");
  }else{
    const user=users.find(u=>u.email===email&&u.password===password);
    if(!user){message.textContent="Incorrect email or password. Create an account first.";return;}
    currentUser={name:user.name,email:user.email,role:"student"};save();closeModal("authModal");updateHeader();showToast("Login successful!");showPage("menu");
  }
}
function logout(){currentUser=null;save();updateHeader();showPage("home");showToast("You have logged out.");}
function renderAdmin(){
  document.getElementById("adminStats").innerHTML=`<div class="stat-card"><span>Total orders</span><b>${orders.length}</b></div><div class="stat-card"><span>Menu items</span><b>${foods.length}</b></div><div class="stat-card"><span>Total sales</span><b>${money(orders.reduce((s,o)=>s+o.total,0))}</b></div>`;
  document.getElementById("adminFoods").innerHTML=foods.map(f=>`<div class="admin-food-row"><div><b>${escapeHTML(f.emoji||"🍽️")} ${escapeHTML(f.name)}</b><small>${escapeHTML(f.category)} · ${money(f.price)}</small></div><div class="admin-actions"><button class="small-button" onclick="openFoodForm(${f.id})">Edit</button><button class="small-button danger" onclick="deleteFood(${f.id})">Delete</button></div></div>`).join("")||empty("No menu items.");
  document.getElementById("adminOrders").innerHTML=orders.length?orders.slice(0,30).map(o=>`<div class="admin-order-row"><div><b>${o.id} · ${escapeHTML(o.userName)}</b><small>${money(o.total)} · ${o.items.map(i=>escapeHTML(i.name)+" × "+i.quantity).join(", ")}</small></div><select class="status-select" onchange="updateOrderStatus('${o.id}',this.value)">${["Received","Preparing","Ready","Completed","Cancelled"].map(s=>`<option ${o.status===s?"selected":""}>${s}</option>`).join("")}</select></div>`).join(""):empty("No orders received yet.");
}
function openFoodForm(id=null){
  const food=foods.find(f=>f.id===id);document.getElementById("foodFormTitle").textContent=food?"Edit food item":"Add food item";document.getElementById("foodId").value=food?.id||"";document.getElementById("foodName").value=food?.name||"";document.getElementById("foodCategory").value=food?.category||"Snacks";document.getElementById("foodPrice").value=food?.price||"";document.getElementById("foodImage").value=food?.image||"";document.getElementById("foodModal").classList.remove("hidden");
}
function saveFood(event){
  event.preventDefault();const id=Number(document.getElementById("foodId").value),name=document.getElementById("foodName").value.trim(),category=document.getElementById("foodCategory").value,price=Number(document.getElementById("foodPrice").value),image=document.getElementById("foodImage").value.trim();
  if(id){const food=foods.find(f=>f.id===id);Object.assign(food,{name,category,price,image});}
  else foods.push({id:Date.now(),name,category,price,image,emoji:"🍽️"});
  save();closeModal("foodModal");renderAdmin();renderHome();showToast("Food menu saved.");
}
function deleteFood(id){if(!confirm("Delete this food item from the menu?"))return;foods=foods.filter(f=>f.id!==id);cart=cart.filter(i=>i.id!==id);save();renderAdmin();renderHome();updateHeader();showToast("Food item deleted.");}
function updateOrderStatus(id,status){const order=orders.find(o=>o.id===id);if(order){order.status=status;save();renderAdmin();showToast("Order status updated.");}}
function init(){
  // Create the demo administrator account separately from student registration.
  renderHome();renderMenu();renderCart();updateHeader();
  if(currentUser?.role==="admin")showPage("admin");
}
init();
