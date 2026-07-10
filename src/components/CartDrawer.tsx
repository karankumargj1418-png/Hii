import React, { useState, useEffect } from 'react';
import { X, Trash2, ShieldCheck, Ticket, Package, Sparkles, CreditCard, Landmark, CheckCircle, MapPin } from 'lucide-react';
import { CartItem, Language, Order } from '../types';
import { DICTIONARY } from '../data';
import { UserProfile, couponService, Coupon } from '../firebase';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  language: Language;
  userProfile: UserProfile | null;
  onUpdateQuantity: (productId: string, size: string, change: number) => void;
  onRemoveItem: (productId: string, size: string) => void;
  onPlaceOrder: (order: Order) => void;
  onClearCart: () => void;
  onOpenAuth: () => void;
  initialCheckout?: boolean;
}

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  language,
  userProfile,
  onUpdateQuantity,
  onRemoveItem,
  onPlaceOrder,
  onClearCart,
  onOpenAuth,
  initialCheckout = false,
}: CartDrawerProps) {
  const d = DICTIONARY[language];
  
  // Checkout flow states
  const [isCheckoutStep, setIsCheckoutStep] = useState<boolean>(false);
  const [customerName, setCustomerName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<string>('COD');
  const [couponCode, setCouponCode] = useState<string>('');
  const [appliedDiscount, setAppliedDiscount] = useState<number>(0);
  const [appliedDiscountValue, setAppliedDiscountValue] = useState<number>(0);
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [couponError, setCouponError] = useState<string>('');
  const [couponSuccess, setCouponSuccess] = useState<string>('');
  const [orderPlaced, setOrderPlaced] = useState<Order | null>(null);
  
  // Razorpay simulation state
  const [isRazorpayPaying, setIsRazorpayPaying] = useState<boolean>(false);
  const [razorpaySuccess, setRazorpaySuccess] = useState<boolean>(false);

  // Trigger checkout state when opened via Buy Now
  useEffect(() => {
    if (isOpen) {
      if (initialCheckout) {
        setIsCheckoutStep(true);
      }
    } else {
      setIsCheckoutStep(false);
    }
  }, [isOpen, initialCheckout]);

  // Auto-populate user details if logged in
  useEffect(() => {
    if (userProfile) {
      setCustomerName(userProfile.displayName || '');
      setEmail(userProfile.email || '');
      const defaultAddr = userProfile.addresses?.find(a => a.isDefault);
      if (defaultAddr) {
        setAddress(`${defaultAddr.street}, ${defaultAddr.city}, ${defaultAddr.state} - ${defaultAddr.zipCode}`);
        setPhone(defaultAddr.phone || '');
      }
    }
  }, [userProfile, isCheckoutStep]);

  if (!isOpen) return null;

  // Compute pricing math
  const itemsSubtotal = cartItems.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  
  let discountAmount = 0;
  if (discountType === 'percentage') {
    discountAmount = Math.round(itemsSubtotal * appliedDiscount);
  } else {
    discountAmount = Math.min(itemsSubtotal, appliedDiscountValue);
  }

  const orderTotal = Math.max(0, itemsSubtotal - discountAmount);

  const handleApplyCoupon = async () => {
    setCouponError('');
    setCouponSuccess('');
    const code = couponCode.trim().toUpperCase();
    if (!code) {
      setCouponError(language === 'hi' ? 'कृपया एक वैध कूपन दर्ज करें।' : 'Please input a voucher code.');
      return;
    }

    try {
      const coupons = await couponService.loadCoupons();
      const matched = coupons.find(c => c.code.toUpperCase() === code && c.active);

      if (matched) {
        if (itemsSubtotal < matched.minPurchase) {
          setCouponError(
            language === 'hi' 
              ? `न्यूनतम खरीद ₹${matched.minPurchase} होनी चाहिए।` 
              : `Minimum purchase of ₹${matched.minPurchase} required.`
          );
          return;
        }

        if (matched.discountType === 'percentage') {
          setAppliedDiscount(matched.value / 100);
          setDiscountType('percentage');
          setCouponSuccess(
            language === 'hi' 
              ? `${matched.value}% कूपन सफलतापूर्वक लागू हुआ!` 
              : `${matched.value}% Coupon applied successfully!`
          );
        } else {
          setAppliedDiscountValue(matched.value);
          setDiscountType('fixed');
          setCouponSuccess(
            language === 'hi' 
              ? `₹${matched.value} की छूट लागू हुई!` 
              : `Flat ₹${matched.value} Discount Applied!`
          );
        }
      } else {
        setCouponError(language === 'hi' ? 'यह कूपन अमान्य है।' : 'Invalid code. Try MINI10 or FESTIVE15.');
      }
    } catch (err) {
      console.error(err);
      setCouponError('Error validating coupon.');
    }
  };

  const handleSelectSavedAddress = (addr: any) => {
    setAddress(`${addr.street}, ${addr.city}, ${addr.state} - ${addr.zipCode}`);
    setPhone(addr.phone || '');
    setCustomerName(addr.name || customerName);
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !email || !phone || !address) {
      alert(language === 'hi' ? 'कृपया सभी फ़ील्ड भरें।' : 'Please fill all fields.');
      return;
    }

    if (paymentMethod === 'CARD') {
      // Simulate Razorpay Gateway Payment Flow
      setIsRazorpayPaying(true);
      setTimeout(() => {
        setIsRazorpayPaying(false);
        setRazorpaySuccess(true);
        setTimeout(() => {
          setRazorpaySuccess(false);
          finalizeOrder('Razorpay Secure Net');
        }, 1500);
      }, 2500);
    } else {
      finalizeOrder('Cash on Delivery');
    }
  };

  const finalizeOrder = (methodUsed: string) => {
    const newOrder: Order = {
      id: 'order_' + Math.floor(Math.random() * 1000000),
      customerName,
      email,
      phone,
      address,
      items: cartItems.map((item) => ({
        productId: item.product.id,
        productName: item.product.name,
        productNameHi: item.product.nameHi,
        selectedSize: item.selectedSize,
        quantity: item.quantity,
        price: item.product.price,
      })),
      total: orderTotal,
      date: new Date().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      status: 'Pending',
      paymentMethod: methodUsed,
    };

    onPlaceOrder(newOrder);
    setOrderPlaced(newOrder);
    onClearCart();
    
    // Clear checkout form
    setIsCheckoutStep(false);
  };

  const handleCloseSuccess = () => {
    setOrderPlaced(null);
    onClose();
  };

  const formattedCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-stone-950/80 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-[#fdfdfc] text-stone-950 h-full flex flex-col shadow-2xl relative border-l border-stone-200">
        
        {/* Header Drawer Title */}
        <div className="p-5 border-b border-stone-200 flex items-center justify-between bg-stone-900 text-stone-100">
          <div className="flex items-center gap-2">
            <Package size={18} className="text-amber-400" />
            <h2 className="font-serif text-lg font-medium tracking-wider uppercase">
              {orderPlaced ? d.placedSuccessfully : d.cart}
            </h2>
          </div>
          <button
            onClick={orderPlaced ? handleCloseSuccess : onClose}
            className="p-1.5 hover:bg-stone-800 text-stone-400 hover:text-stone-100 rounded-full transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* RAZORPAY PAYMENT SIMULATION BACKDROP OVERLAY */}
        {isRazorpayPaying && (
          <div className="absolute inset-0 bg-stone-950/95 z-40 flex flex-col items-center justify-center text-center p-6 text-stone-100">
            <div className="w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-6" />
            <div className="flex items-center gap-1.5 text-amber-500 font-mono text-xs tracking-widest uppercase mb-2">
              <CreditCard size={14} />
              <span>Razorpay API v3</span>
            </div>
            <h3 className="font-serif text-xl font-medium tracking-wide">Processing Secure Transaction...</h3>
            <p className="text-xs text-stone-400 mt-2 max-w-xs leading-relaxed">
              Contacting bank servers to secure your premium order of <span className="font-mono text-amber-400">{formattedCurrency(orderTotal)}</span>. Please do not close this window.
            </p>
          </div>
        )}

        {razorpaySuccess && (
          <div className="absolute inset-0 bg-stone-950/95 z-40 flex flex-col items-center justify-center text-center p-6 text-stone-100">
            <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full flex items-center justify-center mb-6 animate-pulse">
              <CheckCircle size={32} />
            </div>
            <h3 className="font-serif text-xl font-medium text-emerald-400">Payment Secured Successfully</h3>
            <p className="text-xs text-stone-400 mt-2 font-mono">ID: pay_MZ{Math.floor(Math.random() * 9000000 + 1000000)}</p>
          </div>
        )}

        {/* ORDER SUCCESS DISPLAY */}
        {orderPlaced ? (
          <div className="flex-1 overflow-y-auto p-6 md:p-8 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/30 text-amber-500 rounded-full flex items-center justify-center mb-6 animate-pulse">
              <Sparkles size={32} />
            </div>

            <h3 className="font-serif text-2xl font-semibold text-stone-900 mb-2">
              {d.placedSuccessfully}
            </h3>
            <p className="text-stone-600 text-sm max-w-sm mb-6 leading-relaxed">
              {d.orderSuccessMessage}
            </p>

            <div className="w-full bg-stone-50 border border-stone-200 p-4 text-left rounded-sm font-mono text-xs text-stone-700 space-y-2 mb-8">
              <div className="flex justify-between border-b border-stone-200 pb-2 font-bold">
                <span>{d.orderId}:</span>
                <span className="text-stone-900">{orderPlaced.id}</span>
              </div>
              <div className="flex justify-between">
                <span>Client:</span>
                <span className="text-stone-900 font-sans">{orderPlaced.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery:</span>
                <span className="text-stone-900 text-right font-sans truncate max-w-[200px]">{orderPlaced.address}</span>
              </div>
              <div className="flex justify-between">
                <span>Payment:</span>
                <span className="text-stone-900 font-sans">{orderPlaced.paymentMethod}</span>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-2 font-bold text-stone-900">
                <span>Paid Total:</span>
                <span>{formattedCurrency(orderPlaced.total)}</span>
              </div>
            </div>

            <div className="text-center text-[11px] text-stone-400 italic mb-8">
              💌 Custom adjustments coordinates sent. A tailor will reach out within 2 hours.
            </div>

            <button
              onClick={handleCloseSuccess}
              className="w-full py-3.5 bg-stone-900 hover:bg-stone-800 text-stone-100 font-semibold tracking-wide text-xs uppercase cursor-pointer transition-colors"
            >
              {language === 'hi' ? 'खरीदारी जारी रखें' : 'Continue Shopping'}
            </button>
          </div>
        ) : (
          <>
            {/* ACTIVE SHOPPING ITEMS OR CHECKOUT FORM */}
            <div className="flex-1 overflow-y-auto p-5">
              {!isCheckoutStep ? (
                /* SHOPPING ITEMS LIST */
                cartItems.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 text-stone-400">
                    <Package size={48} className="text-stone-200 mb-4 stroke-1" />
                    <p className="font-serif text-lg italic">{d.emptyCart}</p>
                    <button
                      onClick={onClose}
                      className="mt-6 text-xs uppercase font-mono tracking-wider text-amber-700 border-b border-amber-700 pb-0.5 hover:text-stone-900 hover:border-stone-900 transition-colors cursor-pointer"
                    >
                      Browse Boutique
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {cartItems.map((item) => (
                      <div
                        key={`${item.product.id}-${item.selectedSize}`}
                        className="flex gap-4 p-3 bg-white border border-stone-200 shadow-xs relative"
                      >
                        {/* Remove Action */}
                        <button
                          onClick={() => onRemoveItem(item.product.id, item.selectedSize)}
                          className="absolute top-2 right-2 text-stone-400 hover:text-red-500 transition-colors p-1"
                        >
                          <Trash2 size={15} />
                        </button>

                        {/* Product Mini Photo */}
                        <div className="w-20 h-24 bg-stone-100 flex-shrink-0">
                          <img
                            src={item.product.image}
                            alt={item.product.name}
                            className="w-full h-full object-cover object-top"
                            referrerPolicy="no-referrer"
                          />
                        </div>

                        {/* Details */}
                        <div className="flex-1 min-w-0 pr-6 flex flex-col justify-between py-1">
                          <div>
                            <h4 className="font-serif text-sm font-medium text-stone-900 truncate">
                              {language === 'hi' ? item.product.nameHi : item.product.name}
                            </h4>
                            <div className="mt-1 flex items-center gap-2 text-[10px] text-stone-400 font-mono">
                              <span>SIZE: {item.selectedSize}</span>
                              <span>•</span>
                              <span>FABRIC: {item.product.fabric}</span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between">
                            {/* Quantity Control Buttons */}
                            <div className="flex items-center border border-stone-200">
                              <button
                                onClick={() => onUpdateQuantity(item.product.id, item.selectedSize, -1)}
                                className="px-2 py-0.5 hover:bg-stone-50 text-stone-500 font-mono"
                              >
                                -
                              </button>
                              <span className="px-2 text-xs font-mono font-semibold">{item.quantity}</span>
                              <button
                                onClick={() => onUpdateQuantity(item.product.id, item.selectedSize, 1)}
                                className="px-2 py-0.5 hover:bg-stone-50 text-stone-500 font-mono"
                              >
                                +
                              </button>
                            </div>

                            {/* Sum price */}
                            <span className="text-xs font-mono font-semibold text-stone-900">
                              {formattedCurrency(item.product.price * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                /* INLINE CHECKOUT SECURE FORM */
                <form onSubmit={handleCheckoutSubmit} className="space-y-4">
                  <div className="bg-stone-50 border border-stone-200/60 p-4 -mx-5 -mt-5 mb-6">
                    <h3 className="font-serif text-base font-semibold text-stone-900">
                      {language === 'hi' ? 'शिपिंग एवं सुरक्षित चेकआउट' : 'Secure Delivery & Atelier Fitting'}
                    </h3>
                    <p className="text-stone-500 text-xs mt-0.5">
                      {language === 'hi' ? 'अपनी विवरण भरें और हमारा दर्जी कस्टमाइजेशन के लिए संपर्क करेगा।' : 'Please specify shipping address and contact credentials below.'}
                    </p>
                  </div>

                  {/* SAVED ADDRESS SELECTOR IF LOGGED IN */}
                  {userProfile && (userProfile.addresses || []).length > 0 && (
                    <div className="space-y-2 mb-4">
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-amber-700">
                        {language === 'hi' ? 'सहेजे गए पते से चुनें' : 'Choose Saved Address'}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {userProfile.addresses.map((addr) => (
                          <button
                            type="button"
                            key={addr.id}
                            onClick={() => handleSelectSavedAddress(addr)}
                            className="p-2.5 bg-stone-50 border border-stone-200 hover:border-amber-500 hover:bg-amber-50/20 text-left text-xs text-stone-850 rounded-sm cursor-pointer transition-all flex items-start gap-1.5"
                          >
                            <MapPin size={12} className="text-amber-500 shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <p className="font-semibold truncate">{addr.name}</p>
                              <p className="text-[10px] text-stone-500 truncate">{addr.street}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {!userProfile && (
                    <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 text-xs flex justify-between items-center rounded-sm">
                      <span>Checkout faster by signing in.</span>
                      <button
                        type="button"
                        onClick={onOpenAuth}
                        className="font-bold underline text-xs cursor-pointer text-amber-950"
                      >
                        Sign In
                      </button>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs uppercase font-mono tracking-wider text-stone-500 mb-1">
                      {d.fullName} *
                    </label>
                    <input
                      required
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Amit Kumar Sharma"
                      className="w-full p-2.5 bg-white border border-stone-200 text-sm focus:outline-none focus:border-stone-900"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs uppercase font-mono tracking-wider text-stone-500 mb-1">
                        {d.email} *
                      </label>
                      <input
                        required
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="amit@gmail.com"
                        className="w-full p-2.5 bg-white border border-stone-200 text-sm focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase font-mono tracking-wider text-stone-500 mb-1">
                        {d.phone} *
                      </label>
                      <input
                        required
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. +91 9876543210"
                        className="w-full p-2.5 bg-white border border-stone-200 text-sm focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs uppercase font-mono tracking-wider text-stone-500 mb-1">
                      {d.shippingAddress} *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Street address, City, State, PIN Code"
                      className="w-full p-2.5 bg-white border border-stone-200 text-sm focus:outline-none"
                    />
                  </div>

                  {/* Payment Method Selector */}
                  <div>
                    <label className="block text-xs uppercase font-mono tracking-wider text-stone-500 mb-2">
                      {d.paymentMethod}
                    </label>
                    <div className="space-y-2">
                      <label className={`flex items-center justify-between p-3 border cursor-pointer ${paymentMethod === 'COD' ? 'border-amber-500 bg-amber-500/5' : 'border-stone-200'}`}>
                        <div className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="payment"
                            checked={paymentMethod === 'COD'}
                            onChange={() => setPaymentMethod('COD')}
                            className="accent-amber-600"
                          />
                          <span className="text-xs font-semibold">{d.cashOnDelivery}</span>
                        </div>
                        <span className="text-[10px] text-stone-400 font-mono">No extra cost</span>
                      </label>

                      <label className={`flex items-center justify-between p-3 border cursor-pointer ${paymentMethod === 'CARD' ? 'border-amber-500 bg-amber-500/5' : 'border-stone-200'}`}>
                        <div className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="payment"
                            checked={paymentMethod === 'CARD'}
                            onChange={() => setPaymentMethod('CARD')}
                            className="accent-amber-600"
                          />
                          <span className="text-xs font-semibold">Secure Razorpay Gateway</span>
                        </div>
                        <span className="text-[10px] text-stone-400 font-mono">Simulated NetBanking</span>
                      </label>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-4">
                    <button
                      type="submit"
                      className="w-full py-4 bg-amber-500 hover:bg-amber-600 text-stone-950 font-bold tracking-wider text-xs uppercase transition-colors shadow-md flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ShieldCheck size={15} />
                      <span>{paymentMethod === 'CARD' ? 'Secure Payment with Razorpay' : `${d.placeOrder} (${formattedCurrency(orderTotal)})`}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCheckoutStep(false)}
                      className="w-full text-center text-xs text-stone-500 hover:text-stone-900 py-2 mt-2 cursor-pointer"
                    >
                      {language === 'hi' ? 'कार्ट पर वापस जाएं' : 'Back to Cart'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* ORDER PRICE CALCULATION SUMMARY FLOOR */}
            {cartItems.length > 0 && (
              <div className="p-5 border-t border-stone-200 bg-stone-50">
                {/* PROMO COUPON CODE BLOCK - hidden in checkout to avoid confusion */}
                {!isCheckoutStep && (
                  <div className="mb-4">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Ticket className="absolute left-2.5 top-2.5 text-stone-400" size={14} />
                        <input
                          type="text"
                          placeholder="Voucher Code (MINI10, WELCOME200, FESTIVE15)"
                          value={couponCode}
                          onChange={(e) => setCouponCode(e.target.value)}
                          className="w-full pl-8 pr-3 py-2 bg-white border border-stone-200 text-xs focus:outline-none uppercase font-mono"
                        />
                      </div>
                      <button
                        onClick={handleApplyCoupon}
                        className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-stone-100 text-xs font-mono tracking-wide transition-colors cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                    {couponError && <p className="text-[10px] text-red-600 font-mono mt-1">{couponError}</p>}
                    {couponSuccess && <p className="text-[10px] text-green-600 font-mono mt-1">{couponSuccess}</p>}
                  </div>
                )}

                {/* Pricing values */}
                <div className="space-y-2 text-xs border-b border-stone-200 pb-3 mb-3">
                  <div className="flex justify-between text-stone-500">
                    <span>{d.subtotal}</span>
                    <span className="font-mono">{formattedCurrency(itemsSubtotal)}</span>
                  </div>
                  
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount (Promo)</span>
                      <span className="font-mono">-{formattedCurrency(discountAmount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-stone-500">
                    <span>Delivery Fee</span>
                    <span className="text-green-600 font-medium font-sans uppercase text-[10px] tracking-wide">
                      {d.freeShipping}
                    </span>
                  </div>
                </div>

                <div className="flex justify-between items-center mb-6">
                  <span className="font-serif text-sm font-semibold tracking-wider uppercase text-stone-900">
                    {d.total}
                  </span>
                  <span className="text-xl font-mono font-bold text-stone-950">
                    {formattedCurrency(orderTotal)}
                  </span>
                </div>

                {!isCheckoutStep && (
                  <button
                    onClick={() => setIsCheckoutStep(true)}
                    className="w-full py-4 bg-stone-900 hover:bg-stone-800 text-stone-100 text-xs font-semibold tracking-widest uppercase transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-md"
                  >
                    <ShieldCheck size={14} className="text-amber-400" />
                    <span>{d.checkout}</span>
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
