import { Component, ErrorInfo, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { repairCorruptedLocalStorage } from './utils/autoHeal';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'অ্যাপ লোডিংয়ে অপ্রত্যাশিত সমস্যা হয়েছে।',
    };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled via auto-repair recovery UI
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#060B16] text-white flex items-center justify-center p-5">
          <div className="max-w-sm w-full rounded-3xl bg-gradient-to-b from-[#131D36] to-[#0B1224] border border-rose-500/40 p-6 text-center space-y-4 shadow-2xl">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center text-rose-400 text-2xl font-extrabold">
              !
            </div>
            <div className="space-y-1">
              <div className="text-[10.5px] font-extrabold tracking-widest uppercase text-rose-400">
                AUTO SELF-HEAL • অটো সমস্যা সমাধান
              </div>
              <h1 className="text-lg font-extrabold text-white">বিডি ইয়াসিন ৯৯</h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                অ্যাপসে একটি সমস্যা ধরা পড়েছে। নিচের বাটনে চাপ দিলে আপনার অর্ডার ও ওয়ালেট ডাটা বাঁচিয়ে অটোমেটিক ঠিক হয়ে যাবে।
              </p>
            </div>
            <div className="rounded-xl bg-[#070C18] border border-slate-800 px-3 py-2 text-[11px] text-rose-200 break-words">
              {this.state.errorMessage}
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  repairCorruptedLocalStorage();
                  window.location.reload();
                }}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#06B6D4] hover:brightness-110 text-white text-xs font-extrabold cursor-pointer shadow-lg shadow-blue-950/50"
              >
                অটো রিপেয়ার ও চালু করুন (ডাটা সুরক্ষিত থাকবে)
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.clear();
                  } catch {
                    // Ignore
                  }
                  window.location.reload();
                }}
                className="w-full py-2 px-4 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-[11px] font-bold cursor-pointer"
              >
                সম্পূর্ণ রিসেট ও রিলোড
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
