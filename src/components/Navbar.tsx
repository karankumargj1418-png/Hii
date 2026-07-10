import { useState } from 'react';
import { Search, ShoppingBag, UserCheck, Menu, X, Globe, User, LogIn, Heart } from 'lucide-react';
import { Language } from '../types';
import { DICTIONARY } from '../data';
import { UserProfile } from '../firebase';

interface NavbarProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  cartCount: number;
  onCartClick: () => void;
  isSellerMode: boolean;
  setIsSellerMode: (mode: boolean) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  userProfile: UserProfile | null;
  onAuthClick: () => void;
  onAccountClick: () => void;
}

export default function Navbar({
  language,
  setLanguage,
  cartCount,
  onCartClick,
  isSellerMode,
  setIsSellerMode,
  searchQuery,
  setSearchQuery,
  userProfile,
  onAuthClick,
  onAccountClick,
}: NavbarProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const d = DICTIONARY[language];

  // Quick count of wishlist items
  const wishlistCount = userProfile?.wishlist?.length || 0;

  return (
    <nav className="sticky top-0 z-50 bg-stone-900/95 backdrop-blur-md text-stone-100 border-b border-stone-800 px-4 sm:px-6 py-4 shadow-md transition-all">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Brand Logo & Tagline */}
        <div 
          onClick={() => setIsSellerMode(false)}
          className="flex flex-col cursor-pointer select-none group"
        >
          <span className="font-serif text-2xl font-semibold tracking-wider text-amber-400 group-hover:text-amber-300 transition-colors">
            {d.brandName}
          </span>
          <span className="text-[10px] uppercase tracking-[0.25em] text-stone-400 font-mono hidden sm:inline">
            {d.brandTagline}
          </span>
        </div>

        {/* Desktop Search Bar (hidden in seller mode for focus) */}
        {!isSellerMode && (
          <div className="hidden md:flex items-center flex-1 max-w-md relative mx-4">
            <Search className="absolute left-3 text-stone-400" size={18} />
            <input
              type="text"
              placeholder={d.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-stone-800 border border-stone-700 text-stone-100 placeholder-stone-400 text-sm focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/50 transition-colors"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 text-stone-400 hover:text-stone-200 text-xs font-mono"
              >
                Clear
              </button>
            )}
          </div>
        )}

        {/* Action Controls - Language, Cart, Profile, Seller Mode Toggle */}
        <div className="hidden lg:flex items-center gap-5">
          {/* Language Toggle Selector */}
          <div className="flex items-center gap-2 border border-stone-800 bg-stone-950/40 px-2.5 py-1.5 rounded-sm">
            <Globe size={14} className="text-amber-400" />
            <button
              onClick={() => setLanguage('en')}
              className={`text-xs font-medium px-2 py-0.5 transition-colors cursor-pointer ${
                language === 'en' ? 'text-amber-400 font-semibold' : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              English
            </button>
            <span className="text-stone-700 text-xs">|</span>
            <button
              onClick={() => setLanguage('hi')}
              className={`text-xs font-medium px-2 py-0.5 transition-colors cursor-pointer ${
                language === 'hi' ? 'text-amber-400 font-semibold' : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              हिन्दी
            </button>
          </div>

          {/* AUTHENTICATION TRIGGER / MY PROFILE TAB BUTTON */}
          {userProfile ? (
            <button
              onClick={onAccountClick}
              className="flex items-center gap-1.5 px-3 py-2 bg-stone-850 hover:bg-stone-800 text-amber-400 hover:text-amber-300 border border-stone-750 transition-all text-xs font-semibold cursor-pointer rounded-sm"
            >
              <User size={14} />
              <span className="max-w-[80px] truncate">{userProfile.displayName || 'Account'}</span>
              {wishlistCount > 0 && (
                <span className="w-2 h-2 bg-red-500 rounded-full" title={`${wishlistCount} items in wishlist`} />
              )}
            </button>
          ) : (
            <button
              onClick={onAuthClick}
              className="flex items-center gap-1.5 px-3 py-2 bg-transparent hover:bg-stone-800 text-stone-200 hover:text-amber-400 transition-all text-xs font-semibold cursor-pointer border border-stone-800 rounded-sm"
            >
              <LogIn size={14} className="text-amber-500" />
              <span>Login</span>
            </button>
          )}

          {/* Mode Switcher: Storefront vs Seller Portal */}
          <button
            onClick={() => {
              setIsSellerMode(!isSellerMode);
              setIsMobileMenuOpen(false);
            }}
            id="seller-mode-toggle"
            className={`flex items-center gap-2 px-4 py-2 border transition-all cursor-pointer ${
              isSellerMode
                ? 'bg-amber-500 border-amber-600 text-stone-950 font-medium'
                : 'bg-transparent border-stone-700 text-stone-200 hover:border-amber-400 hover:text-amber-300'
            }`}
          >
            <UserCheck size={16} />
            <span className="text-sm font-medium tracking-wide">
              {isSellerMode ? d.storefront : d.sellerPanel}
            </span>
          </button>

          {/* Cart Bag Icon with dynamic badge */}
          {!isSellerMode && (
            <button
              onClick={onCartClick}
              id="cart-btn"
              className="relative p-2.5 bg-stone-800 hover:bg-stone-750 text-stone-100 hover:text-amber-300 transition-colors cursor-pointer group"
              aria-label="View Shopping Cart"
            >
              <ShoppingBag size={20} className="transition-transform group-hover:scale-110" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-amber-500 text-stone-950 text-[10px] font-bold font-mono rounded-full flex items-center justify-center animate-bounce">
                  {cartCount}
                </span>
              )}
            </button>
          )}
        </div>

        {/* Mobile controls (Cart + Menu trigger) */}
        <div className="flex items-center gap-2 lg:hidden">
          {userProfile ? (
            <button
              onClick={onAccountClick}
              className="p-2 text-amber-400 hover:text-amber-300 cursor-pointer"
              title="My Account"
            >
              <User size={20} />
            </button>
          ) : (
            <button
              onClick={onAuthClick}
              className="p-2 text-stone-400 hover:text-amber-400 cursor-pointer"
              title="Login"
            >
              <LogIn size={20} />
            </button>
          )}

          {!isSellerMode && (
            <button
              onClick={onCartClick}
              id="mobile-cart-btn"
              className="relative p-2 text-stone-200 hover:text-amber-300 transition-colors mr-2 cursor-pointer"
            >
              <ShoppingBag size={22} />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1.5 w-5 h-5 bg-amber-500 text-stone-950 text-[10px] font-bold font-mono rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          )}

          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 text-stone-200 hover:text-amber-400 transition-colors cursor-pointer"
          >
            {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden mt-4 pt-4 border-t border-stone-800 flex flex-col gap-4 animate-fadeIn">
          {/* Mobile Search */}
          {!isSellerMode && (
            <div className="relative w-full">
              <Search className="absolute left-3 top-2.5 text-stone-400" size={16} />
              <input
                type="text"
                placeholder={d.searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-stone-800 border border-stone-700 text-stone-100 text-sm focus:outline-none"
              />
            </div>
          )}

          {/* Language toggle inside mobile menu */}
          <div className="flex justify-between items-center py-2 border-b border-stone-800">
            <span className="text-xs text-stone-400 flex items-center gap-2">
              <Globe size={14} className="text-amber-400" /> Language / भाषा
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setLanguage('en')}
                className={`text-xs px-3 py-1 border rounded ${
                  language === 'en' ? 'bg-amber-500 text-stone-950 border-amber-500 font-bold' : 'text-stone-400 border-stone-700'
                }`}
              >
                English
              </button>
              <button
                onClick={() => setLanguage('hi')}
                className={`text-xs px-3 py-1 border rounded ${
                  language === 'hi' ? 'bg-amber-500 text-stone-950 border-amber-500 font-bold' : 'text-stone-400 border-stone-700'
                }`}
              >
                हिन्दी
              </button>
            </div>
          </div>

          {/* Seller Portal Link in Mobile */}
          <button
            onClick={() => {
              setIsSellerMode(!isSellerMode);
              setIsMobileMenuOpen(false);
            }}
            className={`w-full py-2.5 flex items-center justify-center gap-2 border text-sm font-semibold tracking-wider ${
              isSellerMode
                ? 'bg-amber-500 border-amber-600 text-stone-950'
                : 'bg-transparent border-stone-700 text-stone-100 hover:border-amber-400'
            }`}
          >
            <UserCheck size={16} />
            <span>{isSellerMode ? d.storefront : d.sellerPanel}</span>
          </button>
        </div>
      )}
    </nav>
  );
}
