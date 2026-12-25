import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, FileDown, LogOut, CalendarPlus, Search } from 'lucide-react';
import axiosClient, { downloadBlob } from '../../../api/axiosClient';
import { useAuthStore } from '../../../stores/useAuthStore';
import { CONTRACT_STATUS_META, formatDate, formatVnd } from '../../../utils/format';
import StatusBadge from '../../../components/common/StatusBadge';
import { toast } from '../../../components/common/ToastContainer';

export default function ContractsPage() {
  const { activeBuildingId, user } = useAuthStore();
  const buildingId = activeBuildingId || user?.buildings?.[0]?.id;
  const qc = useQueryClient();

  const [status, setStatus] = useState('');
  const [expiringSoon, setExpiringSoon] = useState(false);
  const [q, setQ] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [extendModal, setExtendModal] = useState(null);
  const [newEndDate, setNewEndDate] = useState('');

  const { data: contractsRes } = useQuery({
    queryKey: ['contracts', buildingId, status, expiringSoon, q],
    queryFn: () =>
      axiosClient.get('/landlord/contracts', {
        params: {
          building_id: buildingId,
          status: status || undefined,
          expiring_soon: expiringSoon ? 1 : undefined,
          q: q || undefined,
        },
      }),
    enabled: !!buildingId,
  });

  const contracts = contractsRes?.data || [];
  const selected = contracts.find((c) => c.id === selectedId) || contracts[0] || null;

  const extendMut = useMutation({
    mutationFn: ({ id, end_date }) => axiosClient.patch(`/landlord/contracts/${id}/extend`, { end_date }),
    onSuccess: () => {
      toast.success('Gia hạn hợp đồng thành công!');
      setExtendModal(null);
      qc.invalidateQueries({ queryKey: ['contracts'] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Quản lý Hợp đồng & Cư dân</h1>
          <p className="text-sm text-text-muted">Giá thuê khóa cố định trên hợp đồng (BR-04) • Mỗi phòng tối đa 1 HĐ hiệu lực (BR-02)</p>
        </div>
        <Link
          to="/admin/contracts/create"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-primary text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Lập hợp đồng mới
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'all', label: 'Tất cả', status: '', exp: false },
          { key: 'active', label: 'Đang hiệu lực', status: 'active', exp: false },
          { key: 'expiring', label: 'Sắp hết hạn (30d)', status: '', exp: true },
          { key: 'terminated', label: 'Đã thanh lý', status: 'terminated', exp: false },
        ].map((tab) => {
          const active = status === tab.status && expiringSoon === tab.exp;
          return (
            <button
              key={tab.key}
              onClick={() => {
                setStatus(tab.status);
                setExpiringSoon(tab.exp);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                active ? 'bg-brand-primary text-white border-brand-primary' : 'bg-white border-surface-border'
              }`}
            >
              {tab.label}
            </button>
          );
        })}

        <div className="relative ml-auto w-full sm:w-64">
          <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm mã HĐ, phòng, tên khách..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-surface-border bg-white text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-2.5">
          {contracts.map((c) => {
            const rep = c.contract_tenants?.find((ct) => ct.is_representative)?.tenant;
            const activePeople = c.contract_tenants?.filter((ct) => ct.status === 'active').length || 0;
            const active = selected?.id === c.id;
            return (
              <div
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`cursor-pointer p-4 rounded-2xl border bg-white transition ${
                  active ? 'border-brand-primary ring-2 ring-brand-primary/20' : 'border-surface-border'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-sm">{c.contract_code}</span>
                    <span className="text-xs text-text-muted ml-2">• {c.room?.room_code}</span>
                  </div>
                  <StatusBadge meta={CONTRACT_STATUS_META} status={c.status} />
                </div>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-medium">{rep?.full_name || '—'} ({rep?.phone})</span>
                  <span className="font-bold text-brand-primary">{formatVnd(c.agreed_rent_price)}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-xs text-text-muted">
                  <span>{formatDate(c.start_date)} → {formatDate(c.end_date)}</span>
                  <span>Cọc: {formatVnd(c.deposit_amount)} • {activePeople}/{c.room?.room_type?.max_occupancy || 1} người</span>
                </div>
              </div>
            );
          })}
          {contracts.length === 0 && (
            <div className="bg-white rounded-2xl border border-surface-border p-8 text-center text-sm text-text-muted">
              Chưa có hợp đồng nào.
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          {selected ? (
            <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-4 sticky top-6">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold">{selected.contract_code}</h2>
                  <p className="text-xs text-text-muted">
                    Phòng {selected.room?.room_code} ({selected.room?.room_type?.name})
                  </p>
                </div>
                <StatusBadge meta={CONTRACT_STATUS_META} status={selected.status} />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => downloadBlob(`/landlord/contracts/${selected.id}/pdf`, `HopDong-${selected.contract_code}.pdf`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-surface-border text-xs font-semibold hover:bg-surface-bg"
                >
                  <FileDown className="w-3.5 h-3.5" /> Xuất HĐ PDF
                </button>
                {selected.status === 'active' && (
                  <>
                    <button
                      onClick={() => {
                        setExtendModal(selected);
                        setNewEndDate(selected.end_date);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-surface-border text-xs font-semibold hover:bg-surface-bg"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" /> Gia hạn
                    </button>
                    <Link
                      to={`/admin/contracts/${selected.id}/checkout`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-primary text-white text-xs font-semibold"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Thanh lý trả phòng
                    </Link>
                  </>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-surface-bg border border-surface-border text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-text-muted">Giá thuê chốt (BR-04):</span>
                  <span className="font-bold">{formatVnd(selected.agreed_rent_price)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">Tiền đặt cọc:</span>
                  <span className="font-semibold">{formatVnd(selected.deposit_amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">Thời hạn:</span>
                  <span>{formatDate(selected.start_date)} → {formatDate(selected.end_date)}</span>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase text-text-muted mb-2">Cư dân trong hợp đồng</h3>
                <div className="space-y-2">
                  {(selected.contract_tenants || []).map((ct) => (
                    <div key={ct.id} className="p-2.5 rounded-xl border border-surface-border text-xs flex justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm">
                          {ct.tenant?.full_name}{' '}
                          <span className="text-[11px] font-normal text-brand-primary">
                            ({ct.is_representative ? 'Đại diện' : 'Ở ghép'})
                          </span>
                        </div>
                        <div className="text-text-muted">
                          CCCD: {ct.tenant?.identity_card} • {ct.tenant?.hometown}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={ct.status === 'active' ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                          {ct.status === 'active' ? 'Đang ở' : `Đã rời (${formatDate(ct.left_at)})`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {selected.handover_note && (
                <div className="text-xs p-3 rounded-xl bg-amber-50/60 border border-amber-200">
                  <strong>Ghi chú bàn giao:</strong> {selected.handover_note}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {extendModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              extendMut.mutate({ id: extendModal.id, end_date: newEndDate });
            }}
            className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4"
          >
            <h3 className="text-lg font-bold">Gia hạn hợp đồng {extendModal.contract_code}</h3>
            <div>
              <label className="text-xs font-medium block mb-1">Ngày hết hạn mới *</label>
              <input
                type="date"
                required
                value={newEndDate}
                onChange={(e) => setNewEndDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setExtendModal(null)} className="px-4 py-2 rounded-xl border text-sm">
                Hủy
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-semibold">
                Lưu gia hạn
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
