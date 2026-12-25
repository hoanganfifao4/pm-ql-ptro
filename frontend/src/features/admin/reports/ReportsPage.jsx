import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import axiosClient, { downloadBlob } from '../../../api/axiosClient';
import { useAuthStore } from '../../../stores/useAuthStore';
import { formatVnd } from '../../../utils/format';

export default function ReportsPage() {
  const { activeBuildingId, user } = useAuthStore();
  const buildingId = activeBuildingId || user?.buildings?.[0]?.id;

  const [tab, setTab] = useState('stats');
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [selectedContractId, setSelectedContractId] = useState('');

  const { data: dashRes } = useQuery({
    queryKey: ['reports-dashboard', buildingId, month, year],
    queryFn: () => axiosClient.get('/landlord/reports/dashboard', { params: { building_id: buildingId, month, year } }),
    enabled: !!buildingId,
  });

  const { data: contractsRes } = useQuery({
    queryKey: ['contracts-for-export', buildingId],
    queryFn: () => axiosClient.get('/landlord/contracts', { params: { building_id: buildingId } }),
    enabled: !!buildingId && tab === 'exports',
  });

  const kpis = dashRes?.data?.kpis || {};
  const chartData = dashRes?.data?.six_months_revenue || [];
  const breakdown = dashRes?.data?.invoice_status_breakdown || {};
  const contracts = contractsRes?.data || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Thống kê Thu & Trung tâm Xuất PDF / Excel</h1>
          <p className="text-sm text-text-muted">Theo dõi doanh thu ròng (đã trừ hoàn cọc) & xuất mẫu báo cáo chuẩn</p>
        </div>
        <div className="flex gap-2 bg-white p-1 rounded-xl border border-surface-border">
          <button onClick={() => setTab('stats')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${tab === 'stats' ? 'bg-brand-primary text-white' : ''}`}>
            Tổng quan Thống kê
          </button>
          <button onClick={() => setTab('exports')} className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${tab === 'exports' ? 'bg-brand-primary text-white' : ''}`}>
            Trung tâm Xuất PDF / Excel
          </button>
        </div>
      </div>

      {tab === 'stats' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-surface-border p-4">
              <div className="text-xs text-text-muted">Tổng doanh thu thực tế</div>
              <div className="text-2xl font-bold mt-1">{formatVnd(kpis.month_revenue)}</div>
            </div>
            <div className="bg-white rounded-2xl border border-surface-border p-4">
              <div className="text-xs text-text-muted">Tỷ lệ lấp đầy</div>
              <div className="text-2xl font-bold mt-1">{kpis.occupancy_rate ?? 0}%</div>
              <div className="text-xs text-text-muted mt-1">
                Thuê: {kpis.occupied_rooms ?? 0} • Cọc: {kpis.reserved_rooms ?? 0} • Trống: {kpis.available_rooms ?? 0}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-surface-border p-4">
              <div className="text-xs text-text-muted">Chi phí bảo trì (Chủ trọ chịu)</div>
              <div className="text-2xl font-bold mt-1">{formatVnd(kpis.maintenance_landlord_cost)}</div>
            </div>
            <div className="bg-white rounded-2xl border border-surface-border p-4">
              <div className="text-xs text-text-muted">Phí sửa chữa thu từ khách</div>
              <div className="text-2xl font-bold mt-1 text-brand-primary">{formatVnd(kpis.maintenance_tenant_cost)}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 bg-white rounded-2xl border border-surface-border p-5">
              <h2 className="font-bold text-base mb-4">Biểu đồ Doanh thu 6 tháng gần nhất</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EADFD6" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val) => formatVnd(val)} />
                    <Bar dataKey="revenue" fill="#D95D24" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-4 bg-white rounded-2xl border border-surface-border p-5 space-y-3">
              <h2 className="font-bold text-base">Cơ cấu trạng thái Hóa đơn T{month}/{year}</h2>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between p-2.5 rounded-xl bg-emerald-50 text-emerald-800">
                  <span>Đã thanh toán (PAID)</span>
                  <strong>{breakdown.paid ?? 0}</strong>
                </div>
                <div className="flex justify-between p-2.5 rounded-xl bg-amber-50 text-amber-800">
                  <span>Chưa thanh toán (UNPAID)</span>
                  <strong>{breakdown.unpaid ?? 0}</strong>
                </div>
                <div className="flex justify-between p-2.5 rounded-xl bg-red-50 text-red-800">
                  <span>Quá hạn (OVERDUE)</span>
                  <strong>{breakdown.overdue ?? 0}</strong>
                </div>
                <div className="flex justify-between p-2.5 rounded-xl bg-sky-50 text-sky-800">
                  <span>Đã hoàn cọc (REFUNDED)</span>
                  <strong>{breakdown.refunded ?? 0}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-surface-border p-4 flex items-center gap-3">
            <span className="text-sm font-medium">Kỳ dữ liệu xuất:</span>
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="px-3 py-1.5 rounded-xl border border-surface-border text-sm">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>Tháng {m}</option>
              ))}
            </select>
            <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-24 px-3 py-1.5 rounded-xl border border-surface-border text-sm" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-3">
              <h2 className="font-bold text-base flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" /> Xuất Bảng tính Excel (.xlsx)
              </h2>
              <div className="space-y-2.5">
                <button
                  onClick={() => downloadBlob(`/landlord/exports/temporary-residence?building_id=${buildingId}`, 'DanhSachTamTru.xlsx')}
                  className="w-full p-3 rounded-xl border border-surface-border hover:bg-surface-bg text-left flex justify-between items-center text-sm"
                >
                  <span>1. Danh sách Khai báo Tạm trú (Mẫu Công an)</span>
                  <span className="text-xs font-semibold text-emerald-700">Tải Excel</span>
                </button>
                <button
                  onClick={() => downloadBlob(`/landlord/exports/revenue?building_id=${buildingId}&month=${month}&year=${year}`, `DoanhThu-T${month}-${year}.xlsx`)}
                  className="w-full p-3 rounded-xl border border-surface-border hover:bg-surface-bg text-left flex justify-between items-center text-sm"
                >
                  <span>2. Báo cáo Doanh thu, Tiền cọc & Công nợ</span>
                  <span className="text-xs font-semibold text-emerald-700">Tải Excel</span>
                </button>
                <button
                  onClick={() => downloadBlob(`/landlord/exports/meter-readings?building_id=${buildingId}&month=${month}&year=${year}`, `ChiSoDienNuoc-T${month}-${year}.xlsx`)}
                  className="w-full p-3 rounded-xl border border-surface-border hover:bg-surface-bg text-left flex justify-between items-center text-sm"
                >
                  <span>3. Bảng tổng hợp Chỉ số Điện / Nước</span>
                  <span className="text-xs font-semibold text-emerald-700">Tải Excel</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-3">
              <h2 className="font-bold text-base flex items-center gap-2">
                <FileDown className="w-5 h-5 text-brand-primary" /> Xuất Tài liệu PDF chuẩn A4 (.pdf)
              </h2>
              <div className="space-y-2.5">
                <button
                  onClick={() => downloadBlob(`/landlord/buildings/${buildingId}/invoices/pdf-batch?month=${month}&year=${year}`, `HoaDonHangLoat-T${month}-${year}.pdf`)}
                  className="w-full p-3 rounded-xl border border-surface-border hover:bg-surface-bg text-left flex justify-between items-center text-sm"
                >
                  <span>1. In hàng loạt Hóa đơn Thu tiền & VietQR</span>
                  <span className="text-xs font-semibold text-brand-primary">Xuất PDF</span>
                </button>
                <div className="p-3 rounded-xl border border-surface-border space-y-2">
                  <div className="text-sm">2. Xuất Hợp đồng Thuê phòng A4</div>
                  <div className="flex gap-2">
                    <select value={selectedContractId} onChange={(e) => setSelectedContractId(e.target.value)} className="flex-1 px-2.5 py-1.5 rounded-lg border border-surface-border text-xs">
                      <option value="">-- Chọn hợp đồng --</option>
                      {contracts.map((c) => (
                        <option key={c.id} value={c.id}>{c.contract_code} — {c.room?.room_code}</option>
                      ))}
                    </select>
                    <button
                      disabled={!selectedContractId}
                      onClick={() => downloadBlob(`/landlord/contracts/${selectedContractId}/pdf`, `HopDong-${selectedContractId}.pdf`)}
                      className="px-3 py-1.5 rounded-lg bg-brand-primary text-white text-xs font-semibold disabled:opacity-40"
                    >
                      Tải PDF
                    </button>
                  </div>
                </div>
                <button
                  onClick={() => downloadBlob(`/landlord/buildings/${buildingId}/rules/pdf`, `NoiQuy-${buildingId}.pdf`)}
                  className="w-full p-3 rounded-xl border border-surface-border hover:bg-surface-bg text-left flex justify-between items-center text-sm"
                >
                  <span>3. Bảng Nội quy Khu trọ & Kiot A4</span>
                  <span className="text-xs font-semibold text-brand-primary">Tải PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
