
import React, { useEffect, useState, useRef } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { Student, ClassInfo } from '../../src/core/types';
import { Plus, Search, Trash2, Edit2, X, Filter, Download, FileSpreadsheet, Loader2 } from 'lucide-react';
// @ts-ignore
import { read, utils, writeFile } from 'xlsx';

const Students = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [filterClass, setFilterClass] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<Student>>({
    name: '',
    dob: '',
    gender: 'Nam',
    address: '',
    classId: '',
    status: 'active',
    parentId: ''
  });

  // Loading states
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [sData, cData] = await Promise.all([
        provider.list<Student>(RESOURCES.STUDENTS),
        provider.list<ClassInfo>(RESOURCES.CLASSES)
      ]);
      setStudents(sData);
      setClasses(cData);
    } catch (error) {
      console.error("Lỗi tải dữ liệu:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (editingId) {
        await provider.update(RESOURCES.STUDENTS, editingId, formData);
      } else {
        await provider.add(RESOURCES.STUDENTS, formData as any);
      }
      
      // Reload data immediately
      await fetchData();
      
      setIsModalOpen(false);
      alert(editingId ? "Cập nhật thông tin học sinh thành công!" : "Thêm học sinh mới thành công!");
    } catch (error: any) {
      console.error(error);
      alert("Có lỗi xảy ra: " + (error.message || "Vui lòng thử lại sau."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (s: Student) => {
    setEditingId(s.id);
    setFormData(s);
    setIsModalOpen(true);
  };

  const handleCreate = () => {
    setEditingId(null);
    setFormData({
      name: '',
      dob: '',
      gender: 'Nam',
      address: '',
      classId: filterClass || (classes.length > 0 ? classes[0].id : ''),
      status: 'active',
      parentId: 'p_temp' 
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bạn có chắc muốn xóa học sinh này? Hành động này không thể hoàn tác.")) {
      return;
    }

    setDeletingId(id);
    try {
      await provider.remove(RESOURCES.STUDENTS, id);
      await fetchData();
      alert("Đã xóa học sinh thành công.");
    } catch (error: any) {
      console.error(error);
      alert("Lỗi khi xóa: " + (error.message || "Vui lòng thử lại."));
    } finally {
      setDeletingId(null);
    }
  };

  // --- Import / Export Logic with XLSX ---

  const handleDownloadTemplate = () => {
    const data = [
        { "Họ và tên": "Nguyễn Văn A", "Ngày sinh": "2008-01-01", "Giới tính": "Nam", "Địa chỉ": "Hà Nội" },
        { "Họ và tên": "Trần Thị B", "Ngày sinh": "2008-05-20", "Giới tính": "Nữ", "Địa chỉ": "Hồ Chí Minh" }
    ];
    const ws = utils.json_to_sheet(data);
    const wb = utils.book_new();
    utils.book_append_sheet(wb, ws, "DanhSachHocSinh");
    writeFile(wb, "mau_nhap_hoc_sinh.xlsx");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const targetClassId = filterClass || (classes.length > 0 ? classes[0].id : '');
    if (!targetClassId) {
        alert("Vui lòng tạo hoặc chọn một lớp học trước khi nhập học sinh.");
        return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
        const data = event.target?.result;
        if (!data) return;

        try {
            const wb = read(data, { type: 'array' });
            const wsName = wb.SheetNames[0];
            const ws = wb.Sheets[wsName];
            // Convert to JSON
            const jsonData: any[] = utils.sheet_to_json(ws);

            let successCount = 0;
            for (const row of jsonData) {
                // Map columns
                const name = row["Họ và tên"] || row["name"];
                let dob = row["Ngày sinh"] || row["dob"];
                const genderRaw = row["Giới tính"] || row["gender"];
                const address = row["Địa chỉ"] || row["address"] || '';

                if (!name) continue;

                // Simple gender mapping
                const gender = (genderRaw && genderRaw.toString().toLowerCase().includes('nữ')) ? 'Nữ' : 'Nam';

                // Handle date (Excel serial date or string)
                if (typeof dob === 'number') {
                    // Excel date to JS Date
                    const dateObj = new Date(Math.round((dob - 25569) * 86400 * 1000));
                    dob = dateObj.toISOString().split('T')[0];
                } else if (!dob) {
                    dob = new Date().toISOString().split('T')[0];
                }

                await provider.add(RESOURCES.STUDENTS, {
                    name,
                    dob,
                    gender,
                    address,
                    classId: targetClassId,
                    status: 'active',
                    parentId: 'p_imported'
                });
                successCount++;
            }

            alert(`Đã nhập thành công ${successCount} học sinh vào lớp ${classes.find(c => c.id === targetClassId)?.name || targetClassId}.`);
            if (fileInputRef.current) fileInputRef.current.value = '';
            fetchData();

        } catch (error) {
            console.error(error);
            alert("Lỗi khi đọc file Excel. Vui lòng kiểm tra lại định dạng.");
        }
    };
    reader.readAsArrayBuffer(file);
  };

  const filteredStudents = students.filter(s => {
    const matchName = s.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchClass = filterClass ? s.classId === filterClass : true;
    return matchName && matchClass;
  });

  const getClassName = (id: string) => classes.find(c => c.id === id)?.name || id;

  return (
    <div>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Danh sách học sinh</h1>
          <p className="text-sm text-gray-500">Quản lý hồ sơ học sinh toàn trường</p>
        </div>
        
        <div className="flex flex-wrap gap-2">
            <button 
                onClick={handleDownloadTemplate}
                className="flex items-center justify-center gap-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg font-medium transition-colors"
                title="Tải file mẫu Excel"
            >
                <Download size={18} />
                <span className="hidden sm:inline">Tải mẫu Excel</span>
            </button>
            
            <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
            >
                <FileSpreadsheet size={18} />
                <span className="hidden sm:inline">Nhập Excel</span>
            </button>
            {/* Hidden Input */}
            <input 
                type="file" 
                accept=".xlsx, .xls" 
                ref={fileInputRef} 
                className="hidden" 
                onChange={handleFileUpload}
            />

            <button 
                onClick={handleCreate}
                className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
            >
                <Plus size={18} />
                <span>Thêm mới</span>
            </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-gray-50 flex gap-4 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Tìm kiếm theo tên..." 
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-gray-500" />
            <select 
              className="border border-gray-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={filterClass}
              onChange={e => setFilterClass(e.target.value)}
            >
              <option value="">Tất cả các lớp</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-medium">
                <th className="px-6 py-3">Họ và tên</th>
                <th className="px-6 py-3">Lớp</th>
                <th className="px-6 py-3">Ngày sinh</th>
                <th className="px-6 py-3">Giới tính</th>
                <th className="px-6 py-3">Địa chỉ</th>
                <th className="px-6 py-3">Trạng thái</th>
                <th className="px-6 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                 <tr>
                   <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                     <div className="flex justify-center items-center gap-2">
                       <Loader2 className="animate-spin" size={20} /> Đang tải danh sách...
                     </div>
                   </td>
                 </tr>
              ) : filteredStudents.length > 0 ? filteredStudents.map((student) => (
                <tr key={student.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3 font-medium text-gray-900">{student.name}</td>
                  <td className="px-6 py-3 text-gray-600">{getClassName(student.classId)}</td>
                  <td className="px-6 py-3 text-gray-600">{student.dob}</td>
                  <td className="px-6 py-3 text-gray-600">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${student.gender === 'Nam' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'}`}>
                      {student.gender}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-gray-600 truncate max-w-[150px]">{student.address || '-'}</td>
                  <td className="px-6 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium 
                      ${student.status === 'active' ? 'bg-green-100 text-green-700' : 
                        student.status === 'suspended' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'}`}>
                      {student.status === 'active' ? 'Đang học' : student.status === 'suspended' ? 'Đình chỉ' : 'Chuyển trường'}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-right flex items-center justify-end gap-2">
                    <button 
                      onClick={() => handleEdit(student)} 
                      className="p-1 text-gray-400 hover:text-indigo-600"
                      disabled={deletingId === student.id}
                    >
                      <Edit2 size={16} />
                    </button>
                    <button 
                      onClick={() => handleDelete(student.id)} 
                      className="p-1 text-gray-400 hover:text-red-600 disabled:opacity-50"
                      disabled={deletingId === student.id}
                    >
                      {deletingId === student.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                    </button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                    Không tìm thấy học sinh nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

       {/* Modal */}
       {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">{editingId ? 'Sửa hồ sơ học sinh' : 'Thêm học sinh mới'}</h3>
              <button 
                onClick={() => !isSubmitting && setIsModalOpen(false)} 
                className="text-gray-400 hover:text-gray-600"
                disabled={isSubmitting}
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Họ và tên <span className="text-red-500">*</span></label>
                    <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" disabled={isSubmitting} />
                 </div>
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Lớp <span className="text-red-500">*</span></label>
                    <select required value={formData.classId} onChange={e => setFormData({...formData, classId: e.target.value})} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500 bg-white" disabled={isSubmitting}>
                      <option value="">Chọn lớp</option>
                      {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                 </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                   <label className="block text-sm font-medium text-gray-700 mb-1">Ngày sinh</label>
                   <input required type="date" value={formData.dob} onChange={e => setFormData({...formData, dob: e.target.value})} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" disabled={isSubmitting} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Giới tính</label>
                  <select value={formData.gender} onChange={e => setFormData({...formData, gender: e.target.value as any})} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500 bg-white" disabled={isSubmitting}>
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Địa chỉ</label>
                <input type="text" value={formData.address || ''} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" disabled={isSubmitting} />
              </div>

              <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
                  <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value as any})} className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500 bg-white" disabled={isSubmitting}>
                    <option value="active">Đang học</option>
                    <option value="suspended">Đình chỉ</option>
                    <option value="transferred">Chuyển trường</option>
                  </select>
                </div>

              <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)} 
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                  disabled={isSubmitting}
                >
                  Hủy
                </button>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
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

export default Students;
