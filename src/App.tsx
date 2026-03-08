import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Download, 
  RefreshCw, 
  Image as ImageIcon, 
  Zap, 
  Youtube, 
  Layout, 
  Palette,
  ArrowRight,
  Loader2,
  AlertCircle,
  ChevronRight,
  Video,
  X,
  Upload,
  User as UserIcon,
  LogOut,
  Lock,
  Mail,
  UserPlus,
  Send
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { generateThumbnail } from './services/geminiService';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const STYLES = [
  { id: 'cinematic', name: 'Cinematic', description: 'Dramatic lighting' },
  { id: 'gaming', name: 'Gaming', description: 'High-energy' },
  { id: 'minimalist', name: 'Minimalist', description: 'Clean & modern' },
  { id: '3d-render', name: '3D Render', description: 'C4D style' },
  { id: 'vlog', name: 'Vlog', description: 'Natural' },
  { id: 'tech', name: 'Tech', description: 'Futuristic' },
];

const PRESETS = [
  "Minecraft survival challenge",
  "Tech review of futuristic smartphone",
  "Day in the life vlog",
  "Competitive Valorant gameplay",
  "Cooking tutorial perfect cake",
];

interface User {
  id: number;
  email: string;
  name: string;
}

interface HistoryItem {
  id: number;
  image_url: string;
  prompt: string;
  style: string;
  created_at: string;
}

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState(STYLES[0].id);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  
  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authForm, setAuthForm] = useState({ email: '', password: '', name: '' });
  const [authError, setAuthError] = useState<string | null>(null);

  // Video upload state
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [extractedFrame, setExtractedFrame] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (user) {
      fetchHistory();
    } else {
      setHistory([]);
    }
  }, [user]);

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      }
    } catch (err) {
      console.error("Auth check failed", err);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/history');
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
      }
    } catch (err) {
      console.error("Failed to fetch history", err);
    }
  };

  const saveToHistory = async (imageUrl: string, prompt: string, style: string) => {
    if (!user) return;
    try {
      await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_url: imageUrl, prompt, style })
      });
      fetchHistory();
    } catch (err) {
      console.error("Failed to save history", err);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/signup';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authForm)
      });
      const data = await res.json();
      if (res.ok) {
        setUser(data.user);
        setShowAuthModal(false);
        setAuthForm({ email: '', password: '', name: '' });
      } else {
        setAuthError(data.error);
      }
    } catch (err) {
      setAuthError("Authentication failed");
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setGeneratedImage(null);
    setPrompt('');
    setHistory([]);
    setVideoFile(null);
    setVideoPreview(null);
    setExtractedFrame(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setVideoFile(file);
      const url = URL.createObjectURL(file);
      setVideoPreview(url);
      setExtractedFrame(null);
    }
  };

  const captureFrame = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setExtractedFrame(dataUrl);
      }
    }
  };

  const clearVideo = () => {
    setVideoFile(null);
    setVideoPreview(null);
    setExtractedFrame(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleGenerate = async () => {
    if (!prompt.trim() && !extractedFrame) return;
    
    setIsGenerating(true);
    setError(null);
    
    try {
      const styleName = STYLES.find(s => s.id === selectedStyle)?.name;
      const imageUrl = await generateThumbnail({ 
        prompt: prompt || "Thumbnail based on video frame", 
        style: styleName,
        aspectRatio: "16:9",
        referenceImage: extractedFrame || undefined
      });
      setGeneratedImage(imageUrl);
      if (user) {
        saveToHistory(imageUrl, prompt || "Video frame generation", styleName || "");
      }
    } catch (err) {
      setError('Failed to generate image. Please try again.');
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadImage = () => {
    if (!generatedImage) return;
    const link = document.createElement('a');
    link.href = generatedImage;
    link.download = `thumbnail-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg selection:bg-white selection:text-black">
      {/* Top Bar */}
      <div className="border-b border-white/5 py-3 px-6 flex justify-between items-center bg-bg/80 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-2 font-display text-xl uppercase tracking-widest">
          <Zap className="text-white fill-white" size={18} />
          ThumbGenius
        </div>
        <div className="hidden md:flex gap-8 font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
          <span>AI Engine: Gemini 2.5</span>
          <span>Status: Operational</span>
          <span>Version: 2.2.0</span>
        </div>
        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-4">
              <div className="flex flex-col items-end">
                <span className="text-[10px] font-mono uppercase text-white/40 tracking-widest">Welcome back</span>
                <span className="text-xs font-bold uppercase tracking-wider">{user.name}</span>
              </div>
              <button 
                onClick={handleLogout}
                className="p-2 rounded-full border border-white/10 hover:bg-white hover:text-black transition-all"
                title="Logout"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button 
              onClick={() => setShowAuthModal(true)}
              className="text-[10px] font-mono uppercase border border-white/20 px-4 py-1.5 rounded-full hover:bg-white hover:text-black transition-all flex items-center gap-2"
            >
              <UserIcon size={12} /> Sign In
            </button>
          )}
        </div>
      </div>

      <main className="flex-1 flex flex-col items-center justify-center py-12 px-6 max-w-7xl mx-auto w-full gap-16">
        {/* Centered Hero Section */}
        <header className="text-center space-y-6 max-w-3xl">
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/10 bg-white/5 text-muted font-mono text-[10px] uppercase tracking-widest mb-4"
          >
            <Sparkles size={12} className="text-white" /> Professional AI Generation
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="font-display text-7xl md:text-9xl uppercase leading-[0.85] tracking-tighter"
          >
            Thumb<span className="text-muted">Genius</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-lg text-muted font-light max-w-xl mx-auto"
          >
            The definitive AI tool for high-conversion YouTube thumbnails. 
            Now with secure cloud history for every creator.
          </motion.p>
        </header>

        {/* Main Interface Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 w-full">
          {/* Controls - Left */}
          <div className="lg:col-span-5 space-y-6">
            {/* Unified AI Input Interface */}
            <section className="space-y-4">
              <div className="flex justify-between items-end">
                <label className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted flex items-center gap-2">
                  <Layout size={12} /> Creative Directive
                </label>
                <div className="flex items-center gap-4">
                  <span className="text-[10px] font-mono text-muted/50">{prompt.length}/500</span>
                </div>
              </div>
              
              <div className="relative group bg-surface border border-white/5 rounded-3xl overflow-hidden focus-within:border-white/20 transition-all shadow-2xl">
                {/* Attachment Preview Area */}
                <AnimatePresence>
                  {(videoPreview || extractedFrame) && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="p-4 border-b border-white/5 flex gap-4 overflow-x-auto no-scrollbar bg-white/2"
                    >
                      {videoPreview && (
                        <div className="relative flex-shrink-0 group/item">
                          <div className="w-40 aspect-video rounded-xl overflow-hidden border border-white/10 bg-black">
                            <video 
                              ref={videoRef}
                              src={videoPreview} 
                              className="w-full h-full object-cover opacity-60"
                            />
                            <div className="absolute inset-0 flex items-center justify-center">
                              <Video size={16} className="text-white/40" />
                            </div>
                          </div>
                          <button 
                            onClick={clearVideo}
                            className="absolute -top-2 -right-2 p-1.5 bg-white text-black rounded-full shadow-xl opacity-0 group-hover/item:opacity-100 transition-opacity z-10"
                          >
                            <X size={12} />
                          </button>
                          <button 
                            onClick={captureFrame}
                            className="absolute bottom-2 left-2 right-2 py-1.5 bg-black/80 backdrop-blur-md text-[9px] font-mono uppercase rounded-lg border border-white/10 hover:bg-white hover:text-black transition-all"
                          >
                            Capture Frame
                          </button>
                        </div>
                      )}

                      {extractedFrame && (
                        <div className="relative flex-shrink-0 group/item">
                          <div className="w-40 aspect-video rounded-xl overflow-hidden border border-white/20">
                            <img src={extractedFrame} className="w-full h-full object-cover" />
                          </div>
                          <button 
                            onClick={() => setExtractedFrame(null)}
                            className="absolute -top-2 -right-2 p-1.5 bg-white text-black rounded-full shadow-xl opacity-0 group-hover/item:opacity-100 transition-opacity z-10"
                          >
                            <X size={12} />
                          </button>
                          <div className="absolute top-2 left-2 px-2 py-1 bg-black/60 backdrop-blur-md text-[8px] font-mono uppercase rounded-lg border border-white/10">
                            Reference Frame
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="What's the video about? Describe your vision..."
                  className="w-full h-48 p-6 bg-transparent focus:ring-0 outline-none transition-all resize-none font-light text-lg placeholder:text-white/10"
                />

                {/* Bottom Toolbar - ChatGPT/Gemini Style */}
                <div className="px-4 py-3 bg-white/2 border-t border-white/5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="p-2.5 rounded-xl bg-white/5 hover:bg-white hover:text-black transition-all text-muted group"
                      title="Attach Video"
                    >
                      <Upload size={18} />
                      <input 
                        type="file" 
                        ref={fileInputRef}
                        onChange={handleVideoUpload}
                        accept="video/*"
                        className="hidden"
                      />
                    </button>
                    
                    <div className="h-6 w-[1px] bg-white/10 mx-1" />
                    
                    {/* Style Selector inside Toolbar */}
                    <div className="flex items-center gap-2">
                      <Palette size={14} className="text-muted" />
                      <select 
                        value={selectedStyle}
                        onChange={(e) => setSelectedStyle(e.target.value)}
                        className="bg-transparent text-[10px] font-mono uppercase tracking-widest outline-none cursor-pointer text-muted hover:text-white transition-colors"
                      >
                        {STYLES.map(style => (
                          <option key={style.id} value={style.id} className="bg-bg text-white">
                            {style.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="hidden sm:flex gap-1.5">
                      {PRESETS.slice(0, 1).map((preset, i) => (
                        <button
                          key={i}
                          onClick={() => setPrompt(preset)}
                          className="text-[9px] font-mono uppercase bg-white/5 hover:bg-white/10 border border-white/5 px-3 py-1.5 rounded-lg transition-colors text-muted"
                        >
                          Try Preset
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={handleGenerate}
                      disabled={isGenerating || (!prompt.trim() && !extractedFrame)}
                      className={cn(
                        "p-3 rounded-2xl transition-all flex items-center justify-center shadow-xl",
                        isGenerating 
                          ? "bg-white/5 text-muted cursor-not-allowed" 
                          : "bg-white text-black hover:scale-105 active:scale-95"
                      )}
                    >
                      {isGenerating ? (
                        <Loader2 className="animate-spin" size={20} />
                      ) : (
                        <Send size={20} />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {error && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center gap-3 text-sm font-light"
              >
                <AlertCircle size={18} />
                {error}
              </motion.div>
            )}
          </div>

          {/* Preview - Right */}
          <div className="lg:col-span-7 space-y-8">
            <div className="space-y-4">
              <label className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted flex items-center gap-2">
                <ImageIcon size={12} /> Output Preview
              </label>
              
              <div className="aspect-video bg-surface rounded-3xl border border-white/5 relative overflow-hidden group shadow-2xl">
                <AnimatePresence mode="wait">
                  {generatedImage ? (
                    <motion.div
                      key={generatedImage}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="w-full h-full relative"
                    >
                      <img 
                        src={generatedImage} 
                        alt="Generated Thumbnail" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-all duration-500 flex items-center justify-center backdrop-blur-sm">
                        <button 
                          onClick={downloadImage}
                          className="bg-white text-black p-5 rounded-full hover:scale-110 transition-transform shadow-2xl"
                        >
                          <Download size={32} />
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-white/5 gap-6">
                      {isGenerating ? (
                        <div className="flex flex-col items-center gap-6">
                          <div className="relative">
                            <Loader2 className="animate-spin text-white/20" size={80} strokeWidth={1} />
                            <div className="absolute inset-0 flex items-center justify-center">
                              <Sparkles className="text-white/40 animate-pulse" size={32} />
                            </div>
                          </div>
                          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted animate-pulse">Processing Neural Networks</p>
                        </div>
                      ) : (
                        <>
                          <Youtube size={100} strokeWidth={0.5} />
                          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-muted">Awaiting Input</p>
                        </>
                      )}
                    </div>
                  )}
                </AnimatePresence>
              </div>

              {generatedImage && (
                <div className="flex gap-4">
                  <button 
                    onClick={downloadImage}
                    className="flex-1 bg-white text-black py-4 rounded-xl font-bold uppercase text-xs tracking-widest flex items-center justify-center gap-2 hover:bg-white/90 transition-all"
                  >
                    <Download size={16} /> Export Assets
                  </button>
                  <button 
                    onClick={handleGenerate}
                    className="px-6 rounded-xl border border-white/10 hover:bg-white/5 transition-all text-muted"
                    title="Regenerate"
                  >
                    <RefreshCw size={18} />
                  </button>
                </div>
              )}
            </div>

            {/* History Rail */}
            {history.length > 0 && (
              <div className="space-y-4">
                <label className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted flex items-center gap-2">
                  <RefreshCw size={12} /> Session History
                </label>
                <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
                  {history.map((item, i) => (
                    <motion.button
                      key={item.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      onClick={() => setGeneratedImage(item.image_url)}
                      className={cn(
                        "flex-shrink-0 w-40 aspect-video rounded-lg border overflow-hidden transition-all",
                        generatedImage === item.image_url ? "border-white ring-1 ring-white" : "border-white/5 opacity-40 hover:opacity-100"
                      )}
                    >
                      <img src={item.image_url} alt={`History ${i}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </motion.button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Auth Modal */}
      <AnimatePresence>
        {showAuthModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-md bg-surface border border-white/10 rounded-3xl p-8 shadow-2xl relative"
            >
              <button 
                onClick={() => setShowAuthModal(false)}
                className="absolute top-6 right-6 text-muted hover:text-white transition-colors"
              >
                <X size={20} />
              </button>

              <div className="text-center mb-8">
                <div className="inline-flex p-3 rounded-2xl bg-white/5 mb-4">
                  {authMode === 'login' ? <UserIcon size={24} /> : <UserPlus size={24} />}
                </div>
                <h2 className="text-2xl font-display uppercase tracking-widest">
                  {authMode === 'login' ? 'Welcome Back' : 'Join ThumbGenius'}
                </h2>
                <p className="text-sm text-muted mt-2">
                  {authMode === 'login' ? 'Sign in to access your history' : 'Create an account to save your generations'}
                </p>
              </div>

              <form onSubmit={handleAuth} className="space-y-4">
                {authMode === 'signup' && (
                  <div className="space-y-2">
                    <label className="font-mono text-[10px] uppercase tracking-widest text-muted">Full Name</label>
                    <div className="relative">
                      <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={16} />
                      <input 
                        required
                        type="text"
                        value={authForm.name}
                        onChange={(e) => setAuthForm({...authForm, name: e.target.value})}
                        placeholder="John Doe"
                        className="w-full bg-bg border border-white/5 rounded-xl py-3 pl-12 pr-4 outline-none focus:border-white/20 transition-all text-sm"
                      />
                    </div>
                  </div>
                )}
                <div className="space-y-2">
                  <label className="font-mono text-[10px] uppercase tracking-widest text-muted">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={16} />
                    <input 
                      required
                      type="email"
                      value={authForm.email}
                      onChange={(e) => setAuthForm({...authForm, email: e.target.value})}
                      placeholder="name@example.com"
                      className="w-full bg-bg border border-white/5 rounded-xl py-3 pl-12 pr-4 outline-none focus:border-white/20 transition-all text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="font-mono text-[10px] uppercase tracking-widest text-muted">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={16} />
                    <input 
                      required
                      type="password"
                      value={authForm.password}
                      onChange={(e) => setAuthForm({...authForm, password: e.target.value})}
                      placeholder="••••••••"
                      className="w-full bg-bg border border-white/5 rounded-xl py-3 pl-12 pr-4 outline-none focus:border-white/20 transition-all text-sm"
                    />
                  </div>
                </div>

                {authError && (
                  <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                    <AlertCircle size={14} />
                    {authError}
                  </div>
                )}

                <button 
                  type="submit"
                  className="w-full py-4 bg-white text-black rounded-xl font-bold uppercase text-xs tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all mt-4"
                >
                  {authMode === 'login' ? 'Sign In' : 'Create Account'}
                </button>
              </form>

              <div className="mt-8 text-center">
                <button 
                  onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                  className="text-[10px] font-mono uppercase tracking-widest text-muted hover:text-white transition-colors"
                >
                  {authMode === 'login' ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Marquee Footer */}
      <div className="border-t border-white/5 bg-bg py-4 overflow-hidden">
        <div className="marquee-track whitespace-nowrap flex gap-12 items-center opacity-20 hover:opacity-100 transition-opacity duration-700">
          {[...Array(10)].map((_, i) => (
            <span key={i} className="font-mono text-[9px] font-medium uppercase tracking-[0.4em] flex items-center gap-4">
              ThumbGenius AI • Precision Engineering • Neural Rendering • 2026 Edition • Creative Freedom
            </span>
          ))}
        </div>
      </div>

      <footer className="p-8 flex flex-col md:flex-row justify-between items-center gap-6 border-t border-white/5 bg-surface/30">
        <div className="flex items-center gap-3 font-display text-2xl uppercase tracking-tighter">
          <Zap className="text-white fill-white" size={24} />
          ThumbGenius
        </div>
        <div className="flex gap-8 font-mono text-[9px] uppercase tracking-widest text-muted font-bold">
          <a href="#" className="hover:text-white transition-colors">Architecture</a>
          <a href="#" className="hover:text-white transition-colors">Privacy</a>
          <a href="#" className="hover:text-white transition-colors">Documentation</a>
        </div>
        <div className="font-mono text-[9px] uppercase tracking-widest text-muted/40">
          © 2026 THUMBGENIUS LABS
        </div>
      </footer>
    </div>
  );
}
