<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useRestaurantSession } from '../../stores/restaurantSession'
import Icon from '../../components/restaurant/DashboardIcon.vue'
import spread from '../../assets/restaurant-dashboard/food-spread.webp'
import noodles from '../../assets/restaurant-dashboard/dish-0.webp'
import burger from '../../assets/restaurant-dashboard/dish-1.webp'
import pizza from '../../assets/restaurant-dashboard/dish-2.webp'
import biryani from '../../assets/restaurant-dashboard/dish-3.webp'
import pasta from '../../assets/restaurant-dashboard/dish-4.webp'
import salad from '../../assets/restaurant-dashboard/dish-5.webp'

const session = useRestaurantSession()
const router = useRouter()
type Status = 'New' | 'Preparing' | 'Ready' | 'With rider' | 'Completed' | 'Declined'
type Order = { id: number; dish: string; photo: string; amount: number; quantity: number; received: number; status: Status; prep?: number; note?: string }
const dishList = [{ dish:'Classic Chicken Burger',photo:burger },{dish:'Penne Arrabbiata',photo:pasta},{dish:'Chicken Biryani',photo:biryani},{dish:'Chilli Garlic Noodles',photo:noodles},{dish:'Caesar Salad',photo:salad},{dish:'Margherita Pizza',photo:pizza}]
const started = Date.now()
const activeOrders: Order[] = [
  {id:1045,...dishList[0]!,amount:299,quantity:1,received:started-42000,status:'New',note:'No onions, please.'},
  {id:1044,...dishList[1]!,amount:349,quantity:1,received:started-85000,status:'New'},
  {id:1043,...dishList[2]!,amount:399,quantity:2,received:started-12*60000,status:'Preparing',prep:20},
  {id:1042,...dishList[3]!,amount:329,quantity:1,received:started-15*60000,status:'Preparing',prep:15},
  {id:1041,...dishList[4]!,amount:279,quantity:1,received:started-23*60000,status:'Ready'},
]
const completedOrders: Order[] = Array.from({length:32},(_,i)=>({id:1040-i,...dishList[i%dishList.length]!,amount:i===31?298:262,quantity:1,received:started-(35+i*12)*60000,status:'Completed'}))
const orders = ref<Order[]>([...activeOrders,...completedOrders])
const nav = [{name:'Overview',icon:'grid'},{name:'Orders',icon:'bag'},{name:'Menu Management',icon:'menu'},{name:'Sales & Analytics',icon:'chart'},{name:'Reviews',icon:'star'},{name:'Settings',icon:'settings'}]
const page = ref('Overview')
const collapsed = ref(false)
const accountOpen = ref(false)
const panel = ref<'hours'|'order'|'notifications'|null>(null)
const selectedId = ref<number|null>(null)
const selectedOrder = computed(()=>orders.value.find(o=>o.id===selectedId.value))
const filters = ['All','New','Preparing','Ready','Completed'] as const
type Filter = typeof filters[number]
const filter = ref<Filter>('All')
const count = (s: Filter) => orders.value.filter(o=>s==='All'?['New','Preparing','Ready','With rider'].includes(o.status):o.status===s).length
const shown = computed(()=>orders.value.filter(o=>filter.value==='All'?['New','Preparing','Ready','With rider'].includes(o.status):o.status===filter.value))
const period = ref<'Today'|'7 days'>('Today')
const completed = computed(()=>orders.value.filter(o=>o.status==='Completed'))
const sales = computed(()=>completed.value.reduce((sum,o)=>sum+o.amount,0))
const weekPrior = [4700,6100,5600,7800,7700,6580]
const weekTotal = computed(()=>weekPrior.reduce((a,b)=>a+b,0)+sales.value)
const values = computed(()=>period.value==='Today'?[.075,.14,.11,.16,.18,.15,.185].map(r=>Math.round(sales.value*r)):[...weekPrior,sales.value])
const chartLabels = computed(()=>period.value==='Today'?['11 AM','1 PM','3 PM','5 PM','7 PM','9 PM','11 PM']:Array.from({length:7},(_,i)=>new Intl.DateTimeFormat('en-IN',{weekday:'short'}).format(now.value-(6-i)*86400000)))
const chartMax = computed(()=>Math.ceil(Math.max(...values.value,1)/(period.value==='Today'?1000:2000))*(period.value==='Today'?1000:2000))
const points = computed(()=>values.value.map((v,i)=>({x:44+i*54,y:176-150*v/chartMax.value})))
const line = computed(()=>points.value.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' '))
const selectedPoint = ref<number|null>(null)
const now = ref(Date.now())
let timer: number | undefined
const profile = computed(()=>session.restaurant?.profile)
const openTime = ref(profile.value?.opensAt || '11:00')
const closeTime = ref(profile.value?.closesAt || '23:00')
const editOpen = ref(openTime.value)
const editClose = ref(closeTime.value)
const override = ref<boolean|null>(null)
const scheduleOpen = computed(()=>{
  const date = new Date(now.value), time = String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0')
  if(openTime.value===closeTime.value)return false
  return openTime.value<closeTime.value?time>=openTime.value&&time<closeTime.value:time>=openTime.value||time<closeTime.value
})
watch(scheduleOpen,()=>{override.value=null})
const isOpen = computed(()=>override.value??scheduleOpen.value)
const owner = computed(()=>session.restaurant?.owner || 'Restaurant owner')
const initials = computed(()=>owner.value.split(/\s+/).filter(Boolean).slice(0,2).map(v=>v[0]?.toUpperCase()).join(''))
const today = computed(()=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short'}).format(now.value))
const currency = (v:number) => '₹'+v.toLocaleString('en-IN')
const timeLabel = (v:number) => new Intl.DateTimeFormat('en-IN',{hour:'numeric',minute:'2-digit'}).format(v).toUpperCase()
function hoursLabel(v:string) {const [h,m]=v.split(':').map(Number);return (h!%12||12)+(m?':'+String(m).padStart(2,'0'):'')+' '+(h!<12?'AM':'PM')}
const toast = ref('')
let toastTimer: number|undefined
function notify(s:string){toast.value=s;window.clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>toast.value='',3200)}
function selectPage(name:string){page.value=name;accountOpen.value=false;filter.value='All';panel.value=null}
function setFilter(s:Filter){filter.value=s}
function detail(o:Order){selectedId.value=o.id;prep.value=o.prep||15;declining.value=false;panel.value='order'}
function reviewNext(){const o=orders.value.filter(o=>o.status==='New').sort((a,b)=>a.received-b.received)[0];if(o)detail(o)}
const prep = ref(15)
const declining = ref(false)
const reason = ref('Item unavailable')
function advance(){const o=selectedOrder.value;if(!o)return;
  if(o.status==='New'){o.prep=prep.value;o.status='Preparing'}
  else if(o.status==='Preparing')o.status='Ready'
  else if(o.status==='Ready')o.status='With rider'
  else if(o.status==='With rider')o.status='Completed'
  notify(o.status==='Completed'?'Demo delivery completed': 'Order #QB'+o.id+' · '+o.status);panel.value=null
}
function reject(){if(!selectedOrder.value)return;selectedOrder.value.status='Declined';notify('Order declined · '+reason.value);panel.value=null}
function remaining(o:Order){return Math.max(0,180-Math.floor((now.value-o.received)/1000))}
function countdown(o:Order){const s=remaining(o);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
const hoursError = ref('')
function editHours(){editOpen.value=openTime.value;editClose.value=closeTime.value;hoursError.value='';panel.value='hours'}
function saveHours(){if(editOpen.value===editClose.value){hoursError.value='Choose different opening and closing times.';return}openTime.value=editOpen.value;closeTime.value=editClose.value;override.value=null;if(profile.value)session.saveProfile({...profile.value,opensAt:openTime.value,closesAt:closeTime.value});panel.value=null;notify('Operating hours saved')}
function toggleOpen(){override.value=!isOpen.value;notify(override.value?'Restaurant is open':'Restaurant closed to new orders. Existing orders remain active.')}
async function signOut(){session.signOut();await router.replace({name:'restaurant-login'})}
let lastFocus: HTMLElement | null = null
watch(panel, async (value, previous) => {
  if(value && !previous) lastFocus = document.activeElement as HTMLElement
  await nextTick()
  if(value) document.querySelector<HTMLElement>('.drawer button')?.focus()
  else lastFocus?.focus()
})
function esc(e:KeyboardEvent){
  if(e.key==='Escape'){panel.value=null;accountOpen.value=false}
  if(e.key==='Tab' && panel.value){
    const controls = Array.from(document.querySelectorAll<HTMLElement>('.drawer button:not(:disabled), .drawer input:not(:disabled), .drawer select:not(:disabled)'))
    const first = controls[0], last = controls[controls.length-1]
    if(e.shiftKey && document.activeElement===first){e.preventDefault();last?.focus()}
    else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first?.focus()}
  }
}
onMounted(()=>{timer=window.setInterval(()=>{now.value=Date.now();for(const o of orders.value){if(o.status==='New' && remaining(o)===0){o.status='Declined';notify('Order #QB'+o.id+' expired · demo cancellation')}}},1000);window.addEventListener('keydown',esc)})
onUnmounted(()=>{window.clearInterval(timer);window.clearTimeout(toastTimer);window.removeEventListener('keydown',esc)})
</script>

