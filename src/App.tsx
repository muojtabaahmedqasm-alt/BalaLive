/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, getDocFromServer } from 'firebase/firestore';
import { UserProfile } from './types';
import { ThemeProvider } from './context/ThemeContext';

// Pages
import Home from './pages/Home';
import Auth from './pages/Auth';
import LiveStream from './pages/LiveStream';
import CreateStream from './pages/CreateStream';
import Auction from './pages/Auction';
import Profile from './pages/Profile';
import ChatList from './pages/ChatList';
import ChatRoom from './pages/ChatRoom';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if(error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration. ");
        }
      }
    }
    testConnection();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        const path = `users/${user.uid}`;
        try {
          const docRef = doc(db, 'users', user.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setProfile(docSnap.data() as UserProfile);
          }
        } catch (e) {
          handleFirestoreError(e, OperationType.GET, path);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-200 dark:bg-gray-900">
        <div className="w-full sm:max-w-[400px] h-[100dvh] sm:h-[850px] sm:max-h-[95dvh] sm:rounded-[2.5rem] sm:border-[8px] border-gray-800 dark:border-gray-950 overflow-hidden relative bg-gray-50 dark:bg-gray-950 shadow-2xl flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <ThemeProvider>
      <div className="min-h-screen bg-gray-200 dark:bg-gray-900 flex justify-center items-center">
        <div className="w-full sm:max-w-[400px] h-[100dvh] sm:h-[850px] sm:max-h-[95dvh] sm:rounded-[2.5rem] sm:border-[8px] border-gray-800 dark:border-gray-950 overflow-hidden relative bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-sans sm:shadow-2xl flex flex-col transform translate-x-0 translate-y-0" dir="rtl">
          <Router>
            <div className="flex-1 overflow-y-auto overflow-x-hidden relative h-full no-scrollbar">
              <Routes>
                <Route path="/" element={user ? <Home /> : <Navigate to="/auth" />} />
                <Route path="/auth" element={!user ? <Auth /> : <Navigate to="/" />} />
                <Route path="/live/setup" element={user ? <CreateStream /> : <Navigate to="/auth" />} />
                <Route path="/live/:id" element={user ? <LiveStream /> : <Navigate to="/auth" />} />
                <Route path="/auction" element={user ? <Auction /> : <Navigate to="/auth" />} />
                <Route path="/profile/:id" element={user ? <Profile /> : <Navigate to="/auth" />} />
                <Route path="/chats" element={user ? <ChatList /> : <Navigate to="/auth" />} />
                <Route path="/chat/:id" element={user ? <ChatRoom /> : <Navigate to="/auth" />} />
              </Routes>
            </div>
          </Router>
        </div>
      </div>
    </ThemeProvider>
  );
}



