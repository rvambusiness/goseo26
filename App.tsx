
import React, { useState, useRef, useEffect } from 'react';
import { ToolType, GEOAnalysisResult, User, ToolConfig, AnalysisInput, ContactMessage } from './types';
import { TOOLS, PACKAGES } from './constants';
import { analyzeContent } from './services/geminiService';
import { authService } from './services/authService';
import ResultView from './components/ResultView';
import StudyGuide from './components/StudyGuide';
import ToolWorkspace from './components/ToolWorkspace';

type PageState = 'LANDING' | 'TOOL_DETAIL' | 'DASHBOARD' | 'TOOL_WORKSPACE' | 'AUTH' | 'STUDY' | 'ADMIN_USERS';
type AuthMode = 'LOGIN' | 'SIGNUP' | 'VERIFY_PENDING';
type AdminTab = 'REGISTRY' | 'INBOX';

const GOOGLE_CLIENT_ID = "711895697421-uc9lmigtcmn5b0fuhde784aeoe4s1h2c.apps.googleusercontent.com"; 

const Logo: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-16 h-16 text-xl'
  };

  return (
    <div className={`relative rounded-full overflow-hidden flex shadow-lg ${sizeClasses[size]}`}>
      <div className="w-1/2 h-full bg-[#1e40af]"></div>
      <div className="w-1/2 h-full bg-[#ea580c]"></div>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="bg-white/90 backdrop-blur-sm rounded-full p-1.5 shadow-sm">
          <i className="fas fa-lightbulb text-gray-800"></i>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [page, setPage] = useState<PageState>('LANDING');
  const [authMode, setAuthMode] = useState<AuthMode>('LOGIN');
  const [activeToolId, setActiveToolId] = useState<ToolType | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<GEOAnalysisResult | null>(null);
  const [user, setUser] = useState<User | null>(authService.getCurrentUser());
  const [authEmail, setAuthEmail] = useState('');
  
  // Admin Demo Form State
  const [demoName, setDemoName] = useState('');
  const [demoEmail, setDemoEmail] = useState('');
  const [demoCredits, setDemoCredits] = useState(25);
  const [adminTab, setAdminTab] = useState<AdminTab>('REGISTRY');

  // Contact Form State
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactHoneypot, setContactHoneypot] = useState('');
  const [isSubmittingContact, setIsSubmittingContact] = useState(false);
  const [contactSuccess, setContactSuccess] = useState(false);

  const resultsEndRef = useRef<HTMLDivElement>(null);
  const googleBtnRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result && resultsEndRef.current) {
      resultsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [result]);

  useEffect(() => {
    if (page === 'AUTH' && authMode === 'LOGIN' && !user) {
      const initGoogle = () => {
        const google = (window as any).google;
        if (!google || !google.accounts) {
          setTimeout(initGoogle, 200);
          return;
        }

        try {
          google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: handleGoogleResponse,
            use_fedcm: false
          });

          if (googleBtnRef.current) {
            google.accounts.id.renderButton(googleBtnRef.current, {
              theme: 'outline',
              size: 'large',
              width: googleBtnRef.current.clientWidth || 320,
              shape: 'pill',
              text: 'continue_with',
            });
          }
        } catch (err) {
          console.error("GIS Initialization failed:", err);
        }
      };
      
      const timer = setTimeout(initGoogle, 100);
      return () => clearTimeout(timer);
    }
  }, [page, user, authMode]);

  const handleGoogleResponse = (response: any) => {
    const loggedInUser = authService.loginWithGoogle(response.credential);
    if (loggedInUser) {
      setUser(loggedInUser);
      setPage('DASHBOARD');
    } else {
      alert("Authentication failed. Identity verification mismatch.");
    }
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    setPage('LANDING');
  };

  const handleCreateDemoAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const res = authService.createDemoAccount(demoName, demoEmail, demoCredits);
    alert(res.message);
    setDemoName('');
    setDemoEmail('');
    setDemoCredits(25);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (contactHoneypot) return; // Silent discard for bots
    
    setIsSubmittingContact(true);
    setTimeout(() => {
      authService.submitContact(contactName, contactEmail, contactSubject, contactMessage);
      setIsSubmittingContact(false);
      setContactSuccess(true);
      setContactName('');
      setContactEmail('');
      setContactSubject('');
      setContactMessage('');
      setTimeout(() => setContactSuccess(false), 5000);
    }, 1500);
  };

  const handleAnalyze = async (input: AnalysisInput) => {
    if (!activeToolId) return;
    if (user && user.credits <= 0 && user.role !== 'ADMIN') {
      alert("Neural tier exhausted. Contact administrator for credit injection.");
      return;
    }

    setIsAnalyzing(true);
    setResult(null);
    try {
      const response = await analyzeContent(activeToolId, input);
      setResult(response);
      if (user && user.role !== 'ADMIN') {
        authService.updateUserCredits(user.id, -1);
        setUser(authService.getCurrentUser());
      }
    } catch (error) {
      console.error("Analysis failed:", error);
      alert("Neural processing failed. The engine is experiencing high load.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const currentTool = TOOLS.find(t => t.id === activeToolId);

  const renderHeader = () => {
    if (page === 'TOOL_WORKSPACE' && activeToolId === 'Tracer') return null;

    return (
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-gray-100 px-8 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setPage('LANDING')}>
          <Logo size="sm" />
          <div className="flex flex-col -space-y-1">
            <span className="text-xl font-black text-gray-900 tracking-tighter uppercase leading-none">GOSEO</span>
            <span className="text-[10px] font-bold text-gray-400 tracking-tight uppercase">Labs</span>
          </div>
        </div>
        <div className="flex items-center gap-8">
          <button onClick={() => setPage('LANDING')} className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-600 hover:text-gray-900 transition-colors">Home</button>
          <button onClick={() => setPage('STUDY')} className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 hover:text-[#1e40af] transition-colors">Documentation</button>
          {user ? (
            <div className="flex items-center gap-6">
              {user.role === 'ADMIN' && (
                <button onClick={() => setPage('ADMIN_USERS')} className="text-[10px] font-black uppercase tracking-[0.2em] text-[#ea580c] flex items-center gap-2 px-4 py-2 bg-orange-50 rounded-lg">
                  <i className="fas fa-users-cog"></i> Admin Hub
                </button>
              )}
              <button onClick={() => setPage('DASHBOARD')} className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-600 hover:text-gray-900">Dashboard</button>
              <div className="flex items-center gap-3 pl-4 border-l border-gray-100">
                <div className="text-right hidden sm:block">
                  <p className="text-[9px] font-black uppercase tracking-widest text-gray-400 leading-none">{user.name || user.email}</p>
                  <p className="text-xs font-black text-[#ea580c] uppercase">{user.role === 'ADMIN' ? 'UNLIMITED' : `${user.credits} CR`}</p>
                </div>
                <button onClick={handleLogout} className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center hover:bg-red-50 hover:text-red-600 transition-all shadow-sm">
                  <i className="fas fa-sign-out-alt text-xs"></i>
                </button>
              </div>
            </div>
          ) : (
            <button onClick={() => { setPage('AUTH'); setAuthMode('LOGIN'); }} className="bg-[#1e40af] text-white px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#1e3a8a] transition-all shadow-lg shadow-blue-100">Sign In</button>
          )}
        </div>
      </nav>
    );
  };

  const renderAuth = () => {
    if (authMode === 'VERIFY_PENDING') {
      return (
        <div className="max-w-md mx-auto my-32 bg-white p-12 sm:p-16 rounded-[4rem] shadow-3xl border border-gray-50 text-center animate-fadeIn">
          <div className="w-24 h-24 bg-orange-50 rounded-full flex items-center justify-center text-[#ea580c] text-4xl mx-auto mb-10">
            <i className="fas fa-envelope-open-text"></i>
          </div>
          <h2 className="text-3xl font-black text-gray-900 mb-4 tracking-tighter uppercase">Identity Signal</h2>
          <p className="text-gray-400 font-medium mb-10 leading-relaxed text-sm">Protocol registry sent to <span className="font-bold text-[#1e40af]">{authEmail}</span>.</p>
          <button 
            onClick={() => { authService.verifyEmail(authEmail); setAuthMode('LOGIN'); alert("Identity verified."); }}
            className="w-full bg-[#1e40af] text-white font-black py-6 rounded-2xl uppercase tracking-widest shadow-2xl transition-all"
          >
            Acknowledge Identity
          </button>
        </div>
      );
    }

    return (
      <div className="max-w-md mx-auto my-12 bg-white p-8 sm:p-16 rounded-[4rem] shadow-3xl border border-gray-50 text-center animate-fadeIn">
         <div className="flex justify-center mb-8"><Logo size="lg" /></div>
         <h2 className="text-4xl font-black text-gray-900 mb-2 tracking-tighter uppercase">{authMode === 'LOGIN' ? 'Access Lab' : 'Register protocol'}</h2>
         <p className="text-gray-400 font-medium mb-10 uppercase tracking-widest text-[10px]">Secure Neural Authentication Suite</p>
         
         <div className="space-y-8">
            {authMode === 'LOGIN' && (
              <>
                <div className="w-full flex justify-center items-center">
                  <div ref={googleBtnRef} id="google-login-btn" className="w-full min-h-[50px] overflow-hidden rounded-full border border-gray-200 shadow-sm"></div>
                </div>

                <div className="relative py-2">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-100"></div></div>
                  <div className="relative flex justify-center text-[9px] font-black uppercase"><span className="px-4 bg-white text-gray-300 tracking-widest">Or Legacy Registry</span></div>
                </div>
              </>
            )}

            <form onSubmit={(e) => {
              e.preventDefault();
              const form = e.target as any;
              if (authMode === 'SIGNUP') {
                const res = authService.signup(form.fullname.value, form.email.value, form.password.value);
                if (res.success) {
                  setAuthEmail(form.email.value);
                  setAuthMode('VERIFY_PENDING');
                } else {
                  alert(res.message);
                }
              } else {
                const res = authService.login(form.email.value, form.password.value);
                if (res.user) {
                  setUser(res.user);
                  setPage('DASHBOARD');
                } else {
                  alert(res.message);
                }
              }
            }} className="space-y-5">
                {authMode === 'SIGNUP' && (
                  <div className="text-left">
                    <label className="block text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 px-2">Entity Name</label>
                    <input name="fullname" type="text" required placeholder="Full Name" className="w-full px-8 py-5 bg-[#F8F9FF] rounded-2xl outline-none font-medium shadow-inner border border-transparent focus:border-blue-100 transition-all" />
                  </div>
                )}
                <div className="text-left">
                  <label className="block text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 px-2">Registry Email</label>
                  <input name="email" type="email" required placeholder="admin@goseo.com" className="w-full px-8 py-5 bg-[#F8F9FF] rounded-2xl outline-none font-medium shadow-inner border border-transparent focus:border-blue-100 transition-all" />
                </div>
                <div className="text-left">
                  <label className="block text-[10px] font-black uppercase text-gray-400 tracking-widest mb-2 px-2">Access Key</label>
                  <input name="password" type="password" required placeholder="••••••••" className="w-full px-8 py-5 bg-[#F8F9FF] rounded-2xl outline-none font-medium shadow-inner border border-transparent focus:border-blue-100 transition-all" />
                </div>
                <button type="submit" className="w-full bg-gray-900 text-white font-black py-6 rounded-2xl uppercase tracking-widest shadow-2xl hover:bg-black transition-all">
                  {authMode === 'LOGIN' ? 'Enter Suite' : 'Deploy Protocol'}
                </button>
            </form>

            <button 
              onClick={() => setAuthMode(authMode === 'LOGIN' ? 'SIGNUP' : 'LOGIN')}
              className="text-[10px] font-black text-gray-400 uppercase tracking-widest hover:text-[#1e40af] transition-colors"
            >
              {authMode === 'LOGIN' ? "Need Protocol? Setup Identity" : "Member? Return"}
            </button>
         </div>
      </div>
    );
  };

  const renderFooter = () => {
    if (page === 'TOOL_WORKSPACE' && activeToolId === 'Tracer') return null;
    return (
      <footer className="bg-white border-t border-gray-100 py-16 px-8 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-12 text-center md:text-left">
          <div className="flex items-center gap-4">
            <Logo size="sm" />
            <div className="flex flex-col -space-y-1">
              <span className="font-black text-gray-900 tracking-tighter uppercase leading-none">GOSEO</span>
              <span className="text-xs font-bold text-gray-400">Labs</span>
            </div>
          </div>
          <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest">© 2024 GOSEO Labs. Neural Optimization Suite.</p>
          <div className="flex gap-8 text-gray-400 text-xl">
            <i className="fab fa-twitter hover:text-[#ea580c] cursor-pointer transition-colors"></i>
            <i className="fab fa-linkedin hover:text-[#1e40af] cursor-pointer transition-colors"></i>
            <i className="fab fa-github hover:text-gray-900 cursor-pointer transition-colors"></i>
          </div>
        </div>
      </footer>
    );
  };

  const renderAdminTabContent = () => {
    if (adminTab === 'REGISTRY') {
      return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 animate-fadeIn">
          <div className="lg:col-span-2 bg-white rounded-[3rem] shadow-3xl border border-gray-50 overflow-hidden">
            <div className="p-8 border-b border-gray-50 flex justify-between items-center">
               <h3 className="text-sm font-black uppercase tracking-widest text-gray-400 italic">Active Identities</h3>
               <span className="text-[10px] font-black text-[#ea580c] bg-orange-50 px-3 py-1 rounded-full uppercase">{authService.getUsers().length} PROTOCOLS</span>
            </div>
            <table className="w-full text-left">
              <thead className="bg-[#F8F9FF] border-b border-gray-100"><tr className="text-[9px] font-black text-gray-400 uppercase tracking-widest"><th className="px-10 py-6">Identity</th><th className="px-10 py-6">Tier</th><th className="px-10 py-6">Credits</th><th className="px-10 py-6 text-right">Action</th></tr></thead>
              <tbody className="divide-y divide-gray-50">
                {authService.getUsers().map(u => (
                  <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-10 py-6"><div className="flex items-center gap-4"><div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center text-xs font-black uppercase">{u.name?.[0] || u.email[0]}</div><div><p className="font-black text-gray-900 text-sm uppercase tracking-tight">{u.name || 'Anonymous'}</p><p className="text-[10px] text-gray-400 font-bold">{u.email}</p></div></div></td>
                    <td className="px-10 py-6"><span className={`px-4 py-1 rounded-full text-[9px] font-black tracking-widest uppercase ${u.role === 'ADMIN' ? 'bg-indigo-600 text-white' : 'bg-blue-100 text-[#1e40af]'}`}>{u.tier}</span></td>
                    <td className="px-10 py-6 font-black text-gray-900">{u.credits}</td>
                    <td className="px-10 py-6 text-right"><button onClick={() => { authService.toggleSuspension(u.id); setUser(authService.getCurrentUser()); }} className="bg-red-50 text-red-600 px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all">{u.isSuspended ? 'Restore' : 'Suspend'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-gray-900 rounded-[3rem] p-12 text-white shadow-2xl space-y-10 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-5"><i className="fas fa-flask text-9xl"></i></div>
            <h3 className="text-2xl font-black uppercase tracking-tighter italic text-[#ea580c]">Demo Account Forge</h3>
            <p className="text-xs text-gray-400 leading-relaxed font-medium">Generate pre-verified identities for demonstrations. Access keys are defaulted to <span className="text-white font-bold">demo_password_123</span>.</p>
            
            <form onSubmit={handleCreateDemoAccount} className="space-y-6 relative z-10">
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase tracking-widest text-gray-500">Identity Name</label>
                <input value={demoName} onChange={(e) => setDemoName(e.target.value)} required placeholder="Ex: Client X" className="w-full bg-white/5 border border-white/10 p-5 rounded-2xl outline-none focus:border-indigo-500 transition-all font-bold text-sm" />
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase tracking-widest text-gray-500">Demo Email</label>
                <input value={demoEmail} onChange={(e) => setDemoEmail(e.target.value)} required type="email" placeholder="demo@client.com" className="w-full bg-white/5 border border-white/10 p-5 rounded-2xl outline-none focus:border-indigo-500 transition-all font-bold text-sm" />
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase tracking-widest text-gray-500">Initial Credits</label>
                <input value={demoCredits} onChange={(e) => setDemoCredits(parseInt(e.target.value))} required type="number" className="w-full bg-white/5 border border-white/10 p-5 rounded-2xl outline-none focus:border-indigo-500 transition-all font-bold text-sm" />
              </div>
              <button type="submit" className="w-full bg-[#ea580c] text-white font-black py-6 rounded-2xl uppercase tracking-widest hover:bg-orange-600 transition-all shadow-xl shadow-orange-900/20">
                Generate Protocol
              </button>
            </form>
          </div>
        </div>
      );
    }

    if (adminTab === 'INBOX') {
      const messages = authService.getMessages();
      return (
        <div className="space-y-10 animate-fadeIn">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {messages.length === 0 ? (
              <div className="col-span-full py-32 text-center bg-white rounded-[3rem] border border-dashed border-gray-200">
                <i className="fas fa-inbox text-5xl text-gray-100 mb-6"></i>
                <p className="text-gray-400 font-black uppercase tracking-widest text-xs">Neural Inbox is currently silent.</p>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`bg-white p-10 rounded-[3rem] border shadow-sm transition-all group relative overflow-hidden ${m.isRead ? 'border-gray-50 opacity-80' : 'border-[#ea580c] shadow-orange-50'}`}>
                  {!m.isRead && <div className="absolute top-0 right-0 px-6 py-2 bg-[#ea580c] text-white text-[9px] font-black uppercase tracking-widest rounded-bl-2xl">New Signal</div>}
                  <div className="space-y-6">
                    <div>
                      <h4 className="font-black text-gray-900 uppercase tracking-tighter text-xl truncate">{m.subject}</h4>
                      <p className="text-[10px] font-black text-[#1e40af] uppercase tracking-widest">{m.name} <span className="text-gray-300 mx-2">|</span> {m.email}</p>
                    </div>
                    <p className="text-gray-500 text-sm leading-relaxed line-clamp-4 italic">"{m.message}"</p>
                    <div className="pt-6 border-t border-gray-50 flex justify-between items-center">
                       <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{new Date(m.timestamp).toLocaleString()}</span>
                       <div className="flex gap-4">
                         {!m.isRead && (
                           <button onClick={() => { authService.markMessageRead(m.id); setAdminTab('INBOX'); }} className="text-[#ea580c] hover:text-orange-700 transition-colors"><i className="fas fa-check-double"></i></button>
                         )}
                         <button onClick={() => { authService.deleteMessage(m.id); setAdminTab('INBOX'); }} className="text-red-300 hover:text-red-600 transition-colors"><i className="fas fa-trash"></i></button>
                       </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-[#F8F9FF] font-sans selection:bg-[#ea580c]/20 selection:text-[#ea580c] flex flex-col">
      {renderHeader()}
      <main className="flex-grow">
        {page === 'LANDING' && (
           <div className="pb-24 animate-fadeIn">
             {/* HERO SECTION */}
             <section className="text-center py-32 sm:py-48 bg-gradient-to-b from-white to-[#F8F9FF] relative overflow-hidden">
               <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
                 <div className="absolute top-10 left-10 w-96 h-96 bg-blue-100 rounded-full blur-[100px]"></div>
                 <div className="absolute bottom-10 right-10 w-96 h-96 bg-orange-100 rounded-full blur-[100px]"></div>
               </div>
               <div className="max-w-6xl mx-auto px-8 relative z-10">
                 <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-orange-50 text-[#ea580c] text-[10px] font-black uppercase tracking-[0.2em] mb-12 border border-orange-100 shadow-sm animate-bounce">
                   <i className="fas fa-bolt"></i> Final Neural SERP Protocol
                 </div>
                 <h1 className="text-7xl sm:text-[10rem] font-black text-gray-900 mb-10 leading-[0.8] tracking-tighter uppercase drop-shadow-sm">
                   Master the <br/>
                   <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#1e40af] to-[#ea580c]">Neural Web</span>.
                 </h1>
                 <p className="text-2xl text-gray-500 font-medium mb-16 max-w-3xl mx-auto leading-relaxed italic px-4">
                   Traditional indexing is dead. We provide the elite auditing toolkit for AI-First visibility, AEO optimization, and semantic authority building.
                 </p>
                 <div className="flex flex-col sm:flex-row justify-center gap-8">
                   <button onClick={() => { if(user) { setPage('DASHBOARD'); } else { setPage('AUTH'); } }} className="px-16 py-7 bg-[#1e40af] text-white rounded-[2.5rem] font-black uppercase tracking-[0.2em] shadow-3xl shadow-blue-200 hover:scale-105 active:scale-95 transition-all text-xs">
                     Initialize Suite
                   </button>
                   <a href="#features" className="px-16 py-7 bg-white border-2 border-gray-100 text-gray-900 rounded-[2.5rem] font-black uppercase tracking-[0.2em] hover:bg-gray-50 transition-all text-xs shadow-sm">
                     Feature Showcase
                   </a>
                 </div>
               </div>
             </section>

             {/* FEATURE SHOWCASE */}
             <section id="features" className="max-w-7xl mx-auto px-8 py-32 space-y-24">
                <div className="flex flex-col md:flex-row justify-between items-end gap-12">
                   <div className="space-y-6">
                      <h2 className="text-6xl font-black text-gray-900 tracking-tighter uppercase italic">The Neural Stack</h2>
                      <div className="h-2 w-32 bg-gradient-to-r from-[#1e40af] to-[#ea580c] rounded-full"></div>
                   </div>
                   <p className="text-gray-400 font-black uppercase tracking-widest text-[10px] max-w-sm text-right">Proprietary auditing agents designed for Gemini, Perplexity, and GPT-powered search systems.</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
                   {TOOLS.map((tool, i) => (
                     <div key={tool.id} className="group bg-white p-12 rounded-[4rem] border border-gray-50 shadow-sm hover:shadow-3xl hover:-translate-y-4 transition-all relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-10 opacity-[0.03] group-hover:opacity-[0.1] transition-opacity"><i className={`fas ${tool.icon} text-[10rem]`}></i></div>
                        <div className="w-20 h-20 bg-[#F8F9FF] rounded-[2rem] flex items-center justify-center text-gray-400 mb-10 group-hover:bg-[#1e40af] group-hover:text-white transition-all shadow-inner">
                           <i className={`fas ${tool.icon} text-2xl`}></i>
                        </div>
                        <h3 className="text-3xl font-black text-gray-900 mb-3 uppercase tracking-tighter">{tool.name}</h3>
                        <p className="text-[10px] font-black text-[#ea580c] uppercase tracking-widest mb-8">{tool.tagline}</p>
                        <p className="text-gray-400 font-medium leading-relaxed mb-10 text-sm italic">{tool.description}</p>
                        <div className="pt-8 border-t border-gray-50 flex justify-between items-center">
                           <span className="text-[9px] font-black text-gray-300 uppercase tracking-widest">MIN TIER: {tool.minTier}</span>
                           <i className="fas fa-plus text-[#1e40af] group-hover:rotate-90 transition-transform"></i>
                        </div>
                     </div>
                   ))}
                </div>
             </section>

             {/* PRICING SECTION */}
             <section className="bg-gray-900 py-32 px-8 text-white relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-full opacity-5">
                   <div className="grid grid-cols-20 h-full w-full">
                      {Array.from({length: 100}).map((_, i) => <div key={i} className="border border-white/10 aspect-square"></div>)}
                   </div>
                </div>
                <div className="max-w-7xl mx-auto relative z-10">
                   <div className="text-center mb-24 space-y-6">
                      <h2 className="text-6xl font-black uppercase tracking-tighter italic">Investment Protocols</h2>
                      <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">Choose your optimization bandwidth</p>
                   </div>
                   
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                      {PACKAGES.map((pkg) => (
                        <div key={pkg.id} className={`p-16 rounded-[4.5rem] flex flex-col relative overflow-hidden transition-all group hover:-translate-y-2 ${pkg.tier === 'PRO' ? 'bg-white text-gray-900 shadow-2xl scale-105' : 'bg-white/5 border border-white/10'}`}>
                           {pkg.tier === 'PRO' && <div className="absolute top-0 left-0 w-full h-2 bg-[#ea580c]"></div>}
                           <h3 className="text-3xl font-black uppercase tracking-tighter mb-4 italic">{pkg.name}</h3>
                           <div className="flex items-baseline gap-2 mb-10">
                              <span className="text-6xl font-black tracking-tighter">${pkg.price}</span>
                              <span className="text-xs font-bold text-gray-400 uppercase">/ Month</span>
                           </div>
                           <p className="text-[10px] font-black text-[#ea580c] uppercase tracking-widest mb-10">{pkg.credits} Neural Credits/Mo</p>
                           <ul className="space-y-6 mb-16 flex-grow">
                              {pkg.features.map((feat, i) => (
                                <li key={i} className="flex items-center gap-4 text-sm font-medium opacity-80">
                                   <i className="fas fa-check text-[#1e40af] text-xs"></i>
                                   {feat}
                                </li>
                              ))}
                           </ul>
                           <button onClick={() => setPage('AUTH')} className={`w-full py-6 rounded-2xl font-black uppercase tracking-widest text-xs transition-all ${pkg.tier === 'PRO' ? 'bg-[#1e40af] text-white shadow-xl shadow-blue-100 hover:bg-blue-800' : 'bg-white/10 text-white hover:bg-white/20'}`}>
                              Deploy Plan
                           </button>
                        </div>
                      ))}
                   </div>
                </div>
             </section>

             {/* CONTACT SECTION */}
             <section className="max-w-6xl mx-auto px-8 py-32 grid grid-cols-1 lg:grid-cols-2 gap-24 items-center">
                <div className="space-y-12">
                   <div className="space-y-6">
                      <h2 className="text-6xl font-black text-gray-900 tracking-tighter uppercase italic">Neural <br/><span className="text-[#ea580c]">Inquiry</span></h2>
                      <div className="h-2 w-32 bg-gray-900 rounded-full"></div>
                   </div>
                   <p className="text-xl text-gray-400 font-medium leading-relaxed italic">
                      Need custom training or enterprise-level integration? Send a protocol signal directly to our lab engineers.
                   </p>
                   <div className="space-y-8">
                      <div className="flex items-center gap-8 group">
                         <div className="w-16 h-16 bg-white shadow-xl rounded-[1.5rem] flex items-center justify-center text-[#1e40af] group-hover:scale-110 transition-all">
                            <i className="fas fa-location-dot"></i>
                         </div>
                         <div>
                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-300 mb-1">Global HQ</p>
                            <p className="font-bold text-gray-900">Digital Node 414, Neural Valley</p>
                         </div>
                      </div>
                      <div className="flex items-center gap-8 group">
                         <div className="w-16 h-16 bg-white shadow-xl rounded-[1.5rem] flex items-center justify-center text-[#ea580c] group-hover:scale-110 transition-all">
                            <i className="fas fa-paper-plane"></i>
                         </div>
                         <div>
                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-300 mb-1">Direct Signal</p>
                            <p className="font-bold text-gray-900">lab@goseo.digital</p>
                         </div>
                      </div>
                   </div>
                </div>
                
                <div className="bg-white p-12 sm:p-16 rounded-[4.5rem] shadow-3xl border border-gray-50 relative">
                   {contactSuccess ? (
                     <div className="py-24 text-center space-y-8 animate-fadeIn">
                        <div className="w-24 h-24 bg-green-50 text-green-500 rounded-full flex items-center justify-center text-4xl mx-auto shadow-inner"><i className="fas fa-check-double"></i></div>
                        <h3 className="text-3xl font-black uppercase tracking-tighter">Signal Received</h3>
                        <p className="text-gray-400 font-medium italic">Our neural engineers will interpret your inquiry shortly.</p>
                        <button onClick={() => setContactSuccess(false)} className="text-[10px] font-black uppercase tracking-widest text-[#1e40af] border-b border-[#1e40af] pb-1">Reset Uplink</button>
                     </div>
                   ) : (
                     <form onSubmit={handleContactSubmit} className="space-y-8">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                           <div className="space-y-2">
                              <label className="text-[9px] font-black uppercase tracking-widest text-gray-300 ml-2">Identity</label>
                              <input value={contactName} onChange={(e) => setContactName(e.target.value)} required placeholder="Name" className="w-full px-8 py-5 bg-[#F8F9FF] rounded-2xl outline-none font-bold text-sm shadow-inner border border-transparent focus:border-blue-100 transition-all" />
                           </div>
                           <div className="space-y-2">
                              <label className="text-[9px] font-black uppercase tracking-widest text-gray-300 ml-2">Email</label>
                              <input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} required type="email" placeholder="email@node.com" className="w-full px-8 py-5 bg-[#F8F9FF] rounded-2xl outline-none font-bold text-sm shadow-inner border border-transparent focus:border-blue-100 transition-all" />
                           </div>
                        </div>
                        <div className="space-y-2">
                           <label className="text-[9px] font-black uppercase tracking-widest text-gray-300 ml-2">Subject</label>
                           <input value={contactSubject} onChange={(e) => setContactSubject(e.target.value)} required placeholder="Neural Integration / Custom Plan" className="w-full px-8 py-5 bg-[#F8F9FF] rounded-2xl outline-none font-bold text-sm shadow-inner border border-transparent focus:border-blue-100 transition-all" />
                        </div>
                        <div className="space-y-2">
                           <label className="text-[9px] font-black uppercase tracking-widest text-gray-300 ml-2">Inquiry</label>
                           <textarea value={contactMessage} onChange={(e) => setContactMessage(e.target.value)} required placeholder="Detailed message protocol..." className="w-full h-40 px-8 py-6 bg-[#F8F9FF] rounded-2xl outline-none font-bold text-sm shadow-inner border border-transparent focus:border-blue-100 transition-all" />
                        </div>
                        
                        {/* Honeypot Spam Control */}
                        <input type="text" value={contactHoneypot} onChange={(e) => setContactHoneypot(e.target.value)} className="hidden" aria-hidden="true" />
                        
                        <div className="flex items-center gap-4 bg-blue-50/50 p-4 rounded-xl border border-blue-100">
                           <input type="checkbox" required className="w-5 h-5 accent-[#1e40af]" />
                           <p className="text-[10px] font-black uppercase tracking-widest text-[#1e40af]">I verify my humanity through neural validation</p>
                        </div>
                        
                        <button type="submit" disabled={isSubmittingContact} className="w-full bg-gray-900 text-white font-black py-7 rounded-2xl uppercase tracking-widest hover:bg-black transition-all shadow-2xl disabled:opacity-50 flex items-center justify-center gap-4">
                           {isSubmittingContact ? (
                             <><i className="fas fa-spinner fa-spin"></i> Dispatching...</>
                           ) : (
                             <><i className="fas fa-paper-plane"></i> Send Signal</>
                           )}
                        </button>
                     </form>
                   )}
                </div>
             </section>
           </div>
        )}
        {page === 'TOOL_DETAIL' && (
          <div className="animate-fadeIn py-24 px-8 max-w-6xl mx-auto space-y-24">
            <header className="flex flex-col md:flex-row gap-20 items-start">
              <div className="flex-grow space-y-10">
                <button onClick={() => setPage('LANDING')} className="text-[10px] font-black text-[#1e40af] uppercase tracking-[0.2em] flex items-center gap-3 hover:gap-6 transition-all"><i className="fas fa-arrow-left"></i> Suite Modules</button>
                {currentTool && (
                  <>
                    <div className="w-24 h-24 bg-[#1e40af] rounded-[2.5rem] flex items-center justify-center text-white text-5xl shadow-3xl shadow-blue-100"><i className={`fas ${currentTool.icon}`}></i></div>
                    <h1 className="text-8xl font-black text-gray-900 leading-[0.85] tracking-tighter uppercase">{currentTool.name}</h1>
                    <div className="flex items-center gap-4"><div className="h-1 w-12 bg-[#ea580c] rounded-full"></div><p className="text-2xl font-bold text-gray-400 italic">{currentTool.tagline}</p></div>
                    <p className="text-2xl text-gray-500 font-medium leading-relaxed">{currentTool.description}</p>
                    <div className="flex flex-col sm:flex-row gap-6 pt-8">
                      <button onClick={() => { if (user) { setPage('TOOL_WORKSPACE'); setResult(null); } else { setPage('AUTH'); } }} className="px-12 py-6 bg-gray-900 text-white rounded-[2rem] font-black uppercase tracking-widest shadow-2xl hover:scale-105 transition-all">Enter Workspace</button>
                      <button onClick={() => setPage('STUDY')} className="px-12 py-6 bg-white border-2 border-gray-100 text-gray-900 rounded-[2rem] font-black uppercase tracking-widest hover:bg-gray-50 transition-all">Documentation</button>
                    </div>
                  </>
                )}
              </div>
            </header>
          </div>
        )}
        {page === 'DASHBOARD' && (
          <div className="space-y-20 py-16 px-8 max-w-7xl mx-auto animate-fadeIn">
            <header className="flex justify-between items-end"><div className="space-y-4"><h1 className="text-7xl font-black text-gray-900 tracking-tighter uppercase">Lab Workspace</h1><p className="text-xl text-gray-400 font-medium uppercase tracking-widest text-xs">Proprietary neural agents ready for audit deployment.</p></div></header>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
              {TOOLS.map(tool => (
                <div key={tool.id} onClick={() => { setActiveToolId(tool.id); setPage('TOOL_WORKSPACE'); setResult(null); }} className="bg-white p-10 rounded-[3rem] border border-gray-100 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all cursor-pointer group">
                  <div className="w-14 h-14 bg-[#F8F9FF] rounded-[1.5rem] flex items-center justify-center text-gray-400 mb-8 group-hover:bg-[#1e40af] group-hover:text-white transition-all shadow-inner"><i className={`fas ${tool.icon}`}></i></div>
                  <h3 className="text-xl font-black text-gray-900 mb-2 uppercase tracking-tighter">{tool.name}</h3>
                  <p className="text-[10px] font-black text-[#ea580c] uppercase tracking-widest">{tool.tagline}</p>
                </div>
              ))}
            </div>
          </div>
        )}
        {page === 'TOOL_WORKSPACE' && currentTool && (
          <div className="bg-[#F8F9FF] min-h-screen">
            <ToolWorkspace tool={currentTool} isAnalyzing={isAnalyzing} onAnalyze={handleAnalyze} onBack={() => setPage('DASHBOARD')} />
            {result && <div ref={resultsEndRef} className="max-w-7xl mx-auto px-8 pb-32"><ResultView result={result} /></div>}
          </div>
        )}
        {page === 'ADMIN_USERS' && (
          <div className="py-16 px-8 max-w-7xl mx-auto space-y-16 animate-fadeIn">
            <header className="flex flex-col md:flex-row justify-between items-center gap-12">
               <div className="space-y-4">
                  <h1 className="text-5xl font-black text-gray-900 tracking-tighter uppercase italic">Registry Command</h1>
                  <div className="flex gap-6">
                     <button onClick={() => setAdminTab('REGISTRY')} className={`text-[10px] font-black uppercase tracking-widest pb-2 border-b-2 transition-all ${adminTab === 'REGISTRY' ? 'border-[#ea580c] text-[#ea580c]' : 'border-transparent text-gray-400'}`}>Identities</button>
                     <button onClick={() => setAdminTab('INBOX')} className={`text-[10px] font-black uppercase tracking-widest pb-2 border-b-2 transition-all ${adminTab === 'INBOX' ? 'border-[#ea580c] text-[#ea580c]' : 'border-transparent text-gray-400'}`}>Neural Inbox ({authService.getMessages().length})</button>
                  </div>
               </div>
               <button onClick={() => setPage('DASHBOARD')} className="bg-gray-900 text-white px-8 py-4 rounded-xl text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-2xl shadow-blue-100">Close Hub</button>
            </header>
            
            {renderAdminTabContent()}
          </div>
        )}
        {page === 'STUDY' && <div className="max-w-5xl mx-auto px-8 pb-32"><StudyGuide /></div>}
        {page === 'AUTH' && renderAuth()}
      </main>
      {renderFooter()}
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fadeIn { animation: fadeIn 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .shadow-3xl { box-shadow: 0 40px 100px -20px rgba(0, 0, 0, 0.08); }
        .prose-xl { line-height: 1.6; letter-spacing: -0.01em; }
        .line-clamp-4 { display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
      `}</style>
    </div>
  );
};

export default App;
