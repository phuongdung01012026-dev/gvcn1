
import React, { useEffect, useState } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { ClassInfo } from '../../src/core/types';
import { Plus, Search, Trash2, Edit2, X, Loader2 } from 'lucide-react';

const Classes = () => {
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassInfo | null>(null);
  const [formData, setFormData] = useState<Partial<ClassInfo>>({
    name: '',
    academicYear: '',
    teacherName: '',
    note: ''
  });
  
  // Loading state for actions
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadClasses = async () => {
    try {
      setIsLoading(true);
      const data = await provider.list<ClassInfo>(RESOURCES.CLASSES);
      setClasses(data);
    } catch (error) {
      console.error("Failed to load classes", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingClass) {
        await provider.update(RESOURCES.CLASSES, editingClass.id, formData);
      } else {
        await provider.add(RESOURCES.CLASSES, formData as any);
      }
      
      // Close modal and reset
      setIsModalOpen(false);
      setEditingClass(null);
      setFormData({ name: '', academicYear: '', teacherName: '', note: '' });
      
      // Reload data
      await loadClasses();
      alert(editingClass ? "Cập nhật thành công!" : "Thêm lớp mới thành công!");
    } catch (error: any) {
      console.error(error);
      alert("Có lỗi xảy ra: " + (error.message || "Không thể kết nối đến máy chủ"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (cls: ClassInfo) => {
    setEditingClass(cls);
    setFormData(cls);
    setIsModalOpen(true);
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    // Critical: Stop propagation to prevent row clicks or other events
    e.preventDefault();
    e.stopPropagation();
    
    if (!id) {
        alert("Lỗi: Không tìm thấy ID của lớp học này. Vui lòng tải lại trang.");
        return;
    }
    
    if (!confirm("Bạn có chắc chắn muốn xóa lớp học này không? Hành động này không thể hoàn tác.")) {
      return;
    }

    try {
      setDeletingId(id);
      console.log("Deleting class with ID:", id);
      await provider.remove(RESOURCES.CLASSES, id);
      console.log("Delete successful, reloading...");
      await loadClasses(); 
      alert("Đã xóa lớp học thành công.");
    } catch (error: any) {
      console.error("Delete Error:", error);
      alert("Lỗi khi xóa: " + (error.message || "Vui lòng thử lại sau."));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Lớp học</h1>
        <button 
          onClick={() => {
            setEditingClass(null);
            setFormData({ name: '', academicYear: '', teacherName: '', note: '' });
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition-colors"
        >
          <Plus size={18} />
          Thêm lớp mới
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 font-medium">
            <tr>
              <th className="px-6 py-3">Tên lớp</th>
              <th className="px-6 py-3">Niên khóa</th>
              <th className="px-6 py-3">GVCN</th>
              <th className="px-6 py-3">Ghi chú</th>
              <th className="px-6 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
               <tr>
                 <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                   <div className="flex justify-center items-center gap-2">
                     <Loader2 className="animate-spin" size={20} /> Đang tải danh sách...
                   </div>
                 </td>
               </tr>
            ) : classes.length === 0 ? (
               <tr>
                 <td colSpan={5} className="px-6 py-8 text-center text-gray-500">Chưa có lớp học nào.</td>
               </tr>
            ) : (
              classes.map((cls) => (
                <tr key={cls.id || Math.random()} className="hover:bg-gray-50 transition-colors group">
                  <td className="px-6 py-3 font-medium text-gray-900">{cls.name}</td>
                  <td className="px-6 py-3">{cls.academicYear}</td>
                  <td className="px-6 py-3">{cls.teacherName}</td>
                  <td className="px-6 py-3 text-gray-500 truncate max-w-xs">{cls.note}</td>
                  <td className="px-6 py-3 text-right flex justify-end gap-2">
                    <button 
                      onClick={() => handleEdit(cls)} 
                      className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                      title="Sửa"
                      disabled={deletingId === cls.id}
                    >
                      <Edit2 size={16} />
                    </button>
                    <button 
                      onClick={(e) => handleDelete(e, cls.id)} 
                      className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
                      title="Xóa"
                      disabled={deletingId === cls.id}
                    >
                      {deletingId === cls.id ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl w-full max-w-md p-6 shadow-2xl transform transition-all">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-gray-900">{editingClass ? 'Sửa thông tin lớp' : 'Thêm lớp mới'}</h3>
              <button 
                onClick={() => !isSubmitting && setIsModalOpen(false)} 
                className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
                disabled={isSubmitting}
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên lớp <span className="text-red-500">*</span></label>
                <input 
                  required 
                  type="text" 
                  value={formData.name} 
                  onChange={e => setFormData({...formData, name: e.target.value})} 
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all" 
                  placeholder="VD: 10A1" 
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Niên khóa <span className="text-red-500">*</span></label>
                <input 
                  required 
                  type="text" 
                  value={formData.academicYear} 
                  onChange={e => setFormData({...formData, academicYear: e.target.value})} 
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all" 
                  placeholder="VD: 2023-2024" 
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Giáo viên chủ nhiệm <span className="text-red-500">*</span></label>
                <input 
                  required 
                  type="text" 
                  value={formData.teacherName} 
                  onChange={e => setFormData({...formData, teacherName: e.target.value})} 
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all" 
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
                <textarea 
                  rows={3} 
                  value={formData.note || ''} 
                  onChange={e => setFormData({...formData, note: e.target.value})} 
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all" 
                  disabled={isSubmitting}
                />
              </div>
              <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)} 
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg font-medium transition-colors"
                  disabled={isSubmitting}
                >
                  Hủy
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium shadow-md transition-all flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                  disabled={isSubmitting}
                >
                  {isSubmitting && <Loader2 size={16} className="animate-spin" />}
                  {isSubmitting ? 'Đang lưu...' : 'Lưu lại'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Classes;
