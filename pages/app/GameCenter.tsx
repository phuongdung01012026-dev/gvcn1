import React, { useEffect, useState } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { Question } from '../../src/core/types';
import { Play, Check, X, Trophy, RefreshCcw, ArrowRight, BrainCircuit } from 'lucide-react';

const GameCenter = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Game State
  const [gameState, setGameState] = useState<'intro' | 'playing' | 'end'>('intro');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isChecked, setIsChecked] = useState(false);
  
  useEffect(() => {
    const loadQuestions = async () => {
      setLoading(true);
      const data = await provider.list<Question>(RESOURCES.QUESTIONS);
      // Shuffle questions for randomness
      setQuestions(data.sort(() => Math.random() - 0.5));
      setLoading(false);
    };
    loadQuestions();
  }, [gameState === 'intro']); // Reload when restarting

  const startGame = () => {
    setGameState('playing');
    setCurrentIndex(0);
    setScore(0);
    setSelectedAnswer(null);
    setIsChecked(false);
  };

  const handleAnswer = (ans: string) => {
    if (isChecked) return; // Prevent changing after checking
    setSelectedAnswer(ans);
  };

  const checkAnswer = () => {
    if (!selectedAnswer) return;
    setIsChecked(true);
    if (selectedAnswer === questions[currentIndex].correctAnswer) {
      setScore(s => s + questions[currentIndex].points);
    }
  };

  const nextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(c => c + 1);
      setSelectedAnswer(null);
      setIsChecked(false);
    } else {
      setGameState('end');
    }
  };

  if (loading) return <div className="text-center py-20">Đang tải trò chơi...</div>;

  // --- INTRO SCREEN ---
  if (gameState === 'intro') {
    return (
      <div className="max-w-xl mx-auto text-center space-y-8 pt-10">
         <div className="w-32 h-32 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <BrainCircuit size={64} />
         </div>
         <h1 className="text-4xl font-extrabold text-gray-900">Thử Thách Trí Tuệ</h1>
         <p className="text-lg text-gray-600">Bạn đã sẵn sàng trả lời {questions.length} câu hỏi để kiểm tra kiến thức chưa?</p>
         
         <button 
            onClick={startGame}
            className="inline-flex items-center gap-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xl font-bold px-8 py-4 rounded-2xl shadow-lg transform transition hover:scale-105"
         >
            <Play size={24} fill="currentColor" /> BẮT ĐẦU NGAY
         </button>
      </div>
    );
  }

  // --- END SCREEN ---
  if (gameState === 'end') {
    const maxScore = questions.reduce((acc, q) => acc + q.points, 0);
    const percentage = Math.round((score / maxScore) * 100);
    let message = "Cố gắng hơn lần sau nhé!";
    if (percentage >= 80) message = "Xuất sắc! Bạn là thiên tài!";
    else if (percentage >= 50) message = "Làm tốt lắm!";

    return (
      <div className="max-w-xl mx-auto text-center space-y-8 pt-10">
         <div className="w-32 h-32 bg-yellow-100 text-yellow-500 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce">
            <Trophy size={64} fill="currentColor" />
         </div>
         <h1 className="text-4xl font-extrabold text-gray-900">Kết Thúc!</h1>
         
         <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
            <p className="text-gray-500 text-sm uppercase font-bold tracking-wider">Tổng điểm của bạn</p>
            <p className="text-6xl font-black text-indigo-600 my-2">{score} <span className="text-2xl text-gray-400">/ {maxScore}</span></p>
            <p className="text-lg font-medium text-gray-800">{message}</p>
         </div>

         <button 
            onClick={() => setGameState('intro')}
            className="inline-flex items-center gap-3 bg-white border-2 border-indigo-600 text-indigo-600 hover:bg-indigo-50 text-lg font-bold px-8 py-3 rounded-xl transition"
         >
            <RefreshCcw size={20} /> Chơi lại
         </button>
      </div>
    );
  }

  // --- PLAYING SCREEN ---
  const currentQ = questions[currentIndex];
  const progress = ((currentIndex + 1) / questions.length) * 100;
  const options = currentQ.type === 'true-false' ? ['Đúng', 'Sai'] : currentQ.options;

  return (
    <div className="max-w-2xl mx-auto">
       {/* Header / Progress */}
       <div className="flex items-center justify-between mb-4">
          <span className="text-sm font-bold text-gray-500">Câu hỏi {currentIndex + 1}/{questions.length}</span>
          <span className="text-sm font-bold text-indigo-600">Điểm: {score}</span>
       </div>
       <div className="w-full h-2 bg-gray-200 rounded-full mb-8 overflow-hidden">
          <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${progress}%` }}></div>
       </div>

       {/* Question Card */}
       <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden mb-6">
           <div className="p-8 text-center border-b border-gray-100 bg-gray-50">
               <span className="inline-block px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-xs font-bold mb-3">
                   {currentQ.subject || 'Kiến thức chung'}
               </span>
               <h2 className="text-2xl font-bold text-gray-800">{currentQ.content}</h2>
           </div>

           <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
               {options?.map((opt, idx) => {
                   let btnClass = "border-2 border-gray-200 hover:border-indigo-300 hover:bg-indigo-50";
                   
                   // Selection State
                   if (selectedAnswer === opt) {
                       btnClass = "border-2 border-indigo-600 bg-indigo-50 text-indigo-700";
                   }

                   // Result State (After check)
                   if (isChecked) {
                       if (opt === currentQ.correctAnswer) {
                           btnClass = "border-2 border-green-500 bg-green-100 text-green-800";
                       } else if (opt === selectedAnswer) {
                           btnClass = "border-2 border-red-500 bg-red-100 text-red-800 opacity-60";
                       } else {
                           btnClass = "border-gray-100 text-gray-400 opacity-50";
                       }
                   }

                   return (
                       <button
                          key={idx}
                          onClick={() => handleAnswer(opt)}
                          disabled={isChecked}
                          className={`p-4 rounded-xl text-lg font-medium transition-all duration-200 text-left relative ${btnClass}`}
                       >
                          {opt}
                          {isChecked && opt === currentQ.correctAnswer && (
                              <Check className="absolute right-4 top-1/2 -translate-y-1/2 text-green-600" />
                          )}
                          {isChecked && opt === selectedAnswer && opt !== currentQ.correctAnswer && (
                              <X className="absolute right-4 top-1/2 -translate-y-1/2 text-red-600" />
                          )}
                       </button>
                   );
               })}
           </div>
       </div>

       {/* Actions */}
       <div className="flex justify-end">
           {!isChecked ? (
               <button 
                  onClick={checkAnswer}
                  disabled={!selectedAnswer}
                  className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold text-lg shadow-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
               >
                  Kiểm tra
               </button>
           ) : (
               <button 
                  onClick={nextQuestion}
                  className="bg-green-600 text-white px-8 py-3 rounded-xl font-bold text-lg shadow-md hover:bg-green-700 flex items-center gap-2 transition"
               >
                  {currentIndex < questions.length - 1 ? 'Câu tiếp theo' : 'Xem kết quả'} <ArrowRight size={20} />
               </button>
           )}
       </div>
    </div>
  );
};

export default GameCenter;
