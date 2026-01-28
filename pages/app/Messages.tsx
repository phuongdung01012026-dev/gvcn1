import React, { useEffect, useState, useRef } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { Student, Message, MessageThread } from '../../src/core/types';
import { Send, User } from 'lucide-react';

const Messages = () => {
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const init = async () => {
      // Mock Login
      const students = await provider.list<Student>(RESOURCES.STUDENTS);
      if (students.length > 0) setCurrentStudent(students[0]);
    };
    init();
  }, []);

  useEffect(() => {
    if (!currentStudent) return;
    const loadThread = async () => {
       const threads = await provider.list<MessageThread>(RESOURCES.THREADS);
       const thread = threads.find(t => t.threadKey === currentStudent.id);
       if (thread) {
           const msgs = await provider.list<Message>(RESOURCES.MESSAGES, { threadId: thread.id });
           setMessages(msgs.sort((a,b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()));
       }
    };
    loadThread();
  }, [currentStudent]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !currentStudent) return;

    // We don't need threadId explicitly because provider looks it up by threadKey (studentId)
    const newMessage = await provider.sendMessage({
        threadKey: currentStudent.id,
        fromRole: 'PARENT',
        content: inputText,
        participantNames: JSON.stringify(['Giáo viên', `PH em ${currentStudent.name}`])
    });

    setMessages([...messages, newMessage]);
    setInputText('');
  };

  if (!currentStudent) return <div>Đang tải...</div>;

  return (
    <div className="max-w-3xl mx-auto h-[calc(100vh-140px)] flex flex-col bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-gray-200 flex items-center gap-3 bg-gray-50">
             <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-white">
                 <User size={20} />
             </div>
             <div>
                 <h3 className="font-bold text-gray-900">Giáo viên chủ nhiệm</h3>
                 <p className="text-xs text-gray-500">Trao đổi với phụ huynh</p>
             </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-white">
            {messages.length === 0 && (
                 <div className="text-center text-gray-400 py-10">
                     <p>Hãy gửi tin nhắn đầu tiên cho giáo viên.</p>
                 </div>
            )}
            {messages.map(msg => {
                // In App View: PARENT/STUDENT is "Me" (Right), TEACHER is "Other" (Left)
                const isMe = msg.fromRole !== 'TEACHER';
                return (
                    <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[75%] rounded-xl px-4 py-2 text-sm shadow-sm
                            ${isMe ? 'bg-blue-600 text-white rounded-br-none' : 'bg-gray-100 text-gray-800 rounded-bl-none'}
                        `}>
                            <p>{msg.content}</p>
                            <span className={`text-[10px] block mt-1 text-right ${isMe ? 'text-blue-200' : 'text-gray-400'}`}>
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
    </div>
  );
};

export default Messages;
