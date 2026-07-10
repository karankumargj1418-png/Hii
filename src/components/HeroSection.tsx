import { motion } from 'motion/react';
import { Sparkles, ArrowDown } from 'lucide-react';
import { Language } from '../types';
import { DICTIONARY } from '../data';

interface HeroSectionProps {
  language: Language;
  onExploreClick: () => void;
}

export default function HeroSection({ language, onExploreClick }: HeroSectionProps) {
  const d = DICTIONARY[language];

  return (
    <section className="relative min-h-[75vh] flex items-center justify-center overflow-hidden bg-stone-950 text-stone-100 px-6 py-12">
      {/* Decorative Elegant Background Patterns */}
      <div className="absolute inset-0 opacity-20 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-amber-500/10 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-stone-500/10 blur-[120px]" />
        {/* Fine vertical lines mimicking luxury tailoring templates */}
        <div className="absolute inset-0 flex justify-between px-12 lg:px-32">
          <div className="w-[1px] h-full bg-stone-800/40" />
          <div className="w-[1px] h-full bg-stone-800/40 hidden sm:block" />
          <div className="w-[1px] h-full bg-stone-800/40 hidden md:block" />
          <div className="w-[1px] h-full bg-stone-800/40" />
        </div>
      </div>

      <div className="max-w-4xl mx-auto text-center relative z-10 flex flex-col items-center">
        {/* Animated Badge */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="inline-flex items-center gap-2 px-3 py-1 bg-stone-900/80 border border-amber-500/30 text-amber-400 rounded-full text-xs font-mono uppercase tracking-widest mb-6"
        >
          <Sparkles size={12} className="text-amber-400 animate-pulse" />
          <span>{d.brandTagline}</span>
        </motion.div>

        {/* Brand Name with Serif Styling */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.2 }}
          className="text-5xl sm:text-7xl lg:text-8xl font-serif tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-stone-50 via-stone-200 to-amber-200/80 mb-6"
        >
          {d.brandName}
        </motion.h1>

        {/* Descriptive Tagline */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2, delay: 0.4 }}
          className="text-stone-300 max-w-2xl text-base sm:text-xl font-light leading-relaxed mb-10 text-center px-4"
        >
          {language === 'hi' ? (
            <>
              बेहतरीन बनारसी रेशम, मखमली जरदोजी और उत्तम कढ़ाई वाले परिधान। 
              <span className="text-amber-400 font-serif block mt-2 text-lg sm:text-2xl italic font-normal">"अपनी परंपरा को पहनें, गर्व के साथ।"</span>
            </>
          ) : (
            <>
              Indulge in handwoven Banarasi silks, luxurious velvets, and detailed tilla embroidery. 
              <span className="text-amber-400 font-serif block mt-2 text-lg sm:text-2xl italic font-normal">"Bespoke designs crafted with centuries of heritage."</span>
            </>
          )}
        </motion.p>

        {/* Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.6 }}
          className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto px-4"
        >
          <button
            onClick={onExploreClick}
            id="hero-explore-btn"
            className="px-8 py-4 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-stone-950 font-medium tracking-wide shadow-xl shadow-amber-950/20 transition-all duration-300 hover:translate-y-[-2px] flex items-center justify-center gap-2 cursor-pointer group"
          >
            <span>{language === 'hi' ? 'संग्रह देखें' : 'Explore Collections'}</span>
            <ArrowDown size={16} className="transition-transform duration-300 group-hover:translate-y-1" />
          </button>

          <button
            onClick={onExploreClick}
            id="hero-custom-btn"
            className="px-8 py-4 bg-transparent border border-stone-700 hover:border-amber-500/50 hover:bg-stone-900/50 text-stone-200 hover:text-amber-300 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{language === 'hi' ? 'विशेष फिटिंग सुविधा' : 'Custom Tailoring'}</span>
          </button>
        </motion.div>
      </div>

      {/* Modern Wave-like Elegant Bottom Mask */}
      <div className="absolute bottom-0 left-0 w-full h-12 bg-gradient-to-t from-[#fdfdfc] to-transparent" />
    </section>
  );
}
