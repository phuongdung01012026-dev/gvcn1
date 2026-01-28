
import React, { useState } from 'react';
import { useAuth } from '../src/core/AuthContext';
import { useNavigate } from 'react-router-dom';
import { provider } from '../src/core/provider';
import { School, User, Lock, ArrowRight, Loader2, Database } from 'lucide-react';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  
  const [status, setStatus] = useState<'idle' | 'submitting' | 'syncing'>('idle');
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatus('submitting');

    try {
      const success = await login(username, password);
      if (success) {
        // Start Syncing
        setStatus('syncing');
        try {
            await provider.syncAll();
            // Done Syncing
            if (username === 'gv') navigate('/admin');
            else navigate('/app');
        } catch (syncErr) {
            console.error(syncErr);
            // Allow proceed even if sync fails, will fallback to on-demand fetch
            if (username === 'gv') navigate('/admin');
            else navigate('/app');
        }
      } else {
        setError('Tên đăng nhập hoặc mật khẩu không đúng.');
        setStatus('idle');
      }
    } catch (err) {
      setError('Đã có lỗi xảy ra. Vui lòng thử lại.');
      setStatus('idle');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-white to-purple-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-indigo-600 p-8 text-center">
          <div className="mx-auto w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center mb-4">
            <School size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Quản Lý Lớp Chủ Nhiệm</h1>
          <p className="text-indigo-200 text-sm mt-1">Hệ thống kết nối Nhà trường & Gia đình</p>
        </div>

        {/* Form */}
        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tên đăng nhập</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User size={18} className="text-gray-400" />
                </div>
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-colors"
                  placeholder="Nhập tên đăng nhập"
                  required
                  disabled={status !== 'idle'}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mật khẩu</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock size={18} className="text-gray-400" />
                </div>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-colors"
                  placeholder="••••••••"
                  required
                  disabled={status !== 'idle'}
                />
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100 flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                {error}
              </div>
            )}

            <button 
              type="submit" 
              disabled={status !== 'idle'}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {status === 'idle' && <>Đăng nhập <ArrowRight size={20} /></>}
              {status === 'submitting' && <><Loader2 size={20} className="animate-spin" /> Đang kiểm tra...</>}
              {status === 'syncing' && <><Database size={20} className="animate-pulse" /> Đang đồng bộ dữ liệu...</>}
            </button>
          </form>

          {status === 'syncing' && (
             <p className="text-center text-xs text-indigo-600 mt-2 animate-pulse">
               Hệ thống đang tải dữ liệu từ Google Sheets để ứng dụng chạy mượt hơn...
             </p>
          )}

          <div className="mt-8 pt-6 border-t border-gray-100">
             <p className="text-center text-xs text-gray-500 font-medium uppercase tracking-wider mb-3">Tài khoản Demo</p>
             <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 p-2 rounded text-center cursor-pointer hover:bg-indigo-50 border border-transparent hover:border-indigo-100 transition" onClick={() => {if(status==='idle'){setUsername('gv'); setPassword('123')}}}>
                   <p className="font-bold text-gray-700 text-sm">Giáo viên</p>
                   <p className="text-xs text-gray-400">gv / 123</p>
                </div>
                <div className="bg-gray-50 p-2 rounded text-center cursor-pointer hover:bg-indigo-50 border border-transparent hover:border-indigo-100 transition" onClick={() => {if(status==='idle'){setUsername('ph'); setPassword('123')}}}>
                   <p className="font-bold text-gray-700 text-sm">Phụ huynh</p>
                   <p className="text-xs text-gray-400">ph / 123</p>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
