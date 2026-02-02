
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { generateSpeech } from '../services/geminiService';

interface ListenPageProps {
  text: string;
  fileName: string;
}

const ListenPage: React.FC<ListenPageProps> = ({ text, fileName }) => {
  const navigate = useNavigate();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [ariaAlert, setAriaAlert] = useState('');
  const audioRef = useRef<{ source: AudioBufferSourceNode | null, context: AudioContext | null }>(
    { source: null, context: null }
  );

  useEffect(() => {
    // If no text, redirect back to home
    if (!text) {
      navigate('/');
    }
  }, [text, navigate]);

  const stopAudio = () => {
    if (audioRef.current.source) {
      try {
        audioRef.current.source.stop();
      } catch (e) {
        // Source might already be stopped
      }
      audioRef.current.source = null;
    }
    setIsPlaying(false);
    setAriaAlert('تم إيقاف القراءة.');
  };

  const handleTogglePlay = async () => {
    if (isPlaying) {
      stopAudio();
      return;
    }

    if (!text) return;

    setIsLoading(true);
    setAriaAlert('جاري تحضير الصوت، يرجى الانتظار...');

    try {
      // For very long texts, we might want to chunk it, but for this demo we'll send the first 5000 chars
      const textToSpeak = text.slice(0, 5000);
      const audioData = await generateSpeech(textToSpeak);
      
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      const audioBuffer = await decodeAudioData(audioData, audioCtx, 24000, 1);
      
      const source = audioCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioCtx.destination);
      
      source.onended = () => {
        setIsPlaying(false);
        setAriaAlert('انتهت القراءة.');
      };

      audioRef.current = { source, context: audioCtx };
      
      source.start();
      setIsPlaying(true);
      setIsLoading(false);
      setAriaAlert('بدأت القراءة الآن.');
    } catch (error) {
      console.error(error);
      setIsLoading(false);
      setAriaAlert('عذراً، حدث خطأ أثناء محاولة تشغيل الصوت.');
    }
  };

  // Helper inside component to maintain context or use imported service
  async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
      }
    }
    return buffer;
  }

  return (
    <div className="max-w-2xl mx-auto flex flex-col items-center text-center space-y-12">
      <div className="space-y-4">
        <h1 className="text-3xl font-bold text-green-500" tabIndex={-1}>
          تم رفع الملف بنجاح
        </h1>
        <p className="text-xl text-stone-300">
          اسم الملف: <span className="text-yellow-400 font-mono" aria-label={`اسم الملف هو ${fileName}`}>{fileName}</span>
        </p>
      </div>

      {/* ARIA Live region for screen reader notifications */}
      <div 
        role="alert" 
        aria-live="assertive" 
        className="sr-only"
      >
        {ariaAlert}
      </div>

      <div className="w-full space-y-8">
        <button 
          onClick={handleTogglePlay}
          disabled={isLoading}
          className={`w-full aspect-square md:aspect-auto md:h-64 flex flex-col items-center justify-center rounded-3xl transition-all shadow-2xl space-y-4 border-4
            ${isPlaying 
              ? 'bg-red-600 border-red-400 hover:bg-red-500' 
              : 'bg-yellow-400 border-yellow-200 hover:bg-yellow-300'
            }
            ${isLoading ? 'opacity-50 cursor-wait' : 'cursor-pointer'}
          `}
          aria-pressed={isPlaying}
          aria-label={isPlaying ? 'إيقاف القراءة الصوتية' : 'بدء القراءة الصوتية'}
        >
          {isLoading ? (
            <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-stone-900"></div>
          ) : isPlaying ? (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-24 w-24 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
              </svg>
              <span className="text-3xl font-black text-white">إيقاف القراءة</span>
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-24 w-24 text-stone-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-3xl font-black text-stone-900">تشغيل القراءة الصوتية</span>
            </>
          )}
        </button>

        <button 
          onClick={() => {
            stopAudio();
            navigate('/');
          }}
          className="w-full bg-stone-800 text-stone-300 py-6 text-xl font-bold rounded-2xl hover:bg-stone-700 border border-stone-600 transition-colors"
        >
          العودة ورفع ملف جديد
        </button>
      </div>

      <div className="bg-stone-900 p-6 rounded-2xl border border-stone-800 text-right w-full">
        <h2 className="text-lg font-bold text-stone-500 mb-2">معاينة النص المستخرج (اختياري):</h2>
        <div className="max-h-40 overflow-y-auto text-stone-400 text-sm leading-relaxed p-2" aria-hidden="true">
          {text}
        </div>
      </div>
    </div>
  );
};

export default ListenPage;
