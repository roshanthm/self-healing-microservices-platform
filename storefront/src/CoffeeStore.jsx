import { useState, useEffect, useRef } from 'react';
import { Loader2, AlertTriangle, ShieldCheck } from 'lucide-react';
import './coffee.css';

// ── menu data ──────────────────────────────────────────────────
const MENU = [
  { id:'cappuccino', name:'Cappuccino', category:'Coffee', desc:'Espresso, steamed milk, and a thick layer of microfoam.', img:'/menu/cappuccino.jpg', priceSmall:3.50, priceLarge:4.25, tag:'Bestseller', stockId:3 },
  { id:'latte', name:'Caffè Latte', category:'Coffee', desc:'Smooth espresso rounded out with extra steamed milk.', img:'/menu/latte.jpg', priceSmall:3.75, priceLarge:4.50, stockId:1 },
  { id:'americano', name:'Americano', category:'Coffee', desc:'Espresso shots lengthened with hot water for a clean finish.', img:'/menu/americano.jpg', priceSmall:3.25, priceLarge:3.95, stockId:2 },
  { id:'espresso', name:'Espresso', category:'Coffee', desc:'A concentrated shot pulled fresh, served straight up.', img:'/menu/espresso.jpg', priceSmall:2.75, priceLarge:3.25 },
  { id:'mocha', name:'Mocha', category:'Coffee', desc:'Espresso and steamed milk with real dark chocolate.', img:'/menu/mocha.jpg', priceSmall:4.25, priceLarge:5.00, tag:'New' },
  { id:'flatwhite', name:'Flat White', category:'Coffee', desc:'Ristretto shots under a thin layer of velvety milk.', img:'/menu/americano.jpg', priceSmall:3.90, priceLarge:4.60 },

  { id:'matcha', name:'Matcha Latte', category:'Non Coffee', desc:'Stone-ground ceremonial matcha whisked with steamed milk.', img:'/menu/matcha.jpg', priceSmall:4.00, priceLarge:4.75, tag:'Bestseller' },
  { id:'hotchoc', name:'Hot Chocolate', category:'Non Coffee', desc:'Melted dark chocolate and steamed milk, no shortcuts.', img:'/menu/hotchoc.jpg', priceSmall:3.50, priceLarge:4.20 },
  { id:'chai', name:'Chai Latte', category:'Non Coffee', desc:'Black tea steeped with warm spices and steamed milk.', img:'/menu/chai.jpg', priceSmall:3.75, priceLarge:4.45 },
  { id:'lemonade', name:'Sparkling Lemonade', category:'Non Coffee', desc:'Fresh-squeezed lemon over ice with a splash of soda.', img:'/menu/lemonade.jpg', priceSmall:3.25, priceLarge:3.95 },

  { id:'avocado', name:'Avocado Toast', category:'Food', desc:'Sourdough, smashed avocado, chili flakes, and lime.', img:'/menu/avocado.jpg', priceSmall:6.50, priceLarge:8.00, tag:'Bestseller' },
  { id:'grilledcheese', name:'Grilled Cheese', category:'Food', desc:'Three-cheese blend, pressed golden on sourdough.', img:'/menu/grilledcheese.jpg', priceSmall:5.75, priceLarge:7.25 },
  { id:'bagel', name:'Bagel & Cream Cheese', category:'Food', desc:'Toasted plain bagel with whipped cream cheese.', img:'/menu/bagel.jpg', priceSmall:4.25, priceLarge:5.10 },

  { id:'croissant', name:'Almond Croissant', category:'Snack', desc:'Buttery layers filled and topped with almond cream.', img:'/menu/croissant.jpg', priceSmall:3.95, priceLarge:4.70, tag:'New' },
  { id:'bananabread', name:'Banana Bread', category:'Snack', desc:'Moist and dense, baked fresh every morning.', img:'/menu/bananabread.jpg', priceSmall:3.50, priceLarge:4.20 },
  { id:'granola', name:'Granola Bar', category:'Snack', desc:'Oats, honey, and toasted nuts pressed and cut by hand.', img:'/menu/granola.jpg', priceSmall:2.75, priceLarge:3.30 },

  { id:'tiramisu', name:'Tiramisu', category:'Dessert', desc:'Espresso-soaked ladyfingers layered with mascarpone.', img:'/menu/tiramisu.jpg', priceSmall:5.25, priceLarge:6.30, tag:'Bestseller' },
  { id:'cheesecake', name:'Cheesecake', category:'Dessert', desc:'Classic New York style with a graham cracker base.', img:'/menu/cheesecake.jpg', priceSmall:5.50, priceLarge:6.60 },
  { id:'brownie', name:'Chocolate Brownie', category:'Dessert', desc:'Fudgy dark chocolate brownie, cut thick.', img:'/menu/brownie.jpg', priceSmall:4.75, priceLarge:5.60 },
];

