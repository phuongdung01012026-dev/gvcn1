import React, { useEffect, useState, useRef } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { Student, Message, MessageThread, ClassInfo } from '../../src/core/types';
import { Search, Send, User, MessageCircle } from 'lucide-react';

const Messages = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [threads, setThreads] = useState<MessageThread[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [search, setSearch] = useState('');
  
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const init = async () => {
      const [sData, tData] = await Promise.all([
        provider.list<Student>(RESOURCES.STUDENTS),
        provider.list<MessageThread>(RESOURCES.THREADS)
      ]);
      setStudents(sData);
      setThreads(tData);
      if (sData.length > 0) setSelectedStudentId(sData[0].id);
    };
    init();
  }, []);

  useEffect(() => {
    if (!selectedStudentId) return;
    const loadMessages = async () => {
       const thread = threads.find(t => t.threadKey === selectedStudentId);
       if (thread) {
           const msgs = await provider.list<Message>(RESOURCES.MESSAGES, { threadId: thread.id });
           setMessages(msgs.sort((a,b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()));
       } else {
           setMessages([]);
       }
    };
    loadMessages();
  }, [selectedStudentId, threads]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedStudentId) return;

    const student = students.find(s => s.id === selectedStudentId);
    const existingThread = threads.find(t => t.threadKey === selectedStudentId);

    const newMessage = await provider.sendMessage({
        threadId: existingThread?.id,
        threadKey: selectedStudentId,
        fromRole: 'TEACHER',
        content: inputText,
        participantNames: JSON.stringify(['Giáo viên', `PH em ${student?.name}`])
    });

    // Refresh threads to capture new IDs if thread was just created
    if (!existingThread) {
        const updatedThreads = await provider.list<MessageThread>(RESOURCES.THREADS);
        setThreads(updatedThreads);
    } else {
        // Just update visual order/timestamp locally if optimizing
        setThreads(prev => {
            const copy = [...prev];
            const idx = copy.findIndex(t => t.id === existingThread.id);
            if(idx !== -1) copy[idx] = { ...copy[idx], lastMessageAt: newMessage.createdAt };
            return copy;
        });
    }

    setMessages([...messages, newMessage]);
    setInputText('');
  };

  const filteredStudents = students.filter(s => s.name.toLowerCase().includes(search.toLowerCase()));

  const getThreadPreview = (studentId: string) => {
      const thread = threads.find(t => t.threadKey === studentId);
      if (!thread) return { time: '', exists: false };
      return { 
          time: new Date(thread.lastMessageAt).toLocaleDateString('vi-VN'),
          exists: true
      };
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden h-[calc(100vh-140px)] flex">
        {/* Sidebar */}
        <div className="w-80 border-r border-gray-200 flex flex-col bg-gray-50">
            <div className="p-4 border-b border-gray-200">
                <h2 className="text-lg font-bold mb-3">Tin nhắn</h2>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                    <input 
                       type="text" 
                       placeholder="Tìm học sinh..." 
                       value={search}
                       onChange={e => setSearch(e.target.value)}
                       className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                </div>
            </div>
            <div className="flex-1 overflow-y-auto">
                {filteredStudents.map(student => {
                    const preview = getThreadPreview(student.id);
                    return (
                        <div 
                            key={student.id} 
                            onClick={() => setSelectedStudentId(student.id)}
                            className={`p-4 flex items-center gap-3 cursor-pointer hover:bg-white transition-colors border-l-4
                                ${selectedStudentId === student.id ? 'bg-white border-indigo-500' : 'border-transparent'}
                            `}
                        >
                            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold shrink-0">
                                {student.name.charAt(0)}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-baseline mb-1">
                                    <h4 className={`text-sm font-medium truncate ${selectedStudentId === student.id ? 'text-gray-900' : 'text-gray-700'}`}>
                                        {student.name}
                                    </h4>
                                    {preview.exists && <span className="text-xs text-gray-400">{preview.time}</span>}
                                </div>
                                <p className="text-xs text-gray-500 truncate">
                                    {preview.exists ? 'Nhấn để xem tin nhắn' : 'Chưa có cuộc hội thoại'}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col bg-white">
            {selectedStudentId ? (
                <>
                    {/* Chat Header */}
                    <div className="p-4 border-b border-gray-200 flex items-center gap-3">
                         <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-white">
                             <User size={20} />
                         </div>
                         <div>
                             <h3 className="font-bold text-gray-900">{students.find(s => s.id === selectedStudentId)?.name}</h3>
                             <p className="text-xs text-gray-500">Phụ huynh học sinh</p>
                         </div>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
                        {messages.length === 0 && (
                            <div className="flex flex-col items-center justify-center h-full text-gray-400">
                                <MessageCircle size={48} className="mb-2 opacity-50" />
                                <p>Bắt đầu cuộc trò chuyện với phụ huynh</p>
                            </div>
                        )}
                        {messages.map(msg => {
                            const isMe = msg.fromRole === 'TEACHER';
                            return (
                                <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[70%] rounded-xl px-4 py-2 text-sm shadow-sm
                                        ${isMe ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'}
                                    `}>
                                        <p>{msg.content}</p>
                                        <span className={`text-[10px] block mt-1 text-right ${isMe ? 'text-indigo-200' : 'text-gray-400'}`}>
                                            {new Date(msg.createdAt).toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'})}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={bottomRef} />
                    </div>

                    {/* Input */}
                    <div className="p-4 border-t border-gray-200">
                        <form onSubmit={handleSend} className="flex gap-2">
                            <input 
                                type="text" 
                                value={inputText}
                                onChange={e => setInputText(e.target.value)}
                                placeholder="Nhập tin nhắn..." 
                                className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                            <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-lg transition-colors">
                                <Send size={20} />
                            </button>
                        </form>
                    </div>
                </>
            ) : (
                <div className="flex items-center justify-center h-full text-gray-400">
                    Chọn học sinh để xem tin nhắn
                </div>
            )}
        </div>
    </div>
  );
};

export default Messages;
