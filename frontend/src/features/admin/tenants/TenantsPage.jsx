import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileSpreadsheet, Lock, Unlock, KeyRound, UserPlus, UserMinus } from 'lucide-react';
import axiosClient, { downloadBlob } from '../../../api/axiosClient';
import { useAuthStore } from '../../../stores/useAuthStore';
import { toast } from '../../../components/common/ToastContainer';

export default function TenantsPage() {
  const { activeBuildingId, user } = useAuthStore();
  const buildingId = activeBuildingId || user?.buildings?.[0]?.id;
  const qc = useQueryClient();

  const [q, setQ] = useState('');
  const [showAddMate, setShowAddMate] = useState(false);
  const [mateForm, setMateForm] = useState({
    contract_id: '',
    full_name: '',
    phone: '',
    identity_card: '',
    date_of_birth: '2000-01-01',
    hometown: '',
    is_temp_registered: false,
  });

  const { data: tenantsRes } = useQuery({
    queryKey: ['tenants', buildingId, q],
    queryFn: () => axiosClient.get('/landlord/tenants', { params: { building_id: buildingId, q: q || undefined } }),
    enabled: !!buildingId,
  });

  const { data: contractsRes } = useQuery({
    queryKey: ['active-contracts-list', buildingId],
    queryFn: () => axiosClient.get('/landlord/contracts', { params: { building_id: buildingId, status: 'active' } }),
    enabled: !!buildingId,
  });

  const tenants = tenantsRes?.data || [];
  const activeContracts = contractsRes?.data || [];

  const toggleTempMut = useMutation({
    mutationFn: ({ id, is_temp_registered }) =>
      axiosClient.patch(`/landlord/tenants/${id}`, { is_temp_registered }),
    onSuccess: () => {
      toast.success('Đã cập nhật trạng thái tạm trú!');
      qc.invalidateQueries({ queryKey: ['tenants'] });
    },
  });

  const toggleAccountMut = useMutation({
    mutationFn: (userId) => axiosClient.patch(`/landlord/users/${userId}/toggle-active`),
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: ['tenants'] });
    },
  });

  const resetPassMut = useMutation({
    mutationFn: (userId) => axiosClient.post(`/landlord/users/${userId}/reset-password`),
    onSuccess: (res) => {
      toast.success(`Mật khẩu mới cho ${res.data.email}: ${res.data.temporary_password}`);
    },
  });

  const addMateMut = useMutation({
    mutationFn: ({ contractId, payload }) => axiosClient.post(`/landlord/contracts/${contractId}/tenants`, payload),
    onSuccess: () => {
      toast.success('Đã thêm người ở ghép!');
      setShowAddMate(false);
      qc.invalidateQueries({ queryKey: ['tenants'] });
      qc.invalidateQueries({ queryKey: ['active-contracts-list'] });
    },
    onError: (e) => toast.error(e.message),
  });

  const leaveMut = useMutation({
    mutationFn: (ctId) => axiosClient.patch(`/landlord/contract-tenants/${ctId}/leave`, {}),
    onSuccess: () => {
      toast.success('Đã ghi nhận rời đi & mở lại chỗ trống!');
      qc.invalidateQueries({ queryKey: ['tenants'] });
      qc.invalidateQueries({ queryKey: ['active-contracts-list'] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Danh sách Cư dân & Tài khoản Khách thuê</h1>
          <p className="text-sm text-text-muted">Quản lý hồ sơ tạm trú công an, người ở ghép (BR-02) và tài khoản Cổng khách thuê</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => downloadBlob(`/landlord/exports/temporary-residence?building_id=${buildingId}`, 'DanhSachTamTru.xlsx')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-surface-border bg-white text-sm font-medium"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> Xuất Excel Tạm trú
          </button>
          <button
            onClick={() => {
              setMateForm((f) => ({ ...f, contract_id: activeContracts[0]?.id || '' }));
              setShowAddMate(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-semibold"
          >
            <UserPlus className="w-4 h-4" /> Thêm người ở ghép
          </button>
        </div>
      </div>

      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Tìm họ tên, CCCD, số điện thoại..."
        className="w-full sm:w-80 px-3.5 py-2 rounded-xl border border-surface-border bg-white text-sm"
      />

      <div className="bg-white rounded-2xl border border-surface-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-surface-border text-left text-xs text-text-muted bg-surface-bg/60">
              <th className="p-3.5">Họ tên & Vai trò</th>
              <th className="p-3.5">Phòng</th>
              <th className="p-3.5">CCCD & Quê quán</th>
              <th className="p-3.5">Tài khoản Cổng khách</th>
              <th className="p-3.5">Tạm trú</th>
              <th className="p-3.5 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {tenants.map((t) => {
              const ct = t.contract_tenants?.[0];
              const isRep = ct?.is_representative;
              return (
                <tr key={t.id}>
                  <td className="p-3.5">
                    <div className="font-semibold">{t.full_name}</div>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${isRep ? 'bg-brand-soft text-brand-primary' : 'bg-slate-100 text-slate-600'}`}>
                      {isRep ? 'Đại diện HĐ' : 'Ở ghép'}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <div className="font-medium">{ct?.contract?.room?.room_code || '—'}</div>
                    <div className="text-xs text-text-muted">{ct?.status === 'left' ? 'Đã rời đi' : 'Đang ở'}</div>
                  </td>
                  <td className="p-3.5">
                    <div>{t.identity_card}</div>
                    <div className="text-xs text-text-muted">{t.hometown}</div>
                  </td>
                  <td className="p-3.5">
                    {t.user ? (
                      <div>
                        <div className="text-xs">{t.user.email} • {t.user.phone}</div>
                        <span className={`text-[11px] font-semibold ${t.user.is_active ? 'text-emerald-700' : 'text-red-600'}`}>
                          {t.user.is_active ? '• Đang hoạt động' : '• Đã khóa'}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-text-muted">Không cấp tài khoản</span>
                    )}
                  </td>
                  <td className="p-3.5">
                    <button
                      onClick={() => toggleTempMut.mutate({ id: t.id, is_temp_registered: !t.is_temp_registered })}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                        t.is_temp_registered
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {t.is_temp_registered ? 'Đã khai báo' : 'Chưa khai báo'}
                    </button>
                  </td>
                  <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                    {t.user && (
                      <>
                        <button
                          onClick={() => resetPassMut.mutate(t.user.id)}
                          title="Cấp lại mật khẩu mới"
                          className="p-1.5 rounded-lg border border-surface-border hover:bg-surface-bg"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => toggleAccountMut.mutate(t.user.id)}
                          title={t.user.is_active ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                          className="p-1.5 rounded-lg border border-surface-border hover:bg-surface-bg"
                        >
                          {t.user.is_active ? <Lock className="w-3.5 h-3.5 text-red-600" /> : <Unlock className="w-3.5 h-3.5 text-emerald-600" />}
                        </button>
                      </>
                    )}
                    {!isRep && ct?.status === 'active' && (
                      <button
                        onClick={() => leaveMut.mutate(ct.id)}
                        title="Ghi nhận rời đi"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 text-red-700 text-xs font-medium hover:bg-red-50"
                      >
                        <UserMinus className="w-3.5 h-3.5" /> Rời đi
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {tenants.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-text-muted">Chưa có cư dân nào.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showAddMate && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addMateMut.mutate({ contractId: mateForm.contract_id, payload: mateForm });
            }}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3.5"
          >
            <h3 className="text-lg font-bold">Thêm người ở ghép (BR-02)</h3>
            <div>
              <label className="text-xs font-medium block mb-1">Chọn hợp đồng / phòng *</label>
              <select
                required
                value={mateForm.contract_id}
                onChange={(e) => setMateForm({ ...mateForm, contract_id: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
              >
                {activeContracts.map((c) => {
                  const activeCount = c.contract_tenants?.filter((x) => x.status === 'active').length || 0;
                  const max = c.room?.room_type?.max_occupancy || 1;
                  return (
                    <option key={c.id} value={c.id} disabled={activeCount >= max}>
                      {c.room?.room_code} ({c.contract_code}) — {activeCount}/{max} người {activeCount >= max ? '[ĐÃ ĐỦ]' : ''}
                    </option>
                  );
                })}
              </select>
            </div>
            <input required placeholder="Họ tên *" value={mateForm.full_name} onChange={(e) => setMateForm({ ...mateForm, full_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm" />
            <div className="grid grid-cols-2 gap-2.5">
              <input required placeholder="Số CCCD *" value={mateForm.identity_card} onChange={(e) => setMateForm({ ...mateForm, identity_card: e.target.value })} className="px-3 py-2 rounded-xl border border-surface-border text-sm" />
              <input placeholder="SĐT" value={mateForm.phone} onChange={(e) => setMateForm({ ...mateForm, phone: e.target.value })} className="px-3 py-2 rounded-xl border border-surface-border text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input required type="date" value={mateForm.date_of_birth} onChange={(e) => setMateForm({ ...mateForm, date_of_birth: e.target.value })} className="px-3 py-2 rounded-xl border border-surface-border text-sm" />
              <input required placeholder="Quê quán *" value={mateForm.hometown} onChange={(e) => setMateForm({ ...mateForm, hometown: e.target.value })} className="px-3 py-2 rounded-xl border border-surface-border text-sm" />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={mateForm.is_temp_registered} onChange={(e) => setMateForm({ ...mateForm, is_temp_registered: e.target.checked })} />
              <span>Đã khai báo tạm trú</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddMate(false)} className="px-4 py-2 rounded-xl border text-sm">Hủy</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-semibold">Xác nhận thêm</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
