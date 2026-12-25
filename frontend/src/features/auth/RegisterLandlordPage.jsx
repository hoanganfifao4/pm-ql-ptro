import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Info } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuthStore } from '../../stores/useAuthStore';
import { toast } from '../../components/common/ToastContainer';

export default function RegisterLandlordPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    first_building_name: '',
    password: '',
    password_confirmation: '',
    agree: true,
  });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.agree) {
      setErrorMsg('Vui lòng đồng ý với Điều khoản dịch vụ.');
      return;
    }
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await axiosClient.post('/auth/register-landlord', form);
      setAuth(res.data.token, res.data.user, true);
      toast.success('Tạo tài khoản Chủ trọ thành công!');
      navigate('/admin/dashboard');
    } catch (err) {
      const firstFieldErr = err.errors ? Object.values(err.errors).flat()[0] : null;
      setErrorMsg(firstFieldErr || err.message || 'Đăng ký thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-surface-bg">
      <div className="hidden lg:flex lg:w-5/12 bg-brand-sidebar text-white p-12 flex-col justify-between">
        <div>
          <div className="font-bold text-lg text-brand-primary">SmartStay Kiot</div>
          <h1 className="mt-8 text-3xl font-bold leading-snug">
            Số hóa quy trình quản lý chuỗi nhà trọ & Kiot chỉ trong vài phút.
          </h1>
          <ol className="mt-8 space-y-4 text-sm text-white/80 list-decimal list-inside">
            <li>Tạo tài khoản Chủ trọ & thiết lập khu trọ, bảng giá Kiot riêng</li>
            <li>Lập hợp đồng & tự động cấp tài khoản qua Email cho khách</li>
            <li>Chốt điện nước, xuất VietQR & gạch nợ tự động 24/7</li>
          </ol>
        </div>
        <div className="text-xs text-white/50">• Nền tảng quản trị dành riêng cho Chủ trọ</div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-lg bg-white rounded-2xl border border-surface-border p-7 shadow-sm">
          <h2 className="text-2xl font-bold">Đăng ký tài khoản Chủ trọ</h2>
          <p className="text-sm text-text-muted mt-1">Tạo tài khoản quản trị để bắt đầu quản lý phòng trọ & Kiot</p>

          {errorMsg && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <div>
              <label className="block text-sm font-medium mb-1">Họ và tên Chủ trọ *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="vd: Nguyễn Văn Chủ"
                className="w-full px-3.5 py-2.5 rounded-xl border border-surface-border text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-sm font-medium mb-1">Email đăng nhập *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="vd: chutro@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-surface-border text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Số điện thoại *</label>
                <input
                  type="text"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="vd: 0909123456"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-surface-border text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Tên khu trọ đầu tiên (Tùy chọn)</label>
              <input
                type="text"
                value={form.first_building_name}
                onChange={(e) => setForm({ ...form, first_building_name: e.target.value })}
                placeholder="vd: Khu trọ Bình An"
                className="w-full px-3.5 py-2.5 rounded-xl border border-surface-border text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-sm font-medium mb-1">Mật khẩu *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Tối thiểu 8 ký tự"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-surface-border text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Xác nhận mật khẩu *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password_confirmation}
                  onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })}
                  placeholder="Nhập lại mật khẩu"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-surface-border text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.agree}
                onChange={(e) => setForm({ ...form, agree: e.target.checked })}
                className="accent-brand-primary"
              />
              <span>Tôi đồng ý với Điều khoản dịch vụ và Chính sách bảo mật</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-brand-primary hover:bg-brand-hover text-white font-semibold text-sm transition disabled:opacity-60"
            >
              {loading ? 'Đang tạo tài khoản...' : 'Đăng ký tài khoản Chủ trọ'}
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-text-muted">
            Đã có tài khoản quản trị?{' '}
            <Link to="/login" className="text-brand-primary font-semibold hover:underline">
              Đăng nhập ngay
            </Link>
          </p>

          <div className="mt-4 p-3 rounded-xl bg-brand-soft border border-brand-primary/20 flex gap-2 text-xs">
            <Info className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
            <span>
              Dành cho Khách thuê: Không cần đăng ký tại đây — tài khoản sẽ được cấp tự động qua Email khi Chủ trọ lập hợp đồng.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
