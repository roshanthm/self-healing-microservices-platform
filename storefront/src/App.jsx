import { useState, useEffect } from 'react';
import { ShoppingCart, Server, Database, Activity, AlertTriangle, ShieldCheck, Loader2, CheckCircle2 } from 'lucide-react';

const products = [
  { id: 1, name: "Sentinel Pro Server", price: 1299.99, icon: Server },
  { id: 2, name: "Managed DB Cluster", price: 599.99, icon: Database },
  { id: 3, name: "Load Balancer Addon", price: 49.99, icon: Activity }
];

function App() {
  const [cart, setCart] = useState([]);
  const [status, setStatus] = useState('idle'); // idle, processing, error, healing, healed, success
  const [demoStatus, setDemoStatus] = useState('');
  const [stock, setStock] = useState({});

  useEffect(() => {
    const fetchInitial = async () => {
      try {
        const stockRes = await fetch("http://localhost:8003/stock");
        if (stockRes.ok) setStock(await stockRes.json());
      } catch (e) {
        console.error("Failed to load initial data", e);
      }
    };
    fetchInitial();
  }, []);

  const addToCart = (product) => {
    setCart([...cart, product]);
    if (status === 'success') setStatus('idle');
  };

  const total = cart.reduce((sum, item) => sum + item.price, 0);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setStatus('processing');
    try {
      const res = await fetch("http://localhost:8002/pay");
      if (!res.ok) throw new Error("Payment failed");
      
      try {
        const orderRes = await fetch("http://localhost:8001/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: cart, total: total })
        });

        const itemIds = cart.map(i => i.id);
        const stockRes = await fetch("http://localhost:8003/stock/decrement", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: itemIds })
        });
        if (stockRes.ok) setStock(await stockRes.json());
      } catch(e) {
        console.error("Order or stock update failed", e);
      }

      setStatus('success');
      setCart([]);
    } catch (e) {
      setStatus('error');
      setTimeout(() => setStatus('healing'), 2000);
    }
  };

  // Auto-poll health when in 'healing' state for Checkout
  useEffect(() => {
    let interval;
    if (status === 'healing') {
      interval = setInterval(async () => {
        try {
          const res = await fetch("http://localhost:8002/health");
          if (res.ok) {
            setStatus('healed');
            clearInterval(interval);
          }
        } catch (e) {}
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [status]);

  const simulateOutage = async (enable, type = 'default') => {
    try {
      await fetch(`http://localhost:8002/chaos/fail?enable=${enable}&type=${type}`, { method: 'POST' });
      setDemoStatus(enable ? `⚠ Outage Activated! (${type === 'cache' ? 'Cache' : 'DB'} Locked)` : '✅ Systems Restored');
      setTimeout(() => setDemoStatus(''), 4000);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-8 font-sans">
      <header className="flex justify-between items-center mb-12 border-b border-gray-800 pb-4">
        <div className="flex items-center space-x-3">
          <ShieldCheck className="w-8 h-8 text-blue-500" />
          <h1 className="text-2xl font-bold tracking-tight">Sentinel Store</h1>
        </div>
        <div className="flex items-center space-x-2 bg-gray-800 px-4 py-2 rounded-full">
          <ShoppingCart className="w-5 h-5 text-gray-400" />
          <span className="font-semibold">{cart.length} items</span>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-semibold mb-4">Available Products</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {products.map(p => (
              <div key={p.id} className="bg-gray-800 p-6 rounded-xl border border-gray-700 hover:border-gray-600 transition-colors">
                <div className="flex justify-between items-start mb-4">
                  <p.icon className="w-10 h-10 text-blue-400" />
                  <div className="flex flex-col items-end">
                    <span className="text-lg font-bold">${p.price}</span>
                    <span className="text-xs font-medium text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full mt-1">In Stock: {stock[p.id] !== undefined ? stock[p.id] : '...'}</span>
                  </div>
                </div>
                <h3 className="text-lg font-medium mb-4">{p.name}</h3>
                <button 
                  onClick={() => addToCart(p)}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-medium transition-colors"
                >
                  Add to Cart
                </button>
              </div>
            ))}
          </div>


        </div>

        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 h-fit">
          <h2 className="text-xl font-semibold mb-6 flex items-center">
            <ShoppingCart className="w-5 h-5 mr-2" />
            Your Cart
          </h2>
          
          <div className="space-y-4 mb-6 min-h-[120px]">
            {cart.length === 0 ? (
              <p className="text-gray-500 text-center mt-8">Your cart is empty</p>
            ) : (
              cart.map((item, i) => (
                <div key={i} className="flex justify-between items-center text-sm bg-gray-900/50 p-3 rounded-lg">
                  <span>{item.name}</span>
                  <span className="text-gray-400">${item.price.toFixed(2)}</span>
                </div>
              ))
            )}
          </div>
          
          <div className="border-t border-gray-700 pt-4 mb-6">
            <div className="flex justify-between items-center font-bold text-lg">
              <span>Total:</span>
              <span>${total.toFixed(2)}</span>
            </div>
          </div>

          <button 
            onClick={handleCheckout}
            disabled={cart.length === 0 || ['processing', 'healing', 'error'].includes(status)}
            className={`w-full py-3 rounded-lg font-bold transition-colors mb-4 text-white
              ${status === 'healing' ? 'bg-amber-600 opacity-80' : 
                status === 'healed' ? 'bg-emerald-600 hover:bg-emerald-700 animate-pulse' :
                'bg-blue-600 hover:bg-blue-700 disabled:opacity-50'}`}
          >
            {status === 'processing' ? 'Processing...' : 
             status === 'healing' ? 'AI Auto-Healing...' :
             status === 'healed' ? 'Retry Checkout' : 'Checkout'}
          </button>

          {status === 'success' && (
            <div className="bg-emerald-900/50 text-emerald-400 p-3 rounded-lg text-center border border-emerald-800 flex items-center justify-center gap-2">
              <CheckCircle2 className="w-5 h-5" /> Order placed successfully!
            </div>
          )}
          
          {status === 'error' && (
            <div className="bg-red-900/50 text-red-400 p-3 rounded-lg text-center border border-red-800 font-medium flex items-center justify-center gap-2">
              <AlertTriangle className="w-5 h-5" /> Payment failed.
            </div>
          )}

          {status === 'healing' && (
            <div className="bg-amber-900/40 text-amber-400 p-4 rounded-lg text-sm border border-amber-800/50 flex flex-col items-center gap-3">
              <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
              <div className="text-center">
                <p className="font-bold mb-1">SentinelOps AI Alerted</p>
                <p className="opacity-80 text-xs">System sorting out issue automatically. Please wait...</p>
              </div>
            </div>
          )}

          {status === 'healed' && (
            <div className="bg-emerald-900/40 text-emerald-400 p-4 rounded-lg text-sm border border-emerald-800/50 flex flex-col items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-emerald-500" />
              <div className="text-center">
                <p className="font-bold">System Automatically Resolved!</p>
                <p className="opacity-80 text-xs">The AI agent has restored the database. You may now checkout.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="fixed bottom-4 right-4 bg-gray-950/80 p-4 rounded-xl border border-gray-800 backdrop-blur-sm shadow-2xl">
        <div className="flex flex-col space-y-2 min-w-[160px]">
          <span className="text-xs text-gray-500 font-mono mb-1 uppercase tracking-widest text-center">Demo Controls</span>
          <button 
            onClick={() => simulateOutage(true, 'default')}
            className="flex items-center justify-center px-4 py-2 bg-red-950 hover:bg-red-900 text-red-500 rounded text-sm border border-red-900/50 transition-colors"
          >
            <AlertTriangle className="w-4 h-4 mr-2" />
            Simulate DB Outage
          </button>
          <button 
            onClick={() => simulateOutage(true, 'cache')}
            className="flex items-center justify-center px-4 py-2 bg-fuchsia-950 hover:bg-fuchsia-900 text-fuchsia-500 rounded text-sm border border-fuchsia-900/50 transition-colors"
          >
            <AlertTriangle className="w-4 h-4 mr-2" />
            Simulate Cache Outage
          </button>

          {demoStatus && (
            <div className="mt-2 text-center text-xs font-bold animate-pulse text-amber-500">
              {demoStatus}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
