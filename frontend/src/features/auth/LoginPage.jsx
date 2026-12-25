import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Info, Sparkles, QrCode, Zap } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuthStore } from '../../stores/useAuthStore';
import { toast } from '../../components/common/ToastContainer';

export default function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const res = await axiosClient.post('/auth/login', { login, password });
      const { token, user } = res.data;
      setAuth(token, user, remember);
      toast.success('Đăng nhập thành công!');
      navigate(user.role === 'tenant' ? '/tenant/invoices' : '/admin/dashboard');
    } catch (err) {
      setErrorMsg(err.message || 'Đăng nhập thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-surface-bg">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:w-5/12 bg-brand-sidebar text-white p-12 flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-white/10">
            <div className="w-7 h-7 rounded-md bg-brand-primary flex items-center justify-center font-bold text-xs">
              SK
            </div>
            <div>
              <div className="font-bold text-sm">SmartStay Kiot</div>
              <div className="text-[11px] text-white/60">Hệ thống Quản lý Nhà trọ & Kiot</div>
            </div>
          </div>

          <h1 className="mt-10 text-3xl font-bold leading-snug">
            Vận hành nhà trọ & Kiot thông minh trên một nền tảng duy nhất.
          </h1>

          <div className="mt-8 space-y-4 text-sm text-white/80">
            <div className="flex items-center gap-3">
              <Zap className="w-5 h-5 text-brand-primary shrink-0" />
              <span>Chốt điện nước & gửi hóa đơn VietQR tự động</span>
            </div>
            <div className="flex items-center gap-3">
              <QrCode className="w-5 h-5 text-brand-primary shrink-0" />
              <span>Gạch nợ tức thì qua Webhook SePay / PayOS</span>
            </div>
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-brand-primary shrink-0" />
              <span>Trợ lý ảo Gemini AI giải đáp nội quy & công nợ 24/7</span>
            </div>
          </div>
        </div>

        <div className="text-xs text-white/50">• Dành cho Chủ trọ & Cư dân nội bộ</div>
      </div>

      {/* Right Login Card */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-2xl border border-surface-border p-7 shadow-sm">
          <h2 className="text-2xl font-bold text-text-main">Đăng nhập hệ thống</h2>
          <p className="text-sm text-text-muted mt-1">
            Sử dụng Email hoặc Số điện thoại được cấp để truy cập
          </p>

          {errorMsg && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5">Email hoặc Số điện thoại</label>
              <input
                type="text"
                required
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                placeholder="vd: chutro@gmail.com hoặc 0909123456"
                className="w-full px-3.5 py-2.5 rounded-xl border border-surface-border focus:outline-none focus:ring-2 focus:ring-brand-primary/30 focus:border-brand-primary text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">Mật khẩu</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-surface-border focus:outline-none focus:ring-2 focus:ring-brand-primary/30 focus:border-brand-primary text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="rounded border-surface-border accent-brand-primary"
                />
                <span>Ghi nhớ đăng nhập</span>
              </label>
              <Link to="/register" className="text-brand-primary font-medium hover:underline">
                Đăng ký Chủ trọ
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-brand-primary hover:bg-brand-hover text-white font-semibold text-sm transition disabled:opacity-60"
            >
              {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>

          <div className="mt-5 p-3.5 rounded-xl bg-brand-soft border border-brand-primary/20 flex gap-2.5 text-xs text-text-main">
            <Info className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
            <span>
              <strong>Bạn là Khách thuê mới?</strong> Hệ thống không mở đăng ký tự do — tài khoản và mật khẩu sẽ được gửi tự động qua Email ngay khi Chủ trọ lập hợp đồng phòng.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