<template>
  <div class="qb-dash" :class="{collapsed}" @click.self="accountOpen=false">
    <aside class="qb-sidebar">
      <div class="brand">
        <div class="brand-mark"><Icon name="chef" :size="27"/></div><div class="brand-copy"><strong>QuickBite</strong><small>Restaurant portal</small></div>
        <button class="icon-button collapse-button" :aria-label="collapsed?'Expand sidebar':'Collapse sidebar'" :aria-expanded="!collapsed" @click="collapsed=!collapsed;accountOpen=false"><Icon :name="collapsed?'expand':'collapse'" :size="17"/></button>
      </div>
      <nav class="navigation" aria-label="Restaurant navigation">
        <span class="active-marker" :style="{transform:'translateY('+Math.max(0,nav.findIndex(n=>n.name===page))*48+'px)'}"></span>
        <button v-for="n in nav" :key="n.name" class="nav-item" :class="{active:page===n.name}" :aria-current="page===n.name?'page':undefined" :aria-label="n.name" @click="selectPage(n.name)">
          <Icon :name="n.icon" :size="21"/><span class="nav-label">{{ n.name }}</span>
          <span v-if="n.name==='Orders' && count('New')" class="nav-badge">{{ count('New') }}</span>
          <span class="nav-tooltip" v-if="collapsed">{{ n.name }}</span>
        </button>
      </nav>
      <div class="sidebar-bottom">
        <Transition name="pop"><div v-if="accountOpen" class="account-menu">
          <RouterLink :to="{name:'restaurant-profile'}" @click="accountOpen=false"><Icon name="user"/> Restaurant Profile</RouterLink>
          <button @click="signOut"><Icon name="logout"/> Sign out</button>
        </div></Transition>
        <button class="account" aria-label="Account menu" :aria-expanded="accountOpen" @click="accountOpen=!accountOpen">
          <span class="avatar">{{ initials }}</span><span class="account-copy"><strong>{{ owner }}</strong><small>Restaurant owner</small></span><Icon class="account-chevron" name="down" :size="16"/>
        </button>
      </div>
    </aside>
    <main class="qb-main">
      <header class="topbar">
        <div class="restaurant"><img :src="biryani" alt=""/><div><strong>{{ session.restaurant?.name || 'Clover Kitchen' }}</strong><small>{{ profile?.cuisine || 'Restaurant' }}</small></div></div>
        <div class="header-actions">
          <span class="date">Today, {{ today }}</span>
          <button class="hours-button" @click="editHours" aria-label="Edit operating hours"><Icon name="clock" :size="17"/>{{ hoursLabel(openTime) }}–{{ hoursLabel(closeTime) }}</button>
          <button class="open-switch" role="switch" :aria-checked="isOpen" aria-label="Accept new orders" @click="toggleOpen"><span class="track" :class="{on:isOpen}"></span>{{ isOpen?'Open':'Closed' }}</button>
          <button class="icon-button bell-button" aria-label="Order notifications" @click="panel='notifications'"><Icon name="bell" :size="22"/><i v-if="count('New')"></i></button>
        </div>
      </header>
      <h1>{{ page }}</h1>
      <div v-if="page==='Overview'" class="summary-grid">
        <section class="card new-card">
          <div class="metric-row"><div><strong class="metric">{{ count('New') }}</strong><div>New orders</div></div><Icon name="bag" :size="32"/></div>
          <button class="primary review" :disabled="!count('New')" @click="reviewNext">{{ count('New')?'Review next order':'All caught up' }}<Icon name="arrow" :size="19"/></button>
        </section>
        <div class="middle-grid">
          <button class="card metric-card preparing" @click="setFilter('Preparing')"><div><strong class="metric">{{ count('Preparing') }}</strong><div>Preparing</div></div><Icon name="pot" :size="27"/></button>
          <button class="card metric-card ready" @click="setFilter('Ready')"><div><strong class="metric">{{ count('Ready') }}</strong><div>Ready</div></div><Icon name="ready" :size="26"/></button>
          <button class="card metric-card done" @click="setFilter('Completed')"><div><strong class="metric">{{ count('Completed') }}</strong><div>Completed today</div></div><Icon name="check" :size="26"/></button>
        </div>
        <div class="photo-card"><img :src="spread" alt="Biryani, grilled chicken and other dishes from the kitchen"/></div>
      </div>
      <div v-if="page==='Overview'||page==='Orders'||page==='Sales & Analytics'" class="lower-grid" :class="{'single':page!=='Overview'}">
        <section v-if="page!=='Sales & Analytics'" class="card orders-card">
          <h2>{{ page==='Orders'?'Orders':'Recent Orders' }}</h2>
          <div class="filters" role="group" aria-label="Order filters">
            <button v-for="f in filters" :key="f" :aria-pressed="filter===f" @click="setFilter(f)">{{ f }} <span>{{ count(f) }}</span></button>
          </div>
          <div class="table-scroll">
            <table><thead><tr><th>Order ID</th><th>Dish</th><th>Time</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              <tr v-for="o in (page==='Overview'?shown.slice(0,5):shown)" :key="o.id" @click="detail(o)">
                <td><button class="order-id" :aria-label="'View order QB'+o.id" @click.stop="detail(o)">#QB{{ o.id }}</button></td>
                <td><div class="dish"><img :src="o.photo" alt=""/><span>{{ o.dish }}</span></div></td>
                <td class="order-time">{{ timeLabel(o.received) }}</td><td>{{ currency(o.amount) }}</td>
                <td><span class="badge" :class="o.status.toLowerCase().replace(' ','-')">{{ o.status }}</span></td>
              </tr>
              <tr v-if="!shown.length"><td class="empty" colspan="5">No {{ filter==='All'?'active':filter.toLowerCase() }} orders</td></tr>
            </tbody></table>
          </div>
          <button v-if="page==='Overview' && shown.length>5" class="view-all" @click="page='Orders'">View all {{ filter.toLowerCase() }} orders <Icon name="arrow" :size="15"/></button>
        </section>
        <section v-if="page!=='Orders'" class="card sales-card">
          <div class="section-head"><h2>Sales</h2><div class="range"><button v-for="p in (['Today','7 days'] as const)" :key="p" :aria-pressed="period===p" @click="period=p;selectedPoint=null">{{ p }}</button></div></div>
          <div class="sales-total">{{ currency(period==='Today'?sales:weekTotal) }}</div><p class="subtle">{{ completed.length+(period==='Today'?0:154) }} completed orders</p>
          <div class="chart">
            <svg viewBox="0 0 400 210" role="img" :aria-label="'Sample sales in '+period">
              <defs><linearGradient id="qb-sales-fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#b6b6b6" stop-opacity=".32"/><stop offset="1" stop-color="#b6b6b6" stop-opacity=".04"/></linearGradient></defs>
              <g v-for="i in 5" :key="i"><line x1="44" :y1="176-(i-1)*37.5" x2="370" :y2="176-(i-1)*37.5" stroke="#383838"/><text x="37" :y="180-(i-1)*37.5" text-anchor="end">{{ Math.round(chartMax*(i-1)/4).toLocaleString('en-IN') }}</text></g>
              <path :d="line+' L368 176 L44 176 Z'" fill="url(#qb-sales-fill)"/><path :key="period" class="sales-line" :d="line" fill="none" stroke="#f3f3f3" stroke-width="2.5" stroke-linejoin="round"/>
              <g v-for="(p,i) in points" :key="i"><circle :cx="p.x" :cy="p.y" r="4" fill="#fafafa"/><text :x="p.x" y="197" text-anchor="middle">{{ chartLabels[i] }}</text></g>
            </svg>
            <div class="chart-targets"><button v-for="(v,i) in values" :key="i" :aria-label="chartLabels[i]+': '+currency(v)" @mouseenter="selectedPoint=i" @mouseleave="selectedPoint=null" @focus="selectedPoint=i" @blur="selectedPoint=null" @click="selectedPoint=i"></button></div>
            <div v-if="selectedPoint!==null" class="chart-tip">{{ chartLabels[selectedPoint] }} · {{ currency(values[selectedPoint] ?? 0) }}</div>
          </div>
        </section>
      </div>
      <section v-else class="card planned"><Icon :name="nav.find(n=>n.name===page)?.icon||'grid'" :size="36"/><h2>{{ page }}</h2><p>This screen will be developed separately. The Overview is ready to explore.</p><button class="primary" @click="selectPage('Overview')">Back to Overview</button></section>
      <footer>Sample data · Restaurant demo</footer>
    </main>
    <Transition name="fade"><div v-if="panel" class="overlay" :class="{'order-overlay':panel==='order'}" @click.self="panel=null">
      <section class="drawer" :class="{'order-dialog':panel==='order'}" role="dialog" aria-modal="true" :aria-label="panel==='hours'?'Operating hours':panel==='notifications'?'Order notifications':'Order details'">
        <div class="section-head"><h2>{{ panel==='hours'?'Operating hours':panel==='notifications'?'Notifications':'Order #QB'+selectedOrder?.id }}</h2><button class="icon-button" aria-label="Close dialog" @click="panel=null"><Icon name="close"/></button></div>
        <form v-if="panel==='hours'" @submit.prevent="saveHours"><p class="subtle">The restaurant follows these daily hours. You can temporarily override availability with the Open switch.</p><label>Opening time<input v-model="editOpen" type="time" required/></label><label>Closing time<input v-model="editClose" type="time" required/></label><p v-if="hoursError" role="alert">{{ hoursError }}</p><button class="primary" type="submit">Save hours</button></form>
        <div v-else-if="panel==='notifications'" class="drawer-content"><p v-if="!count('New')" class="subtle">You're all caught up.</p><button v-for="o in orders.filter(o=>o.status==='New')" :key="o.id" class="notification" @click="detail(o)"><span>New order #QB{{ o.id }}<small>{{ o.dish }}</small></span><Icon name="right"/></button></div>
        <div v-else-if="selectedOrder" class="drawer-content order-content">
          <div class="order-meta">
            <span class="badge" :class="selectedOrder.status.toLowerCase().replace(' ','-')">{{ selectedOrder.status }}</span>
            <span><Icon name="clock" :size="15"/> Received {{ timeLabel(selectedOrder.received) }}</span>
          </div>
          <div class="order-review-grid">
            <div class="review-items">
              <div class="order-summary">
                <div class="order-summary-heading"><h3>Order items</h3><span>{{ selectedOrder.quantity }} {{ selectedOrder.quantity===1?'item':'items' }}</span></div>
                <div class="order-item-row">
                  <img :src="selectedOrder.photo" alt=""/>
                  <div class="order-item-name"><strong>{{ selectedOrder.dish }}</strong><small>Qty: {{ selectedOrder.quantity }}</small></div>
                  <strong class="order-price">{{ currency(selectedOrder.amount) }}</strong>
                </div>
                <div class="order-total"><span>Order total</span><strong>{{ currency(selectedOrder.amount) }}</strong></div>
              </div>
              <div class="order-note"><h3>Customer instructions</h3><p>{{ selectedOrder.note || 'No special instructions.' }}</p></div>
            </div>

            <div class="review-controls">
              <template v-if="selectedOrder.status==='New'">
                <div class="acceptance-card">
                  <div class="acceptance-label"><Icon name="clock" :size="17"/><strong>Time to accept</strong></div>
                  <strong class="countdown-number">{{ countdown(selectedOrder) }}</strong>
                  <div class="countdown-track" role="progressbar" aria-label="Time remaining to accept" :aria-valuenow="remaining(selectedOrder)" :aria-valuemax="180" :aria-valuemin="0"><span :style="{ width: (remaining(selectedOrder)/180*100)+'%' }"></span></div>
                  <small>3-minute acceptance limit</small>
                </div>
                <section v-if="declining" class="order-control">
                  <h3>Decline reason</h3><label><span class="subtle">Select a reason</span><select v-model="reason"><option>Item unavailable</option><option>Kitchen at capacity</option><option>Closing early</option></select></label>
                </section>
                <section v-else class="order-control">
                  <h3>Preparation time</h3>
                  <div class="prep-options" role="group" aria-label="Preparation time">
                    <button v-for="minutes in [10,15,20,30]" :key="minutes" class="prep-option" :aria-pressed="prep===minutes" @click="prep=minutes"><strong>{{ minutes }}</strong><small>min</small></button>
                  </div>
                </section>
              </template>
              <section v-else-if="selectedOrder.status==='Preparing'" class="order-control status-control"><Icon name="pot" :size="28"/><h3>Preparing</h3><p>Estimated preparation time · {{ selectedOrder.prep }} min</p></section>
              <section v-else-if="selectedOrder.status==='Ready'" class="order-control status-control"><Icon name="ready" :size="28"/><h3>Ready for pickup</h3><p>Confirm when the rider collects this order.</p></section>
              <section v-else-if="selectedOrder.status==='With rider'" class="order-control status-control"><Icon name="bag" :size="28"/><h3>With rider</h3><p>Use this demo action to simulate the delivery event.</p></section>
              <section v-else class="order-control status-control"><Icon name="check" :size="28"/><h3>{{ selectedOrder.status==='Completed'?'Order completed':'Order closed' }}</h3><p>{{ selectedOrder.status==='Completed'?'This order has been delivered.':'This order is no longer awaiting review.' }}</p></section>
            </div>
          </div>
          <div v-if="selectedOrder.status==='New' && declining" class="order-actions"><button class="secondary cancel-decline" @click="declining=false">Go back</button><button class="primary decline-confirm" @click="reject">Confirm decline</button></div>
          <div v-else-if="selectedOrder.status==='New'" class="order-actions"><button class="secondary" @click="declining=true">Decline order</button><button class="primary" @click="advance"><Icon name="check" :size="18"/> Accept order</button></div>
          <div v-else class="order-actions single-action">
            <button v-if="selectedOrder.status==='Preparing'" class="primary" @click="advance"><Icon name="ready" :size="19"/> Mark ready</button>
            <button v-else-if="selectedOrder.status==='Ready'" class="primary" @click="advance">Confirm rider handoff <Icon name="arrow" :size="18"/></button>
            <button v-else-if="selectedOrder.status==='With rider'" class="primary" @click="advance">Simulate delivery completion</button>
            <button v-else class="secondary" @click="panel=null">Close</button>
          </div>
        </div>
      </section>
    </div></Transition>
    <Transition name="pop"><div v-if="toast" class="toast" role="status">{{ toast }}</div></Transition>
  </div>
</template>
<style scoped src="./restaurant-dashboard.css"></style>
