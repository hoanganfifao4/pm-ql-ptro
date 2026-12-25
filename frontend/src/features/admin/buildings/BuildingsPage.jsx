import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Save, Building2 } from 'lucide-react';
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
  const [typeForm, setTypeForm] = useState({ name: '', max_occupancy: 2, base_price: 3500000, description: '' });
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

  const createTypeMut = useMutation({
    mutationFn: (payload) => axiosClient.post(`/landlord/buildings/${building.id}/room-types`, payload),
    onSuccess: () => {
      toast.success('Đã tạo loại phòng!');
      setShowTypeModal(false);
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
      qc.invalidateQueries({ queryKey: ['room-types', building?.id] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Khu trọ, Loại phòng & Bảng giá Kiot (BR-01)</h1>
          <p className="text-sm text-text-muted">Thiết lập tài khoản VietQR, loại phòng và đơn giá điện/nước riêng biệt giữa Phòng trọ & Kiot</p>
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
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-primary text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Thêm khu trọ mới
        </button>
      </div>

      {/* Building Info Card */}
      {building ? (
        <div className="bg-white rounded-2xl border border-surface-border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-brand-primary" />
              <h2 className="text-lg font-bold">{building.name}</h2>
            </div>
            <p className="text-sm text-text-muted">{building.address}</p>
            <div className="flex flex-wrap gap-3 text-xs pt-1">
              <span className="px-2.5 py-1 rounded-lg bg-surface-bg border border-surface-border">
                {building.total_floors} tầng
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-surface-bg border border-surface-border">
                Ngày chốt sổ: Ngày {building.billing_day}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-surface-bg border border-surface-border">
                Hạn đóng tiền: {building.due_days} ngày
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-brand-soft text-brand-primary font-medium">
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
            className="px-4 py-2 rounded-xl border border-surface-border text-sm font-medium hover:bg-surface-bg shrink-0"
          >
            Sửa cấu hình & Ngân hàng
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-surface-border p-8 text-center text-sm text-text-muted">
          Chưa có khu trọ. Hãy bấm "Thêm khu trọ mới".
        </div>
      )}

      {/* Room Types */}
      {building && (
        <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base">Danh sách Loại phòng & Kiot ({roomTypes.length})</h2>
            <button
              onClick={() => setShowTypeModal(true)}
              className="px-3.5 py-2 rounded-xl bg-brand-primary text-white text-xs font-semibold"
            >
              + Thêm loại phòng
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {roomTypes.map((rt) => (
              <div key={rt.id} className="p-4 rounded-xl border border-surface-border bg-surface-bg/40">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">{rt.name}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-brand-soft text-brand-primary font-semibold">
                    {rt.rooms_count} phòng
                  </span>
                </div>
                <div className="mt-2 text-xs text-text-muted">Sức chứa tối đa: {rt.max_occupancy} người</div>
                <div className="mt-1 text-sm font-semibold">{formatVnd(rt.base_price)} / tháng</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Service Price Matrix (BR-01) */}
      {building && roomTypes.length > 0 && (
        <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-base">Bảng giá Dịch vụ riêng theo Loại phòng (BR-01)</h2>
              <p className="text-xs text-text-muted">
                Cho phép áp dụng đơn giá điện/nước kinh doanh cho Kiot khác với phòng trọ thường
              </p>
            </div>
            <button
              onClick={() => savePriceMatrixMut.mutate()}
              disabled={services.length === 0 || savePriceMatrixMut.isPending}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-primary text-white text-xs font-semibold disabled:opacity-50"
            >
              <Save className="w-4 h-4" /> Lưu bảng giá dịch vụ
            </button>
          </div>

          {services.length === 0 ? (
            <div className="text-sm text-text-muted">
              Chưa có dịch vụ nào. Hãy tạo dịch vụ (Điện, Nước, Wifi, Rác, Gửi xe...) ở mục <strong>Điện nước & Dịch vụ</strong>.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-surface-border text-left text-xs text-text-muted">
                    <th className="py-2.5 pr-4">Dịch vụ & Cách tính</th>
                    {roomTypes.map((rt) => (
                      <th key={rt.id} className="py-2.5 px-3">
                        {rt.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {services.map((svc) => (
                    <tr key={svc.id}>
                      <td className="py-3 pr-4">
                        <div className="font-medium">{svc.name}</div>
                        <div className="text-xs text-text-muted">{SERVICE_UNIT_LABELS[svc.unit_type]}</div>
                      </td>
                      {roomTypes.map((rt) => {
                        const key = `${rt.id}_${svc.id}`;
                        const existing = rt.service_prices?.find((sp) => sp.service_id === svc.id);
                        const val = priceDrafts[key] !== undefined ? priceDrafts[key] : existing?.unit_price ?? 0;
                        return (
                          <td key={rt.id} className="py-3 px-3">
                            <input
                              type="number"
                              min={0}
                              value={val}
                              onChange={(e) => setPriceDrafts({ ...priceDrafts, [key]: e.target.value })}
                              className="w-32 px-2.5 py-1.5 rounded-lg border border-surface-border text-sm text-right"
                            />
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
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-3.5 max-h-[90vh] overflow-y-auto"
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
              createTypeMut.mutate(typeForm);
            }}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3.5"
          >
            <h3 className="text-lg font-bold">Thêm Loại phòng / Kiot</h3>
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
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowTypeModal(false)} className="px-4 py-2 rounded-xl border text-sm">
                Hủy
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-semibold">
                Lưu loại phòng
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
