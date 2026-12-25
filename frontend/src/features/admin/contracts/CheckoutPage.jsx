import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Calculator, CheckCircle2 } from 'lucide-react';
import axiosClient from '../../../api/axiosClient';
import { formatVnd } from '../../../utils/format';
import { toast } from '../../../components/common/ToastContainer';

export default function CheckoutPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: contractRes } = useQuery({
    queryKey: ['contract-detail', id],
    queryFn: () => axiosClient.get(`/landlord/contracts/${id}`),
  });

  const contract = contractRes?.data;
  const meteredServices = (contract?.room?.room_type?.service_prices || [])
    .filter((sp) => sp.service?.unit_type === 'metered')
    .map((sp) => sp.service);

  const [actualEndDate, setActualEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [compensation, setCompensation] = useState(0);
  const [note, setNote] = useState('');
  const [meterInputs, setMeterInputs] = useState({});
  const [preview, setPreview] = useState(null);
  const [checkoutInvoice, setCheckoutInvoice] = useState(null);

  useEffect(() => {
    if (meteredServices.length > 0 && Object.keys(meterInputs).length === 0) {
      const init = {};
      meteredServices.forEach((s) => {
        init[s.id] = { old_index: 0, new_index: 0 };
      });
      setMeterInputs(init);
    }
  }, [meteredServices.length]);

  const previewMut = useMutation({
    mutationFn: () =>
      axiosClient.post(`/landlord/contracts/${id}/checkout-preview`, {
        actual_end_date: actualEndDate,
        compensation_amount: Number(compensation || 0),
        meter_readings: Object.entries(meterInputs).map(([service_id, v]) => ({
          service_id: Number(service_id),
          old_index: Number(v.old_index || 0),
          new_index: Number(v.new_index || 0),
        })),
      }),
    onSuccess: (res) => setPreview(res.data),
    onError: (e) => toast.error(e.message),
  });

  const executeMut = useMutation({
    mutationFn: () =>
      axiosClient.post(`/landlord/contracts/${id}/checkout`, {
        actual_end_date: actualEndDate,
        compensation_amount: Number(compensation || 0),
        note,
        meter_readings: Object.entries(meterInputs).map(([service_id, v]) => ({
          service_id: Number(service_id),
          old_index: Number(v.old_index || 0),
          new_index: Number(v.new_index || 0),
        })),
      }),
    onSuccess: (res) => {
      toast.success('Đã thanh lý hợp đồng và xuất hóa đơn quyết toán!');
      setCheckoutInvoice(res.data);
      qc.invalidateQueries({ queryKey: ['contracts'] });
      qc.invalidateQueries({ queryKey: ['rooms'] });
      qc.invalidateQueries({ queryKey: ['invoices'] });
    },
    onError: (e) => toast.error(e.message),
  });

  const refundMut = useMutation({
    mutationFn: (invoiceId) => axiosClient.post(`/landlord/invoices/${invoiceId}/confirm-refund`, {}),
    onSuccess: (res) => {
      toast.success('Đã xác nhận hoàn tiền cọc thừa (REFUNDED)!');
      setCheckoutInvoice(res.data);
      qc.invalidateQueries({ queryKey: ['invoices'] });
    },
    onError: (e) => toast.error(e.message),
  });

  if (!contract) return <div className="p-6 text-sm text-text-muted">Đang tải thông tin hợp đồng...</div>;

  if (checkoutInvoice) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-2xl border border-surface-border p-7 space-y-4 text-center">
        <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
        <h2 className="text-xl font-bold">Thanh lý hợp đồng thành công!</h2>
        <p className="text-sm text-text-muted">
          Hóa đơn quyết toán: <strong>{checkoutInvoice.invoice_code}</strong> • Phòng{' '}
          <strong>{checkoutInvoice.contract?.room?.room_code}</strong> đã về trạng thái Trống.
        </p>
        <div className="p-4 rounded-xl bg-surface-bg border border-surface-border text-sm">
          <div>Số tiền quyết toán cuối cùng:</div>
          <div className={`text-2xl font-bold mt-1 ${checkoutInvoice.final_amount < 0 ? 'text-sky-700' : 'text-brand-primary'}`}>
            {formatVnd(checkoutInvoice.final_amount)}
          </div>
          {checkoutInvoice.final_amount < 0 && checkoutInvoice.status !== 'refunded' && (
            <button
              onClick={() => refundMut.mutate(checkoutInvoice.id)}
              className="mt-3 px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-semibold"
            >
              Xác nhận đã hoàn tiền cọc thừa ({formatVnd(Math.abs(checkoutInvoice.final_amount))})
            </button>
          )}
        </div>
        <button onClick={() => navigate('/admin/invoices')} className="px-5 py-2.5 rounded-xl bg-brand-primary text-white text-sm font-semibold">
          Xem danh sách Hóa đơn
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/admin/contracts" className="p-2 rounded-xl bg-white border border-surface-border">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Thanh lý Hợp đồng & Quyết toán trả phòng (BR-08)</h1>
          <p className="text-sm text-text-muted">
            {contract.contract_code} • Phòng {contract.room?.room_code} • Giá chốt {formatVnd(contract.agreed_rent_price)} • Cọc {formatVnd(contract.deposit_amount)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-surface-border p-5 space-y-4">
          <div>
            <label className="text-xs font-medium block mb-1">Ngày trả phòng thực tế *</label>
            <input
              type="date"
              value={actualEndDate}
              onChange={(e) => setActualEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
            />
          </div>

          {meteredServices.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase text-text-muted">Chỉ số Điện / Nước chốt cuối</div>
              {meteredServices.map((svc) => (
                <div key={svc.id} className="p-3 rounded-xl bg-surface-bg border border-surface-border space-y-2">
                  <div className="text-sm font-semibold">{svc.name} ({svc.unit_label})</div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] text-text-muted block">Số cũ (nếu chưa có lịch sử)</label>
                      <input
                        type="number"
                        min={0}
                        value={meterInputs[svc.id]?.old_index ?? 0}
                        onChange={(e) =>
                          setMeterInputs({
                            ...meterInputs,
                            [svc.id]: { ...meterInputs[svc.id], old_index: e.target.value },
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-surface-border bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-text-muted block">Số mới chốt trả phòng *</label>
                      <input
                        type="number"
                        min={0}
                        value={meterInputs[svc.id]?.new_index ?? 0}
                        onChange={(e) =>
                          setMeterInputs({
                            ...meterInputs,
                            [svc.id]: { ...meterInputs[svc.id], new_index: e.target.value },
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-surface-border bg-white text-sm font-semibold"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div>
            <label className="text-xs font-medium block mb-1">Phí đền bù hư hỏng phát sinh (đ)</label>
            <input
              type="number"
              min={0}
              value={compensation}
              onChange={(e) => setCompensation(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-medium block mb-1">Ghi chú thanh lý</label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
            />
          </div>

          <button
            onClick={() => previewMut.mutate()}
            className="w-full py-2.5 rounded-xl border border-brand-primary text-brand-primary font-semibold text-sm flex items-center justify-center gap-2 hover:bg-brand-soft"
          >
            <Calculator className="w-4 h-4" /> Tính thử bảng quyết toán (Preview)
          </button>
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-surface-border p-5 space-y-4">
          <h2 className="font-bold text-base">Phiếu quyết toán trả phòng (BR-08)</h2>

          {!preview ? (
            <div className="text-sm text-text-muted py-12 text-center">
              Nhập thông số bên trái và bấm <strong>Tính thử bảng quyết toán</strong> để xem chi tiết tiền phòng chia lẻ & hoàn cọc.
            </div>
          ) : (
            <>
              <div className="space-y-2 text-sm divide-y divide-surface-border">
                {preview.items.map((item, idx) => (
                  <div key={idx} className="pt-2 flex justify-between gap-2">
                    <span className="text-text-muted">{item.description}</span>
                    <span className="font-semibold shrink-0">{formatVnd(item.amount)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-surface-border pt-3 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span>Tổng chi phí kỳ cuối:</span>
                  <span className="font-semibold">{formatVnd(preview.subtotal_amount)}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Khấu trừ tiền cọc ban đầu:</span>
                  <span className="font-semibold">- {formatVnd(preview.deposit_applied)}</span>
                </div>
              </div>

              <div
                className={`p-4 rounded-xl border ${
                  preview.final_amount < 0
                    ? 'bg-sky-50 border-sky-200 text-sky-900'
                    : 'bg-brand-soft border-brand-primary/30 text-text-main'
                }`}
              >
                <div className="text-xs font-medium">
                  {preview.final_amount < 0
                    ? 'Số tiền Chủ trọ phải hoàn trả lại khách:'
                    : 'Số tiền khách cần đóng thêm:'}
                </div>
                <div className="text-2xl font-bold mt-1">{formatVnd(preview.final_amount)}</div>
              </div>

              <button
                onClick={() => executeMut.mutate()}
                disabled={executeMut.isPending}
                className="w-full py-3 rounded-xl bg-brand-primary hover:bg-brand-hover text-white font-semibold text-sm"
              >
                {executeMut.isPending ? 'Đang thanh lý...' : 'Xác nhận thanh lý & Xuất hóa đơn'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
