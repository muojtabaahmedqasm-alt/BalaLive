import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { UserProfile } from '../types';
import Layout from '../components/Layout';
import { motion } from 'motion/react';
import { Settings, LogOut, Star, MapPin, Calendar, Edit2, ChevronLeft, Store, ShoppingBag, MessageSquare } from 'lucide-react';
import { cn } from '../lib/utils';

export default function Profile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const isMe = id === 'me' || id === auth.currentUser?.uid;

  useEffect(() => {
    const fetchProfile = async () => {
      const targetId = id === 'me' ? auth.currentUser?.uid : id;
      if (!targetId) return;

      const path = `users/${targetId}`;
      try {
        const docRef = doc(db, 'users', targetId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        } else {
          // Mock profile data if not found
          const mockProfile: UserProfile = {
            uid: targetId,
            displayName: 'أحمد للمنتجات المنزلية',
            email: 'ahmed@example.com',
            role: 'merchant',
            photoURL: 'https://picsum.photos/seed/ahmed/400',
            rating: 4.9,
            bio: 'تاجر متخصص في بالات أمازون الأصلية. نوفر لكم أفضل الأدوات المنزلية والأجهزة الكهربائية بأسعار تنافسية. التوصيل متوفر لجميع المحافظات.',
            storeName: 'أحمد ستور - بغداد',
          };
          setProfile(mockProfile);
        }
      } catch (e) {
        handleFirestoreError(e, OperationType.GET, path);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [id]);

  const handleLogout = async () => {
    await auth.signOut();
    navigate('/auth');
  };

  if (!profile) return null;

  return (
    <Layout>
      <div className="bg-gray-50 dark:bg-gray-950 min-h-full">
        {/* Header / Cover */}
        <div className="h-48 bg-gradient-to-r from-blue-600 to-indigo-600 relative">
          <div className="absolute top-4 left-4 right-4 flex justify-between">
            <button onClick={() => navigate(-1)} className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white border border-white/10">
              <ChevronLeft size={24} />
            </button>
            <div className="flex gap-2">
              {isMe && (
                <>
                  <button className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white border border-white/10">
                    <Settings size={22} />
                  </button>
                  <button onClick={handleLogout} className="p-2 bg-red-500/20 backdrop-blur-md rounded-full text-white border border-red-500/20">
                    <LogOut size={22} />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Profile Info Card */}
        <div className="px-4 -mt-16 pb-8 space-y-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-900 rounded-3xl p-6 shadow-xl shadow-gray-200/50 dark:shadow-black/50 space-y-6 relative overflow-hidden border border-white/10 dark:border-gray-800"
          >
            <div className="flex items-start justify-between">
              <div className="relative">
                <img 
                  src={profile.photoURL} 
                  alt={profile.displayName}
                  className="w-24 h-24 rounded-3xl object-cover border-4 border-white dark:border-gray-900 shadow-lg"
                  referrerPolicy="no-referrer"
                />
                {isMe && (
                  <button className="absolute -bottom-2 -right-2 p-2 bg-blue-600 text-white rounded-xl shadow-lg border-2 border-white dark:border-gray-900">
                    <Edit2 size={14} />
                  </button>
                )}
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className={cn(
                  "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                  profile.role === 'merchant' ? "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400" : "bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400"
                )}>
                  {profile.role === 'merchant' ? 'تاجر معتمد' : 'مشتري'}
                </span>
                <div className="flex items-center gap-1 text-amber-500 font-bold">
                  <Star size={16} fill="currentColor" />
                  <span>{profile.rating}</span>
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <h1 className="text-2xl font-black text-gray-900 dark:text-white">{profile.storeName || profile.displayName}</h1>
              <p className="text-gray-500 dark:text-gray-400 text-sm flex items-center gap-1">
                <MapPin size={14} /> بغداد، الكرادة
              </p>
            </div>

            <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
              {profile.bio}
            </p>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-gray-50 dark:border-gray-800">
              <div className="text-center space-y-1">
                <p className="text-xl font-black text-gray-900 dark:text-white">1.2k</p>
                <p className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase">متابع</p>
              </div>
              <div className="text-center space-y-1 border-x border-gray-50 dark:border-gray-800">
                <p className="text-xl font-black text-gray-900 dark:text-white">85</p>
                <p className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase">بث مباشر</p>
              </div>
              <div className="text-center space-y-1">
                <p className="text-xl font-black text-gray-900 dark:text-white">450</p>
                <p className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase">تقييم</p>
              </div>
            </div>

            {!isMe && (
              <div className="flex gap-3 pt-2">
                <button className="flex-1 py-3 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-100 dark:shadow-blue-900/20 hover:bg-blue-700 transition-all">
                  متابعة
                </button>
                <button 
                  onClick={() => navigate(`/chat/${profile.uid}`)}
                  className="p-3 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-2xl border border-gray-100 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all"
                >
                  <MessageSquare size={24} />
                </button>
              </div>
            )}
          </motion.div>

          {/* Stats / Sections */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white px-2">آخر المنتجات</h2>
            <div className="grid grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-white dark:bg-gray-900 rounded-3xl p-3 shadow-sm border border-gray-100 dark:border-gray-800 space-y-3">
                  <img src={`https://picsum.photos/seed/item${i}/300`} alt="Product" className="w-full aspect-square object-cover rounded-2xl" />
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200 line-clamp-1">منتج بالة أمازون مميز</h4>
                    <p className="text-blue-600 dark:text-blue-400 font-black text-sm">25,000 د.ع</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
