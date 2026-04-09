import { useState, useEffect, useMemo, useRef } from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { Stream } from '../types';
import Layout from '../components/Layout';
import { motion } from 'motion/react';
import { Play, Users, Star, Search, Bell, Moon, Sun, Package, X, Filter, User, Camera, Maximize, Minimize } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import { useTheme } from '../context/ThemeContext';
import Fuse from 'fuse.js';

export default function Home() {
  const [streams, setStreams] = useState<Stream[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('مقترح لك');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [myNote, setMyNote] = useState<{ text: string, createdAt: number, duration: number } | null>(() => {
    const saved = localStorage.getItem('user_note');
    if (saved) {
      const parsed = JSON.parse(saved);
      const durationMs = (parsed.duration || 24) * 60 * 60 * 1000;
      if (Date.now() - parsed.createdAt < durationMs) {
        return parsed;
      }
    }
    return null;
  });
  const [notesHistory, setNotesHistory] = useState<number[]>(() => {
    const saved = localStorage.getItem('notes_history');
    return saved ? JSON.parse(saved) : [];
  });
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [selectedNote, setSelectedNote] = useState<{ text: string, name: string, photo?: string } | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [noteDuration, setNoteDuration] = useState(24);
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  // Drag to scroll state
  const storiesRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [dragDistance, setDragDistance] = useState(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!storiesRef.current) return;
    setIsDragging(true);
    setDragDistance(0);
    setStartX(e.pageX - storiesRef.current.offsetLeft);
    setScrollLeft(storiesRef.current.scrollLeft);
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !storiesRef.current) return;
    e.preventDefault();
    const x = e.pageX - storiesRef.current.offsetLeft;
    const walk = (x - startX) * 1; // Scroll speed multiplier reduced to 1 for a smoother, 1:1 natural drag
    setDragDistance(prev => prev + Math.abs(walk));
    storiesRef.current.scrollLeft = scrollLeft - walk;
  };

  const followedMerchants = useMemo(() => {
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;
    
    return [
      { 
        id: 'm1', 
        streamId: '1', 
        name: 'أحمد علي', 
        photo: 'https://picsum.photos/seed/ahmed/200', 
        isLive: true,
        note: { text: 'بضاعة جديدة وصلت اليوم! 🔥', createdAt: now - 2 * 60 * 60 * 1000 }
      },
      { 
        id: 'm3', 
        name: 'علي جاسم', 
        photo: 'https://picsum.photos/seed/ali/200', 
        isLive: false,
        note: { text: 'Working on something new 🚀', createdAt: now - 20 * 60 * 60 * 1000 }
      },
      { 
        id: 'm5', 
        streamId: '5', 
        name: 'ياسر عمار', 
        photo: 'https://picsum.photos/seed/yasser/200', 
        isLive: true 
      },
      { 
        id: 'm7', 
        name: 'عمر فاروق', 
        photo: 'https://picsum.photos/seed/omar/200', 
        isLive: false,
        note: { text: 'صباح الخير للجميع ☀️', createdAt: now - 25 * 60 * 60 * 1000 } // Should be hidden (expired)
      },
      { 
        id: 'm2', 
        streamId: '2', 
        name: 'سيف محمد', 
        photo: 'https://picsum.photos/seed/rafidain/200', 
        isLive: true,
        note: { text: 'تخفيضات كبرى تبدأ غداً 🛍️', createdAt: now - 5 * 60 * 60 * 1000 }
      },
      { id: 'm4', name: 'مصطفى كامل', photo: 'https://picsum.photos/seed/mustafa/200', isLive: false },
      { id: 'm6', name: 'حسين لؤي', photo: 'https://picsum.photos/seed/hussain/200', isLive: false },
    ].sort((a, b) => (b.isLive === a.isLive ? 0 : b.isLive ? 1 : -1));
  }, []);

  const isNoteValid = (note?: { text: string, createdAt: number, duration?: number }) => {
    if (!note) return false;
    const now = Date.now();
    const durationMs = (note.duration || 24) * 60 * 60 * 1000;
    return now - note.createdAt < durationMs;
  };

  const getBaghdadResetTime = () => {
    const now = new Date();
    // 06:00 AM Baghdad is 03:00 AM UTC
    const resetToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 3, 0, 0, 0));
    if (now.getTime() < resetToday.getTime()) {
      return resetToday.getTime() - 24 * 60 * 60 * 1000;
    }
    return resetToday.getTime();
  };

  const handleSaveNote = () => {
    if (noteInput.trim().length > 60) return;
    
    const resetTime = getBaghdadResetTime();
    const notesSinceReset = notesHistory.filter(time => time > resetTime);
    
    if (notesSinceReset.length >= 3) {
      return; // Button is disabled in UI but extra check here
    }

    const newTimestamp = Date.now();
    const newNote = { text: noteInput.trim(), createdAt: newTimestamp, duration: noteDuration };
    
    setMyNote(newNote);
    localStorage.setItem('user_note', JSON.stringify(newNote));
    
    const newHistory = [...notesHistory, newTimestamp];
    setNotesHistory(newHistory);
    localStorage.setItem('notes_history', JSON.stringify(newHistory));
    
    setIsNoteModalOpen(false);
    setNoteInput('');
    setNoteDuration(24);
  };

  const handleStoryClick = (merchant: any) => {
    if (dragDistance > 5) return; // Prevent click if it was a drag
    if (merchant.isLive && merchant.streamId) {
      navigate(`/live/${merchant.streamId}`);
    } else {
      navigate(`/profile/${merchant.id}`);
    }
  };

  const fuse = useMemo(() => {
    return new Fuse(streams, {
      keys: ['merchantName', 'storeName'],
      threshold: 0.4, // 0.0 is perfect match, 1.0 is match anything. 0.4 allows for some typos
      distance: 100,
      ignoreLocation: true,
    });
  }, [streams]);

  const filteredStreams = useMemo(() => {
    let result = streams;
    
    if (searchQuery) {
      const searchResults = fuse.search(searchQuery);
      result = searchResults.map(res => res.item);
    }

    return [...result].sort((a, b) => {
      // "الاقل تقييم دائماً شمرة جوة اخر شي بكل الحالات"
      // We consider rating < 4.0 as "low rating" to throw to the bottom
      const isALow = (a.rating || 0) < 4.0;
      const isBLow = (b.rating || 0) < 4.0;
      
      if (isALow && !isBLow) return 1; // a goes to bottom
      if (!isALow && isBLow) return -1; // b goes to bottom

      if (activeCategory === 'الأعلى مشاهدة') {
        return b.viewersCount - a.viewersCount;
      }
      if (activeCategory === 'الأعلى تقييماً') {
        return (b.rating || 0) - (a.rating || 0);
      }
      
      // Default ('مقترح لك')
      // "يختار الاقل عدد مشاهدات والاقل عدد متابعين يظهر ليفوك"
      // Sort by viewers ascending, then followers ascending
      if (a.viewersCount !== b.viewersCount) {
        return a.viewersCount - b.viewersCount;
      }
      return (a.followersCount || 0) - (b.followersCount || 0);
    });
  }, [streams, searchQuery, activeCategory, fuse]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const doc = window.document as any;
      setIsFullscreen(!!(doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
    
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      const doc = window.document as any;
      const docEl = doc.documentElement;

      const requestFullScreen = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.mozRequestFullScreen || docEl.msRequestFullscreen;
      const cancelFullScreen = doc.exitFullscreen || doc.webkitExitFullscreen || doc.mozCancelFullScreen || doc.msExitFullscreen;

      if (!doc.fullscreenElement && !doc.webkitFullscreenElement && !doc.mozFullScreenElement && !doc.msFullscreenElement) {
        if (requestFullScreen) {
          await requestFullScreen.call(docEl);
        } else {
          alert("متصفح الآيفون (Safari) يمنع إخفاء شريط المتصفح برمجياً لأسباب أمنية.\n\nللحصول على شاشة كاملة حقيقية:\nاضغط على زر المشاركة (Share) في المتصفح، ثم اختر 'إضافة إلى الشاشة الرئيسية' (Add to Home Screen).");
        }
      } else {
        if (cancelFullScreen) {
          await cancelFullScreen.call(doc);
        }
      }
    } catch (err) {
      console.error("Error attempting to enable fullscreen:", err);
      alert("متصفح الآيفون (Safari) يمنع إخفاء شريط المتصفح برمجياً لأسباب أمنية.\n\nللحصول على شاشة كاملة حقيقية:\nاضغط على زر المشاركة (Share) في المتصفح، ثم اختر 'إضافة إلى الشاشة الرئيسية' (Add to Home Screen).");
    }
  };

  useEffect(() => {
    const path = 'streams';
    const q = query(collection(db, path), where('status', '==', 'live'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const streamData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Stream));
      if (streamData.length > 0) {
        setStreams(streamData);
      } else {
        // Mock data for initial view if Firebase is empty
        const mockStreams: Stream[] = [
          {
            id: '1',
            merchantId: 'm1',
            merchantName: 'أحمد علي',
            storeName: 'أحمد للمنتجات المنزلية',
            merchantPhoto: 'https://picsum.photos/seed/ahmed/200',
            title: 'بث مباشر لبالات أمازون - أدوات مطبخ وأجهزة منزلية',
            status: 'live',
            viewersCount: 125,
            followersCount: 1200,
            rating: 4.9,
            startedAt: new Date().toISOString(),
          },
          {
            id: '2',
            merchantId: 'm2',
            merchantName: 'سيف محمد',
            storeName: 'متجر الرافدين للإلكترونيات',
            merchantPhoto: 'https://picsum.photos/seed/rafidain/200',
            title: 'فتح صناديق عشوائية - لابتوبات وسماعات أصلية',
            status: 'live',
            viewersCount: 89,
            followersCount: 850,
            rating: 4.7,
            startedAt: new Date().toISOString(),
          },
          {
            id: '3',
            merchantId: 'm3',
            merchantName: 'علي جاسم',
            storeName: 'علي بالة بغداد',
            merchantPhoto: 'https://picsum.photos/seed/ali/200',
            title: 'ملابس وأحذية ماركات عالمية - أسعار تنافسية',
            status: 'live',
            viewersCount: 210,
            followersCount: 3400,
            rating: 4.8,
            startedAt: new Date().toISOString(),
          },
          {
            id: '4',
            merchantId: 'm4',
            merchantName: 'مصطفى كامل',
            storeName: 'سوق العراق المفتوح',
            merchantPhoto: 'https://picsum.photos/seed/mustafa/200',
            title: 'أجهزة كهربائية مستعملة ونظيفة جداً',
            status: 'live',
            viewersCount: 156,
            followersCount: 2100,
            rating: 4.5,
            startedAt: new Date().toISOString(),
          },
          {
            id: '5',
            merchantId: 'm5',
            merchantName: 'ياسر عمار',
            storeName: 'بالات كربلاء المقدسة',
            merchantPhoto: 'https://picsum.photos/seed/yasser/200',
            title: 'عروض خاصة على ملابس الأطفال الشتوية',
            status: 'live',
            viewersCount: 342,
            followersCount: 5600,
            rating: 5.0,
            startedAt: new Date().toISOString(),
          },
          {
            id: '6',
            merchantId: 'm6',
            merchantName: 'حسين لؤي',
            storeName: 'متجر بابل للأدوات',
            merchantPhoto: 'https://picsum.photos/seed/hussain/200',
            title: 'أدوات نجارة وحدادة أصلية ماركة ماكيتا',
            status: 'live',
            viewersCount: 78,
            followersCount: 420,
            rating: 4.2,
            startedAt: new Date().toISOString(),
          },
          {
            id: '7',
            merchantId: 'm7',
            merchantName: 'عمر فاروق',
            storeName: 'أمازون البصرة',
            merchantPhoto: 'https://picsum.photos/seed/omar/200',
            title: 'بضاعة جديدة واصلة من الميناء - لا تفوتكم',
            status: 'live',
            viewersCount: 520,
            followersCount: 8900,
            rating: 4.9,
            startedAt: new Date().toISOString(),
          },
          {
            id: '8',
            merchantId: 'm8',
            merchantName: 'زيد خالد',
            storeName: 'بالات النجف الأشرف',
            merchantPhoto: 'https://picsum.photos/seed/zaid/200',
            title: 'ساعات وعطور أصلية بأسعار خيالية',
            status: 'live',
            viewersCount: 112,
            followersCount: 1500,
            rating: 4.4,
            startedAt: new Date().toISOString(),
          },
          {
            id: '9',
            merchantId: 'm9',
            merchantName: 'سعد كريم',
            storeName: 'سعد للبالات',
            merchantPhoto: 'https://picsum.photos/seed/saad/200',
            title: 'أحذية رياضية ماركات أصلية',
            status: 'live',
            viewersCount: 45,
            followersCount: 120,
            rating: 3.8,
            startedAt: new Date().toISOString(),
          },
          {
            id: '10',
            merchantId: 'm10',
            merchantName: 'حسن محمود',
            storeName: 'حسن للمفروشات',
            merchantPhoto: 'https://picsum.photos/seed/hassan/200',
            title: 'مفروشات وسجاد تركي بأسعار الجملة',
            status: 'live',
            viewersCount: 30,
            followersCount: 85,
            rating: 3.5,
            startedAt: new Date().toISOString(),
          },
          {
            id: '11',
            merchantId: 'm11',
            merchantName: 'طارق زياد',
            storeName: 'طارق للإكسسوارات',
            merchantPhoto: 'https://picsum.photos/seed/tariq/200',
            title: 'إكسسوارات هواتف وساعات ذكية',
            status: 'live',
            viewersCount: 15,
            followersCount: 40,
            rating: 2.9,
            startedAt: new Date().toISOString(),
          }
        ];
        setStreams(mockStreams);
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, []);

  return (
    <Layout>
      <div className="p-4 space-y-6 bg-gray-50 dark:bg-gray-950 min-h-full">
        {/* Header */}
        <header className="flex items-center justify-between relative h-14">
          {!isSearchOpen ? (
            <>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setIsSearchOpen(true)}
                  className="p-2 bg-white dark:bg-gray-900 rounded-full shadow-sm text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  <Search size={20} />
                </button>
              </div>
              
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-2">
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">BalaLive</h1>
                <div className="w-10 h-10 bg-gradient-to-br from-blue-400 via-blue-600 to-blue-800 rounded-full flex items-center justify-center text-white shadow-lg shadow-blue-500/20 border border-white/20 relative overflow-hidden">
                  <div className="absolute inset-0 bg-white/10 opacity-0 hover:opacity-100 transition-opacity" />
                  <Package size={20} strokeWidth={2.5} className="drop-shadow-md" />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 w-20">
                <button className="p-2 bg-white dark:bg-gray-900 rounded-full shadow-sm text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors relative">
                  <Bell size={20} />
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-gray-900"></span>
                </button>
              </div>
            </>
          ) : (
            <motion.div 
              initial={{ opacity: 0, width: '0%' }}
              animate={{ opacity: 1, width: '100%' }}
              className="flex items-center w-full gap-2"
            >
              <div className="relative flex-1">
                <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  autoFocus
                  placeholder="ابحث عن اسم المتجر أو التاجر..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-full py-2 pr-10 pl-4 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                />
              </div>
              <button 
                onClick={() => {
                  setIsSearchOpen(false);
                  setSearchQuery('');
                }}
                className="p-2 bg-white dark:bg-gray-900 rounded-full shadow-sm text-gray-500 dark:text-gray-400 hover:text-red-500 transition-colors shrink-0"
              >
                <X size={20} />
              </button>
            </motion.div>
          )}
        </header>

        {/* Note Modal */}
        {isNoteModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white dark:bg-gray-900 rounded-3xl p-6 w-full max-w-sm shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">مشاركة ملاحظة</h3>
                <button onClick={() => setIsNoteModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={20} />
                </button>
              </div>
              
              <div className="relative">
                <textarea
                  autoFocus
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="ما الذي يدور في ذهنك؟"
                  maxLength={60}
                  className="w-full h-24 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl p-4 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 resize-none"
                />
                <div className="absolute bottom-2 right-3 text-[10px] text-gray-400">
                  {noteInput.length}/60
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-2">
                  <div className="flex justify-center text-[10px] text-gray-500 dark:text-gray-400 font-medium">
                    <span>مدة الظهور: {noteDuration} ساعة</span>
                  </div>
                  <input 
                    type="range" 
                    min="1" 
                    max="24" 
                    value={noteDuration} 
                    onChange={(e) => setNoteDuration(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-gray-200 dark:bg-gray-800 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                </div>

                <div className="flex flex-col items-center gap-1">
                  <p className="text-[10px] text-gray-500 dark:text-gray-400 text-center">
                    ستظهر ملاحظتك للأشخاص الذين يتابعونك.
                  </p>
                  {(() => {
                    const resetTime = getBaghdadResetTime();
                    const notesSinceReset = notesHistory.filter(time => time > resetTime);
                    const remaining = 3 - notesSinceReset.length;
                    return (
                      <span className={cn(
                        "text-[10px] font-bold",
                        remaining === 0 ? "text-red-500" : "text-blue-500"
                      )}>
                        المتبقي لك اليوم: {remaining} من 3
                      </span>
                    );
                  })()}
                </div>
              </div>

              <button
                disabled={!noteInput.trim() || notesHistory.filter(t => t > getBaghdadResetTime()).length >= 3}
                onClick={handleSaveNote}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-colors"
              >
                {notesHistory.filter(t => t > getBaghdadResetTime()).length >= 3 ? 'وصلت للحد اليومي' : 'مشاركة'}
              </button>
            </motion.div>
          </div>
        )}

        {/* Expanded Note View */}
        {selectedNote && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md" onClick={() => setSelectedNote(null)}>
            <motion.div 
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.9 }}
              className="bg-white dark:bg-gray-900 rounded-[32px] p-8 w-full max-w-[320px] shadow-2xl text-center space-y-6 relative"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  {selectedNote.photo ? (
                    <img src={selectedNote.photo} alt={selectedNote.name} className="w-20 h-20 rounded-full object-cover border-4 border-blue-500/20" />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-400 border-4 border-blue-500/20">
                      <User size={40} />
                    </div>
                  )}
                </div>
                <h4 className="font-bold text-gray-900 dark:text-white">{selectedNote.name}</h4>
              </div>
              
              <div className="bg-gray-50 dark:bg-gray-800/50 p-6 rounded-2xl border border-gray-100 dark:border-gray-700/50 relative">
                <p className="text-lg font-medium text-gray-800 dark:text-gray-100 leading-relaxed break-words">
                  {selectedNote.text}
                </p>
                {/* Decorative bubble tail */}
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-gray-50 dark:bg-gray-800/50 border-l border-t border-gray-100 dark:border-gray-700/50 rotate-45" />
              </div>

              <button 
                onClick={() => setSelectedNote(null)}
                className="text-sm font-bold text-blue-600 dark:text-blue-400 hover:opacity-80 transition-opacity"
              >
                إغلاق
              </button>
            </motion.div>
          </div>
        )}

        {/* Followed Merchants Stories */}
        <div 
          ref={storiesRef}
          onMouseDown={handleMouseDown}
          onMouseLeave={handleMouseLeave}
          onMouseUp={handleMouseUp}
          onMouseMove={handleMouseMove}
          className={cn(
            "flex gap-4 overflow-x-auto pb-2 pt-1 no-scrollbar",
            isDragging ? "cursor-grabbing select-none" : "cursor-grab"
          )}
        >
          {/* My Note */}
          <div className="flex flex-col items-center gap-1 shrink-0 group cursor-pointer pt-8">
            <div className="relative">
              {myNote && isNoteValid(myNote) ? (
                <motion.div 
                  initial={{ opacity: 0, y: 5, scale: 0.8 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className="absolute -top-9 left-1/2 -translate-x-1/2 z-20"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedNote({ text: myNote.text, name: 'ملاحظتك' });
                  }}
                >
                  <div className="bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 px-2.5 py-1 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700 text-[9.5px] font-bold max-w-[90px] text-center line-clamp-2 relative whitespace-normal">
                    {myNote.text}
                    <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-white dark:bg-gray-800 border-r border-b border-gray-100 dark:border-gray-700 rotate-45" />
                  </div>
                </motion.div>
              ) : (
                <div className="absolute -top-2 -right-1 z-20 bg-blue-500 text-white rounded-full p-0.5 border-2 border-white dark:border-gray-950" onClick={() => setIsNoteModalOpen(true)}>
                  <Package size={10} strokeWidth={3} />
                </div>
              )}
              <div className="p-[2px] rounded-full bg-gray-200 dark:bg-gray-800" onClick={() => setIsNoteModalOpen(true)}>
                <div className="bg-white dark:bg-gray-950 p-[2px] rounded-full">
                  <div className="w-14 h-14 rounded-full bg-gray-100 dark:bg-gray-900 flex items-center justify-center text-gray-400">
                    <User size={24} />
                  </div>
                </div>
              </div>
            </div>
            <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400 w-16 text-center truncate" onClick={() => setIsNoteModalOpen(true)}>
              ملاحظتك
            </span>
          </div>

          {followedMerchants.map((merchant) => (
            <div 
              key={merchant.id} 
              onClick={() => handleStoryClick(merchant)}
              className="flex flex-col items-center gap-1 shrink-0 group cursor-pointer pt-8" 
            >
              <div className="relative">
                {/* Note Bubble */}
                {isNoteValid(merchant.note) && (
                  <motion.div 
                    initial={{ opacity: 0, y: 5, scale: 0.8 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="absolute -top-9 left-1/2 -translate-x-1/2 z-20"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedNote({ text: merchant.note!.text, name: merchant.name, photo: merchant.photo });
                    }}
                  >
                    <div className="bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 px-2.5 py-1 rounded-xl shadow-lg border border-gray-100 dark:border-gray-700 text-[9.5px] font-bold max-w-[90px] text-center line-clamp-2 relative whitespace-normal">
                      {merchant.note?.text}
                      {/* Bubble Tail */}
                      <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-white dark:bg-gray-800 border-r border-b border-gray-100 dark:border-gray-700 rotate-45" />
                    </div>
                  </motion.div>
                )}

                <div className={cn(
                  "p-[2px] rounded-full transition-transform group-hover:scale-105",
                  merchant.isLive ? "bg-gradient-to-tr from-red-500 to-pink-500" : "bg-gray-200 dark:bg-gray-800"
                )}>
                  <div className="bg-white dark:bg-gray-950 p-[2px] rounded-full">
                    <img 
                      src={merchant.photo} 
                      alt={merchant.name} 
                      className="w-14 h-14 rounded-full object-cover pointer-events-none"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
                {merchant.isLive && (
                  <div className="absolute bottom-0 right-1 w-3.5 h-3.5 bg-red-500 border-2 border-white dark:border-gray-950 rounded-full z-10" />
                )}
              </div>
              <span className="text-[10px] font-medium text-gray-700 dark:text-gray-300 w-16 text-center truncate pointer-events-none">
                {merchant.name}
              </span>
            </div>
          ))}
        </div>

        {/* Live Streams Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
              بث مباشر الآن
            </h2>
            <div className="flex items-center gap-2">
              <button 
                onClick={toggleFullscreen}
                className="p-2 bg-white dark:bg-gray-900 rounded-full shadow-sm text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                title="ملء الشاشة"
              >
                {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
              </button>
              <button 
                onClick={toggleTheme}
                className="p-2 bg-white dark:bg-gray-900 rounded-full shadow-sm text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
              </button>
              <div className="relative">
                <button 
                  onClick={() => setIsFilterOpen(!isFilterOpen)}
                  className={cn(
                    "p-2 rounded-full shadow-sm transition-colors",
                    isFilterOpen || activeCategory !== 'مقترح لك'
                      ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"
                      : "bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
                  )}
                >
                  <Filter size={18} />
                </button>
                
                {isFilterOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-40"
                      onClick={() => setIsFilterOpen(false)}
                    />
                    <motion.div 
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      className="absolute left-0 top-full mt-2 w-48 bg-white dark:bg-gray-900 rounded-xl shadow-xl border border-gray-100 dark:border-gray-800 py-2 z-50 overflow-hidden"
                    >
                      {['مقترح لك', 'الأعلى مشاهدة', 'الأعلى تقييماً'].map((cat) => (
                        <button
                          key={cat}
                          onClick={() => {
                            setActiveCategory(cat);
                            setIsFilterOpen(false);
                          }}
                          className={cn(
                            "w-full text-right px-4 py-2.5 text-sm transition-colors",
                            activeCategory === cat 
                              ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-bold" 
                              : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                          )}
                        >
                          {cat}
                        </button>
                      ))}
                    </motion.div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {filteredStreams.map((stream) => (
              <motion.div
                key={stream.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ y: -4 }}
                className="bg-white dark:bg-gray-900 rounded-2xl p-3 shadow-sm border border-gray-100 dark:border-gray-800 group relative"
              >
                <Link to={`/live/${stream.id}`} className="flex flex-col items-center text-center space-y-3">
                  <div className="relative">
                    <img 
                      src={stream.merchantPhoto} 
                      alt={stream.merchantName}
                      className="w-20 h-20 rounded-full object-cover border-2 border-blue-500 shadow-sm"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute -bottom-1 -right-1 bg-red-600 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-1 uppercase">
                      <Play size={8} fill="currentColor" /> مباشر
                    </div>
                  </div>
                  
                  <div className="space-y-1 w-full">
                    <h3 className="font-bold text-gray-900 dark:text-white text-xs line-clamp-1 leading-tight">
                      {stream.storeName || stream.title}
                    </h3>
                    <div className="flex flex-col items-center gap-0.5">
                      <span className="text-[10px] font-medium text-gray-600 dark:text-gray-400 truncate w-full">
                        {stream.merchantName}
                      </span>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex items-center gap-0.5 text-amber-500">
                          <Star size={10} fill="currentColor" />
                          <span className="text-[10px] font-bold">{stream.rating?.toFixed(1) || '4.9'}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[10px] text-gray-400">
                          <Users size={10} />
                          <span>{stream.viewersCount}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>
      </div>

      {/* Start Stream Button */}
      <Link to="/live/setup" className="fixed bottom-24 left-4 z-20 flex items-center gap-3 bg-gradient-to-br from-rose-500 to-red-600 text-white font-bold px-6 py-4 rounded-full shadow-2xl shadow-red-500/40 border border-white/20 hover:scale-105 transition-all active:scale-95 animate-pulse">
        <Camera size={24} />
        <span className="text-lg">ابدأ بثاً</span>
      </Link>
    </Layout>
  );
}
