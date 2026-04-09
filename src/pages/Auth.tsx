import { useState } from 'react';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { signInWithPopup, GoogleAuthProvider, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { UserRole, UserProfile } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Store, 
  User as UserIcon, 
  LogIn, 
  Package, 
  Gavel, 
  Radio, 
  MessageCircle, 
  ArrowRight,
  CheckCircle2,
  Mail,
  Lock,
  Phone,
  UserPlus
} from 'lucide-react';
import { cn } from '../lib/utils';

type AuthStep = 'welcome' | 'role' | 'signup' | 'login';

export default function Auth() {
  const [step, setStep] = useState<AuthStep>('welcome');
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      const path = `users/${user.uid}`;
      try {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);

        if (!docSnap.exists()) {
          const profile: UserProfile = {
            uid: user.uid,
            displayName: user.displayName || fullName || 'مستخدم جديد',
            email: user.email || email,
            role: role || 'customer',
            photoURL: user.photoURL || '',
            rating: 5.0,
            storeName: (role || 'customer') === 'merchant' ? `${user.displayName || fullName} ستور` : undefined,
          };
          await setDoc(docRef, profile);
        }
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, path);
      }
    } catch (error: any) {
      console.error('Login error:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role) return;
    setLoading(true);
    setError(null);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      await updateProfile(user, { displayName: fullName });

      const profile: UserProfile = {
        uid: user.uid,
        displayName: fullName,
        email: email,
        role: role,
        photoURL: '',
        rating: 5.0,
        storeName: role === 'merchant' ? `${fullName} ستور` : undefined,
      };
      
      await setDoc(doc(db, 'users', user.uid), profile);
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const renderWelcome = () => (
    <motion.div 
      key="welcome"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      className="w-full max-w-md flex flex-col items-center space-y-8"
    >
      <div className="w-20 h-20 bg-blue-600 rounded-[2rem] flex items-center justify-center shadow-2xl shadow-blue-600/30">
        <Package size={40} className="text-white" />
      </div>

      <div className="text-center space-y-2">
        <h1 className="text-3xl font-black text-white tracking-tight">BalaLive</h1>
        <p className="text-gray-400 text-base">منصة البث المباشر للتجار</p>
      </div>

      <div className="w-full space-y-3">
        {[
          { icon: Radio, text: "بث مباشر للمنتجات" },
          { icon: Gavel, text: "مزادات تفاعلية" },
          { icon: MessageCircle, text: "دردشة مباشرة" }
        ].map((item, i) => (
          <div key={i} className="flex items-center justify-between p-4 bg-[#1a1d24] rounded-2xl border border-white/5 group hover:border-blue-500/30 transition-all">
            <span className="text-white font-bold text-base">{item.text}</span>
            <div className="w-9 h-9 bg-blue-600/20 rounded-full flex items-center justify-center text-blue-500 group-hover:bg-blue-600 group-hover:text-white transition-all">
              <item.icon size={18} />
            </div>
          </div>
        ))}
      </div>

      <div className="w-full space-y-3 pt-2">
        <button 
          onClick={() => setStep('role')}
          className="w-full py-3.5 bg-blue-600 text-white rounded-2xl font-black text-base shadow-xl shadow-blue-600/20 hover:bg-blue-700 active:scale-[0.98] transition-all"
        >
          إنشاء حساب جديد
        </button>
        <button 
          onClick={() => setStep('login')}
          className="w-full py-3.5 border-2 border-blue-600/30 text-blue-500 rounded-2xl font-black text-base hover:bg-blue-600/5 active:scale-[0.98] transition-all"
        >
          تسجيل الدخول
        </button>
      </div>
    </motion.div>
  );

  const renderRoleSelection = () => (
    <motion.div 
      key="role"
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="w-full max-w-md space-y-8"
    >
      <button onClick={() => setStep('welcome')} className="text-white hover:text-blue-500 transition-colors">
        <ArrowRight size={28} />
      </button>

      <div className="space-y-1">
        <h2 className="text-2xl font-black text-white">اختر نوع الحساب</h2>
        <p className="text-gray-400 text-base">هل أنت تاجر أم مشتري؟</p>
      </div>

      <div className="space-y-3">
        <button
          onClick={() => setRole('merchant')}
          className={cn(
            "w-full flex flex-col items-center p-6 rounded-3xl border-2 transition-all relative group",
            role === 'merchant' 
              ? "bg-blue-600/10 border-blue-600" 
              : "bg-[#1a1d24] border-white/5 hover:border-blue-500/30"
          )}
        >
          {role === 'merchant' && (
            <CheckCircle2 size={20} className="absolute top-4 right-4 text-blue-500" />
          )}
          <div className={cn(
            "p-4 rounded-2xl mb-3 transition-colors",
            role === 'merchant' ? "bg-blue-600 text-white" : "bg-blue-600/10 text-blue-500"
          )}>
            <Store size={32} />
          </div>
          <h3 className="text-xl font-black text-white mb-1">تاجر</h3>
          <p className="text-gray-400 text-center text-sm">ابدأ بثوث مباشرة لعرض منتجاتك وبيعها</p>
        </button>

        <button
          onClick={() => setRole('customer')}
          className={cn(
            "w-full flex flex-col items-center p-6 rounded-3xl border-2 transition-all relative group",
            role === 'customer' 
              ? "bg-blue-600/10 border-blue-600" 
              : "bg-[#1a1d24] border-white/5 hover:border-blue-500/30"
          )}
        >
          {role === 'customer' && (
            <CheckCircle2 size={20} className="absolute top-4 right-4 text-blue-500" />
          )}
          <div className={cn(
            "p-4 rounded-2xl mb-3 transition-colors",
            role === 'customer' ? "bg-blue-600 text-white" : "bg-blue-600/10 text-blue-500"
          )}>
            <UserIcon size={32} />
          </div>
          <h3 className="text-xl font-black text-white mb-1">مشتري</h3>
          <p className="text-gray-400 text-center text-sm">شاهد البثوث المباشرة واشتري المنتجات</p>
        </button>
      </div>

      <button 
        disabled={!role}
        onClick={() => setStep('signup')}
        className="w-full py-3.5 bg-blue-600 text-white rounded-2xl font-black text-base shadow-xl shadow-blue-600/20 hover:bg-blue-700 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none"
      >
        متابعة
      </button>
    </motion.div>
  );

  const renderSignup = () => (
    <motion.div 
      key="signup"
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="w-full max-w-md space-y-8"
    >
      <button onClick={() => setStep('role')} className="text-white hover:text-blue-500 transition-colors">
        <ArrowRight size={28} />
      </button>

      <div className="space-y-1">
        <h2 className="text-2xl font-black text-white">إنشاء حساب جديد</h2>
        <p className="text-gray-400 text-base">سجل لمتابعة البثوث والشراء</p>
      </div>

      <form onSubmit={handleEmailSignup} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-gray-400 text-xs font-bold mr-2">الاسم الكامل</label>
          <div className="relative">
            <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input 
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="أدخل اسمك الكامل"
              className="w-full bg-[#1a1d24] border border-white/5 rounded-2xl py-3 pl-12 pr-4 text-white placeholder:text-gray-600 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all outline-none text-sm"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-gray-400 text-xs font-bold mr-2">رقم الهاتف</label>
          <div className="relative">
            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input 
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="07XXXXXXXXX"
              className="w-full bg-[#1a1d24] border border-white/5 rounded-2xl py-3 pl-12 pr-4 text-white placeholder:text-gray-600 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all outline-none text-sm"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-gray-400 text-xs font-bold mr-2">البريد الإلكتروني</label>
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input 
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              className="w-full bg-[#1a1d24] border border-white/5 rounded-2xl py-3 pl-12 pr-4 text-white placeholder:text-gray-600 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all outline-none text-sm"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-gray-400 text-xs font-bold mr-2">كلمة المرور</label>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input 
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="أدخل كلمة المرور"
              className="w-full bg-[#1a1d24] border border-white/5 rounded-2xl py-3 pl-12 pr-4 text-white placeholder:text-gray-600 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all outline-none text-sm"
            />
          </div>
        </div>

        {error && <p className="text-red-500 text-xs font-medium text-center">{error}</p>}

        <button 
          type="submit"
          disabled={loading}
          className="w-full py-3.5 bg-blue-600 text-white rounded-2xl font-black text-base shadow-xl shadow-blue-600/20 hover:bg-blue-700 active:scale-[0.98] transition-all disabled:opacity-50"
        >
          {loading ? 'جاري التسجيل...' : 'تسجيل'}
        </button>
      </form>

      <div className="flex items-center gap-4 py-1">
        <div className="flex-1 h-[1px] bg-white/10" />
        <span className="text-gray-500 font-bold text-sm">أو</span>
        <div className="flex-1 h-[1px] bg-white/10" />
      </div>

      <button 
        onClick={handleGoogleLogin}
        className="w-full py-3.5 bg-[#1a1d24] border border-white/5 text-white rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-[#252a33] transition-all text-sm"
      >
        <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-4 h-4" alt="Google" />
        التسجيل عبر Google
      </button>

      <p className="text-center text-gray-400 font-medium">
        لديك حساب بالفعل؟{' '}
        <button onClick={() => setStep('login')} className="text-blue-500 font-black hover:underline">
          تسجيل الدخول
        </button>
      </p>
    </motion.div>
  );

  const renderLogin = () => (
    <motion.div 
      key="login"
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="w-full max-w-md space-y-8"
    >
      <button onClick={() => setStep('welcome')} className="text-white hover:text-blue-500 transition-colors">
        <ArrowRight size={28} />
      </button>

      <div className="space-y-1">
        <h2 className="text-2xl font-black text-white">مرحباً بعودتك!</h2>
        <p className="text-gray-400 text-base">سجل دخولك للمتابعة</p>
      </div>

      <form onSubmit={handleEmailLogin} className="space-y-5">
        <div className="space-y-1.5">
          <label className="text-gray-400 text-xs font-bold mr-2">البريد الإلكتروني</label>
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input 
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              className="w-full bg-[#1a1d24] border border-white/5 rounded-2xl py-3 pl-12 pr-4 text-white placeholder:text-gray-600 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all outline-none text-sm"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-gray-400 text-xs font-bold mr-2">كلمة المرور</label>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input 
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="أدخل كلمة المرور"
              className="w-full bg-[#1a1d24] border border-white/5 rounded-2xl py-3 pl-12 pr-4 text-white placeholder:text-gray-600 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all outline-none text-sm"
            />
          </div>
        </div>

        {error && <p className="text-red-500 text-xs font-medium text-center">{error}</p>}

        <button 
          type="submit"
          disabled={loading}
          className="w-full py-3.5 bg-blue-600 text-white rounded-2xl font-black text-base shadow-xl shadow-blue-600/20 hover:bg-blue-700 active:scale-[0.98] transition-all disabled:opacity-50"
        >
          {loading ? 'جاري التحميل...' : 'تسجيل الدخول'}
        </button>
      </form>

      <div className="flex items-center gap-4 py-1">
        <div className="flex-1 h-[1px] bg-white/10" />
        <span className="text-gray-500 font-bold text-sm">أو</span>
        <div className="flex-1 h-[1px] bg-white/10" />
      </div>

      <button 
        onClick={handleGoogleLogin}
        className="w-full py-3.5 bg-[#1a1d24] border border-white/5 text-white rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-[#252a33] transition-all text-sm"
      >
        <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-4 h-4" alt="Google" />
        تسجيل الدخول عبر Google
      </button>

      <p className="text-center text-gray-400 font-medium">
        ليس لديك حساب؟{' '}
        <button onClick={() => setStep('role')} className="text-blue-500 font-black hover:underline">
          إنشاء حساب
        </button>
      </p>
    </motion.div>
  );

  return (
    <div className="min-h-full flex flex-col items-center justify-center p-6 bg-[#0b0e14] overflow-x-hidden" dir="rtl">
      <AnimatePresence mode="wait">
        {step === 'welcome' && renderWelcome()}
        {step === 'role' && renderRoleSelection()}
        {step === 'signup' && renderSignup()}
        {step === 'login' && renderLogin()}
      </AnimatePresence>
    </div>
  );
}
