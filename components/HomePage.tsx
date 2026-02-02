
import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { extractTextFromPDF } from '../services/pdfService';

interface HomePageProps {
  onTextExtracted: (text: string, fileName: string) => void;
}

const HomePage: React.FC<HomePageProps> = ({ onTextExtracted }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [hasFile, setHasFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      setStatusMessage('عذراً، يجب اختيار ملف بصيغة PDF فقط.');
      setHasFile(false);
      return;
    }

    setIsProcessing(true);
    setStatusMessage('جاري معالجة الملف واستخراج النص، يرجى الانتظار...');

    try {
      const text = await extractTextFromPDF(file);
      onTextExtracted(text, file.name);
      setStatusMessage(`تم رفع ملف ${file.name} بنجاح. النص جاهز للاستماع.`);
      setHasFile(true);
    } catch (error) {
      console.error(error);
      setStatusMessage('حدث خطأ أثناء قراءة الملف. يرجى المحاولة مرة أخرى.');
      setHasFile(false);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleNavigate = () => {
    if (hasFile) {
      navigate('/listen');
    } else {
      setStatusMessage('يرجى رفع ملف أولاً قبل الانتقال لصفحة الاستماع.');
      fileInputRef.current?.focus();
    }
  };

  return (
    <div className="max-w-2xl mx-auto flex flex-col items-center text-center space-y-8">
      <h1 className="text-4xl md:text-5xl font-extrabold text-yellow-400">
        مرحباً بك في القارئ الصوتي الميسر
      </h1>
      
      <p className="text-xl text-stone-300 leading-relaxed">
        هذا الموقع مصمم خصيصاً لمساعدتك على رفع ملفات PDF والاستماع إلى محتواها صوتياً بجودة عالية. 
        ببساطة، اختر ملفك وسنقوم بالباقي.
      </p>

      <div className="w-48 h-48 bg-stone-800 rounded-full flex items-center justify-center p-4 border-4 border-yellow-500/20">
        <img 
          src="https://picsum.photos/id/1/200/200" 
          alt="شعار الموقع: أيقونة سماعات رأس فوق كتاب مفتوح، ترمز لتحويل النصوص إلى صوت" 
          className="rounded-full opacity-80"
        />
      </div>

      <div className="w-full bg-stone-900 p-8 rounded-3xl border-2 border-dashed border-stone-700 space-y-6">
        <div className="flex flex-col items-center space-y-4">
          <label 
            htmlFor="pdf-upload" 
            className="text-2xl font-bold block cursor-pointer bg-yellow-400 text-black px-8 py-4 rounded-xl hover:bg-yellow-300 active:scale-95 transition-all shadow-lg"
          >
            اختر ملف PDF من جهازك
          </label>
          <input 
            id="pdf-upload"
            type="file" 
            accept=".pdf,application/pdf"
            className="sr-only" 
            onChange={handleFileChange}
            ref={fileInputRef}
            disabled={isProcessing}
          />
        </div>

        {/* ARIA Live Region for Status Messages */}
        <div 
          role="status" 
          aria-live="polite" 
          className="text-lg font-medium text-yellow-500 min-h-[1.5rem]"
        >
          {statusMessage}
        </div>
      </div>

      <button 
        onClick={handleNavigate}
        className={`w-full text-2xl font-bold py-6 px-10 rounded-2xl transition-all shadow-xl
          ${hasFile 
            ? 'bg-green-600 hover:bg-green-500 text-white cursor-pointer' 
            : 'bg-stone-800 text-stone-500 cursor-not-allowed border border-stone-700'
          }`}
        aria-disabled={!hasFile}
      >
        دعنا نسمعك ما هو مكتوب في الملف
      </button>
    </div>
  );
};

export default HomePage;
