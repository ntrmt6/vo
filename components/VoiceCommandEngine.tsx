'use client';

import { useEffect, useCallback, useState, useRef } from 'react';
import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { useVoiceCommands } from '@/hooks/useVoiceCommands';
import MicrophoneIndicator from './MicrophoneIndicator';
import { Customer } from '@/types';
import { getApiUrl } from '@/lib/config';

interface VoiceCommandEngineProps {
  onCustomerUpdate: () => void;
  customers: Customer[];
}

export default function VoiceCommandEngine({
  onCustomerUpdate,
  customers,
}: VoiceCommandEngineProps) {
  const {
    transcript,
    isListening,
    status,
    startListening,
    stopListening,
    resetTranscript,
    isSupported: speechRecognitionSupported,
  } = useSpeechRecognition();

  const { speak, isSupported: speechSynthesisSupported } = useSpeechSynthesis();
  const { parseCommand } = useVoiceCommands();
  const [lastCommand, setLastCommand] = useState<string>('');
  const [feedback, setFeedback] = useState<string>('');

  // Prevent double processing
  const isProcessingRef = useRef<boolean>(false);
  const lastProcessedRef = useRef<string>('');

  const handleAddBill = useCallback(async (customerName: string, amount: number) => {
    try {
      const response = await fetch(getApiUrl('/store/api/customers'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: customerName, amount }),
      });

      const data = await response.json();

      if (data.success) {
        const message = `${customerName} এর খাতায় ${amount} টাকা যোগ হয়েছে। মোট বাকি ${data.data.totalDue} টাকা।`;
        setFeedback(message);
        speak(message);
        onCustomerUpdate();
      } else {
        const message = 'বিল যোগ করা যায়নি। আবার চেষ্টা করুন।';
        setFeedback(message);
        speak(message);
      }
    } catch (error) {
      const message = 'বিল যোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।';
      setFeedback(message);
      speak(message);
    }
  }, [speak, onCustomerUpdate]);

  const handleMarkPaid = useCallback(async (customerName: string) => {
    try {
      // Find customer with fuzzy matching (exact, partial, or similar name)
      let customer = customers.find(
        c => c.name.toLowerCase() === customerName.toLowerCase()
      );

      // If no exact match, try partial match
      if (!customer) {
        customer = customers.find(
          c => c.name.toLowerCase().includes(customerName.toLowerCase()) ||
               customerName.toLowerCase().includes(c.name.toLowerCase())
        );
      }

      if (!customer) {
        const message = `${customerName} নামে কাউকে পাওয়া যায়নি। কাছাকাছি নাম বলুন।`;
        setFeedback(message);
        speak(message);
        return;
      }

      const response = await fetch(getApiUrl(`/store/api/customers/${customer._id}`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark-paid' }),
      });

      const data = await response.json();

      if (data.success) {
        const message = `${customerName} এর বিল পরিশোধ হয়েছে। ধন্যবাদ।`;
        setFeedback(message);
        speak(message);
        onCustomerUpdate();
      } else {
        const message = 'পরিশোধ করা যায়নি। আবার চেষ্টা করুন।';
        setFeedback(message);
        speak(message);
      }
    } catch (error) {
      const message = 'পেমেন্টে সমস্যা হয়েছে। আবার চেষ্টা করুন।';
      setFeedback(message);
      speak(message);
    }
  }, [customers, speak, onCustomerUpdate]);

  const handleCheckDue = useCallback(async (customerName: string) => {
    try {
      const response = await fetch(
        getApiUrl(`/store/api/customers/search?name=${encodeURIComponent(customerName)}`)
      );
      const data = await response.json();

      if (data.success && data.data) {
        const message = `${data.data.name} এর বাকি ${data.data.totalDue} টাকা।`;
        setFeedback(message);
        speak(message);
      } else {
        const message = `${customerName} নামে কাউকে পাওয়া যায়নি।`;
        setFeedback(message);
        speak(message);
      }
    } catch (error) {
      const message = 'বাকি দেখতে সমস্যা হয়েছে। আবার চেষ্টা করুন।';
      setFeedback(message);
      speak(message);
    }
  }, [speak]);

  useEffect(() => {
    // Only process if we have a transcript and we're in processing status
    if (!transcript || status !== 'processing') return;

    // Prevent double processing of the same transcript
    if (isProcessingRef.current || transcript === lastProcessedRef.current) {
      return;
    }

    isProcessingRef.current = true;
    lastProcessedRef.current = transcript;
    setLastCommand(transcript);

    // Extract customer names for fuzzy matching
    const customerNames = customers.map(c => c.name);
    const command = parseCommand(transcript, customerNames);

    const processCommand = async () => {
      switch (command.type) {
        case 'add-bill':
          if (command.customerName && command.amount) {
            await handleAddBill(command.customerName, command.amount);
          }
          break;
        case 'mark-paid':
          if (command.customerName) {
            await handleMarkPaid(command.customerName);
          }
          break;
        case 'check-due':
          if (command.customerName) {
            await handleCheckDue(command.customerName);
          }
          break;
        default:
          const message = 'বুঝতে পারিনি। আবার বলুন।';
          setFeedback(message);
          speak(message);
      }

      // Reset after processing
      setTimeout(() => {
        resetTranscript();
        isProcessingRef.current = false;
      }, 500);
    };

    processCommand();
  }, [transcript, status, parseCommand, handleAddBill, handleMarkPaid, handleCheckDue, speak, resetTranscript]);

  const handleMicClick = () => {
    if (isListening) {
      stopListening();
    } else {
      // Reset refs when starting new listening
      isProcessingRef.current = false;
      lastProcessedRef.current = '';
      startListening();
    }
  };

  if (!speechRecognitionSupported) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
        <p className="text-red-600 font-medium text-sm">
          এই ব্রাউজারে ভয়েস কমান্ড সাপোর্ট করে না।
        </p>
        <p className="text-red-500 text-xs mt-1">
          Chrome, Edge, বা Safari ব্যবহার করুন।
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white/80 backdrop-blur-md shadow-lg rounded-xl p-4 sm:p-6 border border-white/20">
      <div className="flex flex-col items-center gap-3 sm:gap-4">
        <MicrophoneIndicator
          status={status}
          onClick={handleMicClick}
          isListening={isListening}
        />

        {lastCommand && (
          <div className="w-full text-center">
            <p className="text-xs text-gray-500 mb-1">শেষ কমান্ড:</p>
            <p className="text-sm text-gray-700 bg-gray-100 rounded-lg px-3 py-2 break-words">
              &quot;{lastCommand}&quot;
            </p>
          </div>
        )}

        {feedback && (
          <div className="w-full text-center">
            <p className="text-sm text-blue-700 bg-blue-50 rounded-lg px-3 py-2 break-words">
              {feedback}
            </p>
          </div>
        )}

        <div className="w-full border-t border-gray-200 pt-3 sm:pt-4 mt-1 sm:mt-2">
          <p className="text-xs font-medium text-gray-500 mb-2 text-center">ভয়েস কমান্ড:</p>
          <div className="grid grid-cols-1 gap-1.5 sm:gap-2 text-xs text-gray-600">
            <div className="bg-gray-50 rounded px-2 sm:px-3 py-1.5 sm:py-2">
              <span className="font-medium">&quot;রহিম ৫০০&quot; বা &quot;৫০০ টাকা রহিম&quot;</span>
            </div>
            <div className="bg-gray-50 rounded px-2 sm:px-3 py-1.5 sm:py-2">
              <span className="font-medium">&quot;রহিম 18 plus 55 plus&quot;</span>
              <span className="text-gray-400 ml-1">(যোগ হবে)</span>
            </div>
            <div className="bg-gray-50 rounded px-2 sm:px-3 py-1.5 sm:py-2">
              <span className="font-medium">&quot;রহিম পরিশোধ করেছে&quot;</span>
            </div>
            <div className="bg-gray-50 rounded px-2 sm:px-3 py-1.5 sm:py-2">
              <span className="font-medium">&quot;রহিমের বাকি কত&quot;</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
