import React, { useEffect, useState } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { Attendance, AttendanceStatus, Student } from '../../src/core/types';
import { Calendar, CheckCircle, XCircle, Clock, AlertTriangle } from 'lucide-react';

const AttendanceHistory = () => {
  // In a real app, we would get the current user/student ID from Context
  // For Mock Demo, we pick the first student from the list or a hardcoded one
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [history, setHistory] = useState<Attendance[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      // Demo: Authenticate as "Student 1"
      const students = await provider.list<Student>(RESOURCES.STUDENTS);
      if (students.length > 0) {
        setCurrentStudent(students[0]); // Default to first student
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (!currentStudent || !selectedMonth) return;

    const loadHistory = async () => {
      setLoading(true);
      const data = await provider.listAttendanceByStudent(currentStudent.id, selectedMonth);
      // Sort by date descending
      data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setHistory(data);
      setLoading(false);
    };

    loadHistory();
  }, [currentStudent, selectedMonth]);

  const stats = {
    present: history.filter(h => h.status === AttendanceStatus.PRESENT).length,
    absent: history.filter(h => h.status === AttendanceStatus.ABSENT_EXCUSED || h.status === AttendanceStatus.ABSENT_UNEXCUSED).length,
    late: history.filter(h => h.status === AttendanceStatus.LATE).length,
  };

  const getStatusDisplay = (status: AttendanceStatus) => {
    switch (status) {
      case AttendanceStatus.PRESENT:
        return { icon: CheckCircle, text: 'Có mặt', color: 'text-emerald-600', bg: 'bg-emerald-50' };
      case AttendanceStatus.ABSENT_EXCUSED:
        return { icon: XCircle, text: 'Nghỉ có phép', color: 'text-blue-600', bg: 'bg-blue-50' };
      case AttendanceStatus.ABSENT_UNEXCUSED:
        return { icon: AlertTriangle, text: 'Nghỉ không phép', color: 'text-red-600', bg: 'bg-red-50' };
      case AttendanceStatus.LATE:
        return { icon: Clock, text: 'Đi muộn', color: 'text-orange-600', bg: 'bg-orange-50' };
      default:
        return { icon: CheckCircle, text: '-', color: 'text-gray-400', bg: 'bg-gray-50' };
    }
  };

  if (!currentStudent) return <div>Đang tải thông tin học sinh...</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Lịch sử chuyên cần</h1>
          <p className="text-gray-500">Học sinh: {currentStudent.name}</p>
        </div>
        <div className="flex items-center gap-2 bg-white px-3 py-2 border border-gray-300 rounded-lg">
           <Calendar size={18} className="text-gray-500" />
           <input 
             type="month"
             value={selectedMonth}
             onChange={(e) => setSelectedMonth(e.target.value)}
             className="bg-transparent outline-none text-sm font-medium text-gray-700"
           />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 text-center">
           <p className="text-emerald-600 text-sm font-medium mb-1">Có mặt</p>
           <p className="text-2xl font-bold text-emerald-700">{stats.present}</p>
        </div>
        <div className="bg-red-50 p-4 rounded-xl border border-red-100 text-center">
           <p className="text-red-600 text-sm font-medium mb-1">Vắng</p>
           <p className="text-2xl font-bold text-red-700">{stats.absent}</p>
        </div>
        <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 text-center">
           <p className="text-orange-600 text-sm font-medium mb-1">Đi muộn</p>
           <p className="text-2xl font-bold text-orange-700">{stats.late}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 font-bold text-gray-900">Chi tiết điểm danh</div>
        {loading ? (
          <div className="p-8 text-center text-gray-500">Đang tải dữ liệu...</div>
        ) : history.length === 0 ? (
          <div className="p-8 text-center text-gray-500">Chưa có dữ liệu điểm danh trong tháng này.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {history.map(record => {
              const display = getStatusDisplay(record.status);
              const Icon = display.icon;
              return (
                <div key={record.id} className="p-4 flex items-center justify-between hover:bg-gray-50">
                   <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${display.bg} ${display.color}`}>
                        <Icon size={20} />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {new Date(record.date).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' })}
                        </p>
                        {record.note && <p className="text-sm text-gray-500 italic">"{record.note}"</p>}
                      </div>
                   </div>
                   <div className={`px-3 py-1 rounded-full text-sm font-medium ${display.bg} ${display.color}`}>
                     {display.text}
                   </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AttendanceHistory;
