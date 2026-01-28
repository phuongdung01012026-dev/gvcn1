import React, { useEffect, useState } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { Student, AttendanceStatus, ClassInfo, Attendance } from '../../src/core/types';
import { Save, Calendar, Filter, FileSpreadsheet } from 'lucide-react';
// @ts-ignore
import { utils, writeFile } from 'xlsx';

const AttendancePage = () => {
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  
  const [students, setStudents] = useState<Student[]>([]);
  // Local state for the form: Map<studentId, {status, note}>
  const [attendanceMap, setAttendanceMap] = useState<Record<string, { status: AttendanceStatus; note: string }>>({});
  const [loading, setLoading] = useState(false);
  const [isDataLoaded, setIsDataLoaded] = useState(false);

  // 1. Init: Load Classes
  useEffect(() => {
    const loadClasses = async () => {
      const cls = await provider.list<ClassInfo>(RESOURCES.CLASSES);
      setClasses(cls);
      if (cls.length > 0) setSelectedClassId(cls[0].id);
    };
    loadClasses();
  }, []);

  // 2. Load Students and Existing Attendance when Class or Date changes
  useEffect(() => {
    if (!selectedClassId || !selectedDate) return;

    const loadSession = async () => {
      setLoading(true);
      setIsDataLoaded(false);

      // Fetch students for class
      const studentList = await provider.list<Student>(RESOURCES.STUDENTS, { classId: selectedClassId });
      
      // Fetch existing attendance records (we filter from all attendance for simplicity in mock)
      // In real backend, we'd have a specific endpoint like GET /attendance?classId=..&date=..
      const allAttendance = await provider.list<Attendance>(RESOURCES.ATTENDANCE, { classId: selectedClassId, date: selectedDate });
      
      const newMap: Record<string, { status: AttendanceStatus; note: string }> = {};

      studentList.forEach(s => {
        const existing = allAttendance.find(a => a.studentId === s.id);
        if (existing) {
          newMap[s.id] = { status: existing.status, note: existing.note || '' };
        } else {
          // Default to Present
          newMap[s.id] = { status: AttendanceStatus.PRESENT, note: '' };
        }
      });

      setStudents(studentList);
      setAttendanceMap(newMap);
      setLoading(false);
      setIsDataLoaded(true);
    };

    loadSession();
  }, [selectedClassId, selectedDate]);

  const updateStatus = (studentId: string, status: AttendanceStatus) => {
    setAttendanceMap(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], status }
    }));
  };

  const updateNote = (studentId: string, note: string) => {
    setAttendanceMap(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], note }
    }));
  };

  const handleSave = async () => {
    if (!selectedClassId) return;
    setLoading(true);

    // Fix: using Object.keys to ensure type safety when accessing values
    const items = Object.keys(attendanceMap).map((studentId) => {
      const data = attendanceMap[studentId];
      return {
        studentId,
        status: data.status,
        note: data.note
      };
    });

    await provider.markAttendance(selectedClassId, selectedDate, items);
    
    setLoading(false);
    alert('Đã lưu dữ liệu điểm danh thành công!');
  };

  const handleExportExcel = async () => {
    if (!selectedClassId) {
        alert("Vui lòng chọn lớp học.");
        return;
    }
    
    // Determine month from selectedDate
    const dateObj = new Date(selectedDate);
    const year = dateObj.getFullYear();
    const month = dateObj.getMonth() + 1;
    const daysInMonth = new Date(year, month, 0).getDate();
    const monthStr = `${year}-${month.toString().padStart(2, '0')}`;

    // Fetch data
    const [studentsData, attendanceList] = await Promise.all([
      provider.list<Student>(RESOURCES.STUDENTS, { classId: selectedClassId }),
      provider.list<Attendance>(RESOURCES.ATTENDANCE, { classId: selectedClassId }) // Get all for class
    ]);

    // Filter attendance for this month
    const monthAttendance = attendanceList.filter(a => a.date.startsWith(monthStr));

    // Create Headers
    const headers = ["STT", "Họ và tên", "Ngày sinh"];
    for (let i = 1; i <= daysInMonth; i++) {
        headers.push(`${i}/${month}`);
    }
    headers.push("Tổng Vắng (CP)");
    headers.push("Tổng Vắng (KP)");
    headers.push("Tổng Muộn");

    // Create Rows
    const data = studentsData.map((s, index) => {
        const row: any = {
            "STT": index + 1,
            "Họ và tên": s.name,
            "Ngày sinh": s.dob
        };

        let countP = 0; // Excused
        let countK = 0; // Unexcused
        let countL = 0; // Late

        for (let i = 1; i <= daysInMonth; i++) {
            const dayStr = `${monthStr}-${i.toString().padStart(2, '0')}`;
            const record = monthAttendance.find(a => a.studentId === s.id && a.date === dayStr);
            const colName = `${i}/${month}`;
            
            if (record) {
                if (record.status === AttendanceStatus.PRESENT) {
                    row[colName] = "x";
                } else if (record.status === AttendanceStatus.ABSENT_EXCUSED) {
                    row[colName] = "P";
                    countP++;
                } else if (record.status === AttendanceStatus.ABSENT_UNEXCUSED) {
                    row[colName] = "K";
                    countK++;
                } else if (record.status === AttendanceStatus.LATE) {
                    row[colName] = "M";
                    countL++;
                }
            } else {
                 row[colName] = "";
            }
        }

        row["Tổng Vắng (CP)"] = countP;
        row["Tổng Vắng (KP)"] = countK;
        row["Tổng Muộn"] = countL;

        return row;
    });

    // Create Sheet
    const ws = utils.json_to_sheet(data, { header: headers });
    
    // Adjust column widths visually
    const wscols = [
        { wch: 5 }, // STT
        { wch: 25 }, // Name
        { wch: 12 }, // DOB
    ];
    // Add widths for days
    for(let i=0; i<daysInMonth; i++) wscols.push({ wch: 4 });
    ws['!cols'] = wscols;

    const wb = utils.book_new();
    const className = classes.find(c=>c.id===selectedClassId)?.name || selectedClassId;
    utils.book_append_sheet(wb, ws, `T${month}`);
    writeFile(wb, `DiemDanh_${className}_Thang${month}.xlsx`);
  };

  const statusConfig = [
    { val: AttendanceStatus.PRESENT, label: 'Có mặt', color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
    { val: AttendanceStatus.ABSENT_EXCUSED, label: 'Có phép', color: 'text-blue-600 bg-blue-50 border-blue-200' },
    { val: AttendanceStatus.ABSENT_UNEXCUSED, label: 'Không phép', color: 'text-red-600 bg-red-50 border-red-200' },
    { val: AttendanceStatus.LATE, label: 'Đi muộn', color: 'text-orange-600 bg-orange-50 border-orange-200' }
  ];

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
           <h1 className="text-2xl font-bold text-gray-900">Điểm danh lớp học</h1>
           <p className="text-gray-500">Quản lý chuyên cần hàng ngày</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
            {/* Controls */}
            <div className="flex items-center gap-2 bg-white px-3 py-2 border border-gray-300 rounded-lg">
               <Filter size={18} className="text-gray-500" />
               <select 
                 value={selectedClassId}
                 onChange={(e) => setSelectedClassId(e.target.value)}
                 className="bg-transparent outline-none text-sm font-medium text-gray-700 min-w-[120px]"
               >
                 <option value="" disabled>Chọn lớp</option>
                 {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
               </select>
            </div>

            <div className="flex items-center gap-2 bg-white px-3 py-2 border border-gray-300 rounded-lg">
               <Calendar size={18} className="text-gray-500" />
               <input 
                 type="date"
                 value={selectedDate}
                 onChange={(e) => setSelectedDate(e.target.value)}
                 className="bg-transparent outline-none text-sm font-medium text-gray-700"
               />
            </div>
            
            <button 
              onClick={handleExportExcel}
              disabled={loading || !selectedClassId}
              className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="Xuất bảng điểm danh tháng này ra Excel"
            >
              <FileSpreadsheet size={18} />
              <span className="hidden sm:inline">Tổng hợp Tháng</span>
            </button>

            <button 
              onClick={handleSave}
              disabled={loading || !selectedClassId || students.length === 0}
              className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save size={18} />
              {loading ? 'Đang lưu...' : 'Lưu lại'}
            </button>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        {students.length === 0 ? (
           <div className="p-8 text-center text-gray-500">
             {selectedClassId ? 'Lớp này chưa có học sinh nào.' : 'Vui lòng chọn lớp để bắt đầu điểm danh.'}
           </div>
        ) : (
          <>
            <div className="grid grid-cols-12 gap-4 p-4 bg-gray-50 border-b border-gray-100 font-medium text-gray-500 text-sm">
              <div className="col-span-1 text-center">STT</div>
              <div className="col-span-3">Học sinh</div>
              <div className="col-span-5 text-center">Trạng thái</div>
              <div className="col-span-3">Ghi chú</div>
            </div>
            
            <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">
              {students.map((student, index) => {
                const record = attendanceMap[student.id] || { status: AttendanceStatus.PRESENT, note: '' };
                return (
                  <div key={student.id} className="grid grid-cols-12 gap-4 p-4 items-center hover:bg-gray-50">
                    <div className="col-span-1 text-center text-gray-400 font-mono text-sm">{index + 1}</div>
                    <div className="col-span-3 font-medium text-gray-900">{student.name}</div>
                    <div className="col-span-5 flex justify-center gap-2">
                      {statusConfig.map(conf => (
                        <button
                          key={conf.val}
                          onClick={() => updateStatus(student.id, conf.val)}
                          className={`
                            px-2 py-1.5 rounded text-xs font-medium border transition-all
                            ${record.status === conf.val 
                              ? conf.color + ' ring-1 ring-offset-1 ring-indigo-200' 
                              : 'text-gray-500 border-gray-200 bg-white hover:bg-gray-50'}
                          `}
                        >
                          {conf.label}
                        </button>
                      ))}
                    </div>
                    <div className="col-span-3">
                      <input 
                        type="text" 
                        placeholder="Ghi chú..."
                        value={record.note}
                        onChange={(e) => updateNote(student.id, e.target.value)}
                        className="w-full text-sm border-b border-gray-200 focus:border-indigo-500 focus:outline-none bg-transparent py-1"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AttendancePage;