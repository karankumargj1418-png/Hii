import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, MapPin, Heart, Package, LogOut, Trash2, Plus, 
  Check, Ticket, Calendar, ShieldCheck, Truck, Sparkles, MapIcon
} from 'lucide-react';
import { UserProfile, Address, authService, addressService, orderService, wishlistService } from '../firebase';
import { Order, Language, Product } from '../types';

interface AccountDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  userProfile: UserProfile | null;
  onLogout: () => void;
  products: Product[];
  onViewProduct: (product: Product) => void;
  onRemoveWishlist: (productId: string) => void;
}

export default function AccountDrawer({
  isOpen,
  onClose,
  language,
  userProfile,
  onLogout,
  products,
  onViewProduct,
  onRemoveWishlist
}: AccountDrawerProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'addresses' | 'wishlist'>('orders');
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  
  // New address form state
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrZip, setAddrZip] = useState('');
  const [addrDefault, setAddrDefault] = useState(true);

  // Load orders when drawer opens or user changes
  useEffect(() => {
    if (isOpen && userProfile) {
      orderService.loadOrders(userProfile.email).then(loaded => {
        setMyOrders(loaded);
      });
    }
  }, [isOpen, userProfile]);

  if (!isOpen || !userProfile) return null;

  const d = {
    en: {
      account: 'My Atelier Account',
      greeting: 'Welcome back,',
      ordersTab: 'My Orders',
      addressTab: 'Addresses',
      wishlistTab: 'My Wishlist',
      logout: 'Sign Out',
      noOrders: "You haven't commissioned any designs yet.",
      noWishlist: 'Your boutique wishlist is currently empty.',
      addAddress: 'Add New Address',
      saveAddress: 'Save Address',
      defaultLabel: 'Set as primary delivery address',
      street: 'Street Address',
      city: 'City',
      state: 'State/Region',
      zip: 'PIN / ZIP Code',
      fullName: 'Receiver Name',
      phone: 'Contact Phone',
      statusPending: 'Commissioning / In Atelier',
      statusShipped: 'With Royal Courier',
      statusDelivered: 'Delivered to Residence',
      trackOrder: 'Track Bespoke Order',
    },
    hi: {
      account: 'मेरा बुटीक खाता',
      greeting: 'स्वागत है,',
      ordersTab: 'मेरे ऑर्डर',
      addressTab: 'पते',
      wishlistTab: 'मेरी विशलिस्ट',
      logout: 'लॉग आउट',
      noOrders: 'आपने अभी तक कोई ऑर्डर नहीं दिया है।',
      noWishlist: 'आपकी विशलिस्ट अभी खाली है।',
      addAddress: 'नया पता जोड़ें',
      saveAddress: 'पता सुरक्षित करें',
      defaultLabel: 'इसे मुख्य पता बनाएं',
      street: 'सड़क/गली का पता',
      city: 'शहर',
      state: 'राज्य/क्षेत्र',
      zip: 'पिन कोड',
      fullName: 'प्राप्तकर्ता का नाम',
      phone: 'संपर्क फोन',
      statusPending: 'अटेलियर में तैयार हो रहा है',
      statusShipped: 'शाही कूरियर के साथ रवाना',
      statusDelivered: 'निवास पर डिलीवर किया गया',
      trackOrder: 'ऑर्डर ट्रैक करें',
    }
  }[language];

  // Wishlist products resolution
  const wishlistProducts = products.filter(p => userProfile.wishlist?.includes(p.id));

  const handleAddAddressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrName || !addrPhone || !addrStreet || !addrCity || !addrZip) return;

    const newAddress: Address = {
      id: 'addr_' + Date.now(),
      name: addrName,
      phone: addrPhone,
      street: addrStreet,
      city: addrCity,
      state: addrState,
      zipCode: addrZip,
      isDefault: addrDefault
    };

    const updated = await addressService.saveAddress(userProfile.uid, newAddress);
    
    // Reset form
    setAddrName('');
    setAddrPhone('');
    setAddrStreet('');
    setAddrCity('');
    setAddrState('');
    setAddrZip('');
    setAddrDefault(true);
    setIsAddingAddress(false);
  };

  const handleDeleteAddress = async (id: string) => {
    await addressService.deleteAddress(userProfile.uid, id);
  };

  const getStatusTextAndColor = (status: 'Pending' | 'Shipped' | 'Delivered') => {
    switch (status) {
      case 'Pending':
        return { text: d.statusPending, color: 'text-amber-500 bg-amber-500/10 border-amber-500/30' };
      case 'Shipped':
        return { text: d.statusShipped, color: 'text-sky-400 bg-sky-500/10 border-sky-500/30' };
      case 'Delivered':
        return { text: d.statusDelivered, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' };
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop overlay */}
      <div 
        onClick={onClose}
        className="absolute inset-0 bg-stone-950/80 backdrop-blur-xs transition-opacity" 
      />

      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="w-screen max-w-md bg-stone-900 text-stone-100 border-l border-stone-800 shadow-2xl flex flex-col"
        >
          {/* Accent Header bar */}
          <div className="h-1 bg-gradient-to-r from-amber-500 to-amber-700 shrink-0" />

          {/* Drawer Header */}
          <div className="p-6 border-b border-stone-800 flex items-center justify-between shrink-0">
            <div>
              <span className="text-[10px] font-mono tracking-widest text-amber-500 uppercase flex items-center gap-1.5 mb-1">
                <Sparkles size={11} />
                <span>Mini Cloths Client Lounge</span>
              </span>
              <h2 className="font-serif text-lg font-semibold tracking-wide">{d.account}</h2>
            </div>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-stone-850 rounded-full transition-colors text-stone-400 hover:text-stone-100 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* User Bio Panel */}
          <div className="px-6 py-4 bg-stone-950/40 border-b border-stone-800 shrink-0 flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase font-mono tracking-wider text-stone-500">{d.greeting}</p>
              <p className="text-sm font-semibold text-stone-100 font-sans">{userProfile.displayName || 'Mini Cloths Patrons'}</p>
              <p className="text-xs text-stone-400 font-mono mt-0.5">{userProfile.email}</p>
            </div>
            <button
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="p-2 bg-stone-800 hover:bg-red-950/30 hover:text-red-400 hover:border-red-800/30 border border-stone-700 transition-colors rounded text-stone-400 flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            >
              <LogOut size={13} />
              <span>{d.logout}</span>
            </button>
          </div>

          {/* Tab Selection */}
          <div className="grid grid-cols-3 border-b border-stone-800 text-center shrink-0">
            <button
              onClick={() => setActiveTab('orders')}
              className={`py-3.5 text-xs font-semibold tracking-wide border-b-2 cursor-pointer transition-all ${
                activeTab === 'orders' 
                  ? 'border-amber-500 text-amber-500 font-bold bg-stone-950/20' 
                  : 'border-transparent text-stone-400 hover:text-stone-100'
              }`}
            >
              <div className="flex flex-col items-center gap-1">
                <Package size={14} />
                <span>{d.ordersTab}</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('addresses')}
              className={`py-3.5 text-xs font-semibold tracking-wide border-b-2 cursor-pointer transition-all ${
                activeTab === 'addresses' 
                  ? 'border-amber-500 text-amber-500 font-bold bg-stone-950/20' 
                  : 'border-transparent text-stone-400 hover:text-stone-100'
              }`}
            >
              <div className="flex flex-col items-center gap-1">
                <MapPin size={14} />
                <span>{d.addressTab}</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('wishlist')}
              className={`py-3.5 text-xs font-semibold tracking-wide border-b-2 cursor-pointer transition-all ${
                activeTab === 'wishlist' 
                  ? 'border-amber-500 text-amber-500 font-bold bg-stone-950/20' 
                  : 'border-transparent text-stone-400 hover:text-stone-100'
              }`}
            >
              <div className="flex flex-col items-center gap-1">
                <Heart size={14} />
                <span>{d.wishlistTab}</span>
              </div>
            </button>
          </div>

          {/* Drawer Body - Scrollable content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            
            {/* ORDERS TAB */}
            {activeTab === 'orders' && (
              <div className="space-y-4">
                {myOrders.length === 0 ? (
                  <div className="text-center py-12 text-stone-500 space-y-3">
                    <Package size={36} className="mx-auto opacity-30 text-amber-500" />
                    <p className="text-xs italic">{d.noOrders}</p>
                  </div>
                ) : (
                  myOrders.map((order) => {
                    const statusObj = getStatusTextAndColor(order.status);
                    return (
                      <div key={order.id} className="bg-stone-950 border border-stone-800 p-4 rounded-sm space-y-3">
                        <div className="flex items-center justify-between text-[11px] font-mono pb-2 border-b border-stone-800/60">
                          <span className="text-amber-500 font-semibold">ID: {order.id.slice(-8).toUpperCase()}</span>
                          <span className="text-stone-400">{order.date}</span>
                        </div>

                        {/* Order Items */}
                        <div className="space-y-2">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between items-center text-xs">
                              <div className="truncate pr-4">
                                <span className="font-semibold text-stone-200">
                                  {language === 'hi' ? item.productNameHi : item.productName}
                                </span>
                                <span className="text-[10px] font-mono text-stone-500 ml-1.5 uppercase">
                                  ({item.selectedSize})
                                </span>
                              </div>
                              <span className="text-stone-400 font-mono text-xs shrink-0">
                                {item.quantity}x
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Order Tracking Bar */}
                        <div className="bg-stone-900 p-2.5 rounded-sm flex items-center justify-between text-[11px] font-mono border border-stone-800/40">
                          <div className="flex items-center gap-1.5 text-stone-300">
                            <Truck size={12} className="text-amber-500" />
                            <span>{statusObj.text}</span>
                          </div>
                          <span className={`px-2 py-0.5 border rounded-full text-[9px] uppercase font-bold ${statusObj.color}`}>
                            {order.status}
                          </span>
                        </div>

                        {/* Order Total */}
                        <div className="flex justify-between items-center text-xs font-semibold pt-1">
                          <span className="text-stone-500">Method: <span className="text-stone-300">{order.paymentMethod}</span></span>
                          <span className="text-amber-500 font-mono">
                            {new Intl.NumberFormat('en-IN', {
                              style: 'currency',
                              currency: 'INR',
                              maximumFractionDigits: 0
                            }).format(order.total)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* ADDRESSES TAB */}
            {activeTab === 'addresses' && (
              <div className="space-y-4">
                
                {/* Form Toggle to Add New Address */}
                {!isAddingAddress ? (
                  <button
                    onClick={() => setIsAddingAddress(true)}
                    className="w-full py-3 bg-stone-950 border border-dashed border-stone-800 hover:border-amber-500/50 hover:bg-stone-900/40 transition-all text-xs font-semibold tracking-wider uppercase text-amber-500 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>{d.addAddress}</span>
                  </button>
                ) : (
                  <form onSubmit={handleAddAddressSubmit} className="bg-stone-950 p-4 border border-stone-800 rounded-sm space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b border-stone-800">
                      <span className="text-xs font-semibold uppercase tracking-wider text-amber-500">{d.addAddress}</span>
                      <button 
                        type="button" 
                        onClick={() => setIsAddingAddress(false)}
                        className="text-stone-400 hover:text-stone-100 text-xs"
                      >
                        Cancel
                      </button>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 mb-1">{d.fullName}</label>
                        <input
                          type="text"
                          required
                          value={addrName}
                          onChange={(e) => setAddrName(e.target.value)}
                          placeholder="Devendra Sharma"
                          className="w-full bg-stone-900 border border-stone-800 px-3 py-2 text-xs text-stone-100 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 mb-1">{d.phone}</label>
                        <input
                          type="tel"
                          required
                          value={addrPhone}
                          onChange={(e) => setAddrPhone(e.target.value)}
                          placeholder="+91 XXXXX XXXXX"
                          className="w-full bg-stone-900 border border-stone-800 px-3 py-2 text-xs text-stone-100 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 mb-1">{d.street}</label>
                        <input
                          type="text"
                          required
                          value={addrStreet}
                          onChange={(e) => setAddrStreet(e.target.value)}
                          placeholder="Royal Colony, H-12"
                          className="w-full bg-stone-900 border border-stone-800 px-3 py-2 text-xs text-stone-100 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 mb-1">{d.city}</label>
                          <input
                            type="text"
                            required
                            value={addrCity}
                            onChange={(e) => setAddrCity(e.target.value)}
                            placeholder="New Delhi"
                            className="w-full bg-stone-900 border border-stone-800 px-3 py-2 text-xs text-stone-100 focus:outline-none focus:border-amber-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 mb-1">{d.state}</label>
                          <input
                            type="text"
                            required
                            value={addrState}
                            onChange={(e) => setAddrState(e.target.value)}
                            placeholder="Delhi"
                            className="w-full bg-stone-900 border border-stone-800 px-3 py-2 text-xs text-stone-100 focus:outline-none focus:border-amber-500"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 mb-1">{d.zip}</label>
                        <input
                          type="text"
                          required
                          value={addrZip}
                          onChange={(e) => setAddrZip(e.target.value)}
                          placeholder="110001"
                          className="w-full bg-stone-900 border border-stone-800 px-3 py-2 text-xs text-stone-100 focus:outline-none focus:border-amber-500"
                        />
                      </div>

                      <div className="flex items-center gap-2 pt-2">
                        <input
                          type="checkbox"
                          id="primary_address"
                          checked={addrDefault}
                          onChange={(e) => setAddrDefault(e.target.checked)}
                          className="rounded text-amber-500 focus:ring-amber-500 border-stone-800 bg-stone-900"
                        />
                        <label htmlFor="primary_address" className="text-[11px] text-stone-400 cursor-pointer">{d.defaultLabel}</label>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 mt-4 bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      {d.saveAddress}
                    </button>
                  </form>
                )}

                {/* Addresses List */}
                <div className="space-y-3">
                  {(userProfile.addresses || []).length === 0 ? (
                    <div className="text-center py-8 text-stone-500 space-y-2">
                      <MapIcon size={30} className="mx-auto opacity-25 text-amber-500" />
                      <p className="text-xs italic">No address saved. Please add an address for seamless deliveries.</p>
                    </div>
                  ) : (
                    userProfile.addresses.map((address) => (
                      <div key={address.id} className="p-4 bg-stone-950 border border-stone-800 rounded-sm relative">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-stone-100 flex items-center gap-1.5">
                            <MapPin size={13} className="text-amber-500" />
                            <span>{address.name}</span>
                          </span>
                          {address.isDefault && (
                            <span className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/30 text-[9px] font-mono text-amber-400 uppercase font-bold rounded-full">
                              Default Primary
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-stone-400 mt-1">{address.street}, {address.city}, {address.state} - {address.zipCode}</p>
                        <p className="text-xs text-stone-500 mt-1 font-mono">{address.phone}</p>

                        <div className="absolute bottom-4 right-4 flex items-center gap-2">
                          <button
                            onClick={() => handleDeleteAddress(address.id)}
                            className="p-1.5 bg-stone-900 hover:bg-red-950/20 text-stone-500 hover:text-red-400 rounded transition-all cursor-pointer"
                            title="Delete Address"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* WISHLIST TAB */}
            {activeTab === 'wishlist' && (
              <div className="space-y-4">
                {wishlistProducts.length === 0 ? (
                  <div className="text-center py-12 text-stone-500 space-y-3">
                    <Heart size={36} className="mx-auto opacity-30 text-amber-500" />
                    <p className="text-xs italic">{d.noWishlist}</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {wishlistProducts.map((prod) => (
                      <div 
                        key={prod.id} 
                        className="bg-stone-950 border border-stone-800 rounded-sm overflow-hidden flex flex-col relative group"
                      >
                        {/* Remove from wishlist */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveWishlist(prod.id);
                          }}
                          className="absolute top-2 right-2 p-1.5 rounded-full bg-stone-900/80 text-stone-400 hover:text-red-400 z-10 transition-colors cursor-pointer"
                        >
                          <Trash2 size={11} />
                        </button>

                        <div 
                          className="aspect-[3/4] overflow-hidden cursor-pointer bg-stone-900"
                          onClick={() => {
                            onViewProduct(prod);
                            onClose();
                          }}
                        >
                          <img 
                            src={prod.image} 
                            alt={language === 'hi' ? prod.nameHi : prod.name} 
                            className="w-full h-full object-cover object-top hover:scale-105 transition-transform duration-300"
                            referrerPolicy="no-referrer"
                          />
                        </div>

                        <div className="p-2 flex flex-col justify-between flex-1">
                          <div>
                            <span className="text-[9px] font-mono uppercase text-amber-500 font-bold tracking-wider">{prod.category}</span>
                            <h4 
                              onClick={() => {
                                onViewProduct(prod);
                                onClose();
                              }}
                              className="text-xs font-semibold text-stone-200 mt-0.5 truncate hover:text-amber-400 cursor-pointer"
                            >
                              {language === 'hi' ? prod.nameHi : prod.name}
                            </h4>
                          </div>
                          <span className="text-xs font-mono text-stone-100 mt-1 block">
                            {new Intl.NumberFormat('en-IN', {
                              style: 'currency',
                              currency: 'INR',
                              maximumFractionDigits: 0
                            }).format(prod.price)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>

          {/* Luxury Atelier Footer stamp */}
          <div className="p-4 border-t border-stone-800 bg-stone-950 text-center text-[10px] font-mono text-stone-600 flex items-center justify-center gap-1 shrink-0">
            <ShieldCheck size={12} className="text-amber-600/80" />
            <span>Mini Cloths Authentic Bespoke Client Log</span>
          </div>

        </motion.div>
      </div>
    </div>
  );
}
