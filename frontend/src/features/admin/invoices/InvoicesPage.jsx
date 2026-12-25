import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileDown, Mail, PlusCircle, RotateCcw, XCircle } from 'lucide-react';
import axiosClient, { downloadBlob } from '../../../api/axiosClient';
import { useAuthStore } from '../../../stores/useAuthStore';
import { formatDate, formatVnd, INVOICE_STATUS_META } from '../../../utils/format';
import StatusBadge from '../../../components/common/StatusBadge';
import { toast } from '../../../components/common/ToastContainer';

export default function InvoicesPage() {
  const { activeBuildingId, user } = useAuthStore();
  const buildingId = activeBuildingId || user?.buildings?.[0]?.id;
  const qc = useQueryClient();

  const [subTab, setSubTab] = useState('invoices');
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [payModal, setPayModal] = useState(null);
  const [payMethod, setPayMethod] = useState('cash');
  const [payNote, setPayNote] = useState('');

  const { data: invoicesRes } = useQuery({
    queryKey: ['invoices', buildingId, month, year, statusFilter],
    queryFn: () =>
      axiosClient.get('/landlord/invoices', {
        params: { building_id: buildingId, month, year, status: statusFilter || undefined },
      }),
    enabled: !!buildingId && subTab === 'invoices',
  });

  const { data: txRes } = useQuery({
    queryKey: ['transactions', buildingId],
    queryFn: () => axiosClient.get('/landlord/transactions', { params: { building_id: buildingId } }),
    enabled: !!buildingId && subTab === 'ledger',
  });

  const invoices = invoicesRes?.data || [];
  const selected = invoices.find((i) => i.id === selectedId) || invoices[0] || null;
  const transactions = txRes?.data || [];

  const generateMut = useMutation({
    mutationFn: () => axiosClient.post(`/landlord/buildings/${buildingId}/invoices/generate-monthly`, { month, year }),
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: ['invoices'] });
    },
    onError: (e) => toast.error(e.message),
  });

  const remindMut = useMutation({
    mutationFn: () => axiosClient.post('/landlord/invoices/send-reminders', { building_id: buildingId, month, year }),
    onSuccess: (res) => toast.success(res.message),
    onError: (e) => toast.error(e.message),
  });

  const cancelMut = useMutation({
    mutationFn: (id) => axiosClient.post(`/landlord/invoices/${id}/cancel`, { reason: 'Hủy để sửa lại chỉ số' }),
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: ['invoices'] });
    },
    onError: (e) => toast.error(e.message),
  });

  const confirmPayMut = useMutation({
    mutationFn: ({ id, payment_method, note }) =>
      axiosClient.post(`/landlord/invoices/${id}/confirm-payment`, { payment_method, note }),
    onSuccess: (res) => {
      toast.success(res.message);
      setPayModal(null);
      qc.invalidateQueries({ queryKey: ['invoices'] });
      qc.invalidateQueries({ queryKey: ['transactions'] });
    },
    onError: (e) => toast.error(e.message),
  });

  const rejectProofMut = useMutation({
    mutationFn: (id) => axiosClient.post(`/landlord/invoices/${id}/reject-proof`, {}),
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: ['invoices'] });
    },
  });

  const refundMut = useMutation({
    mutationFn: (id) => axiosClient.post(`/landlord/invoices/${id}/confirm-refund`, {}),
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: ['invoices'] });
      qc.invalidateQueries({ queryKey: ['transactions'] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Quản lý Hóa đơn, VietQR & Sổ cái Giao dịch</h1>
          <p className="text-sm text-text-muted">Thanh toán dứt điểm 100% (BR-07) • Tự động gạch nợ Webhook hoặc Duyệt tay</p>
        </div>

        <div className="flex gap-2 bg-white p-1 rounded-xl border border-surface-border">
          <button onClick={() => setSubTab('invoices')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${subTab === 'invoices' ? 'bg-brand-primary text-white' : ''}`}>
            Danh sách Hóa đơn
          </button>
          <button onClick={() => setSubTab('ledger')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${subTab === 'ledger' ? 'bg-brand-primary text-white' : ''}`}>
            Sổ cái Giao dịch
          </button>
        </div>
      </div>

      {subTab === 'invoices' ? (
        <>
          <div className="bg-white rounded-2xl border border-surface-border p-4 flex flex-wrap items-center gap-2.5">
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="px-3 py-1.5 rounded-xl border border-surface-border text-sm">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>Tháng {m}</option>
              ))}
            </select>
            <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-24 px-3 py-1.5 rounded-xl border border-surface-border text-sm" />
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-1.5 rounded-xl border border-surface-border text-sm">
              <option value="">Tất cả trạng thái</option>
              <option value="unpaid">Chưa thanh toán</option>
              <option value="paid">Đã thanh toán</option>
              <option value="refunded">Đã hoàn cọc</option>
              <option value="cancelled">Đã hủy</option>
            </select>

            <div className="ml-auto flex flex-wrap gap-2">
              <button onClick={() => remindMut.mutate()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-surface-border text-xs font-semibold hover:bg-surface-bg">
                <Mail className="w-4 h-4" /> Gửi nhắc nợ Email
              </button>
              <button onClick={() => generateMut.mutate()} disabled={generateMut.isPending} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-primary text-white text-xs font-semibold">
                <PlusCircle className="w-4 h-4" /> Phát hành Hóa đơn tháng
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 space-y-2.5">
              {invoices.map((inv) => {
                const rep = inv.contract?.active_contract_tenants?.find((c) => c.is_representative)?.tenant;
                return (
                  <div
                    key={inv.id}
                    onClick={() => setSelectedId(inv.id)}
                    className={`cursor-pointer p-4 rounded-2xl border bg-white ${
                      selected?.id === inv.id ? 'border-brand-primary ring-2 ring-brand-primary/20' : 'border-surface-border'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-sm">{inv.invoice_code}</span>
                        <span className="text-xs text-text-muted ml-2">• {inv.contract?.room?.room_code} ({rep?.full_name || '—'})</span>
                      </div>
                      <StatusBadge meta={INVOICE_STATUS_META} status={inv.status} />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-sm">
                      <span className="text-xs text-text-muted">
                        Hạn: {formatDate(inv.due_date)} {inv.payment_proof_url && inv.status === 'unpaid' ? '• Đã gửi ảnh bill' : ''}
                      </span>
                      <span className={`font-bold ${inv.final_amount < 0 ? 'text-sky-700' : 'text-brand-primary'}`}>
                        {formatVnd(inv.final_amount)}
                      </span>
                    </div>
                  </div>
                );
              })}
              {invoices.length === 0 && (
                <div className="bg-white rounded-2xl border border-surface-border p-8 text-center text-sm text-text-muted">
                  Chưa có hóa đơn nào trong kỳ này.
                </div>
              )}
            </div>

            <div className="lg:col-span-5">
              {selected && (
                <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-4 sticky top-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="font-bold text-lg">{selected.invoice_code}</h2>
                      <p className="text-xs text-text-muted">Phòng {selected.contract?.room?.room_code} • Tháng {selected.billing_month}/{selected.billing_year}</p>
                    </div>
                    <StatusBadge meta={INVOICE_STATUS_META} status={selected.status} />
                  </div>

                  <div className="divide-y divide-surface-border text-sm">
                    {(selected.items || []).map((it) => (
                      <div key={it.id} className="py-2 flex justify-between gap-2">
                        <span className="text-text-muted">{it.description}</span>
                        <span className="font-semibold shrink-0">{formatVnd(it.amount)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="p-3 rounded-xl bg-surface-bg border border-surface-border flex justify-between font-bold text-base">
                    <span>Tổng thanh toán:</span>
                    <span className="text-brand-primary">{formatVnd(selected.final_amount)}</span>
                  </div>

                  {selected.payment_proof_url && selected.status === 'unpaid' && (
                    <div className="p-3 rounded-xl border border-amber-200 bg-amber-50 space-y-2">
                      <div className="text-xs font-bold text-amber-800">Minh chứng chuyển khoản khách gửi:</div>
                      <a href={selected.payment_proof_url} target="_blank" rel="noreferrer">
                        <img src={selected.payment_proof_url} alt="Minh chứng" className="w-full max-h-48 object-contain rounded-lg border bg-white" />
                      </a>
                      <div className="flex gap-2">
                        <button onClick={() => rejectProofMut.mutate(selected.id)} className="flex-1 py-1.5 rounded-lg border border-red-300 text-red-700 text-xs font-semibold">
                          Từ chối ảnh
                        </button>
                        <button onClick={() => confirmPayMut.mutate({ id: selected.id, payment_method: 'manual_transfer', note: 'Duyệt ảnh minh chứng CK' })} className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
                          Duyệt gạch nợ 100%
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => downloadBlob(`/landlord/invoices/${selected.id}/pdf`, `HoaDon-${selected.invoice_code}.pdf`)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-surface-border text-xs font-semibold"
                    >
                      <FileDown className="w-3.5 h-3.5" /> Tải PDF
                    </button>

                    {selected.status === 'unpaid' && selected.final_amount > 0 && (
                      <>
                        <button
                          onClick={() => {
                            setPayModal(selected);
                            setPayMethod('cash');
                            setPayNote('');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-primary text-white text-xs font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Xác nhận thu tiền
                        </button>
                        <button
                          onClick={() => cancelMut.mutate(selected.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 text-red-700 text-xs font-semibold"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Hủy hóa đơn
                        </button>
                      </>
                    )}

                    {selected.status === 'unpaid' && selected.final_amount < 0 && (
                      <button
                        onClick={() => refundMut.mutate(selected.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Xác nhận đã hoàn tiền cọc
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white rounded-2xl border border-surface-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-border text-left text-xs text-text-muted bg-surface-bg/60">
                <th className="p-3.5">Mã giao dịch</th>
                <th className="p-3.5">Mã hóa đơn</th>
                <th className="p-3.5">Phòng</th>
                <th className="p-3.5">Số tiền</th>
                <th className="p-3.5">Kênh thanh toán</th>
                <th className="p-3.5">Thời gian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {transactions.map((tx) => (
                <tr key={tx.id}>
                  <td className="p-3.5 font-mono text-xs font-semibold">{tx.transaction_code}</td>
                  <td className="p-3.5">{tx.invoice?.invoice_code}</td>
                  <td className="p-3.5">{tx.invoice?.contract?.room?.room_code}</td>
                  <td className={`p-3.5 font-bold ${tx.amount < 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                    {tx.amount > 0 ? `+${formatVnd(tx.amount)}` : formatVnd(tx.amount)}
                  </td>
                  <td className="p-3.5 text-xs">{tx.payment_method}</td>
                  <td className="p-3.5 text-xs text-text-muted">{formatDate(tx.paid_at)}</td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr><td colSpan={6} className="p-8 text-center text-text-muted">Chưa có giao dịch nào.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {payModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              confirmPayMut.mutate({ id: payModal.id, payment_method: payMethod, note: payNote });
            }}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-lg font-bold">Xác nhận thu tiền thủ công — {payModal.invoice_code}</h3>
            <div className="p-3 rounded-xl bg-brand-soft text-sm font-bold text-brand-primary">
              Thu dứt điểm 100%: {formatVnd(payModal.final_amount)} (BR-07)
            </div>
            <div className="space-y-2 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" checked={payMethod === 'cash'} onChange={() => setPayMethod('cash')} />
                <span>Tiền mặt (CASH)</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" checked={payMethod === 'manual_transfer'} onChange={() => setPayMethod('manual_transfer')} />
                <span>Chuyển khoản duyệt tay (MANUAL_TRANSFER)</span>
              </label>
            </div>
            <textarea rows={2} placeholder="Ghi chú giao dịch..." value={payNote} onChange={(e) => setPayNote(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayModal(null)} className="px-4 py-2 rounded-xl border text-sm">Đóng</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-semibold">Xác nhận & Gạch nợ</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
