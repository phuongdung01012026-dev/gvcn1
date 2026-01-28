import React, { useEffect, useState } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { Behavior, BehaviorType, Student } from '../../src/core/types';
import { Star, AlertTriangle, Trophy } from 'lucide-react';

const BehaviorHistory = () => {
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [history, setHistory] = useState<Behavior[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      // Mock: Login as first student
      const students = await provider.list<Student>(RESOURCES.STUDENTS);
      if (students.length > 0) {
        setCurrentStudent(students[0]);
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (!currentStudent) return;
    const loadData = async () => {
      setLoading(true);
      const allBehaviors = await provider.list<Behavior>(RESOURCES.BEHAVIORS);
      const studentBehaviors = allBehaviors
        .filter(b => b.studentId === currentStudent.id)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      
      setHistory(studentBehaviors);
      setLoading(false);
    };
    loadData();
  }, [currentStudent]);

  const stats = {
    totalPoints: history.reduce((acc, curr) => acc + curr.points, 0),
    praiseCount: history.filter(h => h.type === BehaviorType.PRAISE).length,
    warnCount: history.filter(h => h.type === BehaviorType.WARN).length
  };

  if (!currentStudent) return <div>Loading...</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Sổ rèn luyện</h1>
            <p className="text-gray-500">Học sinh: {currentStudent.name}</p>
          </div>
          <div className="flex items-center gap-2 bg-yellow-50 px-4 py-2 rounded-xl border border-yellow-100">
             <Trophy className="text-yellow-600" />
             <div>
                <p className="text-xs text-yellow-600 font-bold uppercase">Tổng điểm</p>
                <p className="text-xl font-bold text-yellow-700">{stats.totalPoints}</p>
             </div>
          </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
         <div className="bg-green-50 p-4 rounded-xl border border-green-100">
            <div className="flex items-center gap-2 mb-2">
               <Star className="text-green-600" size={20} />
               <span className="font-bold text-green-700">Khen thưởng</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{stats.praiseCount}</p>
         </div>
         <div className="bg-red-50 p-4 rounded-xl border border-red-100">
            <div className="flex items-center gap-2 mb-2">
               <AlertTriangle className="text-red-600" size={20} />
               <span className="font-bold text-red-700">Nhắc nhở</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{stats.warnCount}</p>
         </div>
      </div>

      <div className="space-y-4">
        <h3 className="font-bold text-gray-900">Nhật ký hoạt động</h3>
        {loading ? (
             <p className="text-gray-500 text-center py-4">Đang tải...</p>
        ) : history.length === 0 ? (
             <p className="text-gray-500 text-center py-4 bg-white rounded-xl border border-gray-100">Chưa có ghi nhận nào.</p>
        ) : (
            history.map((item) => (
                <div key={item.id} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex gap-4">
                   <div className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${item.type === BehaviorType.PRAISE ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                      {item.type === BehaviorType.PRAISE ? <Star size={20} className="fill-current" /> : <AlertTriangle size={20} />}
                   </div>
                   <div className="flex-1">
                      <div className="flex justify-between items-start">
                         <h4 className={`font-bold ${item.type === BehaviorType.PRAISE ? 'text-green-700' : 'text-red-700'}`}>
                           {item.type === BehaviorType.PRAISE ? 'Khen thưởng' : 'Nhắc nhở'}
                         </h4>
                         <span className="text-sm text-gray-400">{new Date(item.date).toLocaleDateString('vi-VN')}</span>
                      </div>
                      <p className="text-gray-800 mt-1">{item.content}</p>
                   </div>
                   <div className={`font-bold self-center ${item.points > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {item.points > 0 ? `+${item.points}` : item.points}
                   </div>
                </div>
            ))
        )}
      </div>
    </div>
  );
};

export default BehaviorHistory;
