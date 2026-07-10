import React, { useState, useEffect } from 'react';
import { 
  PlusCircle, Package, Receipt, IndianRupee, Trash2, 
  CheckCircle2, TrendingUp, Sparkles, Layers, Ticket, Power, Edit
} from 'lucide-react';
import { Product, Order, Language, Category, Fabric } from '../types';
import { DICTIONARY } from '../data';
import { couponService, Coupon } from '../firebase';

interface SellerDashboardProps {
  products: Product[];
  orders: Order[];
  language: Language;
  onAddProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onUpdateProductStock: (productId: string, newStock: number) => void;
  onUpdateOrderStatus: (orderId: string, status: 'Pending' | 'Shipped' | 'Delivered') => void;
  onDeleteOrder: (orderId: string) => void;
}

export default function SellerDashboard({
  products,
  orders,
  language,
  onAddProduct,
  onDeleteProduct,
  onUpdateProductStock,
  onUpdateOrderStatus,
  onDeleteOrder,
}: SellerDashboardProps) {
  const d = DICTIONARY[language];
  const [activeTab, setActiveTab] = useState<'inventory' | 'orders' | 'coupons'>('inventory');

  // Form states for listing new clothes
  const [newProdName, setNewProdName] = useState('');
  const [newProdNameHi, setNewProdNameHi] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdDescHi, setNewProdDescHi] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdStock, setNewProdStock] = useState('10');
  const [newProdCategory, setNewProdCategory] = useState<Category>('Saree');
  const [newProdFabric, setNewProdFabric] = useState<Fabric>('Raw Silk');
  const [selectedSizes, setSelectedSizes] = useState<string[]>(['M', 'L']);
  
  // Coupon management state
  const [couponsList, setCouponsList] = useState<Coupon[]>([]);
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percentage' | 'fixed'>('percentage');
  const [newCouponValue, setNewCouponValue] = useState('');
  const [newCouponMin, setNewCouponMin] = useState('');

  // Editing stock inline state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editingStockValue, setEditingStockValue] = useState<string>('');

  // Pre-configured premium model image options for quick listing
  const IMAGE_TEMPLATES = [
    { name: 'Red Bridal Saree', url: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=600' },
    { name: 'Groom Sherwani', url: 'https://images.unsplash.com/photo-1597983073493-88cd35cf93b0?auto=format&fit=crop&q=80&w=600' },
    { name: 'Golden Lehenga', url: 'https://images.unsplash.com/photo-1610030469668-93535c17b6b3?auto=format&fit=crop&q=80&w=600' },
    { name: 'Designer Salwar Suit', url: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&q=80&w=600' },
  ];
  
  const [newProdImage, setNewProdImage] = useState(IMAGE_TEMPLATES[0].url);

  // Business calculations
  const totalRevenue = orders.reduce((sum, ord) => sum + ord.total, 0);

  // Load coupons from service
  useEffect(() => {
    couponService.loadCoupons().then(list => {
      setCouponsList(list);
    });
  }, [activeTab]);

  const handleSizeToggle = (size: string) => {
    if (selectedSizes.includes(size)) {
      setSelectedSizes(selectedSizes.filter((s) => s !== size));
    } else {
      setSelectedSizes([...selectedSizes, size]);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName || !newProdPrice) {
      alert(language === 'hi' ? 'कृपया उत्पाद का नाम और कीमत दर्ज करें।' : 'Please specify product name and price.');
      return;
    }

    const priceNum = parseFloat(newProdPrice);
    const stockNum = parseInt(newProdStock, 10);

    if (isNaN(priceNum) || priceNum <= 0) {
      alert(language === 'hi' ? 'कृपया एक मान्य मूल्य दर्ज करें।' : 'Please specify a valid price.');
      return;
    }

    const productToAdd: Product = {
      id: 'prod_' + Math.floor(Math.random() * 1000000),
      name: newProdName,
      nameHi: newProdNameHi || newProdName,
      description: newProdDesc || 'Premium designer clothing handcrafted in our atelier.',
      descriptionHi: newProdDescHi || 'हमारे बुटीक में हस्तनिर्मित प्रीमियम डिजाइनर कपड़े।',
      price: priceNum,
      image: newProdImage,
      category: newProdCategory,
      fabric: newProdFabric,
      sizes: selectedSizes.length > 0 ? selectedSizes : ['Free Size'],
      rating: 4.8,
      reviewsCount: 1,
      isFeatured: false,
      stock: isNaN(stockNum) ? 5 : stockNum,
    };

    onAddProduct(productToAdd);

    // Reset fields
    setNewProdName('');
    setNewProdNameHi('');
    setNewProdDesc('');
    setNewProdDescHi('');
    setNewProdPrice('');
    setNewProdStock('10');
    alert(d.productAdded);
  };

  const handleAddCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(newCouponValue);
    const minP = parseFloat(newCouponMin || '0');

    if (!newCouponCode.trim() || isNaN(val) || val <= 0) {
      alert('Please fill out all coupon details with valid numbers.');
      return;
    }

    const codeUpper = newCouponCode.trim().toUpperCase();
    const newCoupon: Coupon = {
      code: codeUpper,
      discountType: newCouponType,
      value: val,
      minPurchase: isNaN(minP) ? 0 : minP,
      active: true
    };

    await couponService.addCoupon(newCoupon);
    
    // Refresh list
    const updatedList = await couponService.loadCoupons();
    setCouponsList(updatedList);
    
    // Reset form
    setNewCouponCode('');
    setNewCouponValue('');
    setNewCouponMin('');
  };

  const handleDeleteCoupon = async (code: string) => {
    if (confirm(`Remove promo code ${code}?`)) {
      await couponService.deleteCoupon(code);
      const updatedList = await couponService.loadCoupons();
      setCouponsList(updatedList);
    }
  };

  const handleUpdateStockSubmit = (productId: string) => {
    const parsed = parseInt(editingStockValue, 10);
    if (!isNaN(parsed) && parsed >= 0) {
      onUpdateProductStock(productId, parsed);
      setEditingProductId(null);
    }
  };

  const formattedCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Dashboard Top Header & Stats Card */}
      <div className="bg-stone-900 text-stone-100 p-6 md:p-8 mb-8 border border-stone-800 shadow-md">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
          <div>
            <span className="text-amber-400 text-xs font-mono tracking-widest uppercase flex items-center gap-1">
              <Sparkles size={12} />
              {language === 'hi' ? 'व्यापार प्रबंधन पोर्टल' : 'Atelier Merchant Operations'}
            </span>
            <h1 className="font-serif text-3xl md:text-4xl tracking-wide mt-1">
              {d.manageShop}
            </h1>
          </div>

          {/* Quick Stats Summary Grid */}
          <div className="flex gap-4 flex-wrap w-full md:w-auto">
            <div className="bg-stone-950/60 border border-stone-850 px-4 py-3 flex items-center gap-3 min-w-[140px]">
              <IndianRupee className="text-amber-400 stroke-1" size={24} />
              <div>
                <p className="text-[10px] text-stone-400 uppercase font-mono">{language === 'hi' ? 'कुल बिक्री' : 'Total Revenue'}</p>
                <p className="font-mono text-base font-bold text-amber-200">{formattedCurrency(totalRevenue)}</p>
              </div>
            </div>

            <div className="bg-stone-950/60 border border-stone-850 px-4 py-3 flex items-center gap-3 min-w-[140px]">
              <Package className="text-stone-300 stroke-1" size={24} />
              <div>
                <p className="text-[10px] text-stone-400 uppercase font-mono">{language === 'hi' ? 'कुल परिधान' : 'Apparel Stock'}</p>
                <p className="font-mono text-base font-bold">{products.length} Items</p>
              </div>
            </div>

            <div className="bg-stone-950/60 border border-stone-850 px-4 py-3 flex items-center gap-3 min-w-[140px]">
              <TrendingUp className="text-green-500 stroke-1" size={24} />
              <div>
                <p className="text-[10px] text-stone-400 uppercase font-mono">{language === 'hi' ? 'ऑर्डर प्राप्त' : 'Orders Handled'}</p>
                <p className="font-mono text-base font-bold text-green-400">{orders.length} Placed</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex gap-2 border-t border-stone-800 pt-4">
          <button
            onClick={() => setActiveTab('inventory')}
            className={`px-4 py-2 text-xs font-mono uppercase tracking-widest transition-colors cursor-pointer ${
              activeTab === 'inventory'
                ? 'bg-amber-500 text-stone-950 font-bold'
                : 'text-stone-300 hover:text-amber-400 border border-stone-800'
            }`}
          >
            👗 {language === 'hi' ? 'कपड़े व इन्वेंटरी' : 'Clothes Catalog'} ({products.length})
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2 text-xs font-mono uppercase tracking-widest transition-colors cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-amber-500 text-stone-950 font-bold'
                : 'text-stone-300 hover:text-amber-400 border border-stone-800'
            }`}
          >
            📦 {language === 'hi' ? 'प्राप्त ऑर्डर सूची' : 'Client Orders'} ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab('coupons')}
            className={`px-4 py-2 text-xs font-mono uppercase tracking-widest transition-colors cursor-pointer ${
              activeTab === 'coupons'
                ? 'bg-amber-500 text-stone-950 font-bold'
                : 'text-stone-300 hover:text-amber-400 border border-stone-800'
            }`}
          >
            🎫 {language === 'hi' ? 'कूपन प्रबंधन' : 'Promo Vouchers'} ({couponsList.length})
          </button>
        </div>
      </div>

      {/* TAB CONTENTS: INVENTORY MANAGEMENT */}
      {activeTab === 'inventory' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* New Clothing Listing Form (1/3 columns) */}
          <div className="lg:col-span-1 bg-white border border-stone-200 p-6 shadow-xs flex flex-col">
            <div className="flex items-center gap-2 pb-4 mb-6 border-b border-stone-100 text-stone-900">
              <PlusCircle size={18} className="text-amber-600" />
              <h3 className="font-serif text-lg font-medium tracking-wide">
                {d.addNewClothes}
              </h3>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
              {/* Product Name (Bilingual) */}
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-mono text-stone-400 mb-1">
                    {d.name} (English) *
                  </label>
                  <input
                    required
                    type="text"
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    placeholder="e.g. Royal Maroon Silk Sherwani"
                    className="w-full p-2 border border-stone-200 text-xs focus:outline-none focus:border-stone-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-mono text-stone-400 mb-1">
                    {d.nameHi} (हिन्दी)
                  </label>
                  <input
                    type="text"
                    value={newProdNameHi}
                    onChange={(e) => setNewProdNameHi(e.target.value)}
                    placeholder="जैसे: रॉयल मैरून सिल्क शेरवानी"
                    className="w-full p-2 border border-stone-200 text-xs focus:outline-none focus:border-stone-900 bg-white"
                  />
                </div>
              </div>

              {/* Price & Stock */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-mono text-stone-400 mb-1">
                    {d.price} (INR ₹) *
                  </label>
                  <input
                    required
                    type="number"
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(e.target.value)}
                    placeholder="e.g. 15000"
                    className="w-full p-2 border border-stone-200 text-xs focus:outline-none focus:border-stone-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-mono text-stone-400 mb-1">
                    {d.stock} *
                  </label>
                  <input
                    required
                    type="number"
                    value={newProdStock}
                    onChange={(e) => setNewProdStock(e.target.value)}
                    placeholder="e.g. 10"
                    className="w-full p-2 border border-stone-200 text-xs focus:outline-none focus:border-stone-900 bg-white"
                  />
                </div>
              </div>

              {/* Category & Fabric */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-mono text-stone-400 mb-1">
                    {d.category}
                  </label>
                  <select
                    value={newProdCategory}
                    onChange={(e) => setNewProdCategory(e.target.value as Category)}
                    className="w-full p-2 border border-stone-200 text-xs focus:outline-none bg-white"
                  >
                    <option value="Saree">Saree</option>
                    <option value="Kurta">Kurta</option>
                    <option value="Lehenga">Lehenga</option>
                    <option value="Sherwani">Sherwani</option>
                    <option value="Fusion">Fusion</option>
                    <option value="Custom">Custom</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-mono text-stone-400 mb-1">
                    Fabric Style
                  </label>
                  <select
                    value={newProdFabric}
                    onChange={(e) => setNewProdFabric(e.target.value as Fabric)}
                    className="w-full p-2 border border-stone-200 text-xs focus:outline-none bg-white"
                  >
                    <option value="Banarasi Silk">Banarasi Silk</option>
                    <option value="Raw Silk">Raw Silk</option>
                    <option value="Organza">Organza</option>
                    <option value="Chiffon">Chiffon</option>
                    <option value="Georgette">Georgette</option>
                    <option value="Velvet">Velvet</option>
                    <option value="Premium Cotton">Premium Cotton</option>
                  </select>
                </div>
              </div>

              {/* Bilingual Description */}
              <div>
                <label className="block text-[10px] uppercase tracking-wider font-mono text-stone-400 mb-1">
                  Atelier Description (English)
                </label>
                <textarea
                  rows={2}
                  value={newProdDesc}
                  onChange={(e) => setNewProdDesc(e.target.value)}
                  placeholder="Tell clients about weave, design detail..."
                  className="w-full p-2 border border-stone-200 text-xs focus:outline-none focus:border-stone-900 bg-white"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider font-mono text-stone-400 mb-1">
                  Atelier Description (हिन्दी)
                </label>
                <textarea
                  rows={2}
                  value={newProdDescHi}
                  onChange={(e) => setNewProdDescHi(e.target.value)}
                  placeholder="कपड़े के बुनने का तरीका, कढ़ाई..."
                  className="w-full p-2 border border-stone-200 text-xs focus:outline-none focus:border-stone-900 bg-white"
                />
              </div>

              {/* Sizes Available Checklist */}
              <div>
                <label className="block text-[10px] uppercase tracking-wider font-mono text-stone-400 mb-1.5">
                  Available Atelier Sizes *
                </label>
                <div className="flex gap-2 flex-wrap">
                  {['Free Size', 'XS', 'S', 'M', 'L', 'XL', 'XXL'].map((sz) => (
                    <button
                      type="button"
                      key={sz}
                      onClick={() => handleSizeToggle(sz)}
                      className={`px-2.5 py-1 text-[10px] font-mono font-semibold transition-all border cursor-pointer ${
                        selectedSizes.includes(sz)
                          ? 'bg-stone-900 border-stone-900 text-stone-100 scale-105'
                          : 'bg-white border-stone-200 text-stone-600 hover:border-stone-400'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pre-configured High Quality Premium Models */}
              <div>
                <label className="block text-[10px] uppercase tracking-wider font-mono text-stone-400 mb-1.5">
                  Atelier Model Presentation Photo *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {IMAGE_TEMPLATES.map((img) => (
                    <button
                      type="button"
                      key={img.name}
                      onClick={() => setNewProdImage(img.url)}
                      className={`p-1.5 text-left border rounded-sm flex items-center gap-2 bg-stone-50 transition-all cursor-pointer ${
                        newProdImage === img.url ? 'border-amber-500 ring-1 ring-amber-500/50' : 'border-stone-200'
                      }`}
                    >
                      <img src={img.url} alt="" className="w-6 h-8 object-cover rounded-sm shrink-0" />
                      <span className="text-[9px] font-medium leading-none truncate">{img.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-stone-900 to-stone-950 hover:from-stone-850 hover:to-stone-900 text-stone-100 text-xs uppercase tracking-widest font-bold shadow-md cursor-pointer transition-colors"
              >
                + Publish Apparel
              </button>
            </form>
          </div>

          {/* Clothes List (2/3 columns) */}
          <div className="lg:col-span-2 bg-white border border-stone-200 p-6 shadow-xs overflow-x-auto">
            <h3 className="font-serif text-lg font-medium text-stone-900 pb-4 mb-6 border-b border-stone-100">
              👗 {language === 'hi' ? 'सभी वस्त्र कैटलॉग' : 'Active Apparel Collections'}
            </h3>

            <table className="w-full text-left border-collapse min-w-[500px]">
              <thead>
                <tr className="border-b border-stone-200 text-stone-400 text-[10px] uppercase font-mono tracking-wider">
                  <th className="pb-3 text-left">Apparel Name</th>
                  <th className="pb-3 text-left">Category</th>
                  <th className="pb-3 text-left">Fabric Style</th>
                  <th className="pb-3 text-right">Price</th>
                  <th className="pb-3 text-center">Stock</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-stone-50/50 transition-colors">
                    {/* Item Name & image mini */}
                    <td className="py-4 px-2">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.image}
                          alt={p.name}
                          className="w-10 h-12 object-cover object-top border border-stone-100"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <p className="font-serif font-medium text-stone-900 text-sm">
                            {language === 'hi' ? p.nameHi : p.name}
                          </p>
                          <p className="text-[10px] text-stone-400 font-mono">ID: {p.id}</p>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-4 px-2 font-mono">
                      <span className="px-2 py-0.5 bg-stone-100 text-stone-800 rounded-sm text-[10px] font-semibold">
                        {p.category}
                      </span>
                    </td>

                    {/* Fabric */}
                    <td className="py-4 px-2 text-stone-500 font-medium">
                      <div className="flex items-center gap-1">
                        <Layers size={11} className="text-stone-400" />
                        <span>{p.fabric}</span>
                      </div>
                    </td>

                    {/* Price */}
                    <td className="py-4 px-2 text-right font-mono font-semibold text-stone-900">
                      {formattedCurrency(p.price)}
                    </td>

                    {/* Stock level (Editable) */}
                    <td className="py-4 px-2 text-center font-mono">
                      {editingProductId === p.id ? (
                        <div className="flex items-center justify-center gap-1">
                          <input
                            type="number"
                            value={editingStockValue}
                            onChange={(e) => setEditingStockValue(e.target.value)}
                            className="w-12 p-1 border border-amber-500 text-xs font-mono text-stone-900 focus:outline-none bg-white text-center"
                          />
                          <button
                            onClick={() => handleUpdateStockSubmit(p.id)}
                            className="p-1 bg-green-100 text-green-700 hover:bg-green-200 text-[10px] font-bold rounded cursor-pointer"
                          >
                            ✓
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-1 group">
                          <span className={`px-2 py-0.5 rounded-sm font-semibold text-[10px] ${
                            p.stock === 0
                              ? 'bg-red-50 text-red-700'
                              : p.stock < 5
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-green-50 text-green-700'
                          }`}>
                            {p.stock} pcs
                          </span>
                          <button
                            onClick={() => {
                              setEditingProductId(p.id);
                              setEditingStockValue(String(p.stock));
                            }}
                            className="p-1 text-stone-400 hover:text-amber-600 transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                            title="Edit Stock"
                          >
                            <Edit size={11} />
                          </button>
                        </div>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-2 text-right">
                      <button
                        onClick={() => {
                          if (confirm(language === 'hi' ? `क्या आप निश्चित रूप से "${p.name}" को हटाना चाहते हैं?` : `Are you sure you want to remove "${p.name}"?`)) {
                            onDeleteProduct(p.id);
                          }
                        }}
                        className="text-stone-400 hover:text-red-600 p-2 transition-colors cursor-pointer"
                        title="Remove product"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENTS: RECEIVED CLIENT ORDERS */}
      {activeTab === 'orders' && (
        <div className="bg-white border border-stone-200 p-6 shadow-xs overflow-x-auto">
          <h3 className="font-serif text-lg font-medium text-stone-900 pb-4 mb-6 border-b border-stone-100">
            📬 {language === 'hi' ? 'ग्राहकों से प्राप्त ऑर्डर विवरण' : 'Bespoke Private Client Orders'}
          </h3>

          {orders.length === 0 ? (
            <div className="text-center py-16 text-stone-400">
              <Receipt size={40} className="mx-auto text-stone-200 mb-4 stroke-1" />
              <p className="font-serif text-lg italic">{d.noOrders}</p>
              <p className="text-xs text-stone-400 max-w-sm mx-auto mt-2">
                {language === 'hi'
                  ? 'जब कोई ग्राहक दुकान से कपड़े खरीदेगा, उसका विवरण यहाँ दिखाई देगा।'
                  : 'Orders placed on the luxury storefront will populate here with full bespoke addresses and status toggles.'}
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="border border-stone-250 p-5 bg-stone-50 hover:border-amber-500/40 transition-colors"
                >
                  {/* Order Metadata Strip */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-stone-200 pb-4 mb-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-stone-900 bg-stone-200 px-2 py-0.5">
                          ORDER {ord.id.slice(-8).toUpperCase()}
                        </span>
                        <span className="text-[11px] text-stone-400 font-mono">Date: {ord.date}</span>
                      </div>
                      <p className="text-xs text-stone-500 font-sans">
                        Client: <strong className="text-stone-800">{ord.customerName}</strong> | Email: {ord.email} | Tel: {ord.phone}
                      </p>
                    </div>

                    {/* Order Status Control dropdown */}
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-stone-400">Status:</span>
                      <select
                        value={ord.status}
                        onChange={(e) => onUpdateOrderStatus(ord.id, e.target.value as any)}
                        className={`text-xs px-2.5 py-1 font-mono font-bold rounded border ${
                          ord.status === 'Pending'
                            ? 'bg-amber-100 border-amber-300 text-amber-800'
                            : ord.status === 'Shipped'
                            ? 'bg-blue-100 border-blue-300 text-blue-800'
                            : 'bg-green-100 border-green-300 text-green-800'
                        }`}
                      >
                        <option value="Pending">🕒 Pending</option>
                        <option value="Shipped">🚚 Shipped</option>
                        <option value="Delivered">✅ Delivered</option>
                      </select>

                      <button
                        onClick={() => onDeleteOrder(ord.id)}
                        className="text-stone-400 hover:text-red-500 p-1.5 transition-colors cursor-pointer"
                        title="Delete order"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Order Items Rows */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Items List */}
                    <div className="md:col-span-2 space-y-2">
                      <h4 className="text-[10px] uppercase font-mono tracking-wider text-stone-400">Purchased Items</h4>
                      {ord.items.map((it, idx) => (
                        <div key={idx} className="flex justify-between items-center bg-white p-2.5 border border-stone-200/60">
                          <div className="space-y-0.5">
                            <p className="text-xs font-semibold text-stone-900">
                              {language === 'hi' ? it.productNameHi : it.productName}
                            </p>
                            <p className="text-[10px] text-stone-400 font-mono">
                              Variant Size: <strong className="text-stone-700">{it.selectedSize}</strong> | Quantity: {it.quantity}
                            </p>
                          </div>
                          <span className="text-xs font-mono font-bold text-stone-800">
                            {formattedCurrency(it.price * it.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Delivery & Billing Info */}
                    <div className="bg-stone-100 border border-stone-250 p-4 text-xs space-y-2 flex flex-col justify-between">
                      <div>
                        <h4 className="text-[10px] uppercase font-mono tracking-wider text-stone-400 mb-1">Shipping & Alterations Address</h4>
                        <p className="text-stone-700 font-sans leading-normal">{ord.address}</p>
                        <p className="text-[10px] text-amber-700 font-medium mt-1">Payment Method: {ord.paymentMethod}</p>
                      </div>

                      <div className="pt-2 border-t border-stone-200 flex justify-between items-center text-stone-900">
                        <span className="font-semibold">Paid Amount:</span>
                        <span className="font-mono text-sm font-bold text-stone-950">{formattedCurrency(ord.total)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENTS: COUPONS SYSTEM */}
      {activeTab === 'coupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Coupon Creation Form */}
          <div className="lg:col-span-1 bg-white border border-stone-200 p-6 shadow-xs flex flex-col">
            <div className="flex items-center gap-2 pb-4 mb-6 border-b border-stone-100 text-stone-900">
              <Ticket size={18} className="text-amber-600" />
              <h3 className="font-serif text-lg font-medium tracking-wide">
                Generate Promo Voucher
              </h3>
            </div>

            <form onSubmit={handleAddCouponSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] uppercase tracking-wider font-mono text-stone-400 mb-1">
                  Coupon Code * (e.g. FESTIVE20)
                </label>
                <input
                  required
                  type="text"
                  value={newCouponCode}
                  onChange={(e) => setNewCouponCode(e.target.value)}
                  placeholder="E.g. FESTIVE20"
                  className="w-full p-2 border border-stone-200 text-xs focus:outline-none focus:border-stone-900 bg-white uppercase font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-mono text-stone-400 mb-1">
                    Discount Type
                  </label>
                  <select
                    value={newCouponType}
                    onChange={(e) => setNewCouponType(e.target.value as any)}
                    className="w-full p-2 border border-stone-200 text-xs focus:outline-none bg-white"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider font-mono text-stone-400 mb-1">
                    Discount Value *
                  </label>
                  <input
                    required
                    type="number"
                    value={newCouponValue}
                    onChange={(e) => setNewCouponValue(e.target.value)}
                    placeholder="e.g. 20 (for 20% or ₹20)"
                    className="w-full p-2 border border-stone-200 text-xs focus:outline-none focus:border-stone-900 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider font-mono text-stone-400 mb-1">
                  Min Purchase Threshold (INR ₹)
                </label>
                <input
                  required
                  type="number"
                  value={newCouponMin}
                  onChange={(e) => setNewCouponMin(e.target.value)}
                  placeholder="e.g. 999 (0 if none)"
                  className="w-full p-2 border border-stone-200 text-xs focus:outline-none focus:border-stone-900 bg-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-stone-900 to-stone-950 hover:from-stone-850 hover:to-stone-900 text-stone-100 text-xs uppercase tracking-widest font-bold shadow-md cursor-pointer transition-colors"
              >
                + Issue Voucher
              </button>
            </form>
          </div>

          {/* Coupons List */}
          <div className="lg:col-span-2 bg-white border border-stone-200 p-6 shadow-xs overflow-x-auto">
            <h3 className="font-serif text-lg font-medium text-stone-900 pb-4 mb-6 border-b border-stone-100">
              🎫 Active Boutique Promos
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {couponsList.map((cp) => (
                <div key={cp.code} className="p-4 bg-stone-50 border border-stone-250 flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-amber-500 text-stone-950 font-mono text-xs font-bold uppercase tracking-wider rounded-sm">
                        {cp.code}
                      </span>
                      <span className="text-[10px] bg-green-50 text-green-700 font-bold px-1.5 py-0.5 font-mono">
                        Active
                      </span>
                    </div>
                    <p className="text-xs text-stone-800 font-semibold pt-1">
                      {cp.discountType === 'percentage' ? `${cp.value}% Off Total Order` : `Flat ₹${cp.value} Discount`}
                    </p>
                    <p className="text-[10px] text-stone-400 font-mono">
                      Min Purchase: {formattedCurrency(cp.minPurchase)}
                    </p>
                  </div>

                  <button
                    onClick={() => handleDeleteCoupon(cp.code)}
                    className="p-2 text-stone-400 hover:text-red-500 hover:bg-stone-100 transition-colors cursor-pointer rounded"
                    title="Delete Coupon"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
