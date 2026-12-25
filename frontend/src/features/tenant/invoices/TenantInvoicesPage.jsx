import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Copy, FileDown, QrCode, Upload } from 'lucide-react';
import axiosClient, { downloadBlob } from '../../../api/axiosClient';
import { formatDate, formatVnd, INVOICE_STATUS_META } from '../../../utils/format';
import StatusBadge from '../../../components/common/StatusBadge';
import { toast } from '../../../components/common/ToastContainer';

export default function TenantInvoicesPage() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState(null);
  const [payOption, setPayOption] = useState('qr');
  const [proofNote, setProofNote] = useState('');

  const { data: listRes } = useQuery({
    queryKey: ['tenant-invoices'],
    queryFn: () => axiosClient.get('/tenant/invoices'),
  });
  const invoices = listRes?.data || [];
  const selected = invoices.find((i) => i.id === selectedId) || invoices[0] || null;

  const { data: detailRes } = useQuery({
    queryKey: ['tenant-invoice-detail', selected?.id],
    queryFn: () => axiosClient.get(`/tenant/invoices/${selected.id}`),
    enabled: !!selected?.id,
  });

  // Poll payment status while VietQR option is open on an unpaid invoice
  useQuery({
    queryKey: ['tenant-invoice-poll', selected?.id],
    queryFn: async () => {
      const res = await axiosClient.get(`/tenant/invoices/${selected.id}/payment-status`);
      if (res.data?.status === 'paid') {
        qc.invalidateQueries({ queryKey: ['tenant-invoices'] });
        qc.invalidateQueries({ queryKey: ['tenant-invoice-detail', selected.id] });
      }
      return res;
    },
    enabled: !!selected?.id && selected?.status === 'unpaid' && payOption === 'qr',
    refetchInterval: 4000,
  });

  const submitProofMut = useMutation({
    mutationFn: (file) => {
      const fd = new FormData();
      fd.append('proof', file);
      if (proofNote) fd.append('note', proofNote);
      return axiosClient.post(`/tenant/invoices/${selected.id}/submit-proof`, fd);
    },
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: ['tenant-invoices'] });
      qc.invalidateQueries({ queryKey: ['tenant-invoice-detail', selected.id] });
    },
    onError: (e) => toast.error(e.message),
  });

  const detailInvoice = detailRes?.data?.invoice || selected;
  const readings = detailRes?.data?.meter_readings || [];
  const building = detailInvoice?.contract?.room?.building;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Hóa đơn & Thanh toán</h1>
        <p className="text-sm text-text-muted">Thanh toán đủ 100% giá trị hóa đơn qua VietQR tự động hoặc gửi minh chứng cho Chủ trọ</p>
      </div>

      {invoices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-surface-border p-8 text-center text-sm text-text-muted">
          Chưa có hóa đơn nào cho phòng của bạn.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left List */}
          <div className="lg:col-span-5 space-y-2.5">
            {invoices.map((inv) => (
              <div
                key={inv.id}
                onClick={() => setSelectedId(inv.id)}
                className={`cursor-pointer p-4 rounded-2xl border bg-white ${
                  selected?.id === inv.id ? 'border-brand-primary ring-2 ring-brand-primary/20' : 'border-surface-border'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">Tháng {inv.billing_month}/{inv.billing_year}</span>
                  <StatusBadge meta={INVOICE_STATUS_META} status={inv.status} />
                </div>
                <div className="mt-1 text-xs text-text-muted">{inv.invoice_code} • Hạn {formatDate(inv.due_date)}</div>
                <div className="mt-2 text-lg font-bold text-brand-primary">{formatVnd(inv.final_amount)}</div>
              </div>
            ))}
          </div>

          {/* Right Detail + Payment */}
          {detailInvoice && (
            <div className="lg:col-span-7 bg-white rounded-2xl border border-surface-border p-5 space-y-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold">Hóa đơn {detailInvoice.invoice_code}</h2>
                  <p className="text-xs text-text-muted">Tháng {detailInvoice.billing_month}/{detailInvoice.billing_year} • Hạn: {formatDate(detailInvoice.due_date)}</p>
                </div>
                <StatusBadge meta={INVOICE_STATUS_META} status={detailInvoice.status} />
              </div>

              <div className="divide-y divide-surface-border text-sm">
                {(detailInvoice.items || []).map((item) => (
                  <div key={item.id} className="py-2 flex justify-between gap-2">
                    <span className="text-text-muted">{item.description}</span>
                    <span className="font-semibold shrink-0">{formatVnd(item.amount)}</span>
                  </div>
                ))}
              </div>

              {/* Meter photos verification */}
              {readings.some((r) => r.meter_image_url) && (
                <div className="p-3 rounded-xl bg-surface-bg border border-surface-border space-y-2">
                  <div className="text-xs font-bold">Ảnh chụp đồng hồ đối chiếu:</div>
                  <div className="flex flex-wrap gap-3">
                    {readings
                      .filter((r) => r.meter_image_url)
                      .map((r) => (
                        <a key={r.id} href={r.meter_image_url} target="_blank" rel="noreferrer" className="text-xs text-brand-primary underline">
                          Xem ảnh {r.service?.name} ({r.old_index} → {r.new_index})
                        </a>
                      ))}
                  </div>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-brand-soft border border-brand-primary/20 flex items-center justify-between">
                <span className="text-sm font-semibold">Tổng thanh toán đủ 100% (BR-07):</span>
                <span className="text-xl font-bold text-brand-primary">{formatVnd(detailInvoice.final_amount)}</span>
              </div>

              {detailInvoice.status === 'paid' ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2 text-center">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <div className="font-bold">Thanh toán hóa đơn thành công!</div>
                  <div className="text-xs">Mã giao dịch: {detailInvoice.transactions?.[0]?.transaction_code || '—'}</div>
                  <button
                    onClick={() => downloadBlob(`/tenant/invoices/${detailInvoice.id}/pdf`, `BienLai-${detailInvoice.invoice_code}.pdf`)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-emerald-300 text-xs font-semibold"
                  >
                    <FileDown className="w-4 h-4" /> Tải biên lai PDF
                  </button>
                </div>
              ) : detailInvoice.status === 'unpaid' && detailInvoice.final_amount > 0 ? (
                <div className="space-y-4 border-t border-surface-border pt-4">
                  <div className="grid grid-cols-2 gap-2 bg-surface-bg p-1 rounded-xl border border-surface-border">
                    <button
                      onClick={() => setPayOption('qr')}
                      className={`py-2 rounded-lg text-xs font-semibold ${payOption === 'qr' ? 'bg-brand-primary text-white' : ''}`}
                    >
                      1. Quét mã VietQR tự động
                    </button>
                    <button
                      onClick={() => setPayOption('proof')}
                      className={`py-2 rounded-lg text-xs font-semibold ${payOption === 'proof' ? 'bg-brand-primary text-white' : ''}`}
                    >
                      2. Tiền mặt / Tải ảnh bill
                    </button>
                  </div>

                  {payOption === 'qr' ? (
                    <div className="text-center space-y-3">
                      {detailInvoice.vietqr_url ? (
                        <img
                          src={detailInvoice.vietqr_url}
                          alt="VietQR"
                          className="w-56 mx-auto rounded-xl border border-surface-border shadow-sm"
                        />
                      ) : (
                        <div className="p-4 rounded-xl bg-amber-50 text-xs text-amber-800">
                          <QrCode className="w-8 h-8 mx-auto mb-1" />
                          Chủ trọ chưa cấu hình tài khoản ngân hàng VietQR cho khu trọ này.
                        </div>
                      )}
                      <div className="text-xs space-y-1">
                        <div>
                          Ngân hàng: <strong>{building?.bank_code || '—'}</strong> • STK: <strong>{building?.bank_account_no || '—'}</strong>
                        </div>
                        <div className="flex items-center justify-center gap-2">
                          <span>Nội dung CK bắt buộc: <strong>{detailInvoice.invoice_code}</strong></span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(detailInvoice.invoice_code);
                              toast.success('Đã sao chép nội dung CK!');
                            }}
                            className="p-1 rounded border border-surface-border"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="text-emerald-700 font-medium pt-1">
                          • Đang tự động kiểm tra giao dịch Webhook mỗi 4 giây...
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {detailInvoice.payment_proof_url && (
                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                          Bạn đã gửi ảnh minh chứng chuyển khoản. Vui lòng chờ Chủ trọ duyệt!
                        </div>
                      )}
                      <input
                        placeholder="Ghi chú (VD: Đã chuyển khoản VCB lúc 20:00)..."
                        value={proofNote}
                        onChange={(e) => setProofNote(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
                      />
                      <label className="block border-2 border-dashed border-surface-border rounded-xl p-6 text-center cursor-pointer hover:border-brand-primary">
                        <Upload className="w-6 h-6 text-brand-primary mx-auto mb-1.5" />
                        <span className="text-xs font-semibold">Chọn ảnh biên lai chuyển khoản (JPG, PNG ≤ 5MB)</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => e.target.files?.[0] && submitProofMut.mutate(e.target.files[0])}
                        />
                      </label>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
