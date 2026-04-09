import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { doc, onSnapshot, collection, addDoc, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { Stream, Message } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { X, Users, Send, ShoppingBag } from 'lucide-react';
import { cn } from '../lib/utils';

export default function LiveStream() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [stream, setStream] = useState<Stream | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;

    const streamPath = `streams/${id}`;
    const unsubscribeStream = onSnapshot(doc(db, 'streams', id), (doc) => {
      if (doc.exists()) {
        setStream({ id: doc.id, ...doc.data() } as Stream);
      } else {
        // Mock stream data
        setStream({
          id: id || '1',
          merchantId: 'm1',
          merchantName: 'أحمد للمنتجات المنزلية',
          merchantPhoto: 'https://picsum.photos/seed/ahmed/200',
          title: 'بث مباشر لبالات أمازون - أدوات مطبخ وأجهزة منزلية',
          status: 'live',
          viewersCount: 125,
          startedAt: new Date().toISOString(),
        });
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, streamPath);
    });

    const messagesPath = `streams/${id}/messages`;
    const q = query(collection(db, messagesPath), orderBy('timestamp', 'asc'));
    const unsubscribeMessages = onSnapshot(q, (snapshot) => {
      const messageData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message));
      if (messageData.length > 0) {
        setMessages(messageData);
      } else {
        // Mock messages
        setMessages([
          { id: '1', chatId: 'c1', senderId: 'u1', text: 'السلام عليكم، متوفر توصيل للبصرة؟', timestamp: new Date().toISOString() },
          { id: '2', chatId: 'c1', senderId: 'u2', text: 'بكم الخلاط؟', timestamp: new Date().toISOString() },
          { id: '3', chatId: id, senderId: 'u3', text: 'المنتجات أصلية؟', timestamp: new Date().toISOString() },
        ]);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, messagesPath);
    });

    return () => {
      unsubscribeStream();
      unsubscribeMessages();
    };
  }, [id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !id) return;
    
    const path = `streams/${id}/messages`;
    try {
      await addDoc(collection(db, path), {
        chatId: id,
        senderId: auth.currentUser?.uid || 'guest',
        text: newMessage,
        timestamp: serverTimestamp(),
      });
      setNewMessage('');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  };

  if (!stream) return null;

  return (
    <div className="fixed inset-0 bg-black flex flex-col z-[100]">
      {/* Video Background (Simulation) */}
      <div className="absolute inset-0 z-0">
        <img 
          src={`https://picsum.photos/seed/${id}/1080/1920`} 
          alt="Live Stream"
          className="w-full h-full object-cover opacity-70"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/20 to-black/90"></div>
      </div>

      {/* Header */}
      <header className="relative z-10 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3 bg-black/40 backdrop-blur-xl p-1.5 pr-5 rounded-full border border-white/20 shadow-lg">
          <Link to={`/profile/${stream.merchantId}`} className="shrink-0">
            <img 
              src={stream.merchantPhoto} 
              alt={stream.merchantName}
              className="w-10 h-10 rounded-full border-2 border-blue-500/50"
              referrerPolicy="no-referrer"
            />
          </Link>
          <div className="flex flex-col">
            <span className="text-white text-sm font-bold leading-tight">{stream.merchantName}</span>
            <div className="flex items-center gap-1">
              <Users size={12} className="text-white/70" />
              <span className="text-white/70 text-[10px]">{stream.viewersCount} مشاهد</span>
            </div>
          </div>
          <button className="bg-blue-600 text-white text-xs font-bold px-5 py-2 rounded-full ml-1 hover:bg-blue-500 transition-all shadow-md shadow-blue-900/50">
            متابعة
          </button>
        </div>

        <button 
          onClick={() => navigate(-1)}
          className="p-2 bg-black/20 backdrop-blur-md rounded-full text-white border border-white/10 hover:bg-white/10 transition-colors"
        >
          <X size={24} />
        </button>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 relative z-10 flex flex-col justify-end p-4 pb-0">
        
        {/* Chat Messages */}
        <div className="max-h-[45vh] overflow-y-auto space-y-2.5 no-scrollbar mb-4 mask-fade-top px-1">
          {messages.map((msg) => (
            <motion.div 
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-start gap-2 max-w-[85%]"
            >
              <div className="bg-black/80 backdrop-blur-2xl p-3.5 px-5 rounded-[24px] rounded-tl-none border border-white/10 shadow-2xl">
                <span className="text-blue-400 text-[11px] font-bold block mb-1">مستخدم {msg.senderId.slice(0, 4)}</span>
                <p className="text-white text-[15px] leading-relaxed font-medium">{msg.text}</p>
              </div>
            </motion.div>
          ))}
          <div ref={chatEndRef} />
        </div>

        {/* Interaction Bar */}
        <div className="bg-black/80 backdrop-blur-3xl p-5 pt-6 rounded-t-[32px] border-t border-white/10 -mx-4 shadow-[0_-10px_40px_rgba(0,0,0,0.8)]">
          <div className="flex items-center gap-3">
            <form onSubmit={handleSendMessage} className="flex-1 flex items-center gap-2 bg-black/40 rounded-full px-6 py-2 border border-white/20 focus-within:border-blue-500/50 transition-all">
              <input 
                type="text" 
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="اكتب تعليقاً..."
                className="flex-1 bg-transparent border-none focus:ring-0 text-white text-[15px] py-2 placeholder:text-white/40"
              />
              <button type="submit" className="text-blue-400 hover:text-blue-300 transition-all active:scale-90">
                <Send size={22} />
              </button>
            </form>
            
            <div className="flex gap-2">
              <button className="p-3.5 bg-blue-600 rounded-full text-white shadow-lg shadow-blue-600/30 hover:bg-blue-500 transition-all active:scale-90">
                <ShoppingBag size={22} />
              </button>
            </div>
          </div>
          <div className="h-8 w-full"></div> {/* Bottom safe area spacer */}
        </div>
      </div>
    </div>
  );
}