const CATEGORIES = ['Coffee', 'Non Coffee', 'Food', 'Snack', 'Dessert'];
const fmt = n => '$' + n.toFixed(2);

// ── Sidebar nav items ──────────────────────────────────────────
const CupIcon = () => (
  <svg className="w-6 h-6 text-brand-orange" fill="currentColor" viewBox="0 0 24 24"><path d="M18.5 2h-13C4.12 2 3 3.12 3 4.5V15c0 3.87 3.13 7 7 7h4c3.87 0 7-3.13 7-7v-3h.5c1.38 0 2.5-1.12 2.5-2.5v-5c0-1.38-1.12-2.5-2.5-2.5zm.5 7.5c0 .28-.22.5-.5.5H18V4.5c0-.28.22-.5.5-.5s.5.22.5.5v5zM14 20h-4c-2.76 0-5-2.24-5-5V4.5c0-.28.22-.5.5-.5h11c.28 0 .5.22.5.5V15c0 2.76-2.24 5-5 5z"/></svg>
);

// ── Image with fallback ────────────────────────────────────────
function MenuImg({ src, alt, className }) {
  const [err, setErr] = useState(false);
  if (err) return <div className={`img-placeholder ${className}`}>{alt[0]}</div>;
  return <img src={src} alt={alt} className={className} loading="lazy" onError={() => setErr(true)} />;
}

