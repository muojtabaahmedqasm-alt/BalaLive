import { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { Auction } from '../types';
import Layout from '../components/Layout';
import { motion } from 'motion/react';
import { Gavel, Clock, TrendingUp, Search, Filter } from 'lucide-react';
import { cn } from '../lib/utils';

export default function AuctionPage() {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const path = 'auctions';
    const q = query(collection(db, path), where('status', '==', 'active'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const auctionList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Auction));
      if (auctionList.length > 0) {
        setAuctions(auctionList);
      } else {
        // Mock data
        const mockAuctions: Auction[] = [
          {
            id: 'a1',
            streamId: '1',
            itemName: 'خلاط نينجا أصلي - بالة أمريكي',
            itemImage: 'https://picsum.photos/seed/ninja/400',
            currentBid: 45000,
            highestBidderName: 'محمد علي',
            endTime: new Date(Date.now() + 1000 * 60 * 5).toISOString(),
            status: 'active',
          },
          {
            id: 'a2',
            streamId: '2',
            itemName: 'سماعات سوني WH-1000XM4',
            itemImage: 'https://picsum.photos/seed/sony/400',
            currentBid: 120000,
            highestBidderName: 'سارة أحمد',
            endTime: new Date(Date.now() + 1000 * 60 * 15).toISOString(),
            status: 'active',
          },
          {
            id: 'a3',
            streamId: '3',
            itemName: 'طقم ملابس أديداس أصلي',
            itemImage: 'https://picsum.photos/seed/adidas/400',
            currentBid: 35000,
            highestBidderName: 'ياسر محمود',
            endTime: new Date(Date.now() + 1000 * 60 * 30).toISOString(),
            status: 'active',
          }
        ];
        setAuctions(mockAuctions);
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
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">المزادات المباشرة</h1>
          <div className="flex gap-2">
            <button className="p-2 bg-white dark:bg-gray-900 rounded-xl shadow-sm text-gray-500 dark:text-gray-400">
              <Search size={20} />
            </button>
            <button className="p-2 bg-white dark:bg-gray-900 rounded-xl shadow-sm text-gray-500 dark:text-gray-400">
              <Filter size={20} />
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-4">
          {auctions.map((auction) => (
            <motion.div
              key={auction.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-900 rounded-3xl p-4 shadow-sm border border-gray-100 dark:border-gray-800 flex gap-4"
            >
              <div className="relative w-28 h-28 shrink-0">
                <img 
                  src={auction.itemImage} 
                  alt={auction.itemName}
                  className="w-full h-full object-cover rounded-2xl"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-1 left-1 bg-amber-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-1 uppercase">
                  <Clock size={8} /> 05:24
                </div>
              </div>

              <div className="flex-1 flex flex-col justify-between py-1">
                <div className="space-y-1">
                  <h3 className="font-bold text-gray-900 dark:text-white text-sm line-clamp-1">{auction.itemName}</h3>
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <TrendingUp size={12} className="text-green-500" />
                    <span>أعلى مزايدة: <span className="font-bold text-blue-600 dark:text-blue-400">{auction.currentBid.toLocaleString()} د.ع</span></span>
                  </div>
                  <p className="text-[10px] text-gray-400 dark:text-gray-500">بواسطة: {auction.highestBidderName}</p>
                </div>

                <button className="w-full py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl font-bold text-xs hover:bg-blue-600 dark:hover:bg-blue-500 hover:text-white transition-all">
                  مزايدة الآن
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </Layout>
  );
}
