import React, { useEffect, useState } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { ClassInfo, ClassReportStats, Attendance, Behavior, Student, BehaviorType, AttendanceStatus } from '../../src/core/types';
import { BarChart3, Calendar, Download, AlertTriangle, CheckCircle, Clock, Star, Users, FileSpreadsheet } from 'lucide-react';

const Reports = () => {
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [mode, setMode] = useState<'weekly' | 'monthly'>('weekly');
  
  // Date Controls
  // Weekly: We pick a date, logic calculates the week
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  // Monthly: YYYY-MM
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  const [stats, setStats] = useState<ClassReportStats | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const init = async () => {
      const cls = await provider.list<ClassInfo>(RESOURCES.CLASSES);
      setClasses(cls);
      if (cls.length > 0) setSelectedClassId(cls[0].id);
    };
    init();
  }, []);

  useEffect(() => {
    if (!selectedClassId) return;
    const loadStats = async () => {
      setLoading(true);
      let data: ClassReportStats;
      if (mode === 'weekly') {
        data = await provider.reportsWeekly(selectedClassId, selectedDate);
      } else {
        data = await provider.reportsMonthly(selectedClassId, selectedMonth);
      }
      setStats(data);
      setLoading(false);
    };
    loadStats();
  }, [selectedClassId, mode, selectedDate, selectedMonth]);

  const handleExport = async (type: 'attendance' | 'behavior') => {
    if (!selectedClassId) return;
    
    // Determine date range for export logic (reusing same logic as mock provider)
    let startStr = '', endStr = '';
    if (mode === 'weekly') {
        const d = new Date(selectedDate);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        const s = new Date(d.setDate(diff));
        const e = new Date(d.setDate(diff + 6));
        startStr = s.toISOString().split('T')[0];
        endStr = e.toISOString().split('T')[0];
    } else {
        startStr = `${selectedMonth}-01`;
        const [y, m] = selectedMonth.split('-');
        const e = new Date(parseInt(y), parseInt(m), 0);
        endStr = e.toISOString().split('T')[0];
    }

    const students = await provider.list<Student>(RESOURCES.STUDENTS, { classId: selectedClassId });
    let csvContent = "\uFEFF"; // BOM for Excel UTF-8

    if (type === 'attendance') {
        const att = await provider.list<Attendance>(RESOURCES.ATTENDANCE, { classId: selectedClassId });
        const filtered = att.filter(a => a.date >= startStr && a.date <= endStr);
        
        csvContent += "Ngày,Mã HS,Tên HS,Trạng thái,Ghi chú\n";
        filtered.forEach(r => {
            const st = students.find(s => s.id === r.studentId);
            const statusText = r.status === AttendanceStatus.PRESENT ? 'Có mặt' 
                             : r.status === AttendanceStatus.LATE ? 'Muộn' 
                             : 'Vắng';
            csvContent += `${r.date},"${st?.id}","${st?.name}",${statusText},"${r.note || ''}"\n`;
        });
    } else {
        const beh = await provider.list<Behavior>(RESOURCES.BEHAVIORS);
        const filtered = beh.filter(b => {
             const st = students.find(s => s.id === b.studentId);
             return st && b.date >= startStr && b.date <= endStr;
        });

        csvContent += "Ngày,Mã HS,Tên HS,Loại,Nội dung,Điểm\n";
        filtered.forEach(r => {
             const st = students.find(s => s.id === r.studentId);
             const typeText = r.type === BehaviorType.PRAISE ? 'Khen thưởng' : 'Nhắc nhở';
             csvContent += `${r.date},"${st?.id}","${st?.name}",${typeText},"${r.content}",${r.points}\n`;
        });
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `baocao_${type}_${selectedClassId}_${startStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportSummary = () => {
    if (!stats || !selectedClassId) return;
    const clsName = classes.find(c => c.id === selectedClassId)?.name || selectedClassId;
    
    let csvContent = "\uFEFF"; // BOM for UTF-8 support in Excel
    
    // Header
    csvContent += `BÁO CÁO TỔNG HỢP LỚP ${clsName}\n`;
    csvContent += `Thời gian: ${stats.period}\n\n`;
    
    // Summary Data
    csvContent += "I. THỐNG KÊ CHUNG\n";
    csvContent += `Tỉ lệ chuyên cần,${stats.attendanceRate}%\n`;
    csvContent += `Tổng lượt vắng,${stats.totalAbsences}\n`;
    csvContent += `Tổng lượt đi muộn,${stats.totalLates}\n`;
    csvContent += `Bài tập đã giao,${stats.tasksAssigned}\n`;
    csvContent += `Bài tập quá hạn,${stats.tasksOverdue}\n`;
    csvContent += `Tỉ lệ nộp bài,${stats.replyRate}%\n\n`;
    
    // Top Praised
    csvContent += "II. DANH SÁCH TUYÊN DƯƠNG (TOP 5)\n";
    csvContent += "Họ và tên,Số lần được khen\n";
    if (stats.topPraised.length > 0) {
        stats.topPraised.forEach(s => csvContent += `"${s.studentName}",${s.count}\n`);
    } else {
        csvContent += "Chưa có dữ liệu,-\n";
    }
    csvContent += "\n";
    
    // Top Warned
    csvContent += "III. DANH SÁCH CẦN NHẮC NHỞ (TOP 5)\n";
    csvContent += "Họ và tên,Số lần vi phạm\n";
    if (stats.topWarned.length > 0) {
        stats.topWarned.forEach(s => csvContent += `"${s.studentName}",${s.count}\n`);
    } else {
        csvContent += "Không có học sinh vi phạm,-\n";
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `baocao_tonghop_${clsName}_${stats.period.replace(/\//g, '-')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between gap-4">
        <div>
           <h1 className="text-2xl font-bold text-gray-900">Báo cáo & Thống kê</h1>
           <p className="text-gray-500">Tổng hợp tình hình lớp học</p>
        </div>
        
        <div className="flex flex-wrap gap-3">
            {/* Mode Toggle */}
            <div className="bg-gray-100 p-1 rounded-lg flex">
               <button 
                 onClick={() => setMode('weekly')}
                 className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${mode === 'weekly' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
               >
                 Theo Tuần
               </button>
               <button 
                 onClick={() => setMode('monthly')}
                 className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${mode === 'monthly' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
               >
                 Theo Tháng
               </button>
            </div>

            {/* Class Selector */}
            <select 
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
            >
               {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>

            {/* Date Picker */}
            <div className="relative">
                {mode === 'weekly' ? (
                   <input 
                     type="date" 
                     value={selectedDate}
                     onChange={(e) => setSelectedDate(e.target.value)}
                     className="border border-gray-300 rounded-lg pl-3 pr-2 py-2 bg-white outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                   />
                ) : (
                   <input 
                     type="month" 
                     value={selectedMonth}
                     onChange={(e) => setSelectedMonth(e.target.value)}
                     className="border border-gray-300 rounded-lg pl-3 pr-2 py-2 bg-white outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                   />
                )}
            </div>
        </div>
      </div>

      {loading || !stats ? (
          <div className="text-center py-20 text-gray-500">Đang tổng hợp dữ liệu...</div>
      ) : (
        <>
           {/* Stat Cards */}
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                 <div className="flex justify-between items-start mb-4">
                    <div>
                       <p className="text-sm font-medium text-gray-500">Chuyên cần</p>
                       <h3 className="text-2xl font-bold text-gray-900">{stats.attendanceRate}%</h3>
                    </div>
                    <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                       <CheckCircle size={20} />
                    </div>
                 </div>
                 <div className="text-xs text-gray-500">Tỷ lệ có mặt trung bình</div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                 <div className="flex justify-between items-start mb-4">
                    <div>
                       <p className="text-sm font-medium text-gray-500">Vắng / Trễ</p>
                       <h3 className="text-2xl font-bold text-gray-900">{stats.totalAbsences} / {stats.totalLates}</h3>
                    </div>
                    <div className="p-2 bg-red-100 text-red-600 rounded-lg">
                       <AlertTriangle size={20} />
                    </div>
                 </div>
                 <div className="text-xs text-gray-500">Số lượt vắng và đi muộn</div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                 <div className="flex justify-between items-start mb-4">
                    <div>
                       <p className="text-sm font-medium text-gray-500">Bài tập</p>
                       <h3 className="text-2xl font-bold text-gray-900">{stats.replyRate}%</h3>
                    </div>
                    <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                       <Clock size={20} />
                    </div>
                 </div>
                 <div className="text-xs text-gray-500">
                     {stats.tasksAssigned} bài giao, {stats.tasksOverdue} bài quá hạn
                 </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                 <div className="flex justify-between items-start mb-4">
                    <div>
                       <p className="text-sm font-medium text-gray-500">Khen thưởng</p>
                       <h3 className="text-2xl font-bold text-gray-900">{stats.topPraised.reduce((acc, c) => acc + c.count, 0)}</h3>
                    </div>
                    <div className="p-2 bg-yellow-100 text-yellow-600 rounded-lg">
                       <Star size={20} />
                    </div>
                 </div>
                 <div className="text-xs text-gray-500">Lượt khen trong kỳ</div>
              </div>
           </div>

           <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Rankings */}
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                 <div className="p-4 border-b border-gray-100 bg-gray-50 font-bold text-gray-700">
                    Xếp hạng thi đua
                 </div>
                 <div className="grid grid-cols-2 divide-x divide-gray-100">
                    <div className="p-4">
                        <h4 className="text-sm font-bold text-green-700 mb-3 flex items-center gap-2">
                           <Star size={16} /> Top Tuyên Dương
                        </h4>
                        <ul className="space-y-2">
                           {stats.topPraised.length > 0 ? stats.topPraised.map((s, i) => (
                              <li key={s.studentId} className="flex justify-between text-sm">
                                 <span className="text-gray-700">{i+1}. {s.studentName}</span>
                                 <span className="font-bold text-green-600">{s.count}</span>
                              </li>
                           )) : <li className="text-xs text-gray-400">Chưa có dữ liệu</li>}
                        </ul>
                    </div>
                    <div className="p-4">
                        <h4 className="text-sm font-bold text-red-700 mb-3 flex items-center gap-2">
                           <AlertTriangle size={16} /> Cần Nhắc Nhở
                        </h4>
                        <ul className="space-y-2">
                           {stats.topWarned.length > 0 ? stats.topWarned.map((s, i) => (
                              <li key={s.studentId} className="flex justify-between text-sm">
                                 <span className="text-gray-700">{i+1}. {s.studentName}</span>
                                 <span className="font-bold text-red-600">{s.count}</span>
                              </li>
                           )) : <li className="text-xs text-gray-400">Không có vi phạm</li>}
                        </ul>
                    </div>
                 </div>
              </div>

              {/* Actions / Export */}
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col justify-center gap-4">
                  <h3 className="font-bold text-gray-900">Xuất dữ liệu</h3>
                  <p className="text-sm text-gray-500">Tải về danh sách chi tiết hoặc báo cáo tổng hợp dưới dạng file Excel (CSV).</p>
                  
                  {/* Summary Report Button */}
                  <button 
                    onClick={handleExportSummary}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold shadow-sm transition-colors"
                  >
                     <FileSpreadsheet size={20} /> Xuất Báo Cáo Tổng Hợp (Excel)
                  </button>

                  <div className="flex gap-4 w-full">
                      <button 
                        onClick={() => handleExport('attendance')}
                        className="flex-1 flex items-center justify-center gap-2 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700 font-medium text-sm"
                      >
                         <Download size={18} /> Chi tiết Điểm danh
                      </button>
                      <button 
                        onClick={() => handleExport('behavior')}
                        className="flex-1 flex items-center justify-center gap-2 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-700 font-medium text-sm"
                      >
                         <Download size={18} /> Chi tiết Nề nếp
                      </button>
                  </div>
              </div>
           </div>
        </>
      )}
    </div>
  );
};

export default Reports;
