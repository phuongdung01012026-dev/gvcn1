import React, { useEffect, useState } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { Behavior, BehaviorType, Student, ClassInfo } from '../../src/core/types';
import { Plus, Search, Trash2, Edit2, X, Star, AlertTriangle, Filter } from 'lucide-react';

const BehaviorManager = () => {
  const [behaviors, setBehaviors] = useState<Behavior[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  
  // Filters
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [filterMonth, setFilterMonth] = useState<string>(new Date().toISOString().slice(0, 7));

  // Modal & Form
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<Behavior>>({
    studentId: '',
    date: new Date().toISOString().split('T')[0],
    type: BehaviorType.PRAISE,
    content: '',
    points: 10
  });

  const fetchData = async () => {
    const [bData, sData, cData] = await Promise.all([
      provider.list<Behavior>(RESOURCES.BEHAVIORS),
      provider.list<Student>(RESOURCES.STUDENTS),
      provider.list<ClassInfo>(RESOURCES.CLASSES)
    ]);
    setBehaviors(bData);
    setStudents(sData);
    setClasses(cData);
    if (cData.length > 0 && !selectedClassId) setSelectedClassId(cData[0].id);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await provider.update(RESOURCES.BEHAVIORS, editingId, formData);
    } else {
      await provider.add(RESOURCES.BEHAVIORS, formData as any);
    }
    setIsModalOpen(false);
    fetchData();
  };

  const handleEdit = (b: Behavior) => {
    setEditingId(b.id);
    setFormData({
        ...b,
        date: b.date.split('T')[0] // Format for input date
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Xóa ghi nhận này?")) {
      await provider.remove(RESOURCES.BEHAVIORS, id);
      fetchData();
    }
  };

  const handleAdd = () => {
    setEditingId(null);
    setFormData({
      studentId: students.length > 0 ? students[0].id : '',
      date: new Date().toISOString().split('T')[0],
      type: BehaviorType.PRAISE,
      content: '',
      points: 10
    });
    setIsModalOpen(true);
  };

  const onTypeChange = (type: BehaviorType) => {
    const points = type === BehaviorType.PRAISE ? 10 : -5;
    setFormData(prev => ({ ...prev, type, points }));
  };

  // Logic to show records
  const getStudentName = (id: string) => students.find(s => s.id === id)?.name || 'Unknown';
  
  // 1. Filter students by class
  const classStudentIds = students.filter(s => !selectedClassId || s.classId === selectedClassId).map(s => s.id);
  
  // 2. Filter behaviors by those students and date
  const filteredBehaviors = behaviors
    .filter(b => classStudentIds.includes(b.studentId))
    .filter(b => b.date.startsWith(filterMonth))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
           <h1 className="text-2xl font-bold text-gray-900">Quản lý Nề nếp</h1>
           <p className="text-gray-500">Theo dõi thi đua, khen thưởng và nhắc nhở</p>
        </div>
        <button 
          onClick={handleAdd}
          className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium"
        >
          <Plus size={18} />
          Thêm ghi nhận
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
            <div className="flex items-center gap-2 bg-white px-3 py-2 border border-gray-300 rounded-lg">
               <input 
                 type="month"
                 value={filterMonth}
                 onChange={(e) => setFilterMonth(e.target.value)}
                 className="bg-transparent outline-none text-sm font-medium text-gray-700"
               />
            </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-medium">
                <th className="px-6 py-3">Ngày</th>
                <th className="px-6 py-3">Học sinh</th>
                <th className="px-6 py-3">Loại</th>
                <th className="px-6 py-3">Nội dung</th>
                <th className="px-6 py-3 text-center">Điểm</th>
                <th className="px-6 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredBehaviors.length > 0 ? filteredBehaviors.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3 text-gray-600">
                    {new Date(item.date).toLocaleDateString('vi-VN')}
                  </td>
                  <td className="px-6 py-3 font-medium text-gray-900">{getStudentName(item.studentId)}</td>
                  <td className="px-6 py-3">
                    {item.type === BehaviorType.PRAISE ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            <Star size={12} className="fill-current" /> Khen thưởng
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            <AlertTriangle size={12} /> Nhắc nhở
                        </span>
                    )}
                  </td>
                  <td className="px-6 py-3 text-gray-700">{item.content}</td>
                  <td className={`px-6 py-3 text-center font-bold ${item.points > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {item.points > 0 ? `+${item.points}` : item.points}
                  </td>
                  <td className="px-6 py-3 text-right flex items-center justify-end gap-2">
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
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    Chưa có ghi nhận nào trong tháng này.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

       {/* Modal */}
       {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl w-full max-w-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">{editingId ? 'Sửa ghi nhận' : 'Thêm ghi nhận nề nếp'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
               <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Học sinh</label>
                  <select 
                    required 
                    value={formData.studentId} 
                    onChange={e => setFormData({...formData, studentId: e.target.value})} 
                    className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                     {students
                        .filter(s => !selectedClassId || s.classId === selectedClassId)
                        .map(s => <option key={s.id} value={s.id}>{s.name}</option>)
                     }
                  </select>
               </div>
               
               <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Ngày ghi nhận</label>
                    <input required type="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" />
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Loại</label>
                    <div className="flex gap-2">
                       <button 
                        type="button"
                        onClick={() => onTypeChange(BehaviorType.PRAISE)}
                        className={`flex-1 py-2 text-sm font-medium rounded-lg border ${formData.type === BehaviorType.PRAISE ? 'bg-green-50 border-green-200 text-green-700 ring-1 ring-green-300' : 'border-gray-200 text-gray-600'}`}
                       >
                         Khen
                       </button>
                       <button 
                        type="button"
                        onClick={() => onTypeChange(BehaviorType.WARN)}
                        className={`flex-1 py-2 text-sm font-medium rounded-lg border ${formData.type === BehaviorType.WARN ? 'bg-red-50 border-red-200 text-red-700 ring-1 ring-red-300' : 'border-gray-200 text-gray-600'}`}
                       >
                         Nhắc
                       </button>
                    </div>
                 </div>
               </div>

               <div>
                 <label className="block text-sm font-medium text-gray-700 mb-1">Nội dung / Vi phạm</label>
                 <textarea required rows={2} value={formData.content} onChange={e => setFormData({...formData, content: e.target.value})} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" placeholder="VD: Nhặt được của rơi, Không làm bài tập..." />
               </div>

               <div>
                 <label className="block text-sm font-medium text-gray-700 mb-1">Điểm cộng/trừ</label>
                 <input required type="number" value={formData.points} onChange={e => setFormData({...formData, points: parseInt(e.target.value)})} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" />
               </div>

              <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Hủy</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Lưu lại</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BehaviorManager;
