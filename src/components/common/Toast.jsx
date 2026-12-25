import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export default function Toast() {
  const { toastMessage } = useAuth();

  if (!toastMessage) return null;

  const isError = toastMessage.type === 'error';
  const isSuccess = toastMessage.type === 'success';

  return (
    <div className="fixed bottom-5 right-5 z-50 animate-toastIn max-w-[calc(100vw-2.5rem)]">
      <div className={`px-4 py-3 rounded-2xl shadow-xl border text-xs sm:text-sm font-semibold flex items-center gap-2.5 backdrop-blur-md ${
        isError
          ? 'bg-rose-50 text-rose-800 border-rose-200 shadow-rose-500/10'
          : isSuccess
          ? 'bg-emerald-50 text-emerald-800 border-emerald-200 shadow-emerald-500/10'
          : 'bg-white text-slate-800 border-slate-200 shadow-slate-900/10'
      }`}>
        {isError ? (
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
        ) : isSuccess ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
        ) : (
          <Info className="w-4 h-4 text-cyan-600 shrink-0" />
        )}
        <span className="leading-snug">{toastMessage.msg}</span>
      </div>
    </div>
  );
}
