import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
}

export function LoginModal({ open, onClose }: LoginModalProps) {
  const { loginWithGoogle, authBusy, authError, clearAuthError } = useAuth();

  if (!open) return null;

  const handleLogin = async () => {
    const loggedIn = await loginWithGoogle();
    if (loggedIn) {
      onClose();
    }
  };

  const handleClose = () => {
    clearAuthError();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C1917]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="w-full max-w-md bg-[#FBF9F5] border border-[#D8D1C6] p-7">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#D8D1C6]">
          <div>
            <p className="text-xs font-mono tracking-[0.12em] text-[#8C2D19] mb-1">
              Member Sign In
            </p>
            <h2 id="login-modal-title" className="font-serif text-xl font-bold text-[#1C1917]">
              Join Human Threshold
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close sign-in dialog"
            onClick={handleClose}
            className="p-1 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-5 text-sm text-[#57534E] leading-relaxed">
          All archived essays and public threads are free to read without an account. Sign in to save articles, submit reading recommendations, start threads, and post replies. Your email stays private and is never shown publicly.
        </p>

        {authError && (
          <p className="mt-4 text-xs text-[#8C2D19] border border-[#8C2D19]/30 bg-[#8C2D19]/5 px-3 py-2">
            {authError}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            disabled={authBusy}
            onClick={() => void handleLogin()}
            className="w-full py-3 px-4 text-sm font-medium bg-[#1C1917] text-[#FBF9F5] hover:bg-[#8C2D19] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {authBusy ? 'Connecting to Google…' : 'Continue with Google'}
          </button>
          <button
            type="button"
            onClick={handleClose}
            className="w-full py-2.5 text-sm text-[#57534E] hover:text-[#1C1917] transition-colors cursor-pointer"
          >
            Continue Browsing
          </button>
        </div>
      </div>
    </div>
  );
}
