import React, { useEffect, useState } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { Task, TaskReply, ClassInfo, Student } from '../../src/core/types';
import { Plus, Search, Trash2, Edit2, X, Filter, ClipboardList, Eye, Link as LinkIcon, CheckCircle, XCircle } from 'lucide-react';

const Tasks = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [replies, setReplies] = useState<TaskReply[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  
  // Filter
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');

  // Modal State for CRUD
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<Task>>({
    title: '',
    description: '',
    dueDate: '',
    requireReply: false,
    classId: '',
    createdAt: ''
  });

  // Modal State for Viewing Replies
  const [viewingTask, setViewingTask] = useState<Task | null>(null);

  const fetchData = async () => {
    const [tData, cData, rData, sData] = await Promise.all([
      provider.list<Task>(RESOURCES.TASKS),
      provider.list<ClassInfo>(RESOURCES.CLASSES),
      provider.list<TaskReply>(RESOURCES.TASK_REPLIES),
      provider.list<Student>(RESOURCES.STUDENTS)
    ]);
    setTasks(tData);
    setClasses(cData);
    setReplies(rData);
    setStudents(sData);
    if (cData.length > 0 && !selectedClassId) setSelectedClassId(cData[0].id);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await provider.update(RESOURCES.TASKS, editingId, formData);
    } else {
      const newPayload = { ...formData, createdAt: new Date().toISOString() };
      await provider.add(RESOURCES.TASKS, newPayload as any);
    }
    setIsModalOpen(false);
    fetchData();
  };

  const handleEdit = (t: Task) => {
    setEditingId(t.id);
    setFormData({
        ...t,
        dueDate: t.dueDate.split('T')[0]
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Xóa công việc này?")) {
      await provider.remove(RESOURCES.TASKS, id);
      fetchData();
    }
  };

  const handleAdd = () => {
    setEditingId(null);
    setFormData({
      title: '',
      description: '',
      dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
      requireReply: false,
      classId: selectedClassId || (classes.length > 0 ? classes[0].id : ''),
      createdAt: new Date().toISOString()
    });
    setIsModalOpen(true);
  };

  const getReplyCount = (taskId: string) => {
    return replies.filter(r => r.taskId === taskId).length;
  };

  // Logic to view details
  const getTrackingList = () => {
    if (!viewingTask) return [];
    const classStudents = students.filter(s => s.classId === viewingTask.classId);
    return classStudents.map(student => {
      const reply = replies.find(r => r.taskId === viewingTask.id && r.studentId === student.id);
      return { student, reply };
    });
  };

  const filteredTasks = tasks
    .filter(t => !selectedClassId || t.classId === selectedClassId)
    .filter(t => t.title.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime());

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
           <h1 className="text-2xl font-bold text-gray-900">Nhắc việc / Bài tập</h1>
           <p className="text-gray-500">Giao bài tập và theo dõi phản hồi từ phụ huynh</p>
        </div>
        <button 
          onClick={handleAdd}
          className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium"
        >
          <Plus size={18} />
          Giao việc mới
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {/* Filters */}
        <div className="p-4 border-b border-gray-100 bg-gray-50 flex gap-4 flex-wrap">
            <div className="flex items-center gap-2 bg-white px-3 py-2 border border-gray-300 rounded-lg">
               <Filter size={18} className="text-gray-500" />
               <select 
                 value={selectedClassId}
                 onChange={(e) => setSelectedClassId(e.target.value)}
                 className="bg-transparent outline-none text-sm font-medium text-gray-700 min-w-[120px]"
               >
                 <option value="">Tất cả lớp</option>
                 {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
               </select>
            </div>
            <div className="flex-1 relative min-w-[200px]">
               <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
               <input 
                 type="text" 
                 placeholder="Tìm công việc..." 
                 value={searchTerm}
                 onChange={e => setSearchTerm(e.target.value)}
                 className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
               />
            </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-medium">
                <th className="px-6 py-3">Tiêu đề</th>
                <th className="px-6 py-3">Hạn nộp</th>
                <th className="px-6 py-3">Yêu cầu phản hồi</th>
                <th className="px-6 py-3">Tiến độ</th>
                <th className="px-6 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredTasks.length > 0 ? filteredTasks.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-50 text-purple-600 rounded">
                           <ClipboardList size={18} />
                        </div>
                        <div>
                           <p className="font-medium text-gray-900">{item.title}</p>
                           <p className="text-xs text-gray-500 truncate max-w-xs">{item.description}</p>
                        </div>
                    </div>
                  </td>
                  <td className="px-6 py-3 text-gray-600">
                    {new Date(item.dueDate).toLocaleDateString('vi-VN')}
                  </td>
                  <td className="px-6 py-3">
                    {item.requireReply ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                            Có
                        </span>
                    ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                            Không
                        </span>
                    )}
                  </td>
                  <td className="px-6 py-3">
                    {item.requireReply ? (
                         <span className="text-indigo-600 font-medium cursor-pointer hover:underline" onClick={() => setViewingTask(item)}>
                            {getReplyCount(item.id)} nộp
                         </span>
                    ) : (
                        <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-6 py-3 text-right flex items-center justify-end gap-2">
                    {item.requireReply && (
                         <button onClick={() => setViewingTask(item)} className="p-1 text-gray-400 hover:text-indigo-600" title="Xem phản hồi">
                            <Eye size={16} />
                        </button>
                    )}
                    <button onClick={() => handleEdit(item)} className="p-1 text-gray-400 hover:text-indigo-600">
                      <Edit2 size={16} />
                    </button>
                    <button onClick={() => handleDelete(item.id)} className="p-1 text-gray-400 hover:text-red-600">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    Chưa có công việc nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

       {/* Edit/Create Modal */}
       {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl w-full max-w-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">{editingId ? 'Sửa công việc' : 'Giao việc mới'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
               <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề</label>
                  <input required type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" />
               </div>
               
               <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả chi tiết</label>
                  <textarea required rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" />
               </div>

               <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Lớp</label>
                    <select 
                      required 
                      value={formData.classId} 
                      onChange={e => setFormData({...formData, classId: e.target.value})} 
                      className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                    >
                       {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Hạn hoàn thành</label>
                    <input required type="date" value={formData.dueDate} onChange={e => setFormData({...formData, dueDate: e.target.value})} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" />
                 </div>
               </div>

               <div className="flex items-center gap-2 pt-2">
                 <input 
                    type="checkbox" 
                    id="requireReply" 
                    checked={formData.requireReply} 
                    onChange={e => setFormData({...formData, requireReply: e.target.checked})}
                    className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500"
                 />
                 <label htmlFor="requireReply" className="text-sm text-gray-700">
                    Yêu cầu phụ huynh/học sinh phản hồi kết quả
                 </label>
               </div>

              <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Hủy</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Lưu lại</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Viewing Tracking Modal */}
      {viewingTask && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl w-full max-w-3xl p-6 h-[80vh] flex flex-col">
               <div className="flex justify-between items-start mb-4 shrink-0">
                  <div>
                    <h3 className="text-lg font-bold">Theo dõi: {viewingTask.title}</h3>
                    <p className="text-sm text-gray-500">Hạn nộp: {new Date(viewingTask.dueDate).toLocaleDateString('vi-VN')}</p>
                  </div>
                  <button onClick={() => setViewingTask(null)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
               </div>
               
               <div className="flex-1 overflow-y-auto">
                 <table className="w-full text-left text-sm">
                   <thead className="bg-gray-50 text-gray-500 sticky top-0">
                     <tr>
                       <th className="px-4 py-2">Học sinh</th>
                       <th className="px-4 py-2">Trạng thái</th>
                       <th className="px-4 py-2">Nội dung phản hồi</th>
                       <th className="px-4 py-2">Đính kèm</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-gray-100">
                     {getTrackingList().map(({student, reply}) => (
                       <tr key={student.id}>
                         <td className="px-4 py-3 font-medium text-gray-900">{student.name}</td>
                         <td className="px-4 py-3">
                           {reply ? (
                             <span className="flex items-center gap-1 text-green-600 text-xs font-bold uppercase">
                               <CheckCircle size={14} /> Đã nộp
                             </span>
                           ) : (
                             <span className="flex items-center gap-1 text-gray-400 text-xs font-bold uppercase">
                               <XCircle size={14} /> Chưa nộp
                             </span>
                           )}
                         </td>
                         <td className="px-4 py-3 text-gray-600">{reply ? reply.replyText : '-'}</td>
                         <td className="px-4 py-3">
                            {reply && reply.attachmentsJson ? (
                                <div className="flex flex-col gap-1">
                                    {JSON.parse(reply.attachmentsJson).map((link: string, idx: number) => (
                                        <a key={idx} href={link} target="_blank" rel="noopener" className="text-blue-600 hover:underline flex items-center gap-1 text-xs">
                                            <LinkIcon size={12} /> Link {idx + 1}
                                        </a>
                                    ))}
                                </div>
                            ) : '-'}
                         </td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
               </div>
            </div>
          </div>
      )}
    </div>
  );
};

export default Tasks;
