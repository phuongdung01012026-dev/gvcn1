import React, { useEffect, useState } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { Student, Announcement, Attendance, AttendanceStatus, Behavior, BehaviorType } from '../../src/core/types';
import { Users, Bell, Clock, Star } from 'lucide-react';

const StatCard = ({ title, value, icon: Icon, color }: any) => (
  <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-start justify-between">
    <div>
      <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
      <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
    </div>
    <div className={`p-3 rounded-lg ${color}`}>
      <Icon size={24} className="text-white" />
    </div>
  </div>
);

const Dashboard = () => {
  const [stats, setStats] = useState({ 
    studentCount: 0, 
    announcementCount: 0, 
    attendanceRate: 0,
    violationCount: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      const students = await provider.list<Student>(RESOURCES.STUDENTS);
      const announcements = await provider.list<Announcement>(RESOURCES.ANNOUNCEMENTS);
      const attendance = await provider.list<Attendance>(RESOURCES.ATTENDANCE);
      const behaviors = await provider.list<Behavior>(RESOURCES.BEHAVIORS);

      // Calc mock attendance rate
      let rate = 100;
      if (attendance.length > 0) {
          const present = attendance.filter(a => a.status === AttendanceStatus.PRESENT).length;
          rate = Math.round((present / attendance.length) * 100);
      }

      // Calc violations this month (simplified to total for demo)
      const warnings = behaviors.filter(b => b.type === BehaviorType.WARN).length;

      setStats({
        studentCount: students.length,
        announcementCount: announcements.length,
        attendanceRate: rate,
        violationCount: warnings
      });
      setLoading(false);
    };
    loadData();
  }, []);

  if (loading) return <div>Đang tải dữ liệu...</div>;

  return (
    <div className="space-y-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Tổng quan lớp học</h1>
        <p className="text-slate-500">Chào mừng trở lại, thầy Nguyễn Văn Teacher.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Tổng số học sinh" 
          value={stats.studentCount} 
          icon={Users} 
          color="bg-blue-500" 
        />
        <StatCard 
          title="Tỉ lệ chuyên cần" 
          value={`${stats.attendanceRate}%`} 
          icon={Clock} 
          color="bg-emerald-500" 
        />
        <StatCard 
          title="Thông báo mới" 
          value={stats.announcementCount} 
          icon={Bell} 
          color="bg-orange-500" 
        />
         <StatCard 
          title="Số lần nhắc nhở" 
          value={stats.violationCount} 
          icon={Star} 
          color="bg-purple-500" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900">Thông báo gần đây</h3>
            <button className="text-sm text-indigo-600 font-medium hover:underline">Xem tất cả</button>
          </div>
          <div className="space-y-4">
             {stats.announcementCount > 0 ? (
               <div className="p-4 bg-indigo-50 rounded-lg border border-indigo-100">
                  <h4 className="font-bold text-indigo-900">Họp phụ huynh đầu năm</h4>
                  <p className="text-sm text-gray-600 mt-1">Kính mời quý phụ huynh tham gia họp vào 8h00 ngày 15/09.</p>
               </div>
             ) : <p className="text-gray-500">Chưa có thông báo nào.</p>}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Việc cần xử lý</h3>
          <ul className="space-y-3">
            <li className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <input type="checkbox" className="mt-1 text-indigo-600 rounded focus:ring-indigo-500" />
                <span className="text-sm text-gray-700">Gửi báo cáo tuần cho BGH</span>
            </li>
            <li className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <input type="checkbox" className="mt-1 text-indigo-600 rounded focus:ring-indigo-500" />
                <span className="text-sm text-gray-700">Cập nhật sổ đầu bài thứ 6</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
