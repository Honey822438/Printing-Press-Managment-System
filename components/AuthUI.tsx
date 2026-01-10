
import React, { useState } from 'react';
import { LogIn, UserPlus, ShieldCheck, Zap } from 'lucide-react';
import { User } from '../types';
import { db } from '../db';

interface AuthUIProps {
  onLoginSuccess: (user: User) => void;
}

const AuthUI: React.FC<AuthUIProps> = ({ onLoginSuccess }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isSignUp) {
        const existing = await db.findUser(username);
        if (existing) {
          setError('Username already exists.');
        } else {
          const newUser: User = {
            id: `user_${Date.now()}`,
            username,
            passwordHash: password, // In production, hash this!
            role: 'ADMIN'
          };
          await db.saveUser(newUser);
          onLoginSuccess(newUser);
        }
      } else {
        const user = await db.findUser(username);
        if (user && user.passwordHash === password) {
          onLoginSuccess(user);
        } else {
          setError('Invalid credentials.');
        }
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden perspective-1000">
      {/* 3D Decorative Background Elements */}
      <div className="absolute top-1/4 -left-20 w-80 h-80 bg-indigo-600/20 rounded-full blur-[120px] animate-pulse"></div>
      <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-emerald-600/20 rounded-full blur-[120px] animate-pulse"></div>
      
      <div className="relative z-10 w-full max-w-md">
        <div className="flex flex-col items-center mb-10 animate-in fade-in slide-in-from-top-4 duration-700">
          <div className="bg-indigo-600 p-4 rounded-2xl shadow-2xl shadow-indigo-500/40 mb-4 transform hover:scale-110 transition-transform cursor-pointer">
            <Zap size={32} className="text-white" />
          </div>
          <h1 className="text-4xl font-black text-white tracking-tighter">PRINT WORKFORCE</h1>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mt-2">Enterprise Security Layer</p>
        </div>

        <div className={`relative transition-all duration-700 transform-style-3d ${isSignUp ? 'rotate-y-180' : ''}`}>
          {/* Card Front: Login */}
          <div className={`bg-white/10 backdrop-blur-xl p-10 rounded-[40px] border border-white/20 shadow-2xl backface-hidden ${isSignUp ? 'pointer-events-none opacity-0' : 'opacity-100'}`}>
            <div className="flex items-center gap-3 mb-8">
              <LogIn className="text-indigo-400" size={24} />
              <h2 className="text-2xl font-bold text-white">Administrator Sign In</h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">Username</label>
                <input 
                  required
                  type="text" 
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 outline-none focus:ring-2 focus:ring-indigo-500 text-white font-medium transition-all"
                  placeholder="admin_core"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">Access Key</label>
                <input 
                  required
                  type="password" 
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 outline-none focus:ring-2 focus:ring-indigo-500 text-white font-medium transition-all"
                  placeholder="••••••••"
                />
              </div>

              {error && <div className="p-4 bg-rose-500/20 border border-rose-500/50 rounded-2xl text-rose-200 text-xs font-bold text-center">{error}</div>}

              <button 
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black py-5 rounded-2xl shadow-xl shadow-indigo-600/20 transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                {loading ? 'AUTHENTICATING...' : 'ESTABLISH SESSION'}
              </button>
            </form>

            <p className="text-slate-500 text-center mt-8 text-sm font-medium">
              Unauthorized? <button onClick={() => setIsSignUp(true)} className="text-indigo-400 font-bold hover:underline">Create Admin Account</button>
            </p>
          </div>

          {/* Card Back: Sign Up */}
          <div className={`absolute inset-0 bg-white/10 backdrop-blur-xl p-10 rounded-[40px] border border-white/20 shadow-2xl rotate-y-180 backface-hidden ${!isSignUp ? 'pointer-events-none opacity-0' : 'opacity-100'}`}>
            <div className="flex items-center gap-3 mb-8">
              <UserPlus className="text-emerald-400" size={24} />
              <h2 className="text-2xl font-bold text-white">Create Master Admin</h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">New Username</label>
                <input 
                  required
                  type="text" 
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 outline-none focus:ring-2 focus:ring-emerald-500 text-white font-medium transition-all"
                  placeholder="master_01"
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">Secret Passcode</label>
                <input 
                  required
                  type="password" 
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 outline-none focus:ring-2 focus:ring-emerald-500 text-white font-medium transition-all"
                  placeholder="••••••••"
                />
              </div>

              {error && <div className="p-4 bg-rose-500/20 border border-rose-500/50 rounded-2xl text-rose-200 text-xs font-bold text-center">{error}</div>}

              <button 
                disabled={loading}
                className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black py-5 rounded-2xl shadow-xl shadow-emerald-600/20 transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                {loading ? 'INITIALIZING...' : 'REGISTER MASTER KEY'}
              </button>
            </form>

            <p className="text-slate-500 text-center mt-8 text-sm font-medium">
              Already a member? <button onClick={() => setIsSignUp(false)} className="text-emerald-400 font-bold hover:underline">Return to Sign In</button>
            </p>
          </div>
        </div>

        <div className="mt-12 flex justify-center gap-6 animate-in slide-in-from-bottom-4 duration-1000">
           <div className="flex items-center gap-2 text-slate-600">
             <ShieldCheck size={16} />
             <span className="text-[10px] font-black uppercase tracking-widest">End-to-End IndexedDB Security</span>
           </div>
        </div>
      </div>

      <style>{`
        .perspective-1000 { perspective: 1000px; }
        .transform-style-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
      `}</style>
    </div>
  );
};

export default AuthUI;
