import React from 'react';
import { useToastStore } from '../store/useToastStore';
import { AnimatePresence, motion } from 'framer-motion';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { cn } from '../lib/utils';

const Toast = () => {
    const { toasts, removeToast } = useToastStore();

    return (
        <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
            <AnimatePresence>
                {toasts.map((toast) => (
                    <motion.div
                        key={toast.id}
                        initial={{ opacity: 0, x: 50 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className={cn(
                            "pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border backdrop-blur-md min-w-[300px]",
                            toast.type === 'success' && "bg-accent-green/10 border-accent-green/20 text-accent-green",
                            toast.type === 'error' && "bg-accent-red/10 border-accent-red/20 text-accent-red",
                            toast.type === 'info' && "bg-accent-purple/10 border-accent-purple/20 text-accent-purple"
                        )}
                    >
                        {toast.type === 'success' && <CheckCircle size={20} />}
                        {toast.type === 'error' && <AlertCircle size={20} />}
                        {toast.type === 'info' && <Info size={20} />}

                        <span className="flex-1 text-sm font-medium text-white">{toast.message}</span>

                        <button onClick={() => removeToast(toast.id)} className="opacity-70 hover:opacity-100">
                            <X size={16} />
                        </button>
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    );
};

export default Toast;
