import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, SlidersHorizontal, RefreshCw, PhoneCall, Info, HelpCircle } from 'lucide-react';
import { Product, CartItem, Order, Language, Category, Fabric } from './types';
import { INITIAL_PRODUCTS, DICTIONARY } from './data';

// Component imports
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import ProductCard from './components/ProductCard';
import ProductDetailsModal from './components/ProductDetailsModal';
import CartDrawer from './components/CartDrawer';
import SellerDashboard from './components/SellerDashboard';
import AuthModal from './components/AuthModal';
import AccountDrawer from './components/AccountDrawer';

// Firebase & Service imports
import { authService, orderService, wishlistService, UserProfile } from './firebase';

export default function App() {
  // 1. Core State Managers
  const [language, setLanguage] = useState<Language>('en');
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  
  // UI states
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isBuyNowFlow, setIsBuyNowFlow] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isSellerMode, setIsSellerMode] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  
  // User Profile from DB (Auth)
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  // Storefront Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');
  const [selectedFabric, setSelectedFabric] = useState<Fabric | 'All'>('All');
  const [selectedSizeFilter, setSelectedSizeFilter] = useState<string | 'All'>('All');

  const d = DICTIONARY[language];

  // 2. Auth State Synchronization
  useEffect(() => {
    const unsubscribe = authService.subscribe((profile) => {
      setUserProfile(profile);
    });
    return () => unsubscribe();
  }, []);

  // 3. Load Initial State from Persistent Storage (Local Storage fallback)
  useEffect(() => {
    // Products Catalog
    const savedProducts = localStorage.getItem('libas_boutique_products');
    if (savedProducts) {
      try {
        setProducts(JSON.parse(savedProducts));
      } catch (e) {
        setProducts(INITIAL_PRODUCTS);
      }
    } else {
      setProducts(INITIAL_PRODUCTS);
      localStorage.setItem('libas_boutique_products', JSON.stringify(INITIAL_PRODUCTS));
    }

    // Shopping Cart
    const savedCart = localStorage.getItem('libas_boutique_cart');
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {}
    }
  }, []);

  // 4. Load all orders when entering Seller Mode or when user changes
  useEffect(() => {
    orderService.loadOrders().then((allOrders) => {
      setOrders(allOrders);
    });
  }, [isSellerMode, userProfile]);

  // 5. Storage Triggers
  const saveProductsToStorage = (updatedProducts: Product[]) => {
    setProducts(updatedProducts);
    localStorage.setItem('libas_boutique_products', JSON.stringify(updatedProducts));
  };

  const saveCartToStorage = (updatedCart: CartItem[]) => {
    setCart(updatedCart);
    localStorage.setItem('libas_boutique_cart', JSON.stringify(updatedCart));
  };

  // 6. Cart Operations
  const handleAddToBag = (product: Product, size: string, quantity: number) => {
    const existingIndex = cart.findIndex(
      (item) => item.product.id === product.id && item.selectedSize === size
    );

    let updatedCart = [...cart];
    if (existingIndex > -1) {
      updatedCart[existingIndex].quantity += quantity;
    } else {
      updatedCart.push({ product, quantity, selectedSize: size });
    }

    saveCartToStorage(updatedCart);
  };

  const handleUpdateQuantity = (productId: string, size: string, change: number) => {
    const updatedCart = cart
      .map((item) => {
        if (item.product.id === productId && item.selectedSize === size) {
          return { ...item, quantity: Math.max(1, item.quantity + change) };
        }
        return item;
      });
    saveCartToStorage(updatedCart);
  };

  const handleRemoveCartItem = (productId: string, size: string) => {
    const updatedCart = cart.filter(
      (item) => !(item.product.id === productId && item.selectedSize === size)
    );
    saveCartToStorage(updatedCart);
  };

  const handleClearCart = () => {
    saveCartToStorage([]);
  };

  // 7. Merchant Dashboard Operations (Selling clothes)
  const handleAddProduct = (newProduct: Product) => {
    const updatedProducts = [newProduct, ...products];
    saveProductsToStorage(updatedProducts);
  };

  const handleDeleteProduct = (productId: string) => {
    const updatedProducts = products.filter((p) => p.id !== productId);
    saveProductsToStorage(updatedProducts);
  };

  const handleUpdateProductStock = (productId: string, newStock: number) => {
    const updated = products.map(p => p.id === productId ? { ...p, stock: newStock } : p);
    saveProductsToStorage(updated);
  };

  const handlePlaceOrder = async (newOrder: Order) => {
    // Record Order to Real or Simulated DB
    await orderService.placeOrder(newOrder);

    // Sync client state
    setOrders(prev => [newOrder, ...prev]);

    // Adjust catalog stock levels dynamically
    const updatedProducts = products.map((prod) => {
      const orderItem = newOrder.items.find((item) => item.productId === prod.id);
      if (orderItem) {
        return {
          ...prod,
          stock: Math.max(0, prod.stock - orderItem.quantity),
        };
      }
      return prod;
    });
    saveProductsToStorage(updatedProducts);
  };

  const handleUpdateOrderStatus = async (orderId: string, status: 'Pending' | 'Shipped' | 'Delivered') => {
    await orderService.updateOrderStatus(orderId, status);
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
  };

  const handleDeleteOrder = async (orderId: string) => {
    await orderService.deleteOrder(orderId);
    setOrders(prev => prev.filter(o => o.id !== orderId));
  };

  // 8. Wishlist Evaluators
  const isWishlisted = (productId: string) => {
    if (!userProfile) return false;
    return userProfile.wishlist?.includes(productId) || false;
  };

  const handleToggleWishlist = async (productId: string) => {
    if (!userProfile) {
      setIsAuthOpen(true);
      return;
    }
    const updatedWishlist = await wishlistService.toggleWishlist(userProfile.email, productId);
    setUserProfile(prev => prev ? { ...prev, wishlist: updatedWishlist } : null);
  };

  const handleLogout = async () => {
    await authService.logout();
    setUserProfile(null);
    setIsAccountOpen(false);
    setIsSellerMode(false);
  };

  // 9. Reset Filters Shortcut
  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedFabric('All');
    setSelectedSizeFilter('All');
  };

  // 10. Filter Evaluation Logic
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.nameHi.includes(searchQuery) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.descriptionHi.includes(searchQuery) ||
      p.fabric.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    const matchesFabric = selectedFabric === 'All' || p.fabric === selectedFabric;
    const matchesSize = selectedSizeFilter === 'All' || p.sizes.includes(selectedSizeFilter);

    return matchesSearch && matchesCategory && matchesFabric && matchesSize;
  });

  // Category and fabric lists for styling selectors
  const CATEGORIES: (Category | 'All')[] = ['All', 'Saree', 'Kurta', 'Lehenga', 'Sherwani', 'Fusion', 'Custom'];
  const FABRICS: (Fabric | 'All')[] = ['All', 'Raw Silk', 'Organza', 'Chiffon', 'Banarasi Silk', 'Georgette', 'Velvet', 'Premium Cotton'];
  const SIZES = ['All', 'Free Size', 'XS', 'S', 'M', 'L', 'XL', 'XXL'];

  // Scroll handler to jump directly to catalog
  const scrolltoCatalog = () => {
    const element = document.getElementById('catalog-section');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#fdfdfc] text-stone-900 flex flex-col selection:bg-amber-100 selection:text-amber-900">
      
      {/* 1. Global Navigation */}
      <Navbar
        language={language}
        setLanguage={setLanguage}
        cartCount={cart.reduce((sum, item) => sum + item.quantity, 0)}
        onCartClick={() => setIsCartOpen(true)}
        isSellerMode={isSellerMode}
        setIsSellerMode={setIsSellerMode}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        userProfile={userProfile}
        onAuthClick={() => setIsAuthOpen(true)}
        onAccountClick={() => setIsAccountOpen(true)}
      />

      {/* 2. Main Area Grid */}
      <main className="flex-grow">
        <AnimatePresence mode="wait">
          {!isSellerMode ? (
            /* STOREFRONT VIEWER MODE */
            <motion.div
              key="storefront"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              {/* Luxury Cover Header Section */}
              <HeroSection language={language} onExploreClick={scrolltoCatalog} />

              {/* Main Store Catalog Stage */}
              <section id="catalog-section" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 scroll-mt-20">
                
                {/* Header Title Grid */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 border-b border-stone-200 pb-6">
                  <div>
                    <h2 className="font-serif text-3xl md:text-4xl text-stone-900 font-medium tracking-wide">
                      {d.featured}
                    </h2>
                    <p className="text-stone-500 text-xs sm:text-sm mt-1.5 font-sans">
                      {language === 'hi' 
                        ? 'विशेष रूप से तैयार किए गए बेहतरीन भारतीय वस्त्र, जो आपको दें शाही रूप।' 
                        : 'Discover bespoke clothing designed for sophisticated aesthetics and timeless luxury.'}
                    </p>
                  </div>

                  {/* Reset Filters Trigger */}
                  {(selectedCategory !== 'All' || selectedFabric !== 'All' || selectedSizeFilter !== 'All' || searchQuery !== '') && (
                    <button
                      onClick={handleResetFilters}
                      className="text-xs uppercase font-mono tracking-widest text-amber-700 hover:text-stone-900 transition-colors flex items-center gap-1.5 self-start cursor-pointer border border-stone-200/80 px-3 py-1.5 bg-stone-50"
                    >
                      <RefreshCw size={12} />
                      <span>{d.resetFilters}</span>
                    </button>
                  )}
                </div>

                {/* Filter Sidebar Controller + Catalog Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
                  
                  {/* Left Column: Traditional Search Filters Drawer */}
                  <div className="lg:col-span-1 bg-white border border-stone-200 p-5 space-y-6 sticky top-24">
                    <div className="flex items-center gap-2 border-b border-stone-100 pb-3 text-stone-900">
                      <SlidersHorizontal size={15} className="text-amber-600" />
                      <span className="text-xs uppercase font-mono tracking-widest font-semibold">
                        {d.filterBy}
                      </span>
                    </div>

                    {/* Filter categories */}
                    <div>
                      <h4 className="text-xs uppercase font-mono tracking-wider text-stone-400 mb-2.5">
                        {d.categories}
                      </h4>
                      <div className="flex flex-wrap lg:flex-col gap-1.5">
                        {CATEGORIES.map((cat) => (
                          <button
                            key={cat}
                            onClick={() => setSelectedCategory(cat)}
                            className={`text-xs px-3 py-2 text-left transition-all rounded-sm cursor-pointer ${
                              selectedCategory === cat
                                ? 'bg-stone-900 text-stone-100 font-semibold pl-4'
                                : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                            }`}
                          >
                            {cat === 'All' ? d.all : cat}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Filter fabrics */}
                    <div>
                      <h4 className="text-xs uppercase font-mono tracking-wider text-stone-400 mb-2.5">
                        {d.fabrics}
                      </h4>
                      <div className="flex flex-wrap lg:flex-col gap-1.5">
                        {FABRICS.map((fab) => (
                          <button
                            key={fab}
                            onClick={() => setSelectedFabric(fab)}
                            className={`text-xs px-3 py-1.5 text-left transition-all rounded-sm cursor-pointer ${
                              selectedFabric === fab
                                ? 'bg-stone-900 text-stone-100 font-semibold pl-4'
                                : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                            }`}
                          >
                            {fab}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Filter sizes */}
                    <div>
                      <h4 className="text-xs uppercase font-mono tracking-wider text-stone-400 mb-2.5">
                        {d.sizes}
                      </h4>
                      <div className="flex gap-1.5 flex-wrap">
                        {SIZES.map((sz) => (
                          <button
                            key={sz}
                            onClick={() => setSelectedSizeFilter(sz)}
                            className={`px-2.5 py-1.5 text-[10px] font-mono border transition-all cursor-pointer ${
                              selectedSizeFilter === sz
                                ? 'bg-stone-900 text-stone-100 border-stone-900 font-bold'
                                : 'border-stone-200 text-stone-600 hover:border-stone-400'
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Columns: Clothes Product Catalog Grid */}
                  <div className="lg:col-span-3">
                    {filteredProducts.length === 0 ? (
                      <div className="text-center py-24 border border-dashed border-stone-200 bg-stone-50/50 flex flex-col items-center">
                        <Info size={32} className="text-stone-300 mb-3" />
                        <p className="font-serif italic text-lg text-stone-500">
                          {language === 'hi' 
                            ? 'आपकी खोज के अनुसार कोई वस्त्र नहीं मिला।' 
                            : 'No matching exquisite apparel found.'}
                        </p>
                        <p className="text-xs text-stone-400 max-w-xs mt-1.5">
                          {language === 'hi'
                            ? 'कृपया अलग फ़िल्टर आकारों या कूपनों का प्रयास करें।'
                            : 'Try updating your search phrase or clearing selected material fabric filters.'}
                        </p>
                        <button
                          onClick={handleResetFilters}
                          className="mt-6 px-5 py-2.5 bg-stone-900 hover:bg-stone-800 text-stone-100 text-xs font-mono uppercase tracking-widest cursor-pointer"
                        >
                          Show All Clothes
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 sm:gap-8">
                        {filteredProducts.map((p) => (
                          <ProductCard
                            key={p.id}
                            product={p}
                            language={language}
                            onViewDetails={(prod) => setSelectedProduct(prod)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Additional Feature Box: Bespoke Couture Consultations */}
                <div className="mt-20 p-6 sm:p-10 bg-stone-950 text-stone-100 border border-stone-800 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
                  <div className="absolute inset-0 opacity-10 pointer-events-none">
                    <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-amber-500 rounded-full blur-[100px]" />
                  </div>
                  
                  <div className="space-y-2 relative z-10 text-center md:text-left">
                    <span className="text-amber-400 text-xs uppercase font-mono tracking-widest block">
                      ✦ {language === 'hi' ? 'विशेष ऑर्डर और डिज़ाइनिंग' : 'Custom Atelier Designing'}
                    </span>
                    <h3 className="font-serif text-2xl md:text-3xl font-medium">
                      {language === 'hi' ? 'अपनी मनपसंद फिटिंग और कढ़ाई करवाएं' : 'Bespoke Tailoring Consultations'}
                    </h3>
                    <p className="text-stone-400 text-xs sm:text-sm max-w-2xl leading-relaxed">
                      {language === 'hi'
                        ? 'यदि आप अपनी माप के अनुसार कोई डिज़ाइन बनवाना चाहते हैं, तो हमारे मास्टर बुटीक डिजाइनर से निःशुल्क परामर्श कॉल बुक करें।'
                        : 'Own a personalized design crafted to your direct measurements. Submit custom request, and our couturier designers will schedule a private alignment call.'}
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      const name = prompt(language === 'hi' ? 'आपका नाम दर्ज करें:' : 'Please enter your name:');
                      const phone = prompt(language === 'hi' ? 'आपका मोबाइल नंबर दर्ज करें:' : 'Please enter your phone number:');
                      if (name && phone) {
                        alert(language === 'hi' 
                          ? `धन्यवाद ${name}! हमारी टीम बहुत जल्द आपसे संपर्क करेगी।` 
                          : `Thank you ${name}! Our styling team will call you back within 24 hours.`
                        );
                      }
                    }}
                    className="px-6 py-3 bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold text-xs uppercase tracking-widest cursor-pointer whitespace-nowrap group flex items-center gap-2 relative z-10"
                  >
                    <PhoneCall size={14} />
                    <span>{language === 'hi' ? 'परामर्श बुक करें' : 'Book Callback'}</span>
                  </button>
                </div>
              </section>
            </motion.div>
          ) : (
            /* SELLER INVENTORY PORTAL MODE */
            <motion.div
              key="seller-dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              <SellerDashboard
                products={products}
                orders={orders}
                language={language}
                onAddProduct={handleAddProduct}
                onDeleteProduct={handleDeleteProduct}
                onUpdateProductStock={handleUpdateProductStock}
                onUpdateOrderStatus={handleUpdateOrderStatus}
                onDeleteOrder={handleDeleteOrder}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* 3. Product Details Modal Popover */}
      <ProductDetailsModal
        product={selectedProduct}
        language={language}
        userProfile={userProfile}
        onClose={() => setSelectedProduct(null)}
        onAddToBag={handleAddToBag}
        onToggleWishlist={handleToggleWishlist}
        isWishlisted={selectedProduct ? isWishlisted(selectedProduct.id) : false}
        onOpenAuth={() => setIsAuthOpen(true)}
        onBuyNow={(prod, size, qty) => {
          handleAddToBag(prod, size, qty);
          setIsBuyNowFlow(true);
          setIsCartOpen(true);
        }}
      />

      {/* 4. Sliding Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => {
          setIsCartOpen(false);
          setIsBuyNowFlow(false);
        }}
        cartItems={cart}
        language={language}
        userProfile={userProfile}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveCartItem}
        onPlaceOrder={handlePlaceOrder}
        onClearCart={handleClearCart}
        onOpenAuth={() => setIsAuthOpen(true)}
        initialCheckout={isBuyNowFlow}
      />

      {/* 5. Authentication Modal Popover */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        language={language}
        onSuccess={(profile) => {
          setUserProfile(profile);
          setIsAuthOpen(false);
        }}
      />

      {/* 6. User Account & Wishlist Drawer */}
      <AccountDrawer
        isOpen={isAccountOpen}
        onClose={() => setIsAccountOpen(false)}
        language={language}
        userProfile={userProfile}
        onLogout={handleLogout}
        products={products}
        onViewProduct={(prod) => {
          setSelectedProduct(prod);
          setIsAccountOpen(false);
        }}
        onRemoveWishlist={handleToggleWishlist}
      />

      {/* 7. Website Brand Footer */}
      <footer className="bg-stone-950 text-stone-400 border-t border-stone-800 py-12 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 border-b border-stone-850 pb-8 mb-8">
          
          {/* Logo */}
          <div className="flex flex-col items-center md:items-start text-center md:text-left">
            <span className="font-serif text-xl font-bold text-amber-400 tracking-wider">
              {d.brandName}
            </span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-stone-500 font-mono mt-0.5">
              {d.brandTagline}
            </span>
          </div>

          {/* Quick Informational Links */}
          <div className="flex flex-wrap justify-center gap-6 text-xs text-stone-400">
            <span className="hover:text-stone-200 cursor-pointer">About Atelier</span>
            <span className="hover:text-stone-200 cursor-pointer">Exquisite Craftsmanship</span>
            <span className="hover:text-stone-200 cursor-pointer">Bespoke Fit Guide</span>
            <span className="hover:text-stone-200 cursor-pointer">Contact Atelier</span>
          </div>

          {/* Prompt / Guide Alert for Seller */}
          <div className="text-xs text-stone-500 font-serif italic max-w-xs text-center md:text-right">
            📍 {d.adminLoginMsg}
          </div>
        </div>

        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-center">
          <p className="text-[11px] text-stone-500">
            {d.allRightsReserved}
          </p>
          <p className="text-[11px] text-stone-600 font-mono">
            Designed for Elite Indian Bridal & Casual Wear Storefronts
          </p>
        </div>
      </footer>
    </div>
  );
}
