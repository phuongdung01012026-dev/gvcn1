import React, { useEffect, useState } from 'react';
import { provider } from '../../src/core/provider';
import { RESOURCES } from '../../src/core/dataProvider';
import { Document, Student } from '../../src/core/types';
import { FileText, Download, FolderOpen } from 'lucide-react';

const DocumentLibrary = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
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
      const all = await provider.list<Document>(RESOURCES.DOCUMENTS);
      const filtered = all
        .filter(d => d.classId === currentStudent.classId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      setDocuments(filtered);
      setLoading(false);
    };
    loadData();
  }, [currentStudent]);

  const groupByCategory = documents.reduce((acc, doc) => {
    if (!acc[doc.category]) acc[doc.category] = [];
    acc[doc.category].push(doc);
    return acc;
  }, {} as Record<string, Document[]>);

  if (!currentStudent) return <div>Đang tải...</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Kho tài liệu</h1>
        <p className="text-gray-500">Biểu mẫu, nội quy và tài liệu học tập</p>
      </div>

      {loading ? (
           <p className="text-center text-gray-500 py-8">Đang tải tài liệu...</p>
      ) : documents.length === 0 ? (
           <div className="bg-white p-8 rounded-xl text-center border border-gray-200 text-gray-500">
             Chưa có tài liệu nào.
           </div>
      ) : (
         <div className="grid grid-cols-1 gap-6">
            {Object.keys(groupByCategory).map((category) => {
               const docs = groupByCategory[category];
               return (
               <div key={category} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 border-b border-gray-100 flex items-center gap-2">
                     <FolderOpen size={18} className="text-gray-500" />
                     <h3 className="font-bold text-gray-800">{category}</h3>
                  </div>
                  <div className="divide-y divide-gray-100">
                     {docs.map(doc => (
                        <div key={doc.id} className="p-4 flex items-center justify-between hover:bg-gray-50 group transition-colors">
                           <div className="flex items-center gap-3">
                              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg group-hover:bg-indigo-100 transition-colors">
                                 <FileText size={20} />
                              </div>
                              <div>
                                 <h4 className="font-medium text-gray-900">{doc.title}</h4>
                                 <p className="text-xs text-gray-400">{new Date(doc.createdAt).toLocaleDateString('vi-VN')}</p>
                              </div>
                           </div>
                           <a 
                             href={doc.url} 
                             target="_blank" 
                             rel="noopener noreferrer"
                             className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-100 text-gray-600 hover:bg-indigo-600 hover:text-white transition-all text-sm font-medium"
                           >
                              <Download size={16} /> Tải về
                           </a>
                        </div>
                     ))}
                  </div>
               </div>
               );
            })}
         </div>
      )}
    </div>
  );
};

export default DocumentLibrary;