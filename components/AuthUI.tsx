
import React, { useState } from 'react';
import { LogIn, UserPlus, ShieldCheck, Zap, Cpu, Activity, Layers } from 'lucide-react';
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
            passwordHash: password,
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
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 sm:p-6 lg:p-12 relative overflow-hidden perspective-1000">
      
      {/* Cinematic Background Image - Optimized for all screen aspect ratios */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <div 
          className="absolute inset-0 bg-cover bg-center bg-no-repeat w-full h-full scale-110 animate-subtle-zoom transition-transform duration-[30s]"
          style={{ 
            backgroundImage: `url('https://images.unsplash.com/photo-1621252037742-9907f904f4ec?auto=format&fit=crop&q=80&w=2070')`,
            filter: 'brightness(0.4) contrast(1.1) saturate(1.1)'
          }}
        />
        {/* Responsive Multi-Layered Overlays */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-950/80 to-indigo-950/60" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-indigo-500/10 via-transparent to-transparent opacity-40 sm:opacity-60" />
      </div>
      
      <div className="relative z-10 w-full max-w-6xl flex flex-col lg:flex-row items-center justify-center lg:justify-between gap-12 lg:gap-24">
        
        {/* Left Side: Branding (Hidden on small mobile to prioritize login form, but shown on Tablet/PC) */}
        <div className="flex-1 text-center lg:text-left hidden md:block animate-in fade-in slide-in-from-left-12 duration-1000">
          <div className="inline-flex items-center gap-3 px-6 py-2.5 bg-indigo-500/10 backdrop-blur-md border border-indigo-500/20 rounded-full mb-8">
            <Cpu size={16} className="text-indigo-400 animate-pulse" />
            <span className="text-[10px] font-black text-indigo-300 uppercase tracking-[0.3em]">AI-Driven Print Tech</span>
          </div>
          <h1 className="text-5xl lg:text-7xl font-black text-white tracking-tighter leading-[0.85] mb-6">
            BOSS<br/><span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-emerald-400">PRINT</span>
          </h1>
          <p className="text-slate-400 text-base lg:text-lg font-medium max-w-md leading-relaxed mb-10 opacity-70">
            Real-time control for modern print fleets. Monitor, manage, and optimize your entire workforce from any device.
          </p>
          
          <div className="hidden lg:grid grid-cols-3 gap-4 max-w-sm">
            <FeatureBox icon={<Activity size={18} />} label="Live" />
            <FeatureBox icon={<Zap size={18} />} label="Fast" />
            <FeatureBox icon={<Layers size={18} />} label="Pro" />
          </div>
        </div>

        {/* Mobile Header (Only visible on small mobile) */}
        <div className="md:hidden text-center mb-4 animate-in fade-in slide-in-from-top-4">
           <h1 className="text-4xl font-black text-white tracking-tighter">BOSS<span className="text-indigo-400">PRINT</span></h1>
           <p className="text-[8px] font-black text-slate-500 uppercase tracking-[0.4em] mt-2">Workforce Management</p>
        </div>

        {/* Auth Forms - Centered and responsive */}
        <div className="w-full max-w-md">
          <div className={`relative transition-all duration-700 transform-style-3d ${isSignUp ? 'rotate-y-180' : ''}`}>
            
            {/* Login Card */}
            <div className={`bg-slate-900/40 md:bg-slate-900/60 backdrop-blur-2xl p-8 sm:p-12 rounded-[36px] sm:rounded-[48px] border border-white/10 shadow-2xl backface-hidden ${isSignUp ? 'pointer-events-none opacity-0' : 'opacity-100'}`}>
              <div className="flex items-center gap-4 sm:gap-5 mb-8 sm:mb-12">
                <div className="w-12 h-12 sm:w-14 sm:h-14 bg-indigo-600 rounded-xl sm:rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-600/30 shrink-0">
                  <LogIn size={24} />
                </div>
                <div>
                  <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-none">Sign In</h2>
                  <p className="text-[9px] sm:text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mt-2">Access Print Control</p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-7">
                <AuthInput label="Administrator ID" value={username} onChange={setUsername} placeholder="admin_v5" />
                <AuthInput label="Access Key" type="password" value={password} onChange={setPassword} placeholder="••••••••" />

                {error && <div className="p-4 bg-rose-500/20 border border-rose-500/50 rounded-2xl text-rose-200 text-[10px] font-bold text-center animate-in shake-in">{error}</div>}

                <button 
                  disabled={loading}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-black py-5 sm:py-6 rounded-2xl shadow-xl shadow-indigo-600/20 transition-all active:scale-95 flex items-center justify-center gap-3 text-[10px] tracking-[0.3em] uppercase"
                >
                  {loading ? 'Booting...' : 'Enter Dashboard'}
                </button>
              </form>

              <p className="text-slate-500 text-center mt-10 sm:mt-12 text-[10px] font-black uppercase tracking-[0.2em]">
                First Time? <button onClick={() => setIsSignUp(true)} className="text-indigo-400 hover:text-indigo-300 transition-colors">Request ID</button>
              </p>
            </div>

            {/* Sign Up Card */}
            <div className={`absolute inset-0 bg-slate-900/40 md:bg-slate-900/60 backdrop-blur-2xl p-8 sm:p-12 rounded-[36px] sm:rounded-[48px] border border-white/10 shadow-2xl rotate-y-180 backface-hidden ${!isSignUp ? 'pointer-events-none opacity-0' : 'opacity-100'}`}>
              <div className="flex items-center gap-4 sm:gap-5 mb-8 sm:mb-12">
                <div className="w-12 h-12 sm:w-14 sm:h-14 bg-emerald-600 rounded-xl sm:rounded-2xl flex items-center justify-center text-white shadow-xl shadow-emerald-600/30 shrink-0">
                  <UserPlus size={24} />
                </div>
                <div>
                  <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-none">Provision</h2>
                  <p className="text-[9px] sm:text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mt-2">Add New Terminal Node</p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-7">
                <AuthInput label="Target Node ID" value={username} onChange={setUsername} placeholder="operator_pro" />
                <AuthInput label="Secure Secret" type="password" value={password} onChange={setPassword} placeholder="••••••••" />

                {error && <div className="p-4 bg-rose-500/20 border border-rose-500/50 rounded-2xl text-rose-200 text-[10px] font-bold text-center">{error}</div>}

                <button 
                  disabled={loading}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black py-5 sm:py-6 rounded-2xl shadow-xl shadow-emerald-600/20 transition-all active:scale-95 flex items-center justify-center gap-3 text-[10px] tracking-[0.3em] uppercase"
                >
                  {loading ? 'Initializing...' : 'Sync Node'}
                </button>
              </form>

              <p className="text-slate-500 text-center mt-10 sm:mt-12 text-[10px] font-black uppercase tracking-[0.2em]">
                Has Profile? <button onClick={() => setIsSignUp(false)} className="text-emerald-400 hover:text-emerald-300 transition-colors">Return Login</button>
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-6 sm:bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-4 opacity-30">
         <ShieldCheck size={12} className="text-slate-400" />
         <span className="text-[8px] font-black uppercase tracking-[0.4em] text-slate-400 text-center">Protected Enterprise Gateway • v5.3.1</span>
      </div>

      <style>{`
        .perspective-1000 { perspective: 2000px; }
        .transform-style-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
        @keyframes subtle-zoom {
          0% { transform: scale(1.05); }
          50% { transform: scale(1.15); }
          100% { transform: scale(1.05); }
        }
        .animate-subtle-zoom { animation: subtle-zoom 45s ease-in-out infinite; }
        @keyframes shake-in {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .animate-in.shake-in { animation: shake-in 0.4s ease-in-out; }
      `}</style>
    </div>
  );
};

const FeatureBox: React.FC<{ icon: React.ReactNode, label: string }> = ({ icon, label }) => (
  <div className="p-4 bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl text-center flex flex-col items-center">
    <div className="text-indigo-400 group-hover:scale-110 transition-transform mb-2">{icon}</div>
    <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">{label}</p>
  </div>
);

const AuthInput: React.FC<{ label: string, type?: string, value: string, onChange: (v: string) => void, placeholder: string }> = ({ label, type = 'text', value, onChange, placeholder }) => (
  <div className="group">
    <label className="block text-[9px] font-black text-slate-500 uppercase mb-2 sm:mb-3 ml-4 tracking-[0.2em] group-focus-within:text-indigo-400 transition-colors">{label}</label>
    <input 
      required
      type={type} 
      value={value}
      onChange={e => onChange(e.target.value)}
      className="w-full bg-slate-950/40 border border-white/10 rounded-[20px] sm:rounded-[24px] px-6 sm:px-8 py-4 sm:py-5 outline-none focus:ring-2 focus:ring-indigo-500/40 focus:bg-slate-900/80 focus:border-indigo-500/40 text-white font-bold transition-all placeholder:text-white/5 text-sm"
      placeholder={placeholder}
    />
  </div>
);

export default AuthUI;
