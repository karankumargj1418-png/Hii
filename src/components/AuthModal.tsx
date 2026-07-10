import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Lock, Mail, User, ShieldAlert, Sparkles, Key, Phone, ArrowRight } from 'lucide-react';
import { authService, UserProfile } from '../firebase';
import { Language } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  onSuccess: (profile: UserProfile) => void;
}

export default function AuthModal({ isOpen, onClose, language, onSuccess }: AuthModalProps) {
  const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email');
  const [isLogin, setIsLogin] = useState(true);
  
  // Email state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  
  // Phone state
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [countdown, setCountdown] = useState(0);

  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Countdown timer for Phone OTP
  useEffect(() => {
    let timer: any;
    if (countdown > 0 && otpSent) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown, otpSent]);

  const d = {
    en: {
      titleLogin: 'Sign In to Mini Cloths',
      titleSignup: 'Create Boutique Account',
      subtitleLogin: 'Unlock tailored ethnic collections, tracking, and fast checkout.',
      subtitleSignup: 'Join our haute-couture circle for bespoke fits and loyalty offers.',
      emailLabel: 'Email Address',
      passwordLabel: 'Secure Password',
      nameLabel: 'Full Name',
      loginBtn: 'Sign In',
      signupBtn: 'Create Account',
      dontHaveAccount: "Don't have an account?",
      alreadyHaveAccount: 'Already registered?',
      registerNow: 'Register Here',
      loginNow: 'Sign In Here',
      demoCreds: 'For quick admin testing, sign in with email containing "admin" or "seller".',
      phoneLabel: 'Mobile Number',
      otpLabel: 'One Time Password (OTP)',
      getOtp: 'Get SMS Verification Code',
      verifyOtp: 'Verify & Sign In',
      otpSuccess: 'OTP verification code sent to ',
      googleBtn: 'Continue with Google',
    },
    hi: {
      titleLogin: 'मिनी क्लॉथ्स में लॉग इन करें',
      titleSignup: 'नया बुटीक खाता बनाएं',
      subtitleLogin: 'कस्टम एथनिक संग्रह, ऑर्डर ट्रैकिंग और तेज़ चेकआउट अनलॉक करें।',
      subtitleSignup: 'कस्टम फिटिंग और विशेष ऑफर्स के लिए हमसे जुड़ें।',
      emailLabel: 'ईमेल पता',
      passwordLabel: 'सुरक्षित पासवर्ड',
      nameLabel: 'आपका पूरा नाम',
      loginBtn: 'लॉग इन करें',
      signupBtn: 'खाता बनाएं',
      dontHaveAccount: 'क्या आपके पास खाता नहीं है?',
      alreadyHaveAccount: 'पहले से पंजीकृत हैं?',
      registerNow: 'यहाँ रजिस्टर करें',
      loginNow: 'यहाँ लॉग इन करें',
      demoCreds: 'क्विक एडमिन टेस्टिंग के लिए, ऐसा ईमेल दर्ज करें जिसमें "admin" या "seller" हो।',
      phoneLabel: 'मोबाइल नंबर',
      otpLabel: 'वन-टाइम पासवर्ड (OTP)',
      getOtp: 'एसएमएस सत्यापन कोड प्राप्त करें',
      verifyOtp: 'सत्यापित करें और लॉग इन करें',
      otpSuccess: 'ओटीपी सत्यापन कोड भेजा गया है: ',
      googleBtn: 'गूगल के साथ जारी रखें',
    }
  }[language];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      let profile: UserProfile;
      if (isLogin) {
        profile = await authService.login(email, password);
      } else {
        if (!displayName.trim()) {
          throw new Error(language === 'en' ? 'Please enter your name.' : 'कृपया अपना नाम दर्ज करें।');
        }
        profile = await authService.signup(email, password, displayName);
      }
      onSuccess(profile);
      onClose();
    } catch (err: any) {
      setError(err.message || 'An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setIsLoading(true);
    try {
      // Simulate OAuth Google auth service login
      // Google user is logged in as customer
      const simulatedGoogleEmail = 'google.patron@gmail.com';
      let profile: UserProfile;
      try {
        profile = await authService.login(simulatedGoogleEmail, 'google_secure_oauth_pass');
      } catch {
        profile = await authService.signup(simulatedGoogleEmail, 'google_secure_oauth_pass', 'Google Patron');
      }
      onSuccess(profile);
      onClose();
    } catch (err: any) {
      setError('Google Sign-In failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendOtp = () => {
    if (!phoneNumber.trim() || phoneNumber.length < 10) {
      setError(language === 'hi' ? 'कृपया एक मान्य मोबाइल नंबर दर्ज करें।' : 'Please enter a valid phone number.');
      return;
    }
    setError('');
    setOtpSent(true);
    setCountdown(60);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode || otpCode.length < 4) {
      setError(language === 'hi' ? 'कृपया सही ओटीपी दर्ज करें।' : 'Please enter correct OTP.');
      return;
    }
    setError('');
    setIsLoading(true);

    try {
      // Simulate Phone Verification Auth Sign In
      const cleanPhone = phoneNumber.trim().replace(/\s+/g, '');
      const simulatedPhoneEmail = `${cleanPhone}@phone.com`;
      let profile: UserProfile;
      try {
        profile = await authService.login(simulatedPhoneEmail, 'phone_auth_simulated_secure_key');
      } catch {
        profile = await authService.signup(simulatedPhoneEmail, 'phone_auth_simulated_secure_key', `Phone User (${cleanPhone.slice(-4)})`);
      }
      onSuccess(profile);
      onClose();
    } catch (err: any) {
      setError('Phone Authentication failed.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/80 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-md overflow-hidden bg-stone-900 border border-stone-800 rounded-lg shadow-2xl"
      >
        {/* Aesthetic top accent bar */}
        <div className="h-1 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700" />

        <button
          onClick={onClose}
          className="absolute p-2 transition-colors rounded-full top-4 right-4 text-stone-400 hover:text-stone-100 hover:bg-stone-800 cursor-pointer"
          aria-label="Close modal"
        >
          <X size={18} />
        </button>

        <div className="p-6 md:p-8">
          <div className="flex items-center gap-2 mb-2 text-amber-500 font-mono text-[10px] tracking-widest uppercase">
            <Sparkles size={12} />
            <span>Mini Cloths Atelier</span>
          </div>

          <h2 className="font-serif text-2xl font-semibold tracking-wide text-stone-100">
            {isLogin ? d.titleLogin : d.titleSignup}
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-stone-400">
            {isLogin ? d.subtitleLogin : d.subtitleSignup}
          </p>

          {error && (
            <div className="flex items-start gap-2 p-3 mt-4 text-xs rounded-sm bg-red-950/30 border border-red-800/50 text-red-400">
              <ShieldAlert size={14} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Authentication Method Switcher Tabs */}
          {isLogin && (
            <div className="flex gap-4 text-xs font-mono uppercase tracking-widest mt-6 border-b border-stone-800 pb-2">
              <button
                onClick={() => { setAuthMethod('email'); setError(''); }}
                className={`pb-1 border-b-2 cursor-pointer transition-colors ${authMethod === 'email' ? 'border-amber-500 text-amber-500 font-bold' : 'border-transparent text-stone-500 hover:text-stone-300'}`}
              >
                Email
              </button>
              <button
                onClick={() => { setAuthMethod('phone'); setError(''); }}
                className={`pb-1 border-b-2 cursor-pointer transition-colors ${authMethod === 'phone' ? 'border-amber-500 text-amber-500 font-bold' : 'border-transparent text-stone-500 hover:text-stone-300'}`}
              >
                Phone / OTP
              </button>
            </div>
          )}

          {/* EMAIL & PASSWORD AUTH FLOW */}
          {authMethod === 'email' || !isLogin ? (
            <>
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {!isLogin && (
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-400 mb-1.5">
                      {d.nameLabel}
                    </label>
                    <div className="relative">
                      <User size={15} className="absolute left-3 top-3.5 text-stone-500" />
                      <input
                        type="text"
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="E.g. Devendra Sharma"
                        className="w-full pl-10 pr-4 py-3 text-xs bg-stone-950 border border-stone-800 focus:border-amber-500/50 text-stone-100 rounded-sm focus:outline-none transition-colors"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-400 mb-1.5">
                    {d.emailLabel}
                  </label>
                  <div className="relative">
                    <Mail size={15} className="absolute left-3 top-3.5 text-stone-500" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pl-10 pr-4 py-3 text-xs bg-stone-950 border border-stone-800 focus:border-amber-500/50 text-stone-100 rounded-sm focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-400 mb-1.5">
                    {d.passwordLabel}
                  </label>
                  <div className="relative">
                    <Lock size={15} className="absolute left-3 top-3.5 text-stone-500" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-3 text-xs bg-stone-950 border border-stone-800 focus:border-amber-500/50 text-stone-100 rounded-sm focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 mt-2 bg-amber-500 hover:bg-amber-600 disabled:bg-stone-800 disabled:text-stone-600 text-stone-950 font-bold text-xs uppercase tracking-widest transition-colors rounded-sm shadow-md cursor-pointer flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <div className="w-4 h-4 border-2 border-stone-950 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    isLogin ? d.loginBtn : d.signupBtn
                  )}
                </button>
              </form>

              {/* SOCIAL OAUTH AUTHENTICATION SECTION */}
              {isLogin && (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center gap-2 text-stone-600 text-[10px] font-mono uppercase tracking-widest my-2">
                    <div className="flex-grow h-px bg-stone-800" />
                    <span>OR</span>
                    <div className="flex-grow h-px bg-stone-800" />
                  </div>

                  <button
                    onClick={handleGoogleLogin}
                    disabled={isLoading}
                    className="w-full py-3 bg-white hover:bg-stone-100 text-stone-950 font-bold text-xs uppercase tracking-widest transition-colors rounded-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path fill="#EA4335" d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.136 4.114A5.5 5.5 0 0 1 8.5 13a5.5 5.5 0 0 1 5.491-5.518c2.4 0 3.8 1.45 3.8 1.45l2.9-2.9C20.69 6.032 17.7 4 13.991 4 8.473 4 4 8.473 4 13.991c0 5.518 4.473 10.009 10.009 10.009 7.02 0 10.18-5.3 9.4-10.285l-11.168-.005z"/>
                    </svg>
                    <span>{d.googleBtn}</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            /* PHONE AUTHENTICATION FLOW */
            <div className="mt-6 space-y-4">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-400 mb-1.5">
                  {d.phoneLabel}
                </label>
                <div className="relative">
                  <Phone size={15} className="absolute left-3 top-3.5 text-stone-500" />
                  <input
                    type="tel"
                    disabled={otpSent}
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="e.g. +91 9876543210"
                    className="w-full pl-10 pr-4 py-3 text-xs bg-stone-950 border border-stone-800 focus:border-amber-500/50 text-stone-100 rounded-sm focus:outline-none transition-colors disabled:opacity-50"
                  />
                </div>
              </div>

              {otpSent && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  <p className="text-[11px] text-green-400 font-mono">
                    ✓ {d.otpSuccess} <strong className="text-white">{phoneNumber}</strong>
                  </p>

                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-400 mb-1.5">
                      {d.otpLabel}
                    </label>
                    <div className="relative">
                      <Key size={15} className="absolute left-3 top-3.5 text-stone-500" />
                      <input
                        type="text"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="e.g. 123456"
                        className="w-full pl-10 pr-4 py-3 text-xs bg-stone-950 border border-stone-800 focus:border-amber-500/50 text-stone-100 rounded-sm focus:outline-none transition-colors text-center font-mono tracking-widest font-bold text-lg"
                      />
                    </div>
                  </div>

                  <button
                    onClick={handleVerifyOtp}
                    disabled={isLoading}
                    className="w-full py-3.5 bg-amber-500 hover:bg-amber-600 disabled:bg-stone-800 disabled:text-stone-600 text-stone-950 font-bold text-xs uppercase tracking-widest transition-colors rounded-sm shadow-md cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isLoading ? (
                      <div className="w-4 h-4 border-2 border-stone-950 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <span>{d.verifyOtp}</span>
                    )}
                  </button>

                  <div className="text-center text-[10px] text-stone-500 font-mono">
                    {countdown > 0 ? (
                      <span>Resend code in {countdown}s</span>
                    ) : (
                      <button
                        onClick={handleSendOtp}
                        className="text-amber-500 underline font-bold cursor-pointer hover:text-amber-400"
                      >
                        Resend SMS OTP Code
                      </button>
                    )}
                  </div>
                </motion.div>
              )}

              {!otpSent && (
                <button
                  onClick={handleSendOtp}
                  className="w-full py-3.5 bg-gradient-to-r from-stone-950 to-stone-900 border border-stone-850 hover:border-amber-500/50 hover:text-amber-500 text-stone-100 font-semibold text-xs uppercase tracking-widest transition-all rounded-sm shadow-md cursor-pointer flex items-center justify-center gap-2 group"
                >
                  <span>{d.getOtp}</span>
                  <ArrowRight size={13} className="text-stone-500 group-hover:text-amber-500 transition-colors group-hover:translate-x-0.5" />
                </button>
              )}
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-stone-800 text-center">
            <span className="text-xs text-stone-500">
              {isLogin ? d.dontHaveAccount : d.alreadyHaveAccount}{' '}
            </span>
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
                setAuthMethod('email'); // Reset to email auth on switch
                setOtpSent(false);
              }}
              className="text-xs font-semibold text-amber-500 hover:text-amber-400 underline transition-colors cursor-pointer"
            >
              {isLogin ? d.registerNow : d.loginNow}
            </button>
          </div>

          <div className="mt-4 p-3 bg-stone-950/40 rounded border border-stone-800/40 flex items-start gap-2 text-[10px] text-stone-500 leading-normal">
            <Key size={12} className="shrink-0 text-amber-500/70 mt-0.5" />
            <span>{d.demoCreds}</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
