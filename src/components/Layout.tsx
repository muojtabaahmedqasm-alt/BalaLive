import { Link, useLocation } from 'react-router-dom';
import { Radio, Gavel, MessageCircle, User, Camera } from 'lucide-react';
import { cn } from '../lib/utils';
import { useState } from 'react';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { icon: Radio, label: 'بث', path: '/' },
    { icon: Gavel, label: 'المزادات', path: '/auction' },
    { icon: MessageCircle, label: 'الدردشة', path: '/chats' },
    { icon: User, label: 'حسابي', path: '/profile/me' },
  ];

  return (
    <div className="flex flex-col min-h-full pb-16">
      <main className="flex-1">{children}</main>
      
      <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 px-4 py-2 flex justify-around items-center z-50">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center gap-1 transition-colors duration-200",
                isActive ? "text-blue-600 dark:text-blue-400" : "text-gray-500 dark:text-gray-400 hover:text-blue-400 dark:hover:text-blue-300"
              )}
            >
              <item.icon size={22} strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
