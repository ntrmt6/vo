'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { MicStatus } from '@/types';

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  onspeechend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

interface UseSpeechRecognitionReturn {
  transcript: string;
  isListening: boolean;
  status: MicStatus;
  startListening: () => void;
  stopListening: () => void;
  resetTranscript: () => void;
  isSupported: boolean;
}

export function useSpeechRecognition(): UseSpeechRecognitionReturn {
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [status, setStatus] = useState<MicStatus>('idle');
  const [isSupported, setIsSupported] = useState(false);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const lastTranscriptRef = useRef<string>('');
  const processingRef = useRef<boolean>(false);
  const shouldRestartRef = useRef<boolean>(false); // For continuous mode

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;

      if (SpeechRecognitionAPI) {
        setIsSupported(true);
        const recognition = new SpeechRecognitionAPI();

        // Settings for continuous, always-on recognition
        recognition.continuous = true; // Keep listening continuously
        recognition.interimResults = false; // Only final results to prevent double processing
        recognition.lang = 'bn-BD';
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
          setIsListening(true);
          setStatus('listening');
          processingRef.current = false;
          lastTranscriptRef.current = '';
        };

        recognition.onresult = (event: SpeechRecognitionEvent) => {
          const result = event.results[event.results.length - 1];

          if (result.isFinal && !processingRef.current) {
            const finalTranscript = result[0].transcript.trim();

            // Prevent duplicate processing
            if (finalTranscript && finalTranscript !== lastTranscriptRef.current) {
              processingRef.current = true;
              lastTranscriptRef.current = finalTranscript;
              setTranscript(finalTranscript);
              setStatus('processing');
            }
          }
        };

        recognition.onspeechend = () => {
          // In continuous mode, don't stop - let it keep listening
          // Just reset processing flag for next command
          setTimeout(() => {
            processingRef.current = false;
            setStatus('listening');
          }, 500);
        };

        recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
          console.error('Speech recognition error:', event.error);

          if (event.error === 'not-allowed') {
            setStatus('permission-denied');
            shouldRestartRef.current = false;
          } else if (event.error === 'no-speech') {
            // No speech detected - auto restart if in continuous mode
            if (shouldRestartRef.current) {
              setStatus('listening');
              try {
                recognition.start();
              } catch (e) {
                // Already running or failed to start
              }
            }
          } else if (event.error !== 'aborted') {
            setStatus('error');
          } else {
            setStatus('idle');
          }
          processingRef.current = false;
        };

        recognition.onend = () => {
          // Auto-restart if continuous mode is enabled
          if (shouldRestartRef.current) {
            setTimeout(() => {
              try {
                setStatus('listening');
                recognition.start();
              } catch (e) {
                console.error('Failed to restart recognition:', e);
                setIsListening(false);
                setStatus('idle');
              }
            }, 300);
          } else {
            setIsListening(false);
            setStatus('idle');
          }
        };

        recognitionRef.current = recognition;
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  const startListening = useCallback(() => {
    if (recognitionRef.current && !isListening) {
      // Reset state
      setTranscript('');
      setStatus('listening');
      processingRef.current = false;
      lastTranscriptRef.current = '';
      shouldRestartRef.current = true; // Enable continuous mode

      try {
        recognitionRef.current.start();
      } catch (error) {
        console.error('Error starting recognition:', error);
        setStatus('error');
      }
    }
  }, [isListening]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      shouldRestartRef.current = false; // Disable continuous mode
      recognitionRef.current.stop();
      setIsListening(false);
      setStatus('idle');
    }
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    // Only set to idle if not in continuous mode
    if (!shouldRestartRef.current) {
      setStatus('idle');
    } else {
      setStatus('listening');
    }
    processingRef.current = false;
    lastTranscriptRef.current = '';
  }, []);

  return {
    transcript,
    isListening,
    status,
    startListening,
    stopListening,
    resetTranscript,
    isSupported,
  };
}
