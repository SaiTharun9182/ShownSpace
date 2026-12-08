import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useAppStore } from '../../store/appStore';

export function ToastContainer() {
  const { toasts, removeToast } = useAppStore();

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-6 right-6 z-50 flex flex-col space-y-3 pointer-events-none max-w-sm w-full"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9, transition: { duration: 0.15 } }}
            className="pointer-events-auto flex items-start p-4 rounded-xl bg-white text-brandText border border-border shadow-dropdown overflow-hidden relative"
          >
            <div className="mr-3 flex-shrink-0 mt-0.5">
              {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
              {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-500" />}
              {toast.type === 'info' && <Info className="w-5 h-5 text-primary" />}
              {toast.type === 'neutral' && <Info className="w-5 h-5 text-brandText-secondary" />}
            </div>

            <div className="flex-1 mr-2 text-sm">
              <p className="font-semibold text-brandText leading-snug">{toast.title}</p>
              {toast.message && (
                <p className="text-brandText-secondary text-xs mt-0.5 leading-relaxed">{toast.message}</p>
              )}
              {toast.action && (
                <button
                  type="button"
                  onClick={() => {
                    toast.action.onClick();
                    removeToast(toast.id);
                  }}
                  className="mt-2 text-xs font-semibold text-primary hover:text-primary-hover underline underline-offset-2 transition-colors inline-block"
                >
                  {toast.action.label}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="text-brandText-muted hover:text-brandText p-1 rounded-md transition-colors -mr-1 -mt-1"
              aria-label="Close notification"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
