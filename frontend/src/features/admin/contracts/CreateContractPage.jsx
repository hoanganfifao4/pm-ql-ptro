import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Copy, FileDown, Mail, Plus, Trash2 } from 'lucide-react';
import axiosClient, { downloadBlob } from '../../../api/axiosClient';
import { useAuthStore } from '../../../stores/useAuthStore';
import { formatVnd } from '../../../utils/format';
import { toast } from '../../../components/common/ToastContainer';

export default function CreateContractPage() {
  const [searchParams] = useSearchParams();
  const initialRoomId = Number(searchParams.get('room_id')) || '';
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { activeBuildingId, user } = useAuthStore();
  const buildingId = activeBuildingId || user?.buildings?.[0]?.id;

  const { data: roomsRes } = useQuery({
    queryKey: ['rooms-available', buildingId],
    queryFn: () => axiosClient.get(`/landlord/buildings/${buildingId}/rooms`),
    enabled: !!buildingId,
  });

  const { data: servicesRes } = useQuery({
    queryKey: ['services', buildingId],
    queryFn: () => axiosClient.get(`/landlord/buildings/${buildingId}/services`),
    enabled: !!buildingId,
  });

  const availableRooms = (roomsRes?.data || []).filter((r) => ['available', 'reserved'].includes(r.status));
  const fixedServices = (servicesRes?.data || []).filter((s) => s.unit_type === 'fixed');

  const today = new Date().toISOString().slice(0, 10);
  const nextYear = new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().slice(0, 10);

  const [roomId, setRoomId] = useState(initialRoomId);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(nextYear);
  const [agreedPrice, setAgreedPrice] = useState(0);
  const [depositAmount, setDepositAmount] = useState(0);
  const [handoverNote, setHandoverNote] = useState('');
  const [serviceQty, setServiceQty] = useState({});
  const [rep, setRep] = useState({
    full_name: '',
    email: '',
    phone: '',
    identity_card: '',
    date_of_birth: '1998-01-01',
    hometown: '',
    is_temp_registered: false,
  });
  const [roommates, setRoommates] = useState([]);
  const [createdResult, setCreatedResult] = useState(null);

  const selectedRoom = availableRooms.find((r) => r.id === Number(roomId));
  const maxOccupancy = selectedRoom?.room_type?.max_occupancy || 1;
  const totalPeople = 1 + roommates.length;

  useEffect(() => {
    if (!roomId && availableRooms.length > 0) {
      setRoomId(availableRooms[0].id);
    }
  }, [availableRooms, roomId]);

  useEffect(() => {
    if (selectedRoom) {
      setAgreedPrice(Number(selectedRoom.price || 0));
      setDepositAmount(Number(selectedRoom.price || 0) * 2);
    }
  }, [selectedRoom?.id]);

  const createMut = useMutation({
    mutationFn: (payload) => axiosClient.post('/landlord/contracts', payload),
    onSuccess: (res) => {
      toast.success('Đã lập hợp đồng & cấp tài khoản khách thuê!');
      setCreatedResult(res.data);
      qc.invalidateQueries({ queryKey: ['contracts'] });
      qc.invalidateQueries({ queryKey: ['rooms'] });
    },
    onError: (e) => {
      const firstErr = e.errors ? Object.values(e.errors).flat()[0] : null;
      toast.error(firstErr || e.message || 'Không thể lập hợp đồng.');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const services = Object.entries(serviceQty)
      .filter(([, qty]) => Number(qty) > 0)
      .map(([service_id, quantity]) => ({ service_id: Number(service_id), quantity: Number(quantity) }));

    createMut.mutate({
      room_id: Number(roomId),
      start_date: startDate,
      end_date: endDate,
      agreed_rent_price: Number(agreedPrice),
      deposit_amount: Number(depositAmount),
      handover_note: handoverNote,
      representative: rep,
      roommates,
      services,
    });
  };

  if (createdResult) {
    const { contract, credentials_preview } = createdResult;
    const copyZalo = () => {
      const txt = `Thông tin đăng nhập SmartStay Kiot (${contract.room?.room_code} - ${contract.contract_code}):\n- Đăng nhập: ${credentials_preview.email} / ${credentials_preview.phone}\n- Mật khẩu tạm: ${credentials_preview.temporary_password || '(dùng mật khẩu hiện tại)'}`;
      navigator.clipboard.writeText(txt);
      toast.success('Đã sao chép thông tin đăng nhập!');
    };

    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-surface-border p-7 space-y-5">
        <div className="text-center">
          <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
          <h2 className="text-xl font-bold mt-2">Lưu hợp đồng & Cấp tài khoản thành công!</h2>
          <p className="text-sm text-text-muted mt-1">
            Hợp đồng <strong>{contract.contract_code}</strong> đã kích hoạt, phòng <strong>{contract.room?.room_code}</strong> chuyển sang Đang thuê.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-brand-soft border border-brand-primary/20 space-y-1.5 text-sm">
          <div className="font-semibold text-brand-primary flex items-center gap-2">
            <Mail className="w-4 h-4" /> Thông tin tài khoản Cổng Khách thuê
          </div>
          <div>Tài khoản: <strong>{credentials_preview.email}</strong> ({credentials_preview.phone})</div>
          {credentials_preview.temporary_password && (
            <div>Mật khẩu khởi tạo: <code className="px-2 py-0.5 bg-white rounded font-bold">{credentials_preview.temporary_password}</code></div>
          )}
          <div className="text-xs text-text-muted">
            Trạng thái SMTP: {credentials_preview.email_sent ? 'Đã gửi Email tự động' : 'Chưa cấu hình SMTP (sao chép thông tin gửi khách qua Zalo)'}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 justify-center">
          <button onClick={copyZalo} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-surface-border text-sm font-medium">
            <Copy className="w-4 h-4" /> Sao chép gửi Zalo
          </button>
          <button
            onClick={() => downloadBlob(`/landlord/contracts/${contract.id}/pdf`, `HopDong-${contract.contract_code}.pdf`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-surface-border text-sm font-medium"
          >
            <FileDown className="w-4 h-4" /> Xuất & In HĐ PDF
          </button>
          <button
            onClick={() => navigate('/admin/contracts')}
            className="px-5 py-2 rounded-xl bg-brand-primary text-white text-sm font-semibold"
          >
            Về danh sách Hợp đồng
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/admin/contracts" className="p-2 rounded-xl bg-white border border-surface-border hover:bg-surface-bg">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Lập Hợp đồng thuê & Cấp tài khoản cư dân</h1>
          <p className="text-sm text-text-muted">Chỉ chọn phòng Trống hoặc Đã cọc (BR-03) • Khóa cứng giá thuê (BR-04)</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 space-y-5">
          {/* Room & Terms */}
          <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-4">
            <h2 className="font-bold text-base">1. Thông tin Phòng & Điều khoản Hợp đồng</h2>

            <div>
              <label className="text-xs font-medium block mb-1">Chọn phòng Trống / Đã cọc *</label>
              <select
                required
                value={roomId}
                onChange={(e) => setRoomId(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-surface-border text-sm"
              >
                {availableRooms.length === 0 && <option value="">Không có phòng Trống/Đã cọc</option>}
                {availableRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.room_code} — {r.room_type?.name} (Tối đa {r.room_type?.max_occupancy} người • Niêm yết {formatVnd(r.price)})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1">Ngày bắt đầu *</label>
                <input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Ngày hết hạn dự kiến *</label>
                <input type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Giá thuê chốt cố định (BR-04) *</label>
                <input type="number" min={0} required value={agreedPrice} onChange={(e) => setAgreedPrice(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm font-semibold" />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Tiền đặt cọc *</label>
                <input type="number" min={0} required value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm" />
              </div>
            </div>

            {fixedServices.length > 0 && (
              <div>
                <label className="text-xs font-medium block mb-2">Dịch vụ đăng ký theo số lượng (VD: Xe máy)</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {fixedServices.map((svc) => (
                    <div key={svc.id} className="flex items-center justify-between p-2.5 rounded-xl border border-surface-border text-sm">
                      <span>{svc.name} ({svc.unit_label})</span>
                      <input
                        type="number"
                        min={0}
                        value={serviceQty[svc.id] ?? 0}
                        onChange={(e) => setServiceQty({ ...serviceQty, [svc.id]: e.target.value })}
                        className="w-20 px-2 py-1 rounded-lg border border-surface-border text-right"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="text-xs font-medium block mb-1">Ghi chú bàn giao tài sản lúc nhận phòng</label>
              <textarea
                rows={2}
                value={handoverNote}
                onChange={(e) => setHandoverNote(e.target.value)}
                placeholder="VD: Cửa cuốn, điều hòa, đồng hồ điện nước hoạt động tốt, giao 2 bộ chìa khóa."
                className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
              />
            </div>
          </div>

          {/* Representative & Roommates */}
          <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base">2. Người đại diện ký HĐ (Tự động cấp tài khoản)</h2>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-brand-soft text-brand-primary">
                Sĩ số: {totalPeople}/{maxOccupancy} người
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required placeholder="Họ tên *" value={rep.full_name} onChange={(e) => setRep({ ...rep, full_name: e.target.value })} className="px-3 py-2 rounded-xl border border-surface-border text-sm" />
              <input required type="email" placeholder="Email nhận tài khoản & hóa đơn *" value={rep.email} onChange={(e) => setRep({ ...rep, email: e.target.value })} className="px-3 py-2 rounded-xl border border-surface-border text-sm" />
              <input required placeholder="Số điện thoại *" value={rep.phone} onChange={(e) => setRep({ ...rep, phone: e.target.value })} className="px-3 py-2 rounded-xl border border-surface-border text-sm" />
              <input required placeholder="Số CCCD / CMND *" value={rep.identity_card} onChange={(e) => setRep({ ...rep, identity_card: e.target.value })} className="px-3 py-2 rounded-xl border border-surface-border text-sm" />
              <input required type="date" value={rep.date_of_birth} onChange={(e) => setRep({ ...rep, date_of_birth: e.target.value })} className="px-3 py-2 rounded-xl border border-surface-border text-sm" />
              <input required placeholder="Quê quán (Xuất tạm trú) *" value={rep.hometown} onChange={(e) => setRep({ ...rep, hometown: e.target.value })} className="px-3 py-2 rounded-xl border border-surface-border text-sm" />
            </div>

            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={rep.is_temp_registered}
                onChange={(e) => setRep({ ...rep, is_temp_registered: e.target.checked })}
                className="accent-brand-primary"
              />
              <span>Đã khai báo tạm trú với Công an</span>
            </label>

            {roommates.map((mate, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-surface-bg border border-surface-border space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Người ở ghép #{idx + 1} (Không cấp tài khoản)</span>
                  <button type="button" onClick={() => setRoommates(roommates.filter((_, i) => i !== idx))} className="text-red-600">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input required placeholder="Họ tên *" value={mate.full_name} onChange={(e) => setRoommates(roommates.map((m, i) => (i === idx ? { ...m, full_name: e.target.value } : m)))} className="px-3 py-1.5 rounded-lg border border-surface-border bg-white text-sm" />
                  <input required placeholder="Số CCCD *" value={mate.identity_card} onChange={(e) => setRoommates(roommates.map((m, i) => (i === idx ? { ...m, identity_card: e.target.value } : m)))} className="px-3 py-1.5 rounded-lg border border-surface-border bg-white text-sm" />
                  <input required type="date" value={mate.date_of_birth} onChange={(e) => setRoommates(roommates.map((m, i) => (i === idx ? { ...m, date_of_birth: e.target.value } : m)))} className="px-3 py-1.5 rounded-lg border border-surface-border bg-white text-sm" />
                  <input required placeholder="Quê quán *" value={mate.hometown} onChange={(e) => setRoommates(roommates.map((m, i) => (i === idx ? { ...m, hometown: e.target.value } : m)))} className="px-3 py-1.5 rounded-lg border border-surface-border bg-white text-sm" />
                </div>
              </div>
            ))}

            <button
              type="button"
              disabled={totalPeople >= maxOccupancy}
              onClick={() =>
                setRoommates([
                  ...roommates,
                  { full_name: '', phone: '', identity_card: '', date_of_birth: '2000-01-01', hometown: '', is_temp_registered: false },
                ])
              }
              className="w-full py-2 rounded-xl border border-dashed border-brand-primary text-brand-primary text-xs font-semibold disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5 inline mr-1" />
              {totalPeople >= maxOccupancy
                ? `Đã đạt giới hạn tối đa (${maxOccupancy} người - BR-02)`
                : `Thêm người ở ghép ngay (Còn ${maxOccupancy - totalPeople} chỗ)`}
            </button>
          </div>
        </div>

        {/* Right SMTP Preview */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-3 sticky top-6">
            <div className="font-bold text-sm flex items-center gap-2">
              <Mail className="w-4 h-4 text-brand-primary" /> Xem trước cấp tài khoản (SMTP)
            </div>
            <div className="text-xs space-y-1.5 bg-surface-bg p-3 rounded-xl border border-surface-border">
              <div><strong>Vai trò:</strong> TENANT (Khách đại diện)</div>
              <div><strong>Tên đăng nhập:</strong> {rep.email || '—'} / {rep.phone || '—'}</div>
              <div><strong>Mật khẩu:</strong> Tự động sinh ngẫu nhiên 8 ký tự</div>
              <div><strong>Trạng thái phòng sau lưu:</strong> Đang thuê (OCCUPIED)</div>
            </div>

            <button
              type="submit"
              disabled={createMut.isPending || availableRooms.length === 0}
              className="w-full py-3 rounded-xl bg-brand-primary hover:bg-brand-hover text-white font-semibold text-sm disabled:opacity-50"
            >
              {createMut.isPending ? 'Đang lưu hợp đồng...' : 'Lưu hợp đồng & Gửi tài khoản'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
