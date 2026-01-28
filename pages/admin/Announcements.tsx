import React, { useEffect, useState } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { Announcement, ClassInfo } from '../../src/core/types';
import { Plus, Search, Trash2, Edit2, X, Pin, Megaphone, Filter } from 'lucide-react';

const Announcements = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  
  // Filter & Search
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');

  // Modal & Form
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<Announcement>>({
    title: '',
    content: '',
    target: 'all',
    classId: '',
    pinned: false,
    date: ''
  });

  const fetchData = async () => {
    const [aData, cData] = await Promise.all([
      provider.list<Announcement>(RESOURCES.ANNOUNCEMENTS),
      provider.list<ClassInfo>(RESOURCES.CLASSES)
    ]);
    setAnnouncements(aData);
    setClasses(cData);
    if (cData.length > 0 && !selectedClassId) setSelectedClassId(cData[0].id);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await provider.update(RESOURCES.ANNOUNCEMENTS, editingId, formData);
    } else {
      const newPayload = { ...formData, date: new Date().toISOString() };
      await provider.add(RESOURCES.ANNOUNCEMENTS, newPayload as any);
    }
    setIsModalOpen(false);
    fetchData();
  };

  const handleEdit = (a: Announcement) => {
    setEditingId(a.id);
    setFormData(a);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Xóa thông báo này?")) {
      await provider.remove(RESOURCES.ANNOUNCEMENTS, id);
      fetchData();
    }
  };

  const handleAdd = () => {
    setEditingId(null);
    setFormData({
      title: '',
      content: '',
      target: 'all',
      classId: selectedClassId || (classes.length > 0 ? classes[0].id : ''),
      pinned: false,
      date: new Date().toISOString()
    });
    setIsModalOpen(true);
  };

  const filteredData = announcements
    .filter(a => !selectedClassId || a.classId === selectedClassId)
    .filter(a => a.title.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .sort((a, b) => (b.pinned === a.pinned ? 0 : b.pinned ? 1 : -1)); // Pinned first

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
           <h1 className="text-2xl font-bold text-gray-900">Quản lý Thông báo</h1>
           <p className="text-gray-500">Tin tức, sự kiện và thông báo của lớp</p>
        </div>
        <button 
          onClick={handleAdd}
          className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium"
        >
          <Plus size={18} />
          Thêm thông báo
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
                 placeholder="Tìm theo tiêu đề..." 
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
                <th className="px-6 py-3 w-10"></th>
                <th className="px-6 py-3">Tiêu đề</th>
                <th className="px-6 py-3">Đối tượng</th>
                <th className="px-6 py-3">Ngày đăng</th>
                <th className="px-6 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredData.length > 0 ? filteredData.map((item) => (
                <tr key={item.id} className={`hover:bg-gray-50 ${item.pinned ? 'bg-yellow-50/50' : ''}`}>
                  <td className="px-6 py-3 text-center">
                    {item.pinned && <Pin size={16} className="text-yellow-600 fill-yellow-600 transform rotate-45" />}
                  </td>
                  <td className="px-6 py-3">
                    <p className="font-medium text-gray-900">{item.title}</p>
                    <p className="text-gray-500 truncate max-w-xs">{item.content}</p>
                  </td>
                  <td className="px-6 py-3">
                    <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-md text-xs font-medium uppercase">
                        {item.target === 'all' ? 'Tất cả' : item.target === 'parents' ? 'Phụ huynh' : 'Học sinh'}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-gray-600">
                    {new Date(item.date).toLocaleDateString('vi-VN')}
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
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    Không có thông báo nào.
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
              <h3 className="text-lg font-bold">{editingId ? 'Sửa thông báo' : 'Thêm thông báo mới'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
               <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề</label>
                  <input required type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" />
               </div>
               
               <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nội dung</label>
                  <textarea required rows={4} value={formData.content} onChange={e => setFormData({...formData, content: e.target.value})} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" />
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
                    <label className="block text-sm font-medium text-gray-700 mb-1">Đối tượng</label>
                    <select value={formData.target} onChange={e => setFormData({...formData, target: e.target.value as any})} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
                      <option value="all">Tất cả</option>
                      <option value="parents">Phụ huynh</option>
                      <option value="students">Học sinh</option>
                    </select>
                 </div>
               </div>

               <div className="flex items-center gap-2 pt-2">
                 <input 
                    type="checkbox" 
                    id="pinned" 
                    checked={formData.pinned} 
                    onChange={e => setFormData({...formData, pinned: e.target.checked})}
                    className="w-4 h-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500"
                 />
                 <label htmlFor="pinned" className="text-sm text-gray-700 flex items-center gap-1">
                    <Pin size={14} /> Ghim tin này lên đầu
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
    </div>
  );
};

export default Announcements;
