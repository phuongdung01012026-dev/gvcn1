import React from 'react';
import { BookOpen, Star, AlertCircle } from 'lucide-react';

const ParentDashboard = () => {
  return (
    <div className="space-y-6">
       <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-6 text-white shadow-lg">
          <h1 className="text-2xl font-bold mb-1">Chào phụ huynh bé Nguyễn Văn An</h1>
          <p className="opacity-90">Lớp 10A1 - Niên khóa 2023-2024</p>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
             <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><BookOpen size={20} /></div>
                <h3 className="font-bold text-gray-900">Bài tập về nhà</h3>
             </div>
             <p className="text-3xl font-bold text-gray-900 mb-1">2</p>
             <p className="text-sm text-gray-500">Bài tập chưa hoàn thành</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
             <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-yellow-100 text-yellow-600 rounded-lg"><Star size={20} /></div>
                <h3 className="font-bold text-gray-900">Điểm rèn luyện</h3>
             </div>
             <p className="text-3xl font-bold text-gray-900 mb-1">92</p>
             <p className="text-sm text-gray-500">Xếp loại: Tốt</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
             <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-red-100 text-red-600 rounded-lg"><AlertCircle size={20} /></div>
                <h3 className="font-bold text-gray-900">Vắng/Muộn</h3>
             </div>
             <p className="text-3xl font-bold text-gray-900 mb-1">0</p>
             <p className="text-sm text-gray-500">Trong tháng này</p>
          </div>
       </div>

       <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h3 className="font-bold text-gray-900 mb-4 text-lg">Thông báo mới nhất</h3>
          <div className="border-l-4 border-indigo-500 pl-4 py-1">
             <h4 className="font-medium text-indigo-900">Họp phụ huynh đầu năm</h4>
             <p className="text-gray-600 text-sm mt-1">Kính mời quý phụ huynh tham gia họp vào 8h00 ngày 15/09 tại phòng 201.</p>
             <span className="text-xs text-gray-400 mt-2 block">1 ngày trước</span>
          </div>
       </div>
    </div>
  );
};

export default ParentDashboard;
