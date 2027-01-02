import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  CreditCard,
  Layers,
  MapPin,
  Pencil,
  Plus,
  Save,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import axiosClient from '../../../api/axiosClient';
import { useAuthStore } from '../../../stores/useAuthStore';
import { formatVnd, SERVICE_UNIT_LABELS } from '../../../utils/format';
import { toast } from '../../../components/common/ToastContainer';

export default function BuildingsPage() {
  const { activeBuildingId, setActiveBuildingId, user } = useAuthStore();
  const qc = useQueryClient();

  const { data: buildingsRes } = useQuery({
    queryKey: ['landlord-buildings'],
    queryFn: () => axiosClient.get('/landlord/buildings'),
    initialData: user?.buildings ? { data: user.buildings } : undefined,
    staleTime: 5 * 60 * 1000,
  });
  const buildings = buildingsRes?.data || [];
  const building = buildings.find((b) => b.id === activeBuildingId) || buildings[0] || null;

  const { data: typesRes } = useQuery({
    queryKey: ['room-types', building?.id],
    queryFn: () => axiosClient.get(`/landlord/buildings/${building.id}/room-types`),
    enabled: !!building?.id,
  });
  const { data: servicesRes } = useQuery({
    queryKey: ['services', building?.id],
    queryFn: () => axiosClient.get(`/landlord/buildings/${building.id}/services`),
    enabled: !!building?.id,
  });

  const roomTypes = typesRes?.data || [];
  const services = servicesRes?.data || [];

  const [showBuildingModal, setShowBuildingModal] = useState(false);
  const [editingBuilding, setEditingBuilding] = useState(null);
  const [buildingForm, setBuildingForm] = useState({
    name: '',
    address: '',
    total_floors: 3,
    billing_day: 25,
    due_days: 5,
    bank_code: 'MB',
    bank_account_no: '',
    bank_account_name: '',
  });

  const [showTypeModal, setShowTypeModal] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [typeForm, setTypeForm] = useState({
    name: '',
    max_occupancy: 2,
    base_price: 3500000,
    description: '',
  });
  const [priceDrafts, setPriceDrafts] = useState({});

  const saveBuildingMut = useMutation({
    mutationFn: (payload) =>
      editingBuilding
        ? axiosClient.put(`/landlord/buildings/${editingBuilding.id}`, payload)
        : axiosClient.post('/landlord/buildings', payload),
    onSuccess: (res) => {
      toast.success('Đã lưu thông tin khu trọ!');
      setShowBuildingModal(false);
      if (res.data?.id) setActiveBuildingId(res.data.id);
      qc.invalidateQueries({ queryKey: ['landlord-buildings'] });
    },
    onError: (e) => toast.error(e.message),
  });

  const saveTypeMut = useMutation({
    mutationFn: (payload) =>
      editingType
        ? axiosClient.put(`/landlord/room-types/${editingType.id}`, payload)
        : axiosClient.post(`/landlord/buildings/${building.id}/room-types`, payload),
    onSuccess: () => {
      toast.success(editingType ? 'Đã cập nhật loại phòng!' : 'Đã tạo loại phòng mới!');
      setShowTypeModal(false);
      setEditingType(null);
      qc.invalidateQueries({ queryKey: ['room-types', building.id] });
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteTypeMut = useMutation({
    mutationFn: (id) => axiosClient.delete(`/landlord/room-types/${id}`),
    onSuccess: () => {
      toast.success('Đã xóa loại phòng!');
      qc.invalidateQueries({ queryKey: ['room-types', building.id] });
    },
    onError: (e) => toast.error(e.message),
  });

  const savePriceMatrixMut = useMutation({
    mutationFn: async () => {
      for (const rt of roomTypes) {
        const prices = services.map((svc) => {
          const key = `${rt.id}_${svc.id}`;
          const existing = rt.service_prices?.find((sp) => sp.service_id === svc.id);
          return {
            service_id: svc.id,
            unit_price: priceDrafts[key] !== undefined ? Number(priceDrafts[key]) : Number(existing?.unit_price || 0),
          };
        });
        await axiosClient.put(`/landlord/room-types/${rt.id}/service-prices`, { prices });
      }
    },
    onSuccess: () => {
      toast.success('Đã lưu bảng giá dịch vụ riêng cho từng loại phòng (BR-01)!');
      setPriceDrafts({});
      qc.invalidateQueries({ queryKey: ['room-types', building?.id] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Khu trọ, Loại phòng & Bảng giá Kiot</h1>
          <p className="text-sm text-text-muted mt-0.5">
            Thiết lập tài khoản VietQR, phân loại phòng và đơn giá điện/nước riêng biệt (BR-01)
          </p>
        </div>
        <button
          onClick={() => {
            setEditingBuilding(null);
            setBuildingForm({
              name: '',
              address: '',
              total_floors: 3,
              billing_day: 25,
              due_days: 5,
              bank_code: 'MB',
              bank_account_no: '',
              bank_account_name: '',
            });
            setShowBuildingModal(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-hover text-white text-sm font-semibold shadow-sm transition cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Thêm khu trọ mới
        </button>
      </div>

      {/* Building Info Card */}
      {building ? (
        <div className="bg-white rounded-2xl border border-surface-border shadow-xs overflow-hidden">
          <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-brand-soft text-brand-primary flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold leading-tight">{building.name}</h2>
                  <p className="text-sm text-text-muted flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{building.address}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-bg border border-surface-border font-medium">
                  <Layers className="w-3.5 h-3.5 text-text-muted" />
                  {building.total_floors} tầng
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-bg border border-surface-border font-medium">
                  Chốt sổ: <strong>Ngày {building.billing_day}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-bg border border-surface-border font-medium">
                  Hạn đóng: <strong>{building.due_days} ngày</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-soft border border-brand-primary/20 text-brand-primary font-semibold">
                  <CreditCard className="w-3.5 h-3.5" />
                  VietQR: {building.bank_code || 'Chưa cài'} • {building.bank_account_no || '—'} • {building.bank_account_name || '—'}
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                setEditingBuilding(building);
                setBuildingForm({
                  name: building.name,
                  address: building.address,
                  total_floors: building.total_floors || 3,
                  billing_day: building.billing_day || 25,
                  due_days: building.due_days || 5,
                  bank_code: building.bank_code || 'MB',
                  bank_account_no: building.bank_account_no || '',
                  bank_account_name: building.bank_account_name || '',
                });
                setShowBuildingModal(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-surface-border text-sm font-semibold hover:bg-surface-bg transition shrink-0 cursor-pointer"
            >
              <Pencil className="w-4 h-4 text-text-muted" />
              Sửa cấu hình & Ngân hàng
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-surface-border p-8 text-center text-sm text-text-muted">
          Chưa có khu trọ. Hãy bấm &quot;Thêm khu trọ mới&quot;.
        </div>
      )}

      {/* Room Types Grid */}
      {building && (
        <div className="bg-white rounded-2xl border border-surface-border p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-base">Danh sách Loại phòng & Kiot ({roomTypes.length})</h2>
              <p className="text-xs text-text-muted">Mỗi loại phòng có giới hạn sức chứa (BR-02) và bảng giá riêng</p>
            </div>
            <button
              onClick={() => {
                setEditingType(null);
                setTypeForm({ name: '', max_occupancy: 2, base_price: 3500000, description: '' });
                setShowTypeModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-primary hover:bg-brand-hover text-white text-xs font-semibold transition cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm loại phòng
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {roomTypes.map((rt) => {
              const isKiot = rt.name.toLowerCase().includes('kiot');
              return (
                <div
                  key={rt.id}
                  className="group p-4 rounded-xl border border-surface-border bg-surface-bg/50 hover:bg-white hover:border-brand-primary/40 transition flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-text-main truncate">{rt.name}</span>
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                            isKiot ? 'bg-amber-100 text-amber-800' : 'bg-brand-soft text-brand-primary'
                          }`}
                        >
                          {rt.rooms_count} phòng
                        </span>
                      </div>
                      {rt.description && (
                        <p className="text-xs text-text-muted mt-1 line-clamp-1">{rt.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        title="Sửa loại phòng"
                        onClick={() => {
                          setEditingType(rt);
                          setTypeForm({
                            name: rt.name,
                            max_occupancy: rt.max_occupancy || 2,
                            base_price: rt.base_price || 0,
                            description: rt.description || '',
                          });
                          setShowTypeModal(true);
                        }}
                        className="p-1.5 rounded-lg text-text-muted hover:text-brand-primary hover:bg-brand-soft transition cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title={rt.rooms_count > 0 ? 'Đang có phòng sử dụng, không thể xóa' : 'Xóa loại phòng'}
                        disabled={rt.rooms_count > 0}
                        onClick={() => {
                          if (window.confirm(`Xác nhận xóa loại phòng "${rt.name}"?`)) {
                            deleteTypeMut.mutate(rt.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-text-muted hover:text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-surface-border/70 text-xs">
                    <span className="inline-flex items-center gap-1 text-text-muted">
                      <Users className="w-3.5 h-3.5" /> Tối đa {rt.max_occupancy} người
                    </span>
                    <span className="font-bold text-sm text-brand-primary tabular-nums">
                      {formatVnd(rt.base_price)}
                      <span className="text-[11px] font-normal text-text-muted">/tháng</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Service Price Matrix (BR-01) */}
      {building && roomTypes.length > 0 && (
        <div className="bg-white rounded-2xl border border-surface-border p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-brand-soft text-brand-primary flex items-center justify-center shrink-0 mt-0.5">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-bold text-base">Bảng giá Dịch vụ riêng theo Loại phòng (BR-01)</h2>
                <p className="text-xs text-text-muted mt-0.5">
                  Áp dụng đơn giá điện/nước kinh doanh cho Kiot tách biệt với Phòng trọ thường
                </p>
              </div>
            </div>
            <button
              onClick={() => savePriceMatrixMut.mutate()}
              disabled={services.length === 0 || savePriceMatrixMut.isPending}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-hover text-white text-xs font-semibold shadow-sm transition disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Save className="w-4 h-4" />
              {savePriceMatrixMut.isPending ? 'Đang lưu...' : 'Lưu bảng giá dịch vụ'}
            </button>
          </div>

          {services.length === 0 ? (
            <div className="text-sm text-text-muted p-4 rounded-xl bg-surface-bg border border-surface-border">
              Chưa có dịch vụ nào. Hãy tạo dịch vụ (Điện, Nước, Wifi, Rác, Gửi xe...) ở mục <strong>Điện nước & Dịch vụ</strong>.
            </div>
          ) : (
            <div className="rounded-xl border border-surface-border overflow-x-auto">
              <table className="w-full text-sm border-collapse min-w-max">
                <thead>
                  <tr className="bg-surface-bg border-b border-surface-border text-left text-xs font-semibold text-text-muted">
                    <th className="py-3.5 px-4 min-w-[230px] sticky left-0 z-20 bg-surface-bg border-r border-surface-border">
                      Dịch vụ &amp; Cách tính
                    </th>
                    {roomTypes.map((rt) => {
                      const isKiot = rt.name.toLowerCase().includes('kiot');
                      return (
                        <th key={rt.id} className="py-3.5 px-4 min-w-[175px]">
                          <div className="flex items-center justify-between gap-2 whitespace-nowrap">
                            <span className="text-text-main font-bold">{rt.name}</span>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                                isKiot ? 'bg-amber-100 text-amber-800' : 'bg-white border border-surface-border text-text-muted'
                              }`}
                            >
                              {isKiot ? 'Kinh doanh' : 'Tiêu chuẩn'}
                            </span>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {services.map((svc) => (
                    <tr key={svc.id} className="group hover:bg-surface-bg/40 transition-colors">
                      <td className="py-3.5 px-4 min-w-[230px] sticky left-0 z-10 bg-white group-hover:bg-[#FDFBF8] border-r border-surface-border">
                        <div className="font-semibold text-text-main whitespace-nowrap">{svc.name}</div>
                        <div className="text-xs text-text-muted mt-0.5 whitespace-nowrap">
                          {SERVICE_UNIT_LABELS[svc.unit_type]}
                        </div>
                      </td>
                      {roomTypes.map((rt) => {
                        const key = `${rt.id}_${svc.id}`;
                        const existing = rt.service_prices?.find((sp) => sp.service_id === svc.id);
                        const val = priceDrafts[key] !== undefined ? priceDrafts[key] : existing?.unit_price ?? 0;
                        const isDirty = priceDrafts[key] !== undefined;
                        return (
                          <td key={rt.id} className="py-3.5 px-4 min-w-[175px]">
                            <div
                              className={`flex items-center rounded-xl border bg-white px-3 py-1.5 transition focus-within:ring-2 focus-within:ring-brand-primary/25 focus-within:border-brand-primary ${
                                isDirty ? 'border-brand-primary bg-brand-soft/30' : 'border-surface-border'
                              }`}
                            >
                              <input
                                type="number"
                                min={0}
                                value={val}
                                onChange={(e) => setPriceDrafts({ ...priceDrafts, [key]: e.target.value })}
                                className="w-full bg-transparent text-sm font-semibold text-right tabular-nums focus:outline-none"
                              />
                              <span className="ml-1.5 text-xs text-text-muted shrink-0">
                                đ/{svc.unit_label || 'đv'}
                              </span>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Building Modal */}
      {showBuildingModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveBuildingMut.mutate(buildingForm);
            }}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-3.5 max-h-[90vh] overflow-y-auto shadow-xl"
          >
            <h3 className="text-lg font-bold">{editingBuilding ? 'Sửa thông tin khu trọ' : 'Thêm khu trọ mới'}</h3>
            <div>
              <label className="text-xs font-medium block mb-1">Tên khu trọ *</label>
              <input
                required
                value={buildingForm.name}
                onChange={(e) => setBuildingForm({ ...buildingForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">Địa chỉ *</label>
              <input
                required
                value={buildingForm.address}
                onChange={(e) => setBuildingForm({ ...buildingForm, address: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1">Số tầng</label>
                <input
                  type="number"
                  min={1}
                  value={buildingForm.total_floors}
                  onChange={(e) => setBuildingForm({ ...buildingForm, total_floors: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Ngày chốt sổ</label>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={buildingForm.billing_day}
                  onChange={(e) => setBuildingForm({ ...buildingForm, billing_day: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Hạn nộp (ngày)</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={buildingForm.due_days}
                  onChange={(e) => setBuildingForm({ ...buildingForm, due_days: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1">Mã ngân hàng</label>
                <input
                  placeholder="MB, VCB, TCB"
                  value={buildingForm.bank_code}
                  onChange={(e) => setBuildingForm({ ...buildingForm, bank_code: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
                />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-medium block mb-1">Số tài khoản VietQR</label>
                <input
                  value={buildingForm.bank_account_no}
                  onChange={(e) => setBuildingForm({ ...buildingForm, bank_account_no: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">Tên chủ tài khoản (VIẾT HOA KHÔNG DẤU)</label>
              <input
                placeholder="NGUYEN VAN CHU"
                value={buildingForm.bank_account_name}
                onChange={(e) => setBuildingForm({ ...buildingForm, bank_account_name: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowBuildingModal(false)} className="px-4 py-2 rounded-xl border text-sm">
                Hủy
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-semibold">
                Lưu khu trọ
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Room Type Modal */}
      {showTypeModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveTypeMut.mutate(typeForm);
            }}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3.5 shadow-xl"
          >
            <h3 className="text-lg font-bold">
              {editingType ? 'Chỉnh sửa Loại phòng / Kiot' : 'Thêm Loại phòng / Kiot'}
            </h3>
            <div>
              <label className="text-xs font-medium block mb-1">Tên loại phòng *</label>
              <input
                required
                placeholder="VD: Phòng đơn tiêu chuẩn, Kiot mặt tiền"
                value={typeForm.name}
                onChange={(e) => setTypeForm({ ...typeForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium block mb-1">Số người tối đa (BR-02) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={typeForm.max_occupancy}
                  onChange={(e) => setTypeForm({ ...typeForm, max_occupancy: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Giá thuê tham khảo *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={typeForm.base_price}
                  onChange={(e) => setTypeForm({ ...typeForm, base_price: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium block mb-1">Mô tả thêm</label>
              <textarea
                rows={2}
                placeholder="Mô tả tiện ích, diện tích tham khảo..."
                value={typeForm.description}
                onChange={(e) => setTypeForm({ ...typeForm, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowTypeModal(false);
                  setEditingType(null);
                }}
                className="px-4 py-2 rounded-xl border text-sm"
              >
                Hủy
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-semibold">
                {editingType ? 'Lưu thay đổi' : 'Lưu loại phòng'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
