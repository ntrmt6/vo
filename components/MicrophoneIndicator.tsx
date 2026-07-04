'use client';

import { MicStatus } from '@/types';

interface MicrophoneIndicatorProps {
  status: MicStatus;
  onClick: () => void;
  isListening: boolean;
}

export default function MicrophoneIndicator({
  status,
  onClick,
  isListening,
}: MicrophoneIndicatorProps) {
  const getStatusColor = () => {
    switch (status) {
      case 'listening':
        return 'bg-blue-500';
      case 'processing':
        return 'bg-yellow-500';
      case 'error':
        return 'bg-red-500';
      case 'permission-denied':
        return 'bg-red-600';
      default:
        return 'bg-gradient-to-br from-blue-500 to-purple-600';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'listening':
        return 'শুনছি...';
      case 'processing':
        return 'প্রসেস হচ্ছে...';
      case 'error':
        return 'আবার চেষ্টা করুন';
      case 'permission-denied':
        return 'মাইক্রোফোন অনুমতি দিন';
      default:
        return 'ট্যাপ করে বলুন';
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        onClick={onClick}
        disabled={status === 'permission-denied'}
        className={`
          relative w-24 h-24 sm:w-20 sm:h-20 rounded-full flex items-center justify-center
          transition-all duration-300 ease-out
          ${getStatusColor()}
          ${isListening ? 'animate-mic-pulse scale-110' : ''}
          ${status === 'permission-denied' ? 'cursor-not-allowed opacity-50' : 'cursor-pointer active:scale-95 hover:scale-105'}
          shadow-xl
          touch-manipulation
        `}
        aria-label={getStatusText()}
        style={{ WebkitTapHighlightColor: 'transparent' }}
      >
        {isListening && (
          <>
            <span className="absolute inset-0 rounded-full bg-blue-400 animate-ping opacity-75" />
            <span className="absolute inset-[-8px] rounded-full border-4 border-blue-300 animate-pulse opacity-50" />
          </>
        )}

        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="white"
          className="w-12 h-12 sm:w-10 sm:h-10 relative z-10"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z"
          />
        </svg>
      </button>

      <span className={`
        text-sm font-medium px-4 py-1.5 rounded-full
        ${status === 'listening' ? 'bg-blue-100 text-blue-700' : ''}
        ${status === 'processing' ? 'bg-yellow-100 text-yellow-700' : ''}
        ${status === 'error' ? 'bg-red-100 text-red-700' : ''}
        ${status === 'permission-denied' ? 'bg-red-100 text-red-700' : ''}
        ${status === 'idle' ? 'bg-gray-100 text-gray-600' : ''}
      `}>
        {getStatusText()}
      </span>
    </div>
  );
}
