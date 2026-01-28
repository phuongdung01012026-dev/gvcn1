
import React, { useEffect, useState } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { Question, QuestionType } from '../../src/core/types';
import { Plus, Search, Trash2, Edit2, X, CheckCircle, HelpCircle, GripVertical, Filter } from 'lucide-react';

const GRADES = ['10', '11', '12'];
const SUBJECTS = [
    'Toán học', 'Vật lý', 'Hóa học', 'Sinh học', 
    'Ngữ văn', 'Lịch sử', 'Địa lý', 'Tiếng Anh', 
    'GDCD', 'Tin học', 'Công nghệ', 'Hoạt động trải nghiệm'
];

const QuestionBank = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterGrade, setFilterGrade] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Form State
  const [formData, setFormData] = useState<Partial<Question>>({
    type: 'multiple-choice',
    content: '',
    options: ['', '', '', ''],
    pairs: [{ left: '', right: '' }, { left: '', right: '' }],
    correctAnswer: '',
    points: 10,
    subject: SUBJECTS[0],
    grade: GRADES[0]
  });

  const fetchQuestions = async () => {
    const data = await provider.list<Question>(RESOURCES.QUESTIONS);
    setQuestions(data);
  };

  useEffect(() => {
    fetchQuestions();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.content) {
        alert("Vui lòng nhập nội dung câu hỏi.");
        return;
    }

    // Validation for specific types
    if (formData.type === 'multiple-choice' || formData.type === 'true-false') {
        if (!formData.correctAnswer) {
            alert("Vui lòng chọn đáp án đúng.");
            return;
        }
    } else if (formData.type === 'matching') {
        const validPairs = formData.pairs?.filter(p => p.left && p.right) || [];
        if (validPairs.length < 2) {
            alert("Vui lòng nhập ít nhất 2 cặp nối hợp lệ.");
            return;
        }
        formData.pairs = validPairs;
    } else if (formData.type === 'sorting') {
        const validOptions = formData.options?.filter(o => o) || [];
        if (validOptions.length < 2) {
            alert("Vui lòng nhập ít nhất 2 mục để sắp xếp.");
            return;
        }
        formData.options = validOptions;
    }

    if (editingId) {
      await provider.update(RESOURCES.QUESTIONS, editingId, formData);
    } else {
      await provider.add(RESOURCES.QUESTIONS, formData as any);
    }
    setIsModalOpen(false);
    fetchQuestions();
  };

  const handleEdit = (q: Question) => {
    setEditingId(q.id);
    setFormData({
        ...q,
        options: q.options || ['', '', '', ''],
        pairs: q.pairs || [{ left: '', right: '' }, { left: '', right: '' }],
        grade: q.grade || GRADES[0],
        subject: q.subject || SUBJECTS[0]
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Xóa câu hỏi này?")) {
      await provider.remove(RESOURCES.QUESTIONS, id);
      fetchQuestions();
    }
  };

  const handleAdd = () => {
    setEditingId(null);
    setFormData({
      type: 'multiple-choice',
      content: '',
      options: ['', '', '', ''],
      pairs: [{ left: '', right: '' }, { left: '', right: '' }],
      correctAnswer: '',
      points: 10,
      subject: filterSubject || SUBJECTS[0],
      grade: filterGrade || GRADES[0]
    });
    setIsModalOpen(true);
  };

  // --- Handlers for MC / TF ---
  const handleOptionChange = (index: number, value: string) => {
      const newOptions = [...(formData.options || [])];
      newOptions[index] = value;
      setFormData({ ...formData, options: newOptions });
  };

  // --- Handlers for Matching ---
  const handlePairChange = (index: number, field: 'left' | 'right', value: string) => {
      const newPairs = [...(formData.pairs || [])];
      newPairs[index] = { ...newPairs[index], [field]: value };
      setFormData({ ...formData, pairs: newPairs });
  };
  const addPair = () => {
      setFormData({ ...formData, pairs: [...(formData.pairs || []), { left: '', right: '' }] });
  };
  const removePair = (index: number) => {
      const newPairs = [...(formData.pairs || [])];
      newPairs.splice(index, 1);
      setFormData({ ...formData, pairs: newPairs });
  };

  // --- Handlers for Sorting ---
  const addSortOption = () => {
      setFormData({ ...formData, options: [...(formData.options || []), ''] });
  };
  const removeSortOption = (index: number) => {
      const newOptions = [...(formData.options || [])];
      newOptions.splice(index, 1);
      setFormData({ ...formData, options: newOptions });
  };

  const filteredQuestions = questions.filter(q => {
    const matchesSearch = q.content.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesGrade = !filterGrade || q.grade === filterGrade;
    const matchesSubject = !filterSubject || q.subject === filterSubject;
    return matchesSearch && matchesGrade && matchesSubject;
  });

  const getTypeLabel = (type: QuestionType) => {
      switch(type) {
          case 'multiple-choice': return 'Trắc nghiệm';
          case 'true-false': return 'Đúng / Sai';
          case 'matching': return 'Nối cột';
          case 'sorting': return 'Kéo thả / Sắp xếp';
          default: return type;
      }
  };

  const getTypeColor = (type: QuestionType) => {
    switch(type) {
        case 'multiple-choice': return 'bg-blue-100 text-blue-700';
        case 'true-false': return 'bg-orange-100 text-orange-700';
        case 'matching': return 'bg-purple-100 text-purple-700';
        case 'sorting': return 'bg-teal-100 text-teal-700';
        default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
           <h1 className="text-2xl font-bold text-gray-900">Ngân hàng câu hỏi</h1>
           <p className="text-gray-500">Quản lý câu hỏi cho trò chơi và bài kiểm tra</p>
        </div>
        <button 
          onClick={handleAdd}
          className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium"
        >
          <Plus size={18} />
          Thêm câu hỏi
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {/* Filter Bar */}
        <div className="p-4 border-b border-gray-100 bg-gray-50 flex gap-4 flex-wrap">
          <div className="flex items-center gap-2 bg-white px-3 py-2 border border-gray-300 rounded-lg">
             <Filter size={18} className="text-gray-500" />
             <select 
               value={filterGrade}
               onChange={(e) => setFilterGrade(e.target.value)}
               className="bg-transparent outline-none text-sm font-medium text-gray-700 min-w-[100px]"
             >
               <option value="">Tất cả khối</option>
               {GRADES.map(g => <option key={g} value={g}>Khối {g}</option>)}
             </select>
          </div>
          <div className="flex items-center gap-2 bg-white px-3 py-2 border border-gray-300 rounded-lg">
             <Filter size={18} className="text-gray-500" />
             <select 
               value={filterSubject}
               onChange={(e) => setFilterSubject(e.target.value)}
               className="bg-transparent outline-none text-sm font-medium text-gray-700 min-w-[120px]"
             >
               <option value="">Tất cả môn</option>
               {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
             </select>
          </div>
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Tìm kiếm nội dung..." 
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-medium">
                <th className="px-6 py-3 w-32">Loại</th>
                <th className="px-6 py-3">Khối | Môn</th>
                <th className="px-6 py-3">Nội dung câu hỏi</th>
                <th className="px-6 py-3">Đáp án / Chi tiết</th>
                <th className="px-6 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredQuestions.length > 0 ? filteredQuestions.map((q) => (
                <tr key={q.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3">
                     <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${getTypeColor(q.type)}`}>
                         {getTypeLabel(q.type)}
                     </span>
                  </td>
                  <td className="px-6 py-3 text-gray-700">
                      <div className="font-bold">Khối {q.grade || '?'}</div>
                      <div className="text-xs text-gray-500">{q.subject || 'Chưa phân loại'}</div>
                  </td>
                  <td className="px-6 py-3 font-medium text-gray-900 max-w-md truncate">{q.content}</td>
                  <td className="px-6 py-3 text-gray-600">
                      {q.type === 'matching' ? (
                          <span className="italic">{q.pairs?.length} cặp nối</span>
                      ) : q.type === 'sorting' ? (
                          <span className="italic">Sắp xếp {q.options?.length} mục</span>
                      ) : (
                          <span className="text-green-600 font-medium">{q.correctAnswer}</span>
                      )}
                  </td>
                  <td className="px-6 py-3 text-right flex items-center justify-end gap-2">
                    <button onClick={() => handleEdit(q)} className="p-1 text-gray-400 hover:text-indigo-600">
                      <Edit2 size={16} />
                    </button>
                    <button onClick={() => handleDelete(q.id)} className="p-1 text-gray-400 hover:text-red-600">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    Chưa có câu hỏi nào.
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
          <div className="bg-white rounded-xl w-full max-w-3xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">{editingId ? 'Sửa câu hỏi' : 'Thêm câu hỏi mới'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
               {/* First Row: Type + Grade + Subject */}
               <div className="grid grid-cols-3 gap-4">
                   <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Loại câu hỏi</label>
                        <select 
                            value={formData.type} 
                            onChange={e => setFormData({...formData, type: e.target.value as QuestionType})} 
                            className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                        >
                            <option value="multiple-choice">Trắc nghiệm</option>
                            <option value="true-false">Đúng / Sai</option>
                            <option value="matching">Nối cột</option>
                            <option value="sorting">Sắp xếp</option>
                        </select>
                   </div>
                   <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Khối lớp</label>
                        <select 
                            value={formData.grade} 
                            onChange={e => setFormData({...formData, grade: e.target.value})} 
                            className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                        >
                            {GRADES.map(g => <option key={g} value={g}>Khối {g}</option>)}
                        </select>
                   </div>
                   <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Môn học</label>
                        <select 
                            value={formData.subject} 
                            onChange={e => setFormData({...formData, subject: e.target.value})} 
                            className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                        >
                            {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                   </div>
               </div>
               
               <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nội dung câu hỏi</label>
                  <textarea 
                    required 
                    rows={3} 
                    value={formData.content} 
                    onChange={e => setFormData({...formData, content: e.target.value})} 
                    className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" 
                    placeholder="Nhập câu hỏi..."
                  />
               </div>

               {/* Dynamic Options Rendering based on Type */}
               <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                      {formData.type === 'matching' ? 'Các cặp nối (Cột A - Cột B)' 
                       : formData.type === 'sorting' ? 'Thứ tự đúng (Hệ thống sẽ xáo trộn khi chơi)' 
                       : 'Đáp án'}
                  </label>
                  
                  {formData.type === 'multiple-choice' && (
                      <div className="space-y-3">
                          {formData.options?.map((opt, idx) => (
                              <div key={idx} className="flex items-center gap-3">
                                  <input 
                                    type="radio" 
                                    name="correctAnswer"
                                    checked={formData.correctAnswer === opt && opt !== ''}
                                    onChange={() => setFormData({...formData, correctAnswer: opt})}
                                    className="w-4 h-4 text-indigo-600 focus:ring-indigo-500"
                                  />
                                  <input 
                                    type="text"
                                    value={opt}
                                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                                    className="flex-1 border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                                    placeholder={`Đáp án ${idx + 1}`}
                                    required
                                  />
                              </div>
                          ))}
                          <p className="text-xs text-gray-500 italic">* Tích chọn vào ô tròn để đánh dấu đáp án đúng.</p>
                      </div>
                  )}

                  {formData.type === 'true-false' && (
                      <div className="flex gap-4">
                          {['Đúng', 'Sai'].map((opt) => (
                              <label key={opt} className={`flex-1 cursor-pointer border rounded-lg p-3 flex items-center gap-3 ${formData.correctAnswer === opt ? 'bg-indigo-50 border-indigo-200 ring-1 ring-indigo-500' : 'bg-white'}`}>
                                  <input 
                                    type="radio" 
                                    name="correctAnswer"
                                    checked={formData.correctAnswer === opt}
                                    onChange={() => setFormData({...formData, correctAnswer: opt})}
                                    className="w-4 h-4 text-indigo-600"
                                  />
                                  <span className="font-medium">{opt}</span>
                              </label>
                          ))}
                      </div>
                  )}

                  {formData.type === 'matching' && (
                      <div className="space-y-3">
                          {formData.pairs?.map((pair, idx) => (
                              <div key={idx} className="flex items-center gap-2">
                                  <span className="text-xs text-gray-400 font-mono w-4">{idx + 1}.</span>
                                  <input 
                                    type="text"
                                    value={pair.left}
                                    onChange={(e) => handlePairChange(idx, 'left', e.target.value)}
                                    className="flex-1 border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                                    placeholder={`Vế trái ${idx + 1}`}
                                  />
                                  <span className="text-gray-400">↔</span>
                                  <input 
                                    type="text"
                                    value={pair.right}
                                    onChange={(e) => handlePairChange(idx, 'right', e.target.value)}
                                    className="flex-1 border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                                    placeholder={`Vế phải ${idx + 1}`}
                                  />
                                  <button type="button" onClick={() => removePair(idx)} className="text-red-400 hover:text-red-600 p-1">
                                      <Trash2 size={16} />
                                  </button>
                              </div>
                          ))}
                          <button type="button" onClick={addPair} className="text-sm text-indigo-600 font-medium flex items-center gap-1 hover:underline">
                             <Plus size={14} /> Thêm cặp nối
                          </button>
                      </div>
                  )}

                  {formData.type === 'sorting' && (
                      <div className="space-y-3">
                          {formData.options?.map((opt, idx) => (
                              <div key={idx} className="flex items-center gap-3">
                                  <div className="text-gray-400 cursor-move"><GripVertical size={16} /></div>
                                  <span className="text-xs text-gray-500 w-16">Thứ tự {idx + 1}</span>
                                  <input 
                                    type="text"
                                    value={opt}
                                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                                    className="flex-1 border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                                    placeholder={`Mục ${idx + 1}`}
                                    required
                                  />
                                  <button type="button" onClick={() => removeSortOption(idx)} className="text-red-400 hover:text-red-600 p-1">
                                      <Trash2 size={16} />
                                  </button>
                              </div>
                          ))}
                          <button type="button" onClick={addSortOption} className="text-sm text-indigo-600 font-medium flex items-center gap-1 hover:underline">
                             <Plus size={14} /> Thêm mục
                          </button>
                      </div>
                  )}

               </div>

               <div>
                 <label className="block text-sm font-medium text-gray-700 mb-1">Điểm số</label>
                 <input 
                    required 
                    type="number" 
                    value={formData.points} 
                    onChange={e => setFormData({...formData, points: parseInt(e.target.value)})} 
                    className="w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500" 
                 />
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

export default QuestionBank;
