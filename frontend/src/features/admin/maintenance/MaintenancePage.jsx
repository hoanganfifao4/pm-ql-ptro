import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Plus, Wrench, XCircle } from 'lucide-react';
import axiosClient from '../../../api/axiosClient';
import { useAuthStore } from '../../../stores/useAuthStore';
import { formatVnd, MAINTENANCE_CATEGORIES, MAINTENANCE_STATUS_META } from '../../../utils/format';
import StatusBadge from '../../../components/common/StatusBadge';
import { toast } from '../../../components/common/ToastContainer';

export default function MaintenancePage() {
  const { activeBuildingId, user } = useAuthStore();
  const buildingId = activeBuildingId || user?.buildings?.[0]?.id;
  const qc = useQueryClient();

  const [statusFilter, setStatusFilter] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [payer, setPayer] = useState('landlord');
  const [actualCost, setActualCost] = useState(0);
  const [rejectNote, setRejectNote] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ room_id: '', room_asset_id: '', category: 'appliance', description: '' });

  const { data: listRes } = useQuery({
    queryKey: ['landlord-maintenance', buildingId, statusFilter],
    queryFn: () =>
      axiosClient.get('/landlord/maintenance-requests', {
        params: { building_id: buildingId, status: statusFilter || undefined },
      }),
    enabled: !!buildingId,
  });

  const { data: roomsRes } = useQuery({
    queryKey: ['rooms', buildingId],
    queryFn: () => axiosClient.get(`/landlord/buildings/${buildingId}/rooms`),
    enabled: !!buildingId,
  });

  const requests = listRes?.data || [];
  const rooms = roomsRes?.data || [];
  const selected = requests.find((r) => r.id === selectedId) || requests[0] || null;
  const selectedRoomObj = rooms.find((r) => r.id === Number(createForm.room_id));

  const updateStatusMut = useMutation({
    mutationFn: ({ id, payload }) => axiosClient.patch(`/landlord/maintenance-requests/${id}/status`, payload),
    onSuccess: (res) => {
      toast.success(res.message);
      setRejectNote('');
      qc.invalidateQueries({ queryKey: ['landlord-maintenance'] });
      qc.invalidateQueries({ queryKey: ['rooms'] });
    },
    onError: (e) => toast.error(e.message),
  });

  const createMut = useMutation({
    mutationFn: (payload) => axiosClient.post('/landlord/maintenance-requests', payload),
    onSuccess: () => {
      toast.success('Đã tạo phiếu bảo trì!');
      setShowCreate(false);
      qc.invalidateQueries({ queryKey: ['landlord-maintenance'] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Quản lý Báo hỏng & Sửa chữa Sự cố (BR-09)</h1>
          <p className="text-sm text-text-muted">Đồng bộ trạng thái thiết bị phòng & tự cộng phí vào hóa đơn kỳ tới nếu do khách làm hỏng</p>
        </div>
        <button
          onClick={() => {
            setCreateForm({ room_id: rooms[0]?.id || '', room_asset_id: '', category: 'appliance', description: '' });
            setShowCreate(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Tạo phiếu bảo trì chủ động
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { value: '', label: 'Tất cả' },
          { value: 'pending', label: 'Chờ tiếp nhận' },
          { value: 'in_progress', label: 'Đang sửa' },
          { value: 'done', label: 'Hoàn thành' },
          { value: 'rejected', label: 'Từ chối' },
        ].map((f) => (
          <button
            key={f.value}
            onClick={() => setStatusFilter(f.value)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
              statusFilter === f.value ? 'bg-brand-primary text-white border-brand-primary' : 'bg-white border-surface-border'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 space-y-2.5">
          {requests.map((req) => (
            <div
              key={req.id}
              onClick={() => {
                setSelectedId(req.id);
                setPayer(req.payer || 'landlord');
                setActualCost(req.actual_cost || 0);
              }}
              className={`cursor-pointer p-4 rounded-2xl border bg-white ${
                selected?.id === req.id ? 'border-brand-primary ring-2 ring-brand-primary/20' : 'border-surface-border'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm">
                  Phòng {req.room?.room_code} • {req.room_asset?.name || req.category}
                </span>
                <StatusBadge meta={MAINTENANCE_STATUS_META} status={req.status} />
              </div>
              <p className="text-sm text-text-muted mt-1 line-clamp-2">{req.description}</p>
              <div className="mt-2 flex justify-between text-xs text-text-muted">
                <span>Người báo: {req.reporter?.full_name || 'Chủ trọ'}</span>
                {req.status === 'done' && (
                  <span className="font-semibold text-text-main">
                    {req.payer === 'tenant' ? `Khách chịu (${formatVnd(req.actual_cost)})` : `Chủ trọ chịu (${formatVnd(req.actual_cost)})`}
                  </span>
                )}
              </div>
            </div>
          ))}
          {requests.length === 0 && (
            <div className="bg-white rounded-2xl border border-surface-border p-8 text-center text-sm text-text-muted">
              Không có phiếu báo hỏng nào.
            </div>
          )}
        </div>

        <div className="lg:col-span-6">
          {selected && (
            <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-4 sticky top-6">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-bold">Phiếu #{selected.id} — Phòng {selected.room?.room_code}</h2>
                  <p className="text-xs text-text-muted">
                    Thiết bị: {selected.room_asset ? `${selected.room_asset.name} (${selected.room_asset.serial_code || '—'})` : 'Sự cố chung'}
                  </p>
                </div>
                <StatusBadge meta={MAINTENANCE_STATUS_META} status={selected.status} />
              </div>

              <div className="p-3.5 rounded-xl bg-surface-bg border border-surface-border text-sm whitespace-pre-line">
                {selected.description}
              </div>

              {selected.image_url && (
                <a href={selected.image_url} target="_blank" rel="noreferrer" className="block">
                  <img src={selected.image_url} alt="Hiện trạng" className="w-full max-h-56 object-contain rounded-xl border" />
                </a>
              )}

              {(selected.status === 'pending' || selected.status === 'in_progress') && (
                <div className="space-y-4 border-t border-surface-border pt-4">
                  {selected.status === 'pending' && (
                    <button
                      onClick={() => updateStatusMut.mutate({ id: selected.id, payload: { status: 'in_progress' } })}
                      className="w-full py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold flex items-center justify-center gap-1.5"
                    >
                      <Wrench className="w-4 h-4" /> Tiếp nhận & Chuyển sang Đang sửa
                    </button>
                  )}

                  <div className="p-3.5 rounded-xl border border-surface-border space-y-3">
                    <div className="text-xs font-bold uppercase text-text-muted">Hoàn thành & Phân định chi phí (BR-09)</div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setPayer('landlord')}
                        className={`p-2.5 rounded-xl border font-semibold ${payer === 'landlord' ? 'border-brand-primary bg-brand-soft text-brand-primary' : 'border-surface-border'}`}
                      >
                        Chủ trọ chịu phí (Hao mòn)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPayer('tenant')}
                        className={`p-2.5 rounded-xl border font-semibold ${payer === 'tenant' ? 'border-brand-primary bg-brand-soft text-brand-primary' : 'border-surface-border'}`}
                      >
                        Khách thuê chịu phí
                      </button>
                    </div>
                    <div>
                      <label className="text-xs font-medium block mb-1">Chi phí sửa chữa thực tế (đ)</label>
                      <input
                        type="number"
                        min={0}
                        value={actualCost}
                        onChange={(e) => setActualCost(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
                      />
                      {payer === 'tenant' && Number(actualCost) > 0 && (
                        <p className="text-[11px] text-brand-primary mt-1">
                          * Hệ thống tự động cộng {formatVnd(actualCost)} vào hóa đơn kỳ tới và gắn invoice_id chống trùng.
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() =>
                        updateStatusMut.mutate({
                          id: selected.id,
                          payload: { status: 'done', payer, actual_cost: Number(actualCost || 0) },
                        })
                      }
                      className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Cập nhật & Hoàn thành sửa chữa
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <input
                      placeholder="Lý do từ chối (nếu từ chối)..."
                      value={rejectNote}
                      onChange={(e) => setRejectNote(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl border border-surface-border text-xs"
                    />
                    <button
                      onClick={() => updateStatusMut.mutate({ id: selected.id, payload: { status: 'rejected', note: rejectNote } })}
                      className="px-3.5 py-2 rounded-xl border border-red-300 text-red-700 text-xs font-semibold flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Từ chối
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMut.mutate({
                room_id: Number(createForm.room_id),
                room_asset_id: createForm.room_asset_id ? Number(createForm.room_asset_id) : null,
                category: createForm.category,
                description: createForm.description,
              });
            }}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3.5"
          >
            <h3 className="text-lg font-bold">Tạo phiếu bảo trì chủ động</h3>
            <select value={createForm.room_id} onChange={(e) => setCreateForm({ ...createForm, room_id: e.target.value, room_asset_id: '' })} className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm">
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>{r.room_code}</option>
              ))}
            </select>
            <select value={createForm.category} onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm">
              {MAINTENANCE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
            <select value={createForm.room_asset_id} onChange={(e) => setCreateForm({ ...createForm, room_asset_id: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm">
              <option value="">-- Sự cố chung (Không chọn thiết bị) --</option>
              {(selectedRoomObj?.assets || []).map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
            <textarea required rows={3} placeholder="Mô tả tình trạng..." value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-xl border text-sm">Hủy</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-semibold">Tạo phiếu</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
