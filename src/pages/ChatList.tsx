import { useState, useEffect } from 'react';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { Chat } from '../types';
import Layout from '../components/Layout';
import { motion } from 'motion/react';
import { Search, MessageSquare, MoreVertical, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';

export default function ChatList() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;

    const path = 'chats';
    const q = query(
      collection(db, path),
      where('participants', 'array-contains', auth.currentUser.uid),
      orderBy('lastMessageTime', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Chat));
      if (chatList.length > 0) {
        setChats(chatList);
      } else {
        // Mock data
        const mockChats: Chat[] = [
          {
            id: 'c1',
            participants: ['m1', auth.currentUser?.uid || 'u1'],
            lastMessage: 'تمام، التوصيل باجر يوصلك ان شاء الله',
            lastMessageTime: new Date().toISOString(),
          },
          {
            id: 'c2',
            participants: ['m2', auth.currentUser?.uid || 'u1'],
            lastMessage: 'متوفر اللون الأسود؟',
            lastMessageTime: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
          },
          {
            id: 'c3',
            participants: ['m3', auth.currentUser?.uid || 'u1'],
            lastMessage: 'شكراً جزيلاً، بضاعة ممتازة',
            lastMessageTime: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
          }
        ];
        setChats(mockChats);
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, []);

  return (
    <Layout>
      <div className="bg-white dark:bg-gray-950 min-h-full">
        <header className="p-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between sticky top-0 bg-white dark:bg-gray-950 z-10">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">الدردشات</h1>
          <div className="flex gap-2">
            <button className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900 rounded-full transition-colors">
              <Search size={22} />
            </button>
            <button className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900 rounded-full transition-colors">
              <MoreVertical size={22} />
            </button>
          </div>
        </header>

        <div className="divide-y divide-gray-50 dark:divide-gray-900">
          {chats.map((chat) => (
            <Link 
              key={chat.id} 
              to={`/chat/${chat.id}`}
              className="flex items-center gap-4 p-4 hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors active:bg-gray-100 dark:active:bg-gray-800"
            >
              <div className="relative shrink-0">
                <img 
                  src={`https://picsum.photos/seed/${chat.id}/200`} 
                  alt="Avatar"
                  className="w-14 h-14 rounded-full object-cover border border-gray-100 dark:border-gray-800"
                  referrerPolicy="no-referrer"
                />
                <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white dark:border-gray-950 rounded-full"></span>
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-gray-900 dark:text-white truncate">متجر الرافدين</h3>
                  <span className="text-[10px] text-gray-400 dark:text-gray-500">10:45 ص</span>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{chat.lastMessage}</p>
                  <CheckCheck size={16} className="text-blue-500 dark:text-blue-400 shrink-0" />
                </div>
              </div>
            </Link>
          ))}
        </div>

        {chats.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400 dark:text-gray-600 space-y-4">
            <MessageSquare size={64} strokeWidth={1} />
            <p className="font-medium">لا توجد دردشات حالياً</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
