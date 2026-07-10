import { motion } from 'motion/react';
import { Star, Eye, Layers } from 'lucide-react';
import { Product, Language } from '../types';
import { DICTIONARY } from '../data';

interface ProductCardProps {
  key?: string | number;
  product: Product;
  language: Language;
  onViewDetails: (product: Product) => void;
}

export default function ProductCard({ product, language, onViewDetails }: ProductCardProps) {
  const d = DICTIONARY[language];

  // Format price to Indian Standard
  const formattedPrice = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(product.price);

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
      whileHover={{ y: -6 }}
      id={`product-card-${product.id}`}
      className="group bg-white border border-stone-200/80 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col h-full relative"
    >
      {/* Product Image Stage */}
      <div className="relative aspect-[3/4] w-full bg-stone-100 overflow-hidden">
        {/* Subtle Category Tag */}
        <span className="absolute top-3 left-3 z-10 bg-stone-900/95 backdrop-blur-sm text-stone-100 text-[10px] font-mono uppercase tracking-widest px-2.5 py-1">
          {product.category}
        </span>

        {/* Out of Stock Indicator */}
        {product.stock === 0 && (
          <div className="absolute inset-0 bg-stone-950/60 backdrop-blur-[1px] z-10 flex items-center justify-center">
            <span className="px-4 py-2 border border-red-500 bg-red-950/80 text-red-200 text-xs font-mono uppercase tracking-widest">
              {language === 'hi' ? 'स्टॉक समाप्त' : 'Sold Out'}
            </span>
          </div>
        )}

        {/* Product Image */}
        <img
          src={product.image}
          alt={language === 'hi' ? product.nameHi : product.name}
          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-700 ease-out"
          referrerPolicy="no-referrer"
        />

        {/* Hover Elegant Quick Action Overlay */}
        <div className="absolute inset-0 bg-stone-950/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center p-4">
          <button
            onClick={() => onViewDetails(product)}
            className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-stone-100 text-xs font-medium tracking-wider uppercase transition-all flex items-center justify-center gap-2 transform translate-y-4 group-hover:translate-y-0 duration-300 shadow-md cursor-pointer"
          >
            <Eye size={14} />
            <span>{d.viewDetails}</span>
          </button>
        </div>
      </div>

      {/* Product Information Card Body */}
      <div className="p-4 flex flex-col flex-grow bg-white">
        {/* Fabric & Materials Label */}
        <div className="flex items-center gap-1.5 text-stone-500 text-xs mb-1.5 font-medium">
          <Layers size={12} className="text-stone-400" />
          <span>{product.fabric}</span>
        </div>

        {/* Bilingual Product Name */}
        <h3 className="font-serif text-lg font-medium text-stone-900 tracking-wide line-clamp-1 group-hover:text-amber-700 transition-colors">
          {language === 'hi' ? product.nameHi : product.name}
        </h3>

        {/* Sizes Availability Strip */}
        <div className="mt-1 flex gap-1 items-center flex-wrap">
          <span className="text-[10px] text-stone-400 uppercase font-mono mr-1">Sizes:</span>
          {product.sizes.map((size) => (
            <span
              key={size}
              className="text-[10px] text-stone-600 border border-stone-200 px-1 py-0.5 font-mono"
            >
              {size}
            </span>
          ))}
        </div>

        {/* Rating and Price Footer Row */}
        <div className="mt-auto pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
          {/* Rating */}
          <div className="flex items-center gap-1">
            <Star size={13} className="fill-amber-500 text-amber-500" />
            <span className="text-xs font-semibold text-stone-800 font-mono">
              {product.rating}
            </span>
            <span className="text-[10px] text-stone-400 font-normal">
              ({product.reviewsCount})
            </span>
          </div>

          {/* Pricing */}
          <span className="text-base font-semibold text-stone-950 font-mono">
            {formattedPrice}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
