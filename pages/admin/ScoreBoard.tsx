
import React, { useEffect, useState } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { ClassInfo, Student, Score, ScoreType } from '../../src/core/types';
import { Filter, Save } from 'lucide-react';

const SUBJECTS = [
    'Toán học', 'Vật lý', 'Hóa học', 'Sinh học', 
    'Ngữ văn', 'Lịch sử', 'Địa lý', 'Tiếng Anh', 
    'GDCD', 'Tin học', 'Công nghệ'
];

const COLUMNS: { key: ScoreType, label: string }[] = [
    { key: 'oral', label: 'Miệng' },
    { key: '15min', label: '15 Phút' },
    { key: 'midterm', label: 'Giữa kỳ' },
    { key: 'final', label: 'Cuối kỳ' }
];

const ScoreBoard = () => {
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [scores, setScores] = useState<Score[]>([]);
  
  // Filters
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSubject, setSelectedSubject] = useState(SUBJECTS[0]);
  const [selectedTerm, setSelectedTerm] = useState<'HK1' | 'HK2'>('HK1');
  const [loading, setLoading] = useState(false);

  // Load classes initially
  useEffect(() => {
    const init = async () => {
      const cls = await provider.list<ClassInfo>(RESOURCES.CLASSES);
      setClasses(cls);
      if (cls.length > 0) setSelectedClassId(cls[0].id);
    };
    init();
  }, []);

  // Load students and scores when filters change
  useEffect(() => {
    if (!selectedClassId) return;
    const loadData = async () => {
        setLoading(true);
        const [sts, scs] = await Promise.all([
            provider.list<Student>(RESOURCES.STUDENTS, { classId: selectedClassId }),
            provider.list<Score>(RESOURCES.SCORES, { subject: selectedSubject, term: selectedTerm })
        ]);
        setStudents(sts);
        setScores(scs);
        setLoading(false);
    };
    loadData();
  }, [selectedClassId, selectedSubject, selectedTerm]);

  const getScoreValue = (studentId: string, type: ScoreType) => {
      const record = scores.find(s => s.studentId === studentId && s.type === type);
      return record ? record.value.toString() : '';
  };

  const handleScoreChange = async (studentId: string, type: ScoreType, value: string) => {
      // Allow empty string to clear score (not implemented fully in mock but good for UI)
      // For simplicity, we just update local state or auto-save? 
      // Let's do auto-save logic for mock simplicity
      
      const numVal = parseFloat(value);
      if (value !== '' && (isNaN(numVal) || numVal < 0 || numVal > 10)) return; // Validation

      // Update Local State Optimistically
      const existingIndex = scores.findIndex(s => s.studentId === studentId && s.type === type);
      const newScores = [...scores];
      
      if (value === '') {
          // Remove if cleared
           if (existingIndex !== -1) {
               await provider.remove(RESOURCES.SCORES, scores[existingIndex].id);
               newScores.splice(existingIndex, 1);
           }
      } else {
          // Add or Update
          if (existingIndex !== -1) {
              const updated = await provider.update<Score>(RESOURCES.SCORES, scores[existingIndex].id, { value: numVal });
              newScores[existingIndex] = updated;
          } else {
              const newScore = await provider.add<Score>(RESOURCES.SCORES, {
                  studentId,
                  subject: selectedSubject,
                  type,
                  value: numVal,
                  term: selectedTerm
              });
              newScores.push(newScore);
          }
      }
      setScores(newScores);
  };

  return (
    <div>
       <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
           <h1 className="text-2xl font-bold text-gray-900">Sổ điểm</h1>
           <p className="text-gray-500">Quản lý điểm số học tập</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1 bg-yellow-50 text-yellow-700 rounded-lg text-sm border border-yellow-100">
             <span>Lưu ý: Điểm số được lưu tự động khi nhập.</span>
        </div>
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
                 {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
               </select>
            </div>

             <div className="flex items-center gap-2 bg-white px-3 py-2 border border-gray-300 rounded-lg">
               <span className="text-sm text-gray-500 font-medium">Môn:</span>
               <select 
                 value={selectedSubject}
                 onChange={(e) => setSelectedSubject(e.target.value)}
                 className="bg-transparent outline-none text-sm font-medium text-gray-700"
               >
                 {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
               </select>
            </div>

            <div className="flex items-center gap-2 bg-white px-3 py-2 border border-gray-300 rounded-lg">
               <span className="text-sm text-gray-500 font-medium">Học kỳ:</span>
               <select 
                 value={selectedTerm}
                 onChange={(e) => setSelectedTerm(e.target.value as any)}
                 className="bg-transparent outline-none text-sm font-medium text-gray-700"
               >
                 <option value="HK1">Học kỳ 1</option>
                 <option value="HK2">Học kỳ 2</option>
               </select>
            </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
             <table className="w-full text-left text-sm">
                <thead>
                    <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-medium">
                        <th className="px-6 py-3 w-10">STT</th>
                        <th className="px-6 py-3 w-64">Họ và tên</th>
                        {COLUMNS.map(col => (
                            <th key={col.key} className="px-6 py-3 text-center">{col.label}</th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {loading ? (
                        <tr><td colSpan={6} className="text-center py-8 text-gray-500">Đang tải...</td></tr>
                    ) : students.length === 0 ? (
                        <tr><td colSpan={6} className="text-center py-8 text-gray-500">Chưa có học sinh trong lớp này.</td></tr>
                    ) : (
                        students.map((student, idx) => (
                            <tr key={student.id} className="hover:bg-gray-50">
                                <td className="px-6 py-3 text-center text-gray-400">{idx + 1}</td>
                                <td className="px-6 py-3 font-medium text-gray-900">{student.name}</td>
                                {COLUMNS.map(col => (
                                    <td key={col.key} className="px-6 py-3 text-center">
                                        <input 
                                            type="number" 
                                            min="0" 
                                            max="10" 
                                            step="0.1"
                                            className="w-16 text-center border border-gray-200 rounded py-1 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                                            value={getScoreValue(student.id, col.key)}
                                            onChange={(e) => handleScoreChange(student.id, col.key, e.target.value)}
                                        />
                                    </td>
                                ))}
                            </tr>
                        ))
                    )}
                </tbody>
             </table>
        </div>
      </div>
    </div>
  );
};

export default ScoreBoard;
