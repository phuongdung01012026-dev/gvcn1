import React, { useEffect, useState } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { Announcement, Student } from '../../src/core/types';
import { Pin, Calendar, Megaphone } from 'lucide-react';

const AnnouncementBoard = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      // Mock Login
      const students = await provider.list<Student>(RESOURCES.STUDENTS);
      if (students.length > 0) setCurrentStudent(students[0]);
    };
    init();
  }, []);

  useEffect(() => {
    if (!currentStudent) return;
    const loadData = async () => {
      setLoading(true);
      const all = await provider.list<Announcement>(RESOURCES.ANNOUNCEMENTS);
      
      // Filter by class and sort (Pinned first, then date)
      const filtered = all
        .filter(a => a.classId === currentStudent.classId)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .sort((a, b) => (b.pinned === a.pinned ? 0 : b.pinned ? 1 : -1));
        
      setAnnouncements(filtered);
      setLoading(false);
    };
    loadData();
  }, [currentStudent]);

  if (!currentStudent) return <div>Đang tải...</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Bảng thông báo</h1>
        <p className="text-gray-500">Cập nhật tin tức mới nhất từ lớp {currentStudent.classId === 'c1' ? '10A1' : ''}</p>
      </div>

      <div className="space-y-4">
        {loading ? (
             <p className="text-center text-gray-500 py-8">Đang tải thông báo...</p>
        ) : announcements.length === 0 ? (
             <div className="bg-white p-8 rounded-xl text-center border border-gray-200 text-gray-500">
               Không có thông báo nào.
             </div>
        ) : (
            announcements.map((item) => (
               <div 
                  key={item.id} 
                  className={`bg-white rounded-xl border p-5 shadow-sm relative transition-all hover:shadow-md
                    ${item.pinned ? 'border-yellow-200 bg-yellow-50/30' : 'border-gray-200'}
                  `}
               >
                  {item.pinned && (
                     <div className="absolute top-4 right-4 text-yellow-500 transform rotate-45">
                        <Pin size={20} className="fill-current" />
                     </div>
                  )}
                  
                  <div className="flex items-center gap-2 mb-3">
                     <div className={`p-2 rounded-lg ${item.pinned ? 'bg-yellow-100 text-yellow-700' : 'bg-indigo-50 text-indigo-600'}`}>
                        <Megaphone size={20} />
                     </div>
                     <div>
                       <span className="text-xs font-medium text-gray-500 flex items-center gap-1">
                          <Calendar size={12} /> {new Date(item.date).toLocaleDateString('vi-VN')}
                       </span>
                       <h3 className="text-lg font-bold text-gray-900 leading-tight">{item.title}</h3>
                     </div>
                  </div>
                  
                  <div className="text-gray-700 whitespace-pre-line pl-11">
                    {item.content}
                  </div>
               </div>
            ))
        )}
      </div>
    </div>
  );
};

export default AnnouncementBoard;