// ── Product Card ───────────────────────────────────────────────
function ProductCard({ item, stock, onAdd }) {
  const [size, setSize] = useState('small');
  const [qty, setQty] = useState(1);
  const price = size === 'small' ? item.priceSmall : item.priceLarge;

  return (
    <article className="card-enter bg-white/90 backdrop-blur-md rounded-[28px] p-5 shadow-soft hover:shadow-softer hover:-translate-y-1 transition-all duration-300 group flex flex-col">
      <div className="relative rounded-2xl aspect-[4/3] mb-5 overflow-hidden bg-brand-peach/30">
        <MenuImg src={item.img} alt={item.name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
        {item.tag && <span className="absolute top-3 left-3 bg-brand-brown/90 text-white text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wide uppercase">{item.tag}</span>}
        <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm px-3 py-1 rounded-full shadow-sm">
          <span className="text-brand-orange font-bold text-sm">{fmt(price)}</span>
        </div>
        {item.stockId != null && stock[item.stockId] != null && (
          <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-full shadow-sm">
            <span className="text-emerald-600 font-bold text-[10px] uppercase tracking-wide">In Stock: {stock[item.stockId]}</span>
          </div>
        )}
      </div>

      <div className="flex-1">
        <h3 className="text-xl font-extrabold font-display tracking-tight mb-1.5">{item.name}</h3>
        <p className="text-sm text-text-muted mb-6 leading-relaxed">{item.desc}</p>
        <div className="mb-6">
          <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-3">Select size</p>
          <div className="flex gap-2.5">
            {['small', 'large'].map(s => (
              <button key={s} onClick={() => setSize(s)}
                className={`size-btn flex-1 py-3 rounded-xl text-xs font-extrabold capitalize ${size === s ? 'active' : 'bg-brand-cream text-text-muted hover:bg-brand-peach/30'}`}>
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 mt-auto">
        <div className="flex items-center bg-brand-cream rounded-xl p-1 border border-orange-100/50">
          <button onClick={() => setQty(q => Math.max(1, q - 1))} className="p-2 text-text-muted hover:text-brand-brown transition-colors" aria-label="Decrease">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M20 12H4" strokeLinecap="round" strokeWidth="2.5"/></svg>
          </button>
          <span className="px-3 font-bold text-sm w-6 text-center">{qty}</span>
          <button onClick={() => setQty(q => Math.min(20, q + 1))} className="p-2 text-text-muted hover:text-brand-brown transition-colors" aria-label="Increase">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" strokeLinecap="round" strokeWidth="2.5"/></svg>
          </button>
        </div>
        <button onClick={() => onAdd(item, size, qty, price)} className="flex-1 brushed-brass text-white py-4 rounded-xl text-xs font-extrabold shadow-lg shadow-brand-brown/20 hover:opacity-95 transition-opacity">
          Add to cart
        </button>
      </div>
    </article>
  );
}

// ── Toast ──────────────────────────────────────────────────────
function Toast({ msg }) {
  return (
    <div className="purr-toast bg-brand-brown text-white text-sm font-semibold px-5 py-3 rounded-2xl shadow-softer pointer-events-none">
      {msg}
    </div>
  );
}

// ── Main CoffeeStore ──────────────────────────────────────────
export default function CoffeeStore({ status, handleCheckout, stock, cart, setCart, setStatus }) {
  const [category, setCategory] = useState('Coffee');
  const [search, setSearch] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [sidebarPage, setSidebarPage] = useState('menu'); // 'menu' | 'orders'
  const [orders, setOrders] = useState([]);
  const toastId = useRef(0);

  // Fetch orders when switching to orders page
  useEffect(() => {
    if (sidebarPage === 'orders') {
      fetch("http://localhost:8001/orders")
        .then(r => r.ok ? r.json() : [])
        .then(data => setOrders(Array.isArray(data) ? data : []))
        .catch(() => setOrders([]));
    }
  }, [sidebarPage]);

  // After successful order, refresh orders and stock
  useEffect(() => {
    if (status === 'success') {
      fetch("http://localhost:8001/orders")
        .then(r => r.ok ? r.json() : [])
        .then(data => setOrders(Array.isArray(data) ? data : []))
        .catch(() => {});
    }
  }, [status]);

  const showToast = (msg) => {
    const id = ++toastId.current;
    setToasts(t => [...t, { id, msg }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 2200);
  };

  const filtered = MENU.filter(p =>
    p.category === category &&
    (!search.trim() || p.name.toLowerCase().includes(search.toLowerCase()) || p.desc.toLowerCase().includes(search.toLowerCase()))
  );

  // ── Cart logic (internal shape: {key, menuId, name, size, price, qty, img, stockId?}) ──
  const addToCart = (item, size, qty, price) => {
    const key = item.id + ':' + size;
    setCart(prev => {
      const existing = prev.find(i => i.key === key);
      if (existing) return prev.map(i => i.key === key ? { ...i, qty: i.qty + qty } : i);
      return [...prev, { key, menuId: item.id, name: item.name, size, price, qty, img: item.img, stockId: item.stockId }];
    });
    if (status === 'success') setStatus('idle');
    showToast(`${item.name} (${size}) added`);
    setDrawerOpen(true);
  };

  const removeFromCart = (key) => setCart(prev => prev.filter(i => i.key !== key));
  const changeQty = (key, delta) => {
    setCart(prev => prev.map(i => {
      if (i.key !== key) return i;
      const nq = i.qty + delta;
      return nq <= 0 ? null : { ...i, qty: nq };
    }).filter(Boolean));
  };

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const subtotal = cart.reduce((s, i) => s + i.qty * i.price, 0);
  const fee = cart.length ? 0.75 : 0;
  const total = subtotal + fee;

  // Build the adapter for the existing checkout handler:
  // it expects cart = [{id, name, price}] and total = number
  const doCheckout = () => {
    // Build legacy-shaped cart items for the existing handler
    const legacyItems = [];
    cart.forEach(ci => {
      for (let i = 0; i < ci.qty; i++) {
        legacyItems.push({ id: ci.stockId || null, name: ci.name, price: ci.price });
      }
    });
    // The handleCheckout in App.jsx uses cart and total from its own state.
    // We need to set the cart in a format App.jsx understands, then call handleCheckout.
    // But handleCheckout reads from its own `cart` and `total` closure.
    // Instead, we call a custom version that takes our items and total.
    handleCheckout(legacyItems, total);
  };

  const onSuccessClose = () => {
    setDrawerOpen(false);
  };

  // Close drawer on success after a beat
  useEffect(() => {
    if (status === 'success') {
      const t = setTimeout(() => {
        setDrawerOpen(false);
        showToast('Order placed — thanks for supporting the shelter cats!');
      }, 1500);
      return () => clearTimeout(t);
    }
  }, [status]);

  const isHealing = status === 'healing';
  const isHealed = status === 'healed';
  const isEscalated = status === 'escalated';
  const isError = status === 'error';
  const isProcessing = status === 'processing';

  return (
    <div className="purr-store flex h-full overflow-hidden min-h-screen">

      {/* ── SIDEBAR (lg only) ── */}
      <aside className="hidden lg:flex w-72 flex-shrink-0 flex-col py-10 px-8 z-20 sidebar-surface">
        <div className="flex items-center gap-3 mb-12">
          <div className="bg-brand-orange/10 p-2.5 rounded-xl"><CupIcon /></div>
          <span className="text-2xl font-extrabold font-display tracking-tight">Purr'Coffee</span>
        </div>

        <nav className="flex-1 space-y-1.5">
          <button onClick={e => { e.preventDefault(); setSidebarPage('menu'); }}
            className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl transition-all duration-300 text-left ${sidebarPage === 'menu' ? 'brushed-brass text-white shadow-lg shadow-brand-brown/20' : 'text-brand-brown-light hover:bg-white/60'}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            <span className="font-bold text-sm">Menu</span>
          </button>
          <button onClick={e => { e.preventDefault(); setDrawerOpen(true); }}
            className="w-full flex items-center justify-between px-4 py-3.5 text-brand-brown-light hover:bg-white/60 rounded-2xl transition-all duration-300">
            <div className="flex items-center gap-3.5">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" strokeLinecap="round" strokeLinejoin="round"/></svg>
              <span className="font-semibold text-sm">Cart</span>
            </div>
            {cartCount > 0 && <span className="bg-brand-orange text-white text-[10px] font-bold px-2 py-0.5 rounded-full min-w-[18px] text-center">{cartCount}</span>}
          </button>
          <button onClick={e => { e.preventDefault(); setSidebarPage('orders'); }}
            className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl transition-all duration-300 text-left ${sidebarPage === 'orders' ? 'brushed-brass text-white shadow-lg shadow-brand-brown/20' : 'text-brand-brown-light hover:bg-white/60'}`}>
            <div className="flex items-center gap-3.5">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round"/></svg>
              <span className="font-semibold text-sm">My orders</span>
            </div>
            {orders.length > 0 && <span className="bg-brand-orange text-white text-[10px] font-bold px-2 py-0.5 rounded-full min-w-[18px] text-center">{orders.length}</span>}
          </button>
          {['Partners', 'Settings'].map(label => (
            <button key={label} onClick={e => e.preventDefault()} className="w-full flex items-center gap-3.5 px-4 py-3.5 text-brand-brown-light hover:bg-white/60 rounded-2xl transition-all duration-300 text-left">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" strokeLinecap="round" strokeLinejoin="round"/><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" strokeLinecap="round" strokeLinejoin="round"/></svg>
              <span className="font-semibold text-sm">{label}</span>
            </button>
          ))}
        </nav>

        <div className="mt-auto space-y-1 pt-8 border-t border-brand-gold/20">
          <button onClick={e => e.preventDefault()} className="flex items-center gap-3.5 px-4 py-3 text-brand-brown-light hover:text-brand-orange transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" strokeLinecap="round" strokeLinejoin="round"/></svg>
            <span className="font-semibold text-xs uppercase tracking-wider">Donate to shelter</span>
          </button>
        </div>
      </aside>

      {/* ── MAIN CONTENT ── */}
      <main className="flex-1 min-w-0 flex flex-col p-5 sm:p-8 lg:p-10 overflow-y-auto custom-scrollbar">

        {/* mobile logo */}
        <div className="flex lg:hidden items-center gap-3 mb-6">
          <div className="bg-brand-orange/10 p-2 rounded-xl"><CupIcon /></div>
          <span className="text-xl font-extrabold font-display tracking-tight">Purr'Coffee</span>
        </div>

        {/* header with search + cart */}
        <header className="flex items-center gap-3 sm:gap-4 mb-8 relative z-10 shrink-0">
          <div className="flex-1 relative min-w-0">
            <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-text-muted/50" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            <input value={search} onChange={e => setSearch(e.target.value)}
              className="block w-full pl-12 pr-6 py-4 bg-white/80 backdrop-blur-sm border border-orange-100/60 rounded-2xl text-sm focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange outline-none shadow-sm transition-all placeholder:text-text-muted/40"
              placeholder="Search for your favorite brew…" />
          </div>
          <button onClick={() => setDrawerOpen(true)} className="relative flex-shrink-0 bg-white border border-orange-100/60 text-brand-brown w-[52px] h-[52px] flex items-center justify-center rounded-2xl shadow-sm hover:bg-brand-peach/40 hover:border-brand-orange/40 transition-all" aria-label="Open cart">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" strokeLinecap="round" strokeLinejoin="round"/></svg>
            <span className="absolute -top-2 -right-2 bg-brand-orange text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center ring-2 ring-brand-cream">{cartCount}</span>
            {isHealing && <span className="absolute -top-1 -left-1 w-3 h-3 bg-amber-500 rounded-full animate-pulse" />}
          </button>
        </header>

        {/* Mobile nav for orders */}
        <div className="flex lg:hidden gap-2 mb-6">
          <button onClick={() => setSidebarPage('menu')} className={`px-4 py-2 rounded-xl text-sm font-bold ${sidebarPage === 'menu' ? 'brushed-brass text-white' : 'bg-white/80 text-text-muted border border-orange-100/50'}`}>Menu</button>
          <button onClick={() => setSidebarPage('orders')} className={`px-4 py-2 rounded-xl text-sm font-bold ${sidebarPage === 'orders' ? 'brushed-brass text-white' : 'bg-white/80 text-text-muted border border-orange-100/50'}`}>My orders {orders.length > 0 && `(${orders.length})`}</button>
        </div>

        {sidebarPage === 'orders' ? (
          /* ── ORDERS PAGE ── */
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold font-display tracking-tight mb-2">My orders</h1>
            <p className="text-text-muted text-sm mb-10">{orders.length} order{orders.length !== 1 ? 's' : ''} on record.</p>
            {orders.length === 0 ? (
              <p className="text-text-muted text-center py-20">No orders yet. Grab something from the menu!</p>
            ) : (
              <div className="space-y-4">
                {orders.map(o => (
                  <div key={o.id} className="bg-white/90 rounded-2xl p-5 shadow-soft border border-orange-100/40">
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-bold text-sm">Order #{o.id}</span>
                      <span className="text-brand-orange font-extrabold">{fmt(o.total)}</span>
                    </div>
                    <p className="text-xs text-text-muted">{o.items} item{o.items !== 1 ? 's' : ''} · {o.timestamp ? new Date(o.timestamp).toLocaleString() : ''}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* ── MENU PAGE ── */
          <>
            <div className="flex items-end gap-3 mb-2 shrink-0">
              <h1 className="text-3xl sm:text-4xl font-extrabold font-display tracking-tight">Coffee menu</h1>
              <svg className="steam w-6 h-8 mb-1 text-brand-orange/70 hidden sm:block" viewBox="0 0 24 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <path d="M6 30c4-6-4-8 0-14"/><path d="M12 30c4-6-4-8 0-14"/><path d="M18 30c4-6-4-8 0-14"/>
              </svg>
            </div>
            <p className="text-text-muted text-sm mb-10 shrink-0">Freshly brewed, freshly baked — every order supports the shelter cats out back.</p>

            {/* category tabs */}
            <div className="flex flex-wrap gap-3 mb-10 shrink-0">
              {CATEGORIES.map(cat => (
                <button key={cat} onClick={() => setCategory(cat)}
                  className={`shrink-0 px-8 sm:px-10 py-3.5 rounded-2xl font-bold whitespace-nowrap transition-all duration-200 ${cat === category ? 'brushed-brass text-white shadow-lg shadow-brand-brown/20' : 'bg-white/80 backdrop-blur-sm text-text-muted border border-orange-100/50 hover:bg-white hover:text-text-dark shadow-sm'}`}>
                  {cat}
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-24 text-text-muted">
                <svg className="w-12 h-12 mb-4 text-brand-orange/40" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinecap="round" strokeLinejoin="round"/></svg>
                <p className="font-semibold text-text-dark mb-1">Nothing matches that search</p>
                <p className="text-sm">Try a different word, or clear the search to see the full menu.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-7">
                {filtered.map(p => <ProductCard key={p.id} item={p} stock={stock} onAdd={addToCart} />)}
              </div>
            )}
          </>
        )}
      </main>

      {/* ── CART SCRIM ── */}
      <div onClick={() => setDrawerOpen(false)}
        className={`cart-scrim fixed inset-0 bg-brand-brown/30 backdrop-blur-[2px] z-30 ${drawerOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} />

      {/* ── CART DRAWER ── */}
      <aside className={`cart-drawer ${drawerOpen ? '' : 'closed'} fixed top-0 right-0 h-screen w-full sm:w-[420px] bg-brand-cream z-40 shadow-softer flex flex-col`}>
        <div className="flex items-center justify-between px-7 py-6 border-b border-orange-100/60">
          <h2 className="text-xl font-extrabold font-display">Your order</h2>
          <button onClick={() => setDrawerOpen(false)} className="p-2 rounded-full hover:bg-white/70 transition-colors" aria-label="Close cart">
            <svg className="w-5 h-5 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2"><path d="M6 18L18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-10 text-text-muted">
            <svg className="w-10 h-10 mb-4 text-brand-orange/40" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5"><path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17" strokeLinecap="round" strokeLinejoin="round"/></svg>
            <p className="font-semibold text-text-dark mb-1">Your cart is empty</p>
            <p className="text-sm">Add something from the menu to get started.</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto custom-scrollbar px-7 py-5 space-y-5">
            {cart.map(item => (
              <div key={item.key} className="flex gap-4 items-center">
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-brand-peach/30 flex-shrink-0">
                  <MenuImg src={item.img} alt={item.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate">{item.name}</p>
                  <p className="text-xs text-text-muted capitalize mb-2">{item.size} · {fmt(item.price)}</p>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-brand-cream rounded-lg border border-orange-100/50">
                      <button onClick={() => changeQty(item.key, -1)} className="p-1.5 text-text-muted hover:text-brand-brown" aria-label="Decrease">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M20 12H4" strokeLinecap="round" strokeWidth="2.5"/></svg>
                      </button>
                      <span className="px-2 text-xs font-bold">{item.qty}</span>
                      <button onClick={() => changeQty(item.key, 1)} className="p-1.5 text-text-muted hover:text-brand-brown" aria-label="Increase">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" strokeLinecap="round" strokeWidth="2.5"/></svg>
                      </button>
                    </div>
                    <button onClick={() => removeFromCart(item.key)} className="text-xs text-text-muted hover:text-red-500 font-semibold ml-1">Remove</button>
                  </div>
                </div>
                <p className="font-extrabold text-sm text-brand-orange whitespace-nowrap">{fmt(item.price * item.qty)}</p>
              </div>
            ))}
          </div>
        )}

        {/* Healing / healed / escalated banners INSIDE drawer */}
        {isHealing && (
          <div className="mx-7 mb-3 bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-2xl text-sm flex flex-col items-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
            <p className="font-bold">SentinelOps AI Auto-Healing…</p>
            <p className="text-xs opacity-80">System sorting out the issue. Please wait.</p>
          </div>
        )}
        {isHealed && (
          <div className="mx-7 mb-3 bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl text-sm flex flex-col items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <p className="font-bold">System Automatically Resolved!</p>
            <p className="text-xs opacity-80">You may now place your order.</p>
          </div>
        )}
        {isEscalated && (
          <div className="mx-7 mb-3 bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl text-sm flex flex-col items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            <p className="font-bold">Needs human attention</p>
            <p className="text-xs opacity-80">AI auto-healing could not resolve the issue.</p>
          </div>
        )}
        {isError && (
          <div className="mx-7 mb-3 bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl text-sm flex items-center justify-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4" /> Payment failed.
          </div>
        )}

        <div className="px-7 py-6 border-t border-orange-100/60 space-y-4">
          <div className="flex items-center justify-between text-sm text-text-muted">
            <span>Subtotal</span><span className="font-bold text-text-dark">{fmt(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between text-sm text-text-muted">
            <span>Service fee</span><span className="font-bold text-text-dark">{fmt(fee)}</span>
          </div>
          <div className="flex items-center justify-between text-base pt-2 border-t border-dashed border-orange-200">
            <span className="font-bold">Total</span><span className="font-extrabold text-brand-orange text-lg">{fmt(total)}</span>
          </div>
          <button onClick={doCheckout}
            disabled={cart.length === 0 || isProcessing || isHealing || isError || isEscalated}
            className={`w-full py-4 rounded-2xl font-extrabold text-sm shadow-lg shadow-brand-brown/20 transition-opacity disabled:opacity-40 ${isHealed ? 'bg-emerald-600 text-white hover:bg-emerald-700 animate-pulse' : 'brushed-brass text-white hover:opacity-95'}`}>
            {isProcessing ? 'Processing…' : isHealing ? 'AI Auto-Healing…' : isHealed ? 'Retry order' : 'Place order'}
          </button>
        </div>
      </aside>

      {/* ── TOASTS ── */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center gap-2 pointer-events-none">
        {toasts.map(t => <Toast key={t.id} msg={t.msg} />)}
      </div>
    </div>
  );
}
