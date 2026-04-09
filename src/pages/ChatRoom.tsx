import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db, auth, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, setDoc, doc, deleteDoc } from 'firebase/firestore';
import { Message } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, MoreVertical, Phone, Video, Send, CheckCheck, Smile, Paperclip, Camera, Mic, Image, MapPin, FileText, Headphones, X, User as UserIcon, Trash2, Pause, Play, ChevronLeft, ZapOff, Zap, RefreshCcw, Pen, Type, Crop, Download, ChevronUp, ImagePlus, Undo2, Check } from 'lucide-react';
import { cn } from '../lib/utils';
import EmojiPicker, { Theme } from 'emoji-picker-react';

export default function ChatRoom() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageDuration, setMessageDuration] = useState(24);
  const [messagesSentToday, setMessagesSentToday] = useState<number[]>(() => {
    const saved = localStorage.getItem(`chat_messages_history_${id}`);
    return saved ? JSON.parse(saved) : [];
  });
  const [newMessage, setNewMessage] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showAttachments, setShowAttachments] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [recordingTime, setRecordingTime] = useState(0);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const playbackStartTimeRef = useRef<number | null>(null);
  const startProgressRef = useRef<number>(0);

  const chatName = "متجر الرافدين";

  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      const overlay = e.state?.overlay;
      
      if (overlay === 'camera' || overlay === 'capturedMedia') {
        setShowCamera(true);
        setShowAttachments(false);
        setShowEmojiPicker(false);
      } else if (overlay === 'attachments') {
        setShowAttachments(true);
        setShowCamera(false);
        setShowEmojiPicker(false);
      } else if (overlay === 'emoji') {
        setShowEmojiPicker(true);
        setShowAttachments(false);
        setShowCamera(false);
      } else {
        setShowCamera(false);
        setShowAttachments(false);
        setShowEmojiPicker(false);
      }
    };
    
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRecording && !isPaused) {
      interval = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRecording, isPaused]);

  useEffect(() => {
    let animationFrameId: number;
    
    const updateProgress = () => {
      if (isPlaying && !isDragging && playbackStartTimeRef.current !== null) {
        const now = performance.now();
        const elapsed = (now - playbackStartTimeRef.current) / 1000; // in seconds
        const totalDuration = recordingTime || 1;
        
        const progressDelta = (elapsed / totalDuration) * 100;
        const newProgress = Math.min(100, startProgressRef.current + progressDelta);
        
        setPlaybackProgress(newProgress);
        
        if (newProgress >= 100) {
          setIsPlaying(false);
          setPlaybackProgress(0);
          playbackStartTimeRef.current = null;
        } else {
          animationFrameId = requestAnimationFrame(updateProgress);
        }
      }
    };

    if (isPlaying && !isDragging) {
      if (playbackStartTimeRef.current === null) {
        playbackStartTimeRef.current = performance.now();
        startProgressRef.current = playbackProgress;
      }
      animationFrameId = requestAnimationFrame(updateProgress);
    } else {
      playbackStartTimeRef.current = null;
    }

    return () => cancelAnimationFrame(animationFrameId);
  }, [isPlaying, isDragging, recordingTime]);

  const toArabicNumerals = (str: string) => {
    const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return str.replace(/[0-9]/g, (w) => arabicDigits[+w]);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return toArabicNumerals(`${mins}:${secs.toString().padStart(2, '0')}`);
  };

  useEffect(() => {
    if (!id) return;

    const path = `chats/${id}/messages`;
    const q = query(collection(db, path), orderBy('timestamp', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const messageList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message));
      if (messageList.length > 0) {
        setMessages(messageList);
      } else {
        // Mock messages
        const mockMessages: Message[] = [
          { id: '1', chatId: id || 'c1', senderId: 'm1', text: 'السلام عليكم، تفضل كيف أكدر أساعدك؟', timestamp: new Date(Date.now() - 1000 * 60 * 10).toISOString() },
          { id: '2', chatId: id || 'c1', senderId: auth.currentUser?.uid || 'u1', text: 'وعليكم السلام، بخصوص الخلاط اللي بالمزاد، بي ضمان؟', timestamp: new Date(Date.now() - 1000 * 60 * 8).toISOString() },
          { id: '3', chatId: id || 'c1', senderId: 'm1', text: 'أي نعم، ضمان تشغيل لمدة أسبوع، والمنتج أصلي 100%', timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString() },
          { id: '4', chatId: id || 'c1', senderId: auth.currentUser?.uid || 'u1', text: 'تمام، التوصيل شكد يطول للبصرة؟', timestamp: new Date(Date.now() - 1000 * 60 * 2).toISOString() },
          { id: '5', chatId: id || 'c1', senderId: 'm1', text: 'التوصيل للبصرة ياخذ يومين، والسعر 5000 د.ع', timestamp: new Date().toISOString() },
        ];
        setMessages(mockMessages);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const getBaghdadResetTime = () => {
    const now = new Date();
    // 06:00 AM Baghdad is 03:00 AM UTC
    const resetToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 3, 0, 0, 0));
    if (now.getTime() < resetToday.getTime()) {
      return resetToday.getTime() - 24 * 60 * 60 * 1000;
    }
    return resetToday.getTime();
  };

  const canSendMessage = () => {
    const resetTime = getBaghdadResetTime();
    const notesSinceReset = messagesSentToday.filter(time => time > resetTime);
    return notesSinceReset.length < 3;
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !id) return;

    if (!canSendMessage()) {
      return; // Limit reached
    }

    const path = `chats/${id}/messages`;
    try {
      const now = Date.now();
      const expiresAt = new Date(now + messageDuration * 60 * 60 * 1000).toISOString();

      // Ensure chat document exists
      await setDoc(doc(db, 'chats', id!), {
        id: id,
        participants: ['m1', auth.currentUser?.uid], // Mock participant m1
        lastMessage: newMessage,
        lastMessageTime: serverTimestamp()
      }, { merge: true });

      await addDoc(collection(db, path), {
        chatId: id,
        senderId: auth.currentUser?.uid,
        text: newMessage,
        timestamp: serverTimestamp(),
        expiresAt,
        visibilityDuration: messageDuration,
      });

      const newHistory = [...messagesSentToday, now];
      setMessagesSentToday(newHistory);
      localStorage.setItem(`chat_messages_history_${id}`, JSON.stringify(newHistory));

      setNewMessage('');
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  };

  const handleSeek = (e: React.MouseEvent | React.TouchEvent) => {
    if (!progressRef.current || !isPaused) return;
    const rect = progressRef.current.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    
    const relativeX = clientX - rect.left;
    const newProgress = Math.max(0, Math.min(100, (relativeX / rect.width) * 100));
    setPlaybackProgress(newProgress);
    setIsDragging(true);
  };

  useEffect(() => {
    const handleGlobalMove = (e: MouseEvent | TouchEvent) => {
      if (!isDragging || !progressRef.current) return;
      const rect = progressRef.current.getBoundingClientRect();
      const clientX = 'touches' in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
      const relativeX = clientX - rect.left;
      const newProgress = Math.max(0, Math.min(100, (relativeX / rect.width) * 100));
      setPlaybackProgress(newProgress);
    };

    const handleGlobalUp = () => setIsDragging(false);

    if (isDragging) {
      window.addEventListener('mousemove', handleGlobalMove);
      window.addEventListener('touchmove', handleGlobalMove, { passive: false });
      window.addEventListener('mouseup', handleGlobalUp);
      window.addEventListener('touchend', handleGlobalUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleGlobalMove);
      window.removeEventListener('touchmove', handleGlobalMove);
      window.removeEventListener('mouseup', handleGlobalUp);
      window.removeEventListener('touchend', handleGlobalUp);
    };
  }, [isDragging]);

  const chatFileInputRef = useRef<HTMLInputElement>(null);

  const handleChatGalleryClick = () => {
    chatFileInputRef.current?.click();
  };

  const handleChatFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !auth.currentUser || !id) return;

    if (!canSendMessage()) return;

    const url = URL.createObjectURL(file);
    const type = file.type.startsWith('video/') ? 'video' : 'photo';

    try {
      const now = Date.now();
      const expiresAt = new Date(now + messageDuration * 60 * 60 * 1000).toISOString();

      // Ensure chat document exists
      await setDoc(doc(db, 'chats', id!), {
        id: id,
        participants: ['m1', auth.currentUser.uid],
        lastMessage: type === 'photo' ? '📷 صورة' : '🎥 فيديو',
        lastMessageTime: serverTimestamp()
      }, { merge: true });

      await addDoc(collection(db, 'chats', id!, 'messages'), {
        chatId: id,
        text: type === 'photo' ? '📷 صورة' : '🎥 فيديو',
        mediaUrl: url,
        mediaType: type,
        senderId: auth.currentUser.uid,
        timestamp: serverTimestamp(),
        expiresAt,
        visibilityDuration: messageDuration,
      });

      const newHistory = [...messagesSentToday, now];
      setMessagesSentToday(newHistory);
      localStorage.setItem(`chat_messages_history_${id}`, JSON.stringify(newHistory));

      if (showAttachments) {
        window.history.back();
      } else {
        setShowAttachments(false);
      }
    } catch (error) {
      console.error("Error sending media message:", error);
    }
  };

  const attachmentOptions = [
    { icon: Image, label: 'المعرض', iconColor: 'text-[#24a1de]' },
    { icon: MapPin, label: 'الموقع', iconColor: 'text-[#00d982]' },
    { icon: Camera, label: 'الكاميرا', iconColor: 'text-[#ff2e74]' },
    { icon: FileText, label: 'مستند', iconColor: 'text-[#7f66ff]' },
    { icon: Headphones, label: 'مقطع صوتي', iconColor: 'text-[#ff7e29]' },
  ];

  const CameraView = () => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [cameraMode, setCameraMode] = useState<'video' | 'photo'>('photo');
    const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
    const [flashMode, setFlashMode] = useState(false);
    const [isRecordingVideo, setIsRecordingVideo] = useState(false);
    const [videoTimer, setVideoTimer] = useState(0);
    const [isCapturing, setIsCapturing] = useState(false);
    const [mediaList, setMediaList] = useState<{ type: 'photo' | 'video', url: string, paths?: any[] }[]>([]);
    const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
    const [isAddingMore, setIsAddingMore] = useState(false);
    const [isDrawingMode, setIsDrawingMode] = useState(false);
    const [brushSize, setBrushSize] = useState(4);
    const [brushColor, setBrushColor] = useState('hsl(0, 0%, 100%)');
    const [colorSliderRatio, setColorSliderRatio] = useState(0.1);
    const [isPixelating, setIsPixelating] = useState(false);
    const [paths, setPaths] = useState<any[]>([]);
    const [originalPaths, setOriginalPaths] = useState<any[]>([]);
    const [isDrawing, setIsDrawing] = useState(false);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
      const handlePopState = (e: PopStateEvent) => {
        const overlay = e.state?.overlay;
        if (overlay === 'camera') {
          setMediaList([]);
          setIsAddingMore(false);
          setIsDrawingMode(false);
        } else if (isDrawingMode) {
          // Back button saves changes
          setIsDrawingMode(false);
        }
      };
      window.addEventListener('popstate', handlePopState);
      return () => window.removeEventListener('popstate', handlePopState);
    }, [isDrawingMode]);

    const handleGalleryClick = () => {
      fileInputRef.current?.click();
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;

      const newMedia = files.map(file => {
        const url = URL.createObjectURL(file);
        const type = file.type.startsWith('video/') ? 'video' : 'photo';
        return { type: type as 'video' | 'photo', url };
      });

      setMediaList(prev => {
        const newList = [...prev, ...newMedia];
        setCurrentMediaIndex(newList.length - 1);
        return newList;
      });
      setIsAddingMore(false);
      
      // Only push state if we were in the pure camera view before
      if (mediaList.length === 0) {
        window.history.pushState({ overlay: 'capturedMedia' }, '');
      }
    };

    const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
      if (!isDrawingMode || !canvasRef.current) return;
      setIsDrawing(true);
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const rect = canvas.getBoundingClientRect();
      const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
      const x = (clientX - rect.left) * (canvas.width / rect.width);
      const y = (clientY - rect.top) * (canvas.height / rect.height);

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = isPixelating ? 'rgba(0,0,0,0.5)' : brushColor;
      ctx.lineWidth = brushSize;
      
      if (isPixelating) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = brushSize * 2;
      } else {
        ctx.globalCompositeOperation = 'source-over';
      }

      setPaths(prev => [...prev, { x, y, color: brushColor, size: brushSize, isPixelating, points: [{ x, y }] }]);
    };

    const draw = (e: React.MouseEvent | React.TouchEvent) => {
      if (!isDrawing || !isDrawingMode || !canvasRef.current) return;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const rect = canvas.getBoundingClientRect();
      const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
      const x = (clientX - rect.left) * (canvas.width / rect.width);
      const y = (clientY - rect.top) * (canvas.height / rect.height);

      ctx.lineTo(x, y);
      ctx.stroke();

      setPaths(prev => {
        const newPaths = [...prev];
        const currentPath = newPaths[newPaths.length - 1];
        currentPath.points.push({ x, y });
        return newPaths;
      });
    };

    const stopDrawing = () => {
      setIsDrawing(false);
    };

    const undoDrawing = () => {
      if (paths.length === 0 || !canvasRef.current) return;
      const newPaths = paths.slice(0, -1);
      setPaths(newPaths);
      redrawCanvas(newPaths);
    };

    const redrawCanvas = (pathsToRedraw: any[]) => {
      if (!canvasRef.current) return;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pathsToRedraw.forEach(path => {
        ctx.beginPath();
        ctx.moveTo(path.points[0].x, path.points[0].y);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = path.isPixelating ? 'rgba(0,0,0,0.5)' : path.color;
        ctx.lineWidth = path.size;
        
        if (path.isPixelating) {
          ctx.globalCompositeOperation = 'destination-out';
          ctx.lineWidth = path.size * 2;
        } else {
          ctx.globalCompositeOperation = 'source-over';
        }

        path.points.forEach((point: any) => {
          ctx.lineTo(point.x, point.y);
        });
        ctx.stroke();
      });
    };

    const colors = ['#ffffff', '#ff0000', '#ffff00', '#00ff00', '#0000ff', '#8b00ff'];

    useEffect(() => {
      let interval: NodeJS.Timeout;
      if (isRecordingVideo) {
        interval = setInterval(() => {
          setVideoTimer(prev => prev + 1);
        }, 1000);
      } else {
        setVideoTimer(0);
      }
      return () => clearInterval(interval);
    }, [isRecordingVideo]);

    useEffect(() => {
      const handleResize = () => {
        if (canvasRef.current) {
          canvasRef.current.width = window.innerWidth;
          canvasRef.current.height = window.innerHeight;
          redrawCanvas(paths);
        }
      };
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }, [paths]);

    const [cameraError, setCameraError] = useState<string | null>(null);

    useEffect(() => {
      async function startCamera() {
        try {
          setCameraError(null);
          const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { facingMode }, 
            audio: true 
          });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        } catch (err) {
          console.error("Camera error:", err);
          if (err instanceof Error) {
            if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
              setCameraError('تم رفض الوصول للكاميرا. يرجى تفعيل الإذن من إعدادات المتصفح.');
            } else {
              setCameraError('حدث خطأ أثناء تشغيل الكاميرا.');
            }
          }
        }
      }
      if (mediaList.length === 0 || isAddingMore) {
        startCamera();
      }
      return () => {
        if (videoRef.current?.srcObject) {
          const stream = videoRef.current.srcObject as MediaStream;
          stream.getTracks().forEach(track => track.stop());
        }
      };
    }, [mediaList.length, isAddingMore, facingMode]);

    const turnOffFlash = async () => {
      if (flashMode && videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
          try {
            const capabilities = typeof videoTrack.getCapabilities === 'function' ? videoTrack.getCapabilities() : {} as any;
            if ('torch' in capabilities && capabilities.torch) {
              await videoTrack.applyConstraints({ advanced: [{ torch: false }] } as any);
            }
          } catch (err) {
            console.error("Error turning off flash:", err);
          }
        }
        setFlashMode(false);
      }
    };

    const handleCapture = async () => {
      if (cameraMode === 'photo') {
        setIsCapturing(true);
        const video = videoRef.current;
        if (!video) return;
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(video, 0, 0);
        const url = canvas.toDataURL('image/jpeg');
        
        // Delay showing the preview slightly to let the button animation play
        setTimeout(async () => {
          setMediaList(prev => {
            const newList: { type: 'photo' | 'video', url: string }[] = [...prev, { type: 'photo', url }];
            setCurrentMediaIndex(newList.length - 1);
            return newList;
          });
          setIsAddingMore(false);
          if (mediaList.length === 0) {
            window.history.pushState({ overlay: 'capturedMedia' }, '');
          }
          await turnOffFlash();
          setIsCapturing(false);
        }, 300);
      } else {
        if (isRecordingVideo) {
          mediaRecorderRef.current?.stop();
          setIsRecordingVideo(false);
          await turnOffFlash();
        } else {
          const stream = videoRef.current?.srcObject as MediaStream;
          if (!stream) return;
          chunksRef.current = [];
          const recorder = new MediaRecorder(stream);
          recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
          recorder.onstop = () => {
            const blob = new Blob(chunksRef.current, { type: 'video/mp4' });
            const url = URL.createObjectURL(blob);
            setMediaList(prev => {
              const newList: { type: 'photo' | 'video', url: string }[] = [...prev, { type: 'video', url }];
              setCurrentMediaIndex(newList.length - 1);
              return newList;
            });
            setIsAddingMore(false);
            if (mediaList.length === 0) {
              window.history.pushState({ overlay: 'capturedMedia' }, '');
            }
          };
          recorder.start();
          mediaRecorderRef.current = recorder;
          setIsRecordingVideo(true);
        }
      }
    };

    const [caption, setCaption] = useState('');

    const removeMedia = (index: number) => {
      setMediaList(prev => {
        const newList = prev.filter((_, i) => i !== index);
        if (newList.length === 0) {
          setIsAddingMore(false);
          setMediaList([]);
          window.history.back();
        } else {
          if (currentMediaIndex >= newList.length) {
            setCurrentMediaIndex(newList.length - 1);
          }
        }
        return newList;
      });
    };

    const handleSendMedia = async () => {
      if (mediaList.length > 0) {
        if (!canSendMessage()) return;

        const path = `chats/${id}/messages`;
        
        try {
          const now = Date.now();
          const expiresAt = new Date(now + messageDuration * 60 * 60 * 1000).toISOString();

          // Ensure chat document exists
          await setDoc(doc(db, 'chats', id!), {
            id: id,
            participants: ['m1', auth.currentUser?.uid],
            lastMessage: caption.trim() || (mediaList[0].type === 'photo' ? '📷 صورة' : '🎥 فيديو'),
            lastMessageTime: serverTimestamp()
          }, { merge: true });

          for (const media of mediaList) {
            await addDoc(collection(db, path), {
              chatId: id,
              senderId: auth.currentUser?.uid,
              text: caption.trim() || (media.type === 'photo' ? '📷 صورة' : '🎥 فيديو'),
              mediaUrl: media.url,
              mediaType: media.type,
              timestamp: serverTimestamp(),
              expiresAt,
              visibilityDuration: messageDuration,
            });
          }
          
          const newHistory = [...messagesSentToday, now];
          setMessagesSentToday(newHistory);
          localStorage.setItem(`chat_messages_history_${id}`, JSON.stringify(newHistory));

          window.history.go(-2);
        } catch (e) {
          handleFirestoreError(e, OperationType.WRITE, path);
        }
      }
    };

    const toggleFlash = async () => {
      if (!videoRef.current?.srcObject) return;
      const stream = videoRef.current.srcObject as MediaStream;
      const videoTrack = stream.getVideoTracks()[0];
      
      if (!videoTrack) return;
      
      try {
        // Check if getCapabilities exists (some browsers don't support it)
        const capabilities = typeof videoTrack.getCapabilities === 'function' ? videoTrack.getCapabilities() : {} as any;
        
        const newFlashMode = !flashMode;
        
        // Only apply constraint if torch is actually supported by the hardware
        if ('torch' in capabilities && capabilities.torch) {
          await videoTrack.applyConstraints({
            advanced: [{ torch: newFlashMode }]
          } as any);
        } else {
          console.warn("Torch is not supported on this device.");
        }
        
        // Always toggle the UI state so the user sees the icon change
        setFlashMode(newFlashMode);
      } catch (err) {
        console.error("Error toggling flash:", err);
        // Still toggle UI state so user isn't stuck
        setFlashMode(!flashMode);
      }
    };

    return (
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-black flex flex-col overflow-hidden"
      >
        {/* Top Bar */}
        {(mediaList.length === 0 || isAddingMore) && (
          <div className="absolute top-0 inset-x-0 p-4 flex items-center justify-between z-10" dir="rtl">
            <button 
              onClick={() => window.history.back()}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-black/20 text-white backdrop-blur-md"
            >
              <X size={22} />
            </button>
            
            {(isRecordingVideo || cameraMode === 'video') && (
              <div className={cn(
                "flex items-center gap-2 px-3 py-1 rounded-full backdrop-blur-md transition-colors duration-300",
                isRecordingVideo ? "bg-red-600/80" : "bg-black/40"
              )}>
                <div className={cn(
                  "w-2 h-2 bg-white rounded-full",
                  isRecordingVideo && "animate-pulse"
                )} />
                <span className="text-white font-mono text-sm">{formatTime(videoTimer)}</span>
              </div>
            )}

            {!isRecordingVideo ? (
              <button 
                onClick={toggleFlash}
                className="w-12 h-12 flex items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition-colors active:scale-90"
              >
                {flashMode ? <Zap size={24} strokeWidth={2} /> : <ZapOff size={24} strokeWidth={2} />}
              </button>
            ) : (
              <div className="w-12 h-12" />
            )}
          </div>
        )}

        {/* Camera Feed or Preview */}
        {cameraError ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-6">
            <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center text-red-500">
              <ZapOff size={40} />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-white">خطأ في الكاميرا</h3>
              <p className="text-gray-400">{cameraError}</p>
            </div>
            <button 
              onClick={() => window.history.back()}
              className="px-8 py-3 bg-white/10 text-white rounded-2xl font-bold backdrop-blur-md border border-white/10"
            >
              رجوع
            </button>
          </div>
        ) : (mediaList.length > 0 && !isAddingMore) ? (
          <div className="w-full h-full relative bg-black">
            {/* Top Editing Bar */}
            <div className="absolute top-0 inset-x-0 p-4 flex items-center justify-between z-30 bg-gradient-to-b from-black/50 to-transparent" dir="rtl">
              {isDrawingMode ? (
                <>
                  <div className="flex gap-4">
                    <button 
                      onClick={() => {
                        // Discard changes
                        setPaths(originalPaths);
                        redrawCanvas(originalPaths);
                        setIsDrawingMode(false);
                        window.history.back();
                      }}
                      className="w-12 h-12 flex items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition-colors active:scale-90 shrink-0"
                    >
                      <X size={24} strokeWidth={2.5} />
                    </button>
                    <button 
                      onClick={undoDrawing}
                      className="w-12 h-12 flex items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition-colors active:scale-90 shrink-0"
                    >
                      <Undo2 size={24} strokeWidth={2.5} />
                    </button>
                  </div>
                  <button 
                    onClick={() => {
                      // Save changes
                      setIsDrawingMode(false);
                      window.history.back();
                    }}
                    className="px-6 py-2 rounded-full bg-black/40 text-white backdrop-blur-md font-bold transition-colors active:scale-90"
                  >
                    تم
                  </button>
                </>
              ) : (
                <>
                  <button 
                    onClick={() => window.history.back()}
                    className="w-10 h-10 flex items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition-colors active:scale-90 shrink-0"
                  >
                    <X size={22} strokeWidth={2.5} />
                  </button>
                  <button className="w-10 h-10 flex items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition-colors active:scale-90 shrink-0">
                    <Download size={20} strokeWidth={2.5} />
                  </button>
                  <div className="w-10 h-10 flex items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md font-bold text-xs shrink-0">
                    HD
                  </div>
                  <button className="w-10 h-10 flex items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition-colors active:scale-90 shrink-0">
                    <Crop size={20} strokeWidth={2.5} />
                  </button>
                  <button className="w-10 h-10 flex items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition-colors active:scale-90 shrink-0">
                    <Smile size={20} strokeWidth={2.5} />
                  </button>
                  <button className="w-10 h-10 flex items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition-colors active:scale-90 shrink-0">
                    <Type size={20} strokeWidth={2.5} />
                  </button>
                  <button 
                    onClick={() => {
                      setOriginalPaths([...paths]);
                      setIsDrawingMode(true);
                      window.history.pushState({ overlay: 'drawing' }, '');
                    }}
                    className="w-10 h-10 flex items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md transition-colors active:scale-90 shrink-0"
                  >
                    <Pen size={20} strokeWidth={2.5} />
                  </button>
                </>
              )}
            </div>

            {/* Color Slider (Left Side) */}
            {isDrawingMode && (
              <div className="absolute left-2 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-4">
                <div 
                  className="relative w-12 py-4 touch-none cursor-pointer flex justify-center"
                  onPointerDown={(e) => {
                    const trackElement = e.currentTarget.firstElementChild as HTMLElement;
                    const rect = trackElement.getBoundingClientRect();
                    
                    const updateColor = (clientY: number) => {
                      const y = clientY - rect.top;
                      const height = rect.height;
                      const ratio = Math.max(0, Math.min(1, y / height));
                      setColorSliderRatio(ratio);
                      
                      let newColor;
                      if (ratio < 0.05) {
                        newColor = '#000000';
                      } else if (ratio < 0.10) {
                        const lightness = ((ratio - 0.05) / 0.05) * 100;
                        newColor = `hsl(0, 0%, ${lightness}%)`;
                      } else if (ratio < 0.15) {
                        const lightness = 100 - ((ratio - 0.10) / 0.05) * 50;
                        newColor = `hsl(0, 100%, ${lightness}%)`;
                      } else {
                        const hueRatio = (ratio - 0.15) / 0.85;
                        const hue = hueRatio * 360;
                        newColor = `hsl(${hue}, 100%, 50%)`;
                      }
                      setBrushColor(newColor);
                      setIsPixelating(false);
                    };

                    updateColor(e.clientY);
                    
                    const handlePointerMove = (moveEvent: PointerEvent) => {
                      updateColor(moveEvent.clientY);
                    };
                    
                    const handlePointerUp = () => {
                      window.removeEventListener('pointermove', handlePointerMove);
                      window.removeEventListener('pointerup', handlePointerUp);
                    };
                    
                    window.addEventListener('pointermove', handlePointerMove);
                    window.addEventListener('pointerup', handlePointerUp);
                  }}
                >
                  {/* Thin gradient track */}
                  <div 
                    className="w-1.5 h-64 rounded-full shadow-lg border border-white/20 pointer-events-none relative"
                    style={{
                      background: 'linear-gradient(to bottom, #000000 0%, #000000 5%, #ffffff 10%, #ff0000 15%, #ffff00 29%, #00ff00 43%, #00ffff 57%, #0000ff 71%, #ff00ff 85%, #ff0000 100%)'
                    }}
                  >
                    {/* Thumb indicator */}
                    <div 
                      className="absolute left-1/2 -translate-x-1/2 w-6 h-6 rounded-full border-[3px] border-white shadow-md pointer-events-none transition-none"
                      style={{ 
                        top: `calc(${colorSliderRatio * 100}% - 12px)`,
                        backgroundColor: brushColor 
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Media Content */}
            <div className="w-full h-full flex items-center justify-center pt-16 pb-32 relative">
              {mediaList[currentMediaIndex].type === 'photo' ? (
                <img src={mediaList[currentMediaIndex].url} className="w-full h-auto max-h-full object-contain" alt="Captured" />
              ) : (
                <video src={mediaList[currentMediaIndex].url} className="w-full h-auto max-h-full object-contain" autoPlay loop controls={!isDrawingMode} />
              )}
              
              <canvas
                ref={canvasRef}
                className={cn(
                  "absolute inset-0 w-full h-full touch-none",
                  isDrawingMode ? "z-20 cursor-crosshair" : "pointer-events-none"
                )}
                width={window.innerWidth}
                height={window.innerHeight}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
              />
            </div>

            {/* Bottom Editing Controls */}
            <div className="absolute bottom-0 inset-x-0 flex flex-col z-30 bg-gradient-to-t from-black/80 via-black/40 to-transparent pb-4">
              
              {isDrawingMode ? (
                <div className="flex items-center justify-center gap-8 mb-8 px-4">
                  <button 
                    onClick={() => {
                      setIsPixelating(true);
                      setBrushSize(20);
                    }}
                    className={cn(
                      "w-14 h-14 flex items-center justify-center rounded-full transition-all active:scale-90",
                      isPixelating ? "bg-white text-black" : "bg-black/40 text-white backdrop-blur-md"
                    )}
                  >
                    <div className="w-8 h-8 border-2 border-current rounded-md flex items-center justify-center overflow-hidden">
                      <div className="w-full h-full bg-[repeating-conic-gradient(#888_0%_25%,transparent_0%_50%)] [background-size:8px_8px] bg-white/20" />
                    </div>
                  </button>
                  
                  <button 
                    onClick={() => {
                      setIsPixelating(false);
                      setBrushSize(4);
                    }}
                    className={cn(
                      "w-14 h-14 flex items-center justify-center rounded-full transition-all active:scale-90",
                      !isPixelating && brushSize === 4 ? "bg-white text-black" : "bg-black/40 text-white backdrop-blur-md"
                    )}
                  >
                    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M4 16C10 12 14 20 20 16C26 12 28 16 28 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                  </button>

                  <button 
                    onClick={() => {
                      setIsPixelating(false);
                      setBrushSize(8);
                    }}
                    className={cn(
                      "w-14 h-14 flex items-center justify-center rounded-full transition-all active:scale-90",
                      !isPixelating && brushSize === 8 ? "bg-white text-black" : "bg-black/40 text-white backdrop-blur-md"
                    )}
                  >
                    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M4 16C10 12 14 20 20 16C26 12 28 16 28 16" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/>
                    </svg>
                  </button>

                  <button 
                    onClick={() => {
                      setIsPixelating(false);
                      setBrushSize(16);
                    }}
                    className={cn(
                      "w-14 h-14 flex items-center justify-center rounded-full transition-all active:scale-90",
                      !isPixelating && brushSize === 16 ? "bg-white text-black" : "bg-black/40 text-white backdrop-blur-md"
                    )}
                  >
                    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M4 16C10 12 14 20 20 16C26 12 28 16 28 16" stroke="currentColor" strokeWidth="8" strokeLinecap="round"/>
                    </svg>
                  </button>
                </div>
              ) : (
                <>
                  {/* Thumbnails if multiple */}
                  {mediaList.length > 1 && (
                <div className="flex items-center justify-center gap-3 mb-6 px-4 py-2 overflow-x-auto no-scrollbar" dir="rtl">
                  {mediaList.map((media, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: idx * 0.05 }}
                      className="relative shrink-0"
                    >
                      <div
                        onClick={() => {
                          // Save current paths before switching
                          setMediaList(prev => {
                            const newList = [...prev];
                            newList[currentMediaIndex].paths = paths;
                            return newList;
                          });
                          setCurrentMediaIndex(idx);
                          // Load paths for the new item
                          const newPaths = mediaList[idx].paths || [];
                          setPaths(newPaths);
                          setTimeout(() => redrawCanvas(newPaths), 0);
                        }}
                        className={cn(
                          "w-12 h-12 rounded-lg overflow-hidden transition-all duration-300 shadow-xl relative cursor-pointer",
                          idx === currentMediaIndex 
                            ? "ring-[2.5px] ring-white ring-offset-1 ring-offset-black/20 scale-110 z-10" 
                            : "opacity-60 hover:opacity-100 border border-white/10"
                        )}
                      >
                        {media.type === 'photo' ? (
                          <img src={media.url} className="w-full h-full object-cover" alt={`Thumbnail ${idx}`} />
                        ) : (
                          <div className="relative w-full h-full">
                            <video src={media.url} className="w-full h-full object-cover" />
                            <div className="absolute bottom-1 left-1">
                              <Video size={14} fill="white" className="text-white" />
                            </div>
                          </div>
                        )}
                        
                        {idx === currentMediaIndex && (
                          <div className="absolute inset-0 bg-black/10 flex items-center justify-center">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                removeMedia(idx);
                              }}
                              className="text-white drop-shadow-lg p-1 hover:scale-110 transition-transform"
                            >
                              <Trash2 size={22} strokeWidth={2.5} />
                            </button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}

              <div className="px-4 mb-4">
                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="flex items-center bg-[#1f2c34]/95 backdrop-blur-md rounded-full px-4 py-2.5 gap-3 shadow-2xl border border-white/5"
                >
                  <button 
                    className="text-white hover:text-white/80 transition-all active:scale-90"
                    onClick={() => setIsAddingMore(true)}
                  >
                    <ImagePlus size={26} strokeWidth={2} />
                  </button>
                  <input 
                    type="text"
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="إضافة شرح توضيحي..."
                    className="flex-1 bg-transparent border-none text-white placeholder:text-white/50 focus:ring-0 text-right text-[16px]"
                    dir="rtl"
                  />
                </motion.div>
              </div>

              <div className="flex items-center justify-between px-4" dir="rtl">
                <div className="bg-black/40 backdrop-blur-md px-4 py-2 rounded-full text-white text-sm">
                  {chatName}
                </div>

                <button 
                  onClick={handleSendMedia}
                  disabled={!canSendMessage()}
                  className="w-12 h-12 bg-[#00a884] rounded-full flex items-center justify-center text-[#121b22] shadow-lg active:scale-95 transition-transform disabled:opacity-50"
                >
                  <Play size={22} className="rotate-180" fill="currentColor" strokeWidth={0} />
                </button>
              </div>
              </>
              )}
            </div>
          </div>
        ) : (
          <video 
            ref={videoRef}
            autoPlay 
            playsInline 
            className="w-full h-full object-cover"
          />
        )}

        {/* Bottom Controls */}
        {(mediaList.length === 0 || isAddingMore) && (
          <div className="absolute bottom-0 inset-x-0 p-8 flex flex-col items-center gap-6 bg-gradient-to-t from-black/80 via-black/20 to-transparent">
            
            <div className="flex items-center justify-between w-full max-w-sm px-6">
              <button 
                onClick={() => setFacingMode(prev => prev === 'environment' ? 'user' : 'environment')}
                className="w-12 h-12 flex items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md border border-white/10 active:scale-90 transition-transform"
              >
                <RefreshCcw size={24} />
              </button>
              
              <motion.button 
                whileTap={{ scale: 0.9 }}
                onClick={handleCapture}
                className={cn(
                  "w-20 h-20 rounded-full border-[5px] flex items-center justify-center p-1 shadow-2xl transition-all duration-300",
                  isRecordingVideo ? "border-red-500 scale-110" : "border-white",
                  isCapturing ? "border-white/50 scale-95" : ""
                )}
              >
                <motion.div 
                  animate={isCapturing ? { scale: [1, 0.5, 1], opacity: [1, 0.5, 1] } : {}}
                  transition={{ duration: 0.3, ease: "easeInOut" }}
                  className={cn(
                    "transition-all duration-300 bg-white shadow-inner",
                    isRecordingVideo 
                      ? "w-8 h-8 bg-red-500 rounded-sm" 
                      : cameraMode === 'video'
                        ? "w-10 h-10 rounded-full"
                        : "w-full h-full rounded-full"
                  )} 
                />
              </motion.button>

              <button 
                onClick={handleGalleryClick}
                className="w-12 h-12 flex items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md border border-white/10 active:scale-90 transition-transform"
              >
                <Image size={24} />
              </button>
              <input 
                type="file" 
                accept="image/*,video/*" 
                className="hidden" 
                ref={fileInputRef} 
                onChange={handleFileSelect} 
                multiple
              />
            </div>

            {/* Mode Selector */}
            {!isRecordingVideo && (
              <div className="flex items-center gap-8 text-white/50 font-bold text-base tracking-wide">
                <button 
                  onClick={() => setCameraMode('photo')}
                  className={cn("transition-all duration-300 px-6 py-1.5 rounded-full", 
                    cameraMode === 'photo' ? "text-white bg-white/20 backdrop-blur-md scale-105" : "hover:text-white/70")}
                >
                  صورة
                </button>
                <button 
                  onClick={() => setCameraMode('video')}
                  className={cn("transition-all duration-300 px-6 py-1.5 rounded-full", 
                    cameraMode === 'video' ? "text-white bg-white/20 backdrop-blur-md scale-105" : "hover:text-white/70")}
                >
                  فيديو
                </button>
              </div>
            )}
          </div>
        )}
      </motion.div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-[#0b141a] relative overflow-hidden">
      {/* Doodle Background Overlay */}
      <div 
        className="absolute inset-0 opacity-[0.06] pointer-events-none z-0"
        style={{
          backgroundImage: `url("https://static.whatsapp.net/rsrc.php/v3/yl/r/gi_tyrP979k.png")`,
          backgroundSize: '400px',
        }}
      />

      {/* Header */}
      <AnimatePresence>
        {showCamera && <CameraView />}
      </AnimatePresence>

      <header className="bg-[#202c33] p-3 flex items-center justify-between shadow-md sticky top-0 z-20 border-b border-white/5">
        <div className="flex items-center gap-2">
          <button onClick={() => navigate(-1)} className="p-1 text-white/80 hover:bg-white/10 rounded-full transition-colors">
            <ArrowRight size={24} />
          </button>
          <div className="flex items-center gap-3">
            <img 
              src={`https://picsum.photos/seed/${id}/200`} 
              alt="Avatar"
              className="w-10 h-10 rounded-full object-cover border border-white/10"
              referrerPolicy="no-referrer"
            />
            <div className="flex flex-col">
              <h3 className="font-bold text-white text-sm leading-tight">{chatName}</h3>
              <span className="text-[10px] text-green-400 font-medium">متصل الآن</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4 text-white/80">
          <button className="p-1 hover:bg-white/10 rounded-full transition-colors"><Video size={22} /></button>
          <button className="p-1 hover:bg-white/10 rounded-full transition-colors"><Phone size={20} /></button>
          <button className="p-1 hover:bg-white/10 rounded-full transition-colors"><MoreVertical size={20} /></button>
        </div>
      </header>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar z-10" dir="rtl" onClick={() => {
        if (showAttachments) window.history.back();
      }}>
        <div className="flex justify-center my-4">
          <span className="bg-[#182229] text-[12px] text-white/60 px-3 py-1 rounded-lg shadow-sm">٢٠ آذار ٢٠٢٦</span>
        </div>

        {/* Encryption Notice */}
        <div className="flex justify-center mb-6">
          <div className="bg-[#182229] text-[11px] text-[#ffd279] px-4 py-2 rounded-xl text-center max-w-[85%] leading-relaxed">
            🔒 الرسائل التي ترسلها لنفسك مشفرة تماماً بين الطرفين، بحيث لا يمكن لأي شخص آخر، ولا حتى واتساب نفسها، قراءتها أو الاستماع إليها. تعرف على المزيد.
          </div>
        </div>

        {/* Mock Date Separator */}
        <div className="flex justify-center my-4">
          <span className="bg-[#182229] text-[12px] text-white/60 px-3 py-1 rounded-lg shadow-sm">الخميس</span>
        </div>

        {/* Mock Reply Message */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="flex flex-col max-w-[85%] space-y-1 mr-auto items-end"
        >
          <div className="rounded-xl shadow-sm relative min-w-[80px] max-w-[300px] bg-[#005c4b] text-white rounded-tl-sm p-1.5 px-2">
            
            {/* Reply Box */}
            <div className="bg-[#025144] rounded-lg p-2 mb-1 border-r-4 border-[#25D366] flex flex-col">
              <span className="text-[#25D366] text-[13px] font-bold mb-0.5">متجر الرافدين</span>
              <span className="text-white/80 text-[13px] line-clamp-1">أي نعم، ضمان تشغيل لمدة أسبوع، والمنتج أصلي 100%</span>
            </div>

            <div className="flex flex-col">
              <p className="text-[15px] leading-relaxed whitespace-pre-wrap">ممتاز، لعد احجزلي واحد</p>
              <div className="flex items-center justify-end gap-1 mt-0.5 float-left mr-3">
                <span className="text-[11px] text-white/60">١١:١٥ ص</span>
                <CheckCheck size={14} className="text-[#53bdeb]" />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Mock Date Separator */}
        <div className="flex justify-center my-4">
          <span className="bg-[#182229] text-[12px] text-white/60 px-3 py-1 rounded-lg shadow-sm">اليوم</span>
        </div>

        {/* Mock Image Message */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="flex flex-col max-w-[85%] space-y-1 mr-auto items-end"
        >
          <div className="p-1 rounded-xl shadow-sm relative min-w-[80px] max-w-[300px] bg-[#005c4b] text-white rounded-tl-sm">
            <div className="relative rounded-lg overflow-hidden">
              <img src="https://picsum.photos/seed/chat/400/600" alt="Attachment" className="w-full h-auto object-cover" />
              <div className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 bg-black/40 rounded-full flex items-center gap-1">
                <span className="text-[10px] text-white/90">١١:٠٩ ص</span>
                <CheckCheck size={14} className="text-[#53bdeb]" />
              </div>
            </div>
          </div>
        </motion.div>

        {messages.filter(msg => {
          if (!msg.expiresAt) return true;
          return new Date(msg.expiresAt).getTime() > Date.now();
        }).map((msg) => {
          const isMe = msg.senderId === auth.currentUser?.uid || msg.senderId === 'u1';
          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className={cn(
                "flex flex-col max-w-[85%] space-y-1",
                isMe ? "mr-auto items-end" : "ml-auto items-start"
              )}
            >
              <div className={cn(
                "rounded-xl shadow-sm relative min-w-[80px] max-w-[300px]",
                isMe 
                  ? "bg-[#005c4b] text-white rounded-tl-sm" 
                  : "bg-[#202c33] text-white rounded-tr-sm",
                msg.mediaUrl && !msg.text ? "p-1" : "p-1.5 px-2"
              )}>
                {msg.mediaUrl && (
                  <div className="relative rounded-lg overflow-hidden">
                    {msg.mediaType === 'video' ? (
                      <video 
                        src={msg.mediaUrl} 
                        controls 
                        className="w-full h-auto" 
                        onError={async (e) => {
                          const bubble = e.currentTarget.closest('.flex-col');
                          if (bubble) (bubble as HTMLElement).style.display = 'none';
                          if (id && msg.id) {
                            try {
                              await deleteDoc(doc(db, `chats/${id}/messages`, msg.id));
                            } catch (err) {
                              console.error("Failed to delete broken video message", err);
                            }
                          }
                        }}
                      />
                    ) : (
                      <img 
                        src={msg.mediaUrl} 
                        alt="Attachment" 
                        className="w-full h-auto object-cover" 
                        onError={async (e) => {
                          const bubble = e.currentTarget.closest('.flex-col');
                          if (bubble) (bubble as HTMLElement).style.display = 'none';
                          if (id && msg.id) {
                            try {
                              await deleteDoc(doc(db, `chats/${id}/messages`, msg.id));
                            } catch (err) {
                              console.error("Failed to delete broken image message", err);
                            }
                          }
                        }}
                      />
                    )}
                    {!msg.text && (
                      <div className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 bg-black/40 rounded-full flex items-center gap-1">
                        <span className="text-[10px] text-white/90">١١:٠٩ ص</span>
                        {isMe && <CheckCheck size={14} className="text-[#53bdeb]" />}
                      </div>
                    )}
                  </div>
                )}
                
                {msg.text && (
                  <div className={cn("flex flex-col", msg.mediaUrl ? "mt-1 px-1" : "")}>
                    <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                    <div className="flex items-center justify-end gap-1 mt-0.5 float-left mr-3">
                      <span className="text-[11px] text-white/60">١١:٠٩ ص</span>
                      {isMe && <CheckCheck size={14} className="text-[#53bdeb]" />}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
        <div ref={chatEndRef} />
      </div>

      {/* Attachment Menu Overlay */}
      <AnimatePresence>
        {showAttachments && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[25] bg-black/20"
            onClick={() => window.history.back()}
          />
        )}
      </AnimatePresence>

      {/* Attachment Menu */}
      <AnimatePresence>
        {showAttachments && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="absolute bottom-20 left-4 right-4 z-30 bg-[#0b141a] rounded-[24px] p-5 shadow-2xl border border-white/5"
            dir="rtl"
          >
            <input 
              type="file" 
              accept="image/*,video/*" 
              className="hidden" 
              ref={chatFileInputRef} 
              onChange={handleChatFileSelect} 
            />
            <div className="grid grid-cols-3 gap-y-6 gap-x-4">
              {attachmentOptions.map((opt, i) => (
                <div key={i} className="flex flex-col items-center gap-2">
                  <button 
                    onClick={() => {
                      if (opt.label === 'الكاميرا') {
                        window.history.replaceState({ overlay: 'camera' }, '');
                        setShowCamera(true);
                        setShowAttachments(false);
                      } else if (opt.label === 'المعرض') {
                        handleChatGalleryClick();
                      }
                    }}
                    className="w-16 h-16 bg-[#182229] rounded-[20px] flex items-center justify-center shadow-lg active:scale-90 transition-transform border border-white/5"
                  >
                    <opt.icon size={26} className={opt.iconColor} fill="currentColor" fillOpacity={0.2} />
                  </button>
                  <span className="text-[12px] text-white/70 font-medium">{opt.label}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input Area */}
      <div className="p-2 px-3 flex flex-col gap-2 z-20 bg-transparent mb-2" dir="rtl">
        {showEmojiPicker && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="w-full mb-2"
          >
            <EmojiPicker 
              onEmojiClick={(emojiData) => {
                setNewMessage(prev => prev + emojiData.emoji);
              }}
              theme={Theme.DARK}
              width="100%"
              height={300}
              searchDisabled
              skinTonesDisabled
            />
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {isRecording ? (
            <motion.div
              key="recording"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="w-full bg-[#0b141a] rounded-[24px] p-4 flex flex-col gap-4 shadow-2xl border border-white/5"
            >
              {/* Timer and Waveform/Progress */}
              <div className="flex items-center justify-between px-2" dir="ltr">
                {isPaused ? (
                  <button 
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="text-white/90 hover:text-white transition-colors"
                  >
                    {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
                  </button>
                ) : (
                  <div className="w-6" /> // Spacer
                )}

                <div 
                  ref={progressRef}
                  className="flex-1 flex items-center justify-center px-4 relative h-10 cursor-pointer touch-none"
                  onMouseDown={handleSeek}
                  onTouchStart={handleSeek}
                >
                  <div className="flex gap-[3px] items-center w-full justify-center relative">
                    {[...Array(35)].map((_, i) => {
                      const dotProgress = (i / 35) * 100;
                      const isPlayed = isPaused && playbackProgress > dotProgress;
                      
                      return (
                        <div 
                          key={i} 
                          className={cn(
                            "w-[3px] rounded-full",
                            isDragging ? "transition-none" : "transition-colors duration-150",
                            isPlayed ? "bg-[#00a884]" : "bg-white/10"
                          )}
                          style={{
                            height: !isPaused ? `${Math.random() * 15 + 4}px` : '4px',
                          }}
                        />
                      );
                    })}

                    {/* Draggable Seeker Dot */}
                    {isPaused && (
                      <motion.div 
                        className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-[#00a884] rounded-full shadow-[0_0_10px_#00a884] z-10"
                        style={{ left: `${playbackProgress}%`, marginLeft: '-7px' }}
                        transition={{ duration: 0 }}
                        layoutId="seeker-dot"
                      />
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-white font-mono text-lg min-w-[45px] text-right">
                    {formatTime(isPaused ? Math.round((playbackProgress / 100) * recordingTime) : recordingTime)}
                  </span>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-between px-2">
                <button 
                  onClick={() => {
                    setIsRecording(false);
                    setIsPaused(false);
                    setRecordingTime(0);
                  }}
                  className="text-white/40 hover:text-white transition-colors"
                >
                  <Trash2 size={22} strokeWidth={2} />
                </button>

                {isPaused ? (
                  <button 
                    onClick={() => {
                      setIsPaused(false);
                      setIsPlaying(false);
                      setPlaybackProgress(0);
                    }}
                    className="text-[#ff5c5c] hover:scale-110 transition-transform"
                  >
                    <Mic size={28} strokeWidth={2.5} />
                  </button>
                ) : (
                  <button 
                    onClick={() => setIsPaused(true)}
                    className="text-[#ff5c5c] hover:scale-110 transition-transform"
                  >
                    <Pause size={24} fill="currentColor" strokeWidth={0} />
                  </button>
                )}

                <button 
                  onClick={async () => {
                    if (!canSendMessage()) return;
                    
                    const now = Date.now();
                    const expiresAt = new Date(now + messageDuration * 60 * 60 * 1000).toISOString();
                    
                    const path = `chats/${id}/messages`;
                    try {
                      await setDoc(doc(db, 'chats', id!), {
                        id: id,
                        participants: ['m1', auth.currentUser?.uid],
                        lastMessage: '🎤 رسالة صوتية',
                        lastMessageTime: serverTimestamp()
                      }, { merge: true });

                      await addDoc(collection(db, path), {
                        chatId: id,
                        senderId: auth.currentUser?.uid,
                        text: '🎤 رسالة صوتية',
                        timestamp: serverTimestamp(),
                        expiresAt,
                        visibilityDuration: messageDuration,
                      });

                      const newHistory = [...messagesSentToday, now];
                      setMessagesSentToday(newHistory);
                      localStorage.setItem(`chat_messages_history_${id}`, JSON.stringify(newHistory));
                    } catch (e) {
                      handleFirestoreError(e, OperationType.WRITE, path);
                    }

                    setIsRecording(false);
                    setIsPaused(false);
                    setRecordingTime(0);
                  }}
                  disabled={!canSendMessage()}
                  className="w-11 h-11 bg-[#00a884] rounded-full flex items-center justify-center text-black shadow-md active:scale-95 transition-transform disabled:opacity-50"
                >
                  <Play size={20} className="rotate-180" fill="currentColor" />
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="input"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 w-full"
            >
              <div className="flex-1 flex items-center gap-2 bg-[#202c33] rounded-full px-3 py-1 shadow-sm">
                <button 
                  type="button"
                  onClick={() => {
                    if (showEmojiPicker) {
                      window.history.back();
                    } else {
                      window.history.pushState({ overlay: 'emoji' }, '');
                      setShowEmojiPicker(true);
                    }
                  }}
                  className={cn(
                    "p-1.5 transition-colors",
                    showEmojiPicker ? "text-[#00a884]" : "text-white/50 hover:text-white"
                  )}
                >
                  <Smile size={22} strokeWidth={2} />
                </button>
                
                <form onSubmit={handleSendMessage} className="flex-1">
                  <input 
                    type="text" 
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="مراسلة"
                    className="w-full bg-transparent border-none focus:ring-0 text-[16px] py-2 placeholder:text-white/40 text-white text-right"
                  />
                </form>

                <div className="flex items-center gap-0.5">
                  <button 
                    type="button"
                    onClick={() => {
                      if (showAttachments) {
                        window.history.back();
                      } else {
                        window.history.pushState({ overlay: 'attachments' }, '');
                        setShowAttachments(true);
                      }
                    }}
                    className={cn(
                      "p-1.5 transition-colors",
                      showAttachments ? "text-[#00a884]" : "text-white/50 hover:text-white"
                    )}
                  >
                    <motion.div
                      animate={{ rotate: showAttachments ? 180 : 135, scaleX: -1 }}
                      transition={{ duration: 0.3, ease: "backOut" }}
                    >
                      <Paperclip size={22} strokeWidth={2} />
                    </motion.div>
                  </button>
                  <button 
                    type="button"
                    onClick={() => {
                      window.history.pushState({ overlay: 'camera' }, '');
                      setShowCamera(true);
                    }}
                    className="p-1.5 text-white/50 hover:text-white transition-colors"
                  >
                    <Camera size={22} strokeWidth={2} />
                  </button>
                </div>
              </div>

              <button 
                onClick={() => {
                  if (newMessage.trim()) {
                    handleSendMessage({ preventDefault: () => {} } as React.FormEvent);
                  } else {
                    setIsRecording(true);
                  }
                }}
                disabled={newMessage.trim() ? !canSendMessage() : false}
                className="w-12 h-12 bg-[#00a884] rounded-full flex items-center justify-center text-[#121b22] shadow-md active:scale-95 transition-transform shrink-0 disabled:opacity-50"
              >
                {newMessage.trim() ? <Play size={22} className="rotate-180" fill="currentColor" strokeWidth={0} /> : <Mic size={22} strokeWidth={2} className="text-white" />}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
