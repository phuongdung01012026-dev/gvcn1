
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../src/core/AuthContext';
import { 
  Users, 
  CalendarCheck, 
  LayoutDashboard, 
  MessageSquare, 
  Megaphone,
  Menu,
  X,
  School,
  Contact,
  CalendarDays,
  Star,
  Book,
  ClipboardList,
  BarChart3,
  FileQuestion,
  Gamepad2,
  LogOut,
  GraduationCap
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  role: 'admin' | 'app';
}

const Layout: React.FC<LayoutProps> = ({ children, role }) => {
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();

  const adminLinks = [
    { to: '/admin', label: 'Tổng quan', icon: LayoutDashboard },
    { to: '/admin/reports', label: 'Báo cáo', icon: BarChart3 },
    { to: '/admin/classes', label: 'Lớp học', icon: School },
    { to: '/admin/students', label: 'Học sinh', icon: Users },
    { to: '/admin/parents', label: 'Phụ huynh', icon: Contact },
    { to: '/admin/attendance', label: 'Điểm danh', icon: CalendarCheck },
    { to: '/admin/scores', label: 'Sổ điểm', icon: GraduationCap },
    { to: '/admin/tasks', label: 'Nhắc việc', icon: ClipboardList },
    { to: '/admin/messages', label: 'Tin nhắn', icon: MessageSquare },
    { to: '/admin/behavior', label: 'Nề nếp', icon: Star },
    { to: '/admin/announcements', label: 'Thông báo', icon: Megaphone },
    { to: '/admin/documents', label: 'Tài liệu', icon: Book },
    { to: '/admin/questions', label: 'Ngân hàng câu hỏi', icon: FileQuestion },
  ];

  const appLinks = [
    { to: '/app', label: 'Tổng quan', icon: LayoutDashboard },
    { to: '/app/attendance', label: 'Chuyên cần', icon: CalendarDays },
    { to: '/app/behavior', label: 'Rèn luyện', icon: Star },
    { to: '/app/tasks', label: 'Bài tập', icon: ClipboardList },
    { to: '/app/announcements', label: 'Thông báo', icon: Megaphone },
    { to: '/app/documents', label: 'Tài liệu', icon: Book },
    { to: '/app/messages', label: 'Tin nhắn', icon: MessageSquare },
    { to: '/app/games', label: 'Góc Trò chơi', icon: Gamepad2 },
  ];

  const links = role === 'admin' ? adminLinks : appLinks;

  return (
    <div className="flex h-screen bg-gray-50 text-slate-800 font-sans">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`
          fixed inset-y-0 left-0 z-30 w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 ease-in-out flex flex-col
          lg:translate-x-0 lg:static lg:inset-0
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-gray-100 shrink-0">
          <span className="text-xl font-bold text-indigo-600 tracking-tight">Lớp Chủ Nhiệm</span>
          <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden text-gray-500">
            <X size={24} />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.to || (link.to !== '/admin' && link.to !== '/app' && location.pathname.startsWith(link.to));
            return (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setIsSidebarOpen(false)}
                className={`
                  flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors
                  ${isActive 
                    ? 'bg-indigo-50 text-indigo-700' 
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}
                `}
              >
                <Icon size={20} />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-100 bg-gray-50 shrink-0">
          <div className="flex items-center gap-3 px-2 mb-3">
            <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold shadow-sm">
              {role === 'admin' ? 'GV' : 'PH'}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-bold text-gray-900 truncate">
                {user?.name || (role === 'admin' ? 'Giáo viên' : 'Phụ huynh')}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {role === 'admin' ? 'Quản trị viên' : 'Thành viên'}
              </p>
            </div>
          </div>
          <button 
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 text-sm font-medium text-red-600 hover:bg-red-50 py-2 rounded-lg transition-colors"
          >
             <LogOut size={16} /> Đăng xuất
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-8 shrink-0">
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="lg:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-md"
          >
            <Menu size={24} />
          </button>
          <div className="ml-auto flex items-center gap-4">
             {/* Header actions can go here */}
             <span className="text-sm text-gray-500 hidden sm:inline-block">
               {new Date().toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
             </span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-8 bg-gray-50">
          <div className="max-w-6xl mx-auto h-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
