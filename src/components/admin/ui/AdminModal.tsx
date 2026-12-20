'use client';

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { useScrollLock } from '@/hooks/useScrollLock';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerActions?: React.ReactNode;
  stickyHeader?: React.ReactNode;
  stickyFooter?: React.ReactNode;
  maxWidth?: string;
  children: React.ReactNode;
}

export default function AdminModal({
  isOpen,
  onClose,
  title,
  subtitle,
  headerActions,
  stickyHeader,
  stickyFooter,
  maxWidth = 'max-w-2xl',
  children,
}: AdminModalProps) {
  // Lock body scroll when modal is open
  useScrollLock(isOpen);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-x-0 top-16 bottom-[88px] md:inset-0 md:left-64 md:top-16 md:bottom-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md overscroll-contain"
        onClick={onClose}
      >
        {/* Modal Window Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          className={`w-full ${maxWidth} bg-[#0c0e14] border border-white/[0.12] rounded-3xl shadow-2xl flex flex-col max-h-full md:max-h-[85vh] overflow-hidden overscroll-contain relative z-10`}
        >
          {/* Fixed Header */}
          <div className="shrink-0 px-4 pt-4 pb-3 sm:px-7 sm:pt-5 sm:pb-3.5 border-b border-white/[0.08] bg-[#0c0e14]">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-serif text-lg sm:text-2xl text-white font-normal tracking-tight truncate">
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-[11px] sm:text-xs text-neutral-400 font-mono mt-0.5">
                    {subtitle}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {headerActions}
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-xl text-neutral-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                  title="Close modal (Esc)"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            {stickyHeader && (
              <div className="mt-3 pt-3 border-t border-white/[0.06]">
                {stickyHeader}
              </div>
            )}
          </div>

          {/* Scrollable Body Content */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-7 sm:py-5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {children}
          </div>

          {/* Fixed Footer */}
          {stickyFooter && (
            <div className="shrink-0 px-4 py-3 sm:px-7 sm:py-3.5 border-t border-white/[0.08] bg-[#0c0e14]">
              {stickyFooter}
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
