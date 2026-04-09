import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Camera, X, RefreshCw, AlertCircle, Settings, Sparkles, Mic, Volume2 } from 'lucide-react';

export default function CreateStream() {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function startCamera() {
      try {
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
        }

        const constraints = {
          video: {
            facingMode: facingMode,
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: true
        };

        const newStream = await navigator.mediaDevices.getUserMedia(constraints);
        setStream(newStream);
        if (videoRef.current) {
          videoRef.current.srcObject = newStream;
        }
        setError(null);
      } catch (err) {
        console.error("Error accessing camera:", err);
        setError("تعذر الوصول إلى الكاميرا. يرجى التأكد من منح الأذونات.");
      }
    }

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [facingMode]);

  const toggleCamera = () => {
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  };

  const handleStartStream = () => {
    const streamId = Math.random().toString(36).substring(7);
    navigate(`/live/${streamId}`);
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-gray-50 dark:bg-gray-950 flex flex-col p-4 space-y-6 z-50">
      {/* Header */}
      <header className="flex items-center justify-between shrink-0">
          <button 
            onClick={() => navigate(-1)}
            className="p-2 bg-white dark:bg-gray-900 rounded-full shadow-sm text-gray-500 dark:text-gray-400"
          >
            <X size={20} />
          </button>
          <h1 className="text-lg font-bold text-gray-900 dark:text-white">إعداد البث المباشر</h1>
          <div className="w-10"></div> {/* Spacer */}
        </header>

        {/* Preview Area Container */}
        <div className="relative w-[260px] mx-auto">
          {/* Preview Area */}
          <div className="relative aspect-[9/16] bg-gray-200 dark:bg-gray-800 shadow-2xl border-4 border-white dark:border-gray-900 overflow-hidden">
            {error ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-red-500 bg-red-50 dark:bg-red-900/10">
                <AlertCircle size={32} className="mb-2" />
                <p className="text-[10px] font-bold leading-tight">{error}</p>
                <button 
                  onClick={() => setFacingMode(facingMode)} // Retry
                  className="mt-3 px-3 py-1.5 bg-red-600 text-white rounded-lg text-[10px] font-bold"
                >
                  إعادة المحاولة
                </button>
              </div>
            ) : (
              <video 
                ref={videoRef}
                autoPlay 
                playsInline 
                muted 
                className="w-full h-full object-cover"
              />
            )}
            
            <div className="absolute top-4 left-4">
              <div className="bg-red-600 text-white text-[8px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-lg">
                <div className="w-1 h-1 bg-white rounded-full animate-pulse" />
                معاينة
              </div>
            </div>
          </div>

          {/* Right Side Buttons */}
          {!error && (
            <div className="absolute -right-2 bottom-10 flex flex-col gap-2 translate-x-full z-10">
              <button 
                onClick={toggleCamera}
                className="p-2.5 bg-white dark:bg-gray-900 shadow-lg border border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:text-blue-600 transition-all active:scale-95"
              >
                <RefreshCw size={18} />
              </button>
              <button 
                className="p-2.5 bg-white dark:bg-gray-900 shadow-lg border border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:text-blue-600 transition-all active:scale-95"
              >
                <Settings size={18} />
              </button>
            </div>
          )}

          {/* Left Side Buttons */}
          {!error && (
            <div className="absolute -left-2 bottom-10 flex flex-col gap-2 -translate-x-full z-10">
              <button 
                className="p-2.5 bg-white dark:bg-gray-900 shadow-lg border border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:text-blue-600 transition-all active:scale-95"
              >
                <Sparkles size={18} />
              </button>
              <button 
                className="p-2.5 bg-white dark:bg-gray-900 shadow-lg border border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:text-blue-600 transition-all active:scale-95"
              >
                <Mic size={18} />
              </button>
            </div>
          )}
        </div>

        {/* Start Button */}
        <div className="fixed bottom-10 left-4 right-4 max-w-md mx-auto">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleStartStream}
            className="w-full py-4 bg-gradient-to-r from-blue-600 to-blue-800 text-white font-bold rounded-2xl shadow-xl shadow-blue-600/30 flex items-center justify-center gap-3"
          >
            <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
            ابدأ البث المباشر الآن
          </motion.button>
        </div>
    </div>
  );
}
