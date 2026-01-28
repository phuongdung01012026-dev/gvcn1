import React, { useEffect, useState } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { Task, TaskReply, Student } from '../../src/core/types';
import { ClipboardList, Clock, AlertCircle, CheckCircle, Send, Link as LinkIcon, Plus, Trash2 } from 'lucide-react';

const Tasks = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [replies, setReplies] = useState<TaskReply[]>([]);
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);

  // Reply Form State
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [replyText, setReplyText] = useState('');
  const [links, setLinks] = useState<string[]>(['']);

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
    loadData();
  }, [currentStudent]);

  const loadData = async () => {
      setLoading(true);
      if (!currentStudent) return;

      const [allTasks, allReplies] = await Promise.all([
          provider.list<Task>(RESOURCES.TASKS),
          provider.list<TaskReply>(RESOURCES.TASK_REPLIES)
      ]);
      
      const classTasks = allTasks
        .filter(t => t.classId === currentStudent.classId)
        .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()); // Sort by Due Date ascending

      const myReplies = allReplies.filter(r => r.studentId === currentStudent.id);
      
      setTasks(classTasks);
      setReplies(myReplies);
      setLoading(false);
  };

  const isOverdue = (dateStr: string) => {
      const due = new Date(dateStr);
      due.setHours(23, 59, 59, 999);
      return new Date() > due;
  };

  const getMyReply = (taskId: string) => replies.find(r => r.taskId === taskId);

  const openReplyModal = (task: Task) => {
      setSelectedTask(task);
      const existing = getMyReply(task.id);
      if (existing) {
          setReplyText(existing.replyText);
          try {
             const parsed = JSON.parse(existing.attachmentsJson);
             setLinks(parsed.length > 0 ? parsed : ['']);
          } catch {
             setLinks(['']);
          }
      } else {
          setReplyText('');
          setLinks(['']);
      }
  };

  const handleLinkChange = (index: number, val: string) => {
      const newLinks = [...links];
      newLinks[index] = val;
      setLinks(newLinks);
  };

  const addLinkField = () => setLinks([...links, '']);
  const removeLinkField = (index: number) => {
      const newLinks = links.filter((_, i) => i !== index);
      setLinks(newLinks.length ? newLinks : ['']);
  };

  const submitReply = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!currentStudent || !selectedTask) return;

      const validLinks = links.filter(l => l.trim() !== '');

      const payload = {
          taskId: selectedTask.id,
          studentId: currentStudent.id,
          parentId: currentStudent.parentId,
          replyText,
          attachmentsJson: JSON.stringify(validLinks),
          createdAt: new Date().toISOString()
      };

      await provider.replyTask(payload);
      setSelectedTask(null);
      loadData();
      alert('Đã gửi phản hồi thành công!');
  };

  if (!currentStudent) return <div>Đang tải...</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Bài tập & Nhắc việc</h1>
        <p className="text-gray-500">Danh sách các công việc cần hoàn thành</p>
      </div>

      <div className="space-y-4">
        {loading ? (
             <p className="text-center text-gray-500 py-8">Đang tải...</p>
        ) : tasks.length === 0 ? (
             <div className="bg-white p-8 rounded-xl text-center border border-gray-200 text-gray-500">
               Không có công việc nào.
             </div>
        ) : (
            tasks.map((task) => {
               const reply = getMyReply(task.id);
               const overdue = isOverdue(task.dueDate) && !reply;
               
               return (
               <div 
                  key={task.id} 
                  className={`bg-white rounded-xl border p-5 shadow-sm transition-all
                    ${overdue ? 'border-red-200 bg-red-50/20' : 'border-gray-200'}
                  `}
               >
                  <div className="flex justify-between items-start mb-2">
                     <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${overdue ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'}`}>
                           {overdue ? 'Quá hạn' : 'Hạn nộp'}
                        </span>
                        <span className={`text-sm font-medium ${overdue ? 'text-red-600' : 'text-gray-600'}`}>
                           {new Date(task.dueDate).toLocaleDateString('vi-VN')}
                        </span>
                     </div>
                     {task.requireReply && (
                         reply ? (
                            <span className="flex items-center gap-1 text-green-600 text-sm font-bold">
                               <CheckCircle size={16} /> Đã nộp
                            </span>
                         ) : (
                            <span className="flex items-center gap-1 text-blue-600 text-sm font-bold">
                               <AlertCircle size={16} /> Cần nộp
                            </span>
                         )
                     )}
                  </div>

                  <h3 className="text-lg font-bold text-gray-900 mb-2">{task.title}</h3>
                  <p className="text-gray-700 mb-4 whitespace-pre-line">{task.description}</p>

                  {task.requireReply && (
                      <button 
                        onClick={() => openReplyModal(task)}
                        className={`w-full py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors
                           ${reply 
                             ? 'bg-gray-100 text-gray-600 hover:bg-gray-200' 
                             : 'bg-indigo-600 text-white hover:bg-indigo-700'}
                        `}
                      >
                         {reply ? 'Xem / Cập nhật phản hồi' : 'Gửi phản hồi'}
                      </button>
                  )}
               </div>
            )})
        )}
      </div>

      {/* Reply Modal */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
             <h3 className="text-lg font-bold mb-4">Gửi phản hồi: {selectedTask.title}</h3>
             <form onSubmit={submitReply} className="space-y-4">
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nội dung phản hồi</label>
                    <textarea 
                        required 
                        rows={4} 
                        value={replyText} 
                        onChange={e => setReplyText(e.target.value)} 
                        className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" 
                        placeholder="Em đã hoàn thành bài tập..."
                    />
                 </div>
                 
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Đính kèm liên kết (Ảnh/Drive)</label>
                    {links.map((link, idx) => (
                        <div key={idx} className="flex gap-2 mb-2">
                             <input 
                                type="url" 
                                value={link} 
                                onChange={e => handleLinkChange(idx, e.target.value)}
                                className="flex-1 border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                                placeholder="https://..."
                             />
                             {links.length > 1 && (
                                 <button type="button" onClick={() => removeLinkField(idx)} className="text-red-500 hover:bg-red-50 p-2 rounded">
                                     <Trash2 size={16} />
                                 </button>
                             )}
                        </div>
                    ))}
                    <button type="button" onClick={addLinkField} className="text-sm text-indigo-600 font-medium flex items-center gap-1 hover:underline">
                        <Plus size={14} /> Thêm liên kết
                    </button>
                 </div>

                 <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
                    <button type="button" onClick={() => setSelectedTask(null)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Đóng</button>
                    <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 flex items-center gap-2">
                        <Send size={16} /> Gửi
                    </button>
                </div>
             </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tasks;
