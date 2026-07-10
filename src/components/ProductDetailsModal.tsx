import React, { useState, useEffect } from 'react';
import { X, Star, Sparkles, ShieldCheck, Ruler, Heart, MessageSquare, Send } from 'lucide-react';
import { Product, Language } from '../types';
import { DICTIONARY } from '../data';
import { reviewService, Review, UserProfile } from '../firebase';

interface ProductDetailsModalProps {
  product: Product | null;
  language: Language;
  userProfile: UserProfile | null;
  onClose: () => void;
  onAddToBag: (product: Product, size: string, quantity: number) => void;
  onToggleWishlist: (productId: string) => void;
  isWishlisted: boolean;
  onOpenAuth: () => void;
  onBuyNow?: (product: Product, size: string, quantity: number) => void;
}

export default function ProductDetailsModal({
  product,
  language,
  userProfile,
  onClose,
  onAddToBag,
  onToggleWishlist,
  isWishlisted,
  onOpenAuth,
  onBuyNow,
}: ProductDetailsModalProps) {
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [showNotification, setShowNotification] = useState<boolean>(false);
  
  // Reviews state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [newRating, setNewRating] = useState<number>(5);
  const [newComment, setNewComment] = useState<string>('');
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);

  // Load reviews on mount or product change
  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes[0] || '');
      setQuantity(1);
      
      // Load reviews
      reviewService.loadReviews(product.id).then(loadedReviews => {
        setReviews(loadedReviews);
      });
    }
  }, [product]);

  if (!product) return null;

  const d = DICTIONARY[language];

  const formattedPrice = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(product.price);

  const handleAdd = () => {
    onAddToBag(product, selectedSize, quantity);
    setShowNotification(true);
    setTimeout(() => {
      setShowNotification(false);
      onClose();
    }, 1500);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) {
      onOpenAuth();
      return;
    }
    if (!newComment.trim()) return;

    setIsSubmittingReview(true);
    try {
      const reviewObj: Review = {
        id: 'rev_' + Date.now(),
        productId: product.id,
        userName: userProfile.displayName || userProfile.email.split('@')[0],
        rating: newRating,
        comment: newComment,
        date: new Date().toISOString().split('T')[0]
      };
      await reviewService.addReview(reviewObj);
      
      // Refresh list
      const updatedReviews = [reviewObj, ...reviews];
      setReviews(updatedReviews);
      setNewComment('');
      
      // Update local product reviews count in parent list (simulated)
      product.reviewsCount = updatedReviews.length;
      const totalRate = updatedReviews.reduce((sum, r) => sum + r.rating, 0);
      product.rating = Number((totalRate / updatedReviews.length).toFixed(1));
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-xs flex items-center justify-center p-4">
      {/* Container stage with smooth scaling */}
      <div className="bg-[#fdfdfc] text-stone-900 max-w-5xl w-full border border-stone-200 shadow-2xl relative overflow-hidden flex flex-col md:flex-row max-h-[95vh] md:max-h-[85vh] rounded-lg">
        
        {/* Close Button top-right */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 bg-stone-900/80 hover:bg-stone-900 text-stone-100 rounded-full transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X size={18} />
        </button>

        {/* Left Side: Product Image Display */}
        <div className="w-full md:w-1/2 aspect-[4/5] md:aspect-auto bg-stone-100 relative min-h-[300px] md:h-auto overflow-hidden">
          <img
            src={product.image}
            alt={language === 'hi' ? product.nameHi : product.name}
            className="w-full h-full object-cover object-top"
            referrerPolicy="no-referrer"
          />
          {product.isFeatured && (
            <div className="absolute bottom-4 left-4 bg-amber-500/90 text-stone-950 text-[10px] font-mono uppercase tracking-widest font-bold px-3 py-1 flex items-center gap-1.5 shadow-md">
              <Sparkles size={11} />
              <span>{language === 'hi' ? 'विशेष संग्रह' : 'Featured Collection'}</span>
            </div>
          )}

          {/* Quick Wishlist Icon */}
          <button
            onClick={() => onToggleWishlist(product.id)}
            className="absolute top-4 left-4 p-2.5 rounded-full bg-white/95 text-stone-900 hover:text-red-500 shadow-md transition-colors cursor-pointer z-10"
            title="Toggle Wishlist"
          >
            <Heart size={18} className={isWishlisted ? "fill-red-500 text-red-500" : ""} />
          </button>
        </div>

        {/* Right Side: Product Customizers & Description & Reviews */}
        <div className="w-full md:w-1/2 p-6 md:p-8 flex flex-col overflow-y-auto max-h-[60vh] md:max-h-full">
          {/* Category & Materials info */}
          <span className="text-[11px] font-mono uppercase tracking-widest text-amber-700 font-semibold mb-2 block">
            {product.category} • {product.fabric}
          </span>

          {/* Bilingual Product Title */}
          <h2 className="font-serif text-2xl md:text-3xl font-medium tracking-wide text-stone-900 mb-2">
            {language === 'hi' ? product.nameHi : product.name}
          </h2>

          {/* Rating */}
          <div className="flex items-center gap-2 mb-4">
            <div className="flex items-center gap-0.5">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  size={14}
                  className={`${
                    i < Math.floor(product.rating)
                      ? 'fill-amber-500 text-amber-500'
                      : 'text-stone-300'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs font-semibold text-stone-800 font-mono">
              {product.rating}
            </span>
            <span className="text-[11px] text-stone-400">
              ({product.reviewsCount} {language === 'hi' ? 'समीक्षाएं' : 'reviews'})
            </span>
          </div>

          {/* Luxury Price Tag */}
          <div className="text-2xl font-semibold text-stone-950 font-mono mb-6 bg-stone-50 border-y border-stone-200/50 py-3 px-4 -mx-4 md:-mx-8">
            {formattedPrice}
            <span className="text-xs font-normal text-stone-500 tracking-wide ml-2 uppercase font-sans">
              (Incl. of all taxes)
            </span>
          </div>

          {/* Description */}
          <div className="mb-6">
            <h4 className="text-[10px] uppercase font-mono tracking-widest text-stone-400 mb-2">
              Atelier Notes
            </h4>
            <p className="text-stone-600 text-sm leading-relaxed">
              {language === 'hi' ? product.descriptionHi : product.description}
            </p>
          </div>

          {/* Sizes Selection Selector */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] uppercase font-mono tracking-widest text-stone-400">
                Select Bespoke {d.size}
              </span>
              <button 
                onClick={() => alert(language === 'hi' ? 'मानक फिटिंग चार्ट: S(36), M(38), L(40), XL(42), XXL(44)' : 'Standard fitting chart: S(36), M(38), L(40), XL(42), XXL(44)')}
                className="text-[11px] text-amber-700 hover:text-stone-900 transition-colors flex items-center gap-1 cursor-pointer font-medium"
              >
                <Ruler size={12} />
                <span>Size Guide</span>
              </button>
            </div>
            <div className="flex gap-2 flex-wrap">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  onClick={() => setSelectedSize(size)}
                  className={`px-4 py-2 border text-xs font-mono transition-all cursor-pointer ${
                    selectedSize === size
                      ? 'bg-stone-900 text-stone-100 border-stone-900 font-bold scale-105'
                      : 'border-stone-200 text-stone-700 hover:border-stone-400'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity Selector */}
          <div className="mb-6">
            <span className="text-[10px] uppercase font-mono tracking-widest text-stone-400 block mb-2">
              {d.qty}
            </span>
            <div className="flex items-center border border-stone-200 w-28 bg-white">
              <button
                disabled={quantity <= 1}
                onClick={() => setQuantity(quantity - 1)}
                className="px-3 py-1.5 text-stone-600 hover:bg-stone-100 disabled:opacity-30 cursor-pointer"
              >
                -
              </button>
              <span className="flex-1 text-center text-xs font-semibold font-mono">
                {quantity}
              </span>
              <button
                disabled={quantity >= product.stock}
                onClick={() => setQuantity(quantity + 1)}
                className="px-3 py-1.5 text-stone-600 hover:bg-stone-100 disabled:opacity-30 cursor-pointer"
              >
                +
              </button>
            </div>
            <span className="text-[10px] text-stone-400 font-mono mt-1 block">
              {product.stock} {language === 'hi' ? 'टुकड़े उपलब्ध' : 'pieces available'}
            </span>
          </div>

          {/* Custom Tailoring Promise Notice */}
          <div className="p-3 bg-stone-50 border border-stone-200/60 mb-6 text-stone-600 text-xs flex items-start gap-2.5">
            <ShieldCheck size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-stone-800">{d.bespokeFitting}</p>
              <p className="text-[11px] mt-0.5 leading-normal">
                {language === 'hi'
                  ? 'दर्जी फिटिंग परामर्श के लिए ऑर्डर बुक करने के बाद हमारी टीम आपसे संपर्क करेगी।'
                  : 'Post placement, our master tailors can custom-alter this piece to your direct measurements.'}
              </p>
            </div>
          </div>

          {/* REVIEWS & RATINGS COMPONENT */}
          <div className="border-t border-stone-200 pt-6 mt-4">
            <h4 className="text-[11px] uppercase font-mono tracking-widest text-stone-900 font-semibold mb-4 flex items-center gap-1.5">
              <MessageSquare size={14} className="text-amber-600" />
              <span>{language === 'hi' ? 'ग्राहक समीक्षाएं' : 'Customer Reviews'}</span>
            </h4>

            {/* List Reviews */}
            <div className="space-y-4 max-h-[220px] overflow-y-auto mb-6 pr-2">
              {reviews.length === 0 ? (
                <p className="text-stone-400 text-xs italic">
                  {language === 'hi' ? 'इस उत्पाद के लिए अभी तक कोई समीक्षा नहीं है।' : 'No reviews yet for this product. Be the first!'}
                </p>
              ) : (
                reviews.map((rev) => (
                  <div key={rev.id} className="p-3 bg-stone-50 border border-stone-100 rounded-sm">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-semibold text-stone-800">{rev.userName}</span>
                      <span className="text-[10px] text-stone-400 font-mono">{rev.date}</span>
                    </div>
                    <div className="flex items-center gap-0.5 mb-2">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={11}
                          className={i < rev.rating ? 'fill-amber-500 text-amber-500' : 'text-stone-200'}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-stone-600 leading-normal">{rev.comment}</p>
                  </div>
                ))
              )}
            </div>

            {/* Add Review Form */}
            {userProfile ? (
              <form onSubmit={handleReviewSubmit} className="bg-stone-50 p-4 border border-stone-200 rounded-sm">
                <p className="text-xs font-semibold text-stone-800 mb-2">
                  {language === 'hi' ? 'एक समीक्षा लिखें' : 'Write a Review'}
                </p>
                
                {/* Star rating selector */}
                <div className="flex items-center gap-1.5 mb-3">
                  <span className="text-xs text-stone-500">{language === 'hi' ? 'रेटिंग:' : 'Rating:'}</span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setNewRating(star)}
                        className="cursor-pointer transition-transform hover:scale-110"
                      >
                        <Star
                          size={16}
                          className={star <= newRating ? 'fill-amber-500 text-amber-500' : 'text-stone-300'}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder={language === 'hi' ? 'अपने विचार साझा करें...' : 'Share your luxury experience...'}
                    className="flex-1 bg-white border border-stone-200 px-3 py-2 text-xs text-stone-900 rounded-sm focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={isSubmittingReview}
                    className="p-2.5 bg-stone-900 text-stone-100 hover:bg-stone-850 rounded-sm cursor-pointer flex items-center justify-center transition-colors shrink-0"
                  >
                    <Send size={14} />
                  </button>
                </div>
              </form>
            ) : (
              <div className="text-center p-3 bg-stone-100/50 rounded border border-stone-200/50">
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="text-xs font-semibold text-amber-700 hover:text-amber-800 underline transition-colors cursor-pointer"
                >
                  {language === 'hi' ? 'समीक्षा लिखने के लिए लॉग इन करें' : 'Sign in to write a review'}
                </button>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="mt-8 pt-4 border-t border-stone-200">
            {showNotification ? (
              <div className="w-full py-4 bg-green-900 border border-green-700 text-green-100 text-center text-xs font-semibold tracking-wider uppercase animate-pulse">
                {language === 'hi' ? 'कार्ट में जोड़ा गया!' : 'Successfully Added to Bag!'}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={handleAdd}
                  disabled={product.stock === 0}
                  className="py-3.5 bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-900 text-xs font-semibold tracking-wider uppercase transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{d.addToCart}</span>
                </button>
                <button
                  onClick={() => {
                    if (onBuyNow) {
                      onBuyNow(product, selectedSize, quantity);
                    } else {
                      onAddToBag(product, selectedSize, quantity);
                    }
                    onClose();
                  }}
                  disabled={product.stock === 0}
                  className="py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-stone-950 font-bold text-xs tracking-wider uppercase shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{language === 'hi' ? 'अभी खरीदें' : 'Buy Now'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
