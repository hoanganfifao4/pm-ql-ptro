import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileDown, BookOpen, Zap } from 'lucide-react';
import axiosClient, { downloadBlob } from '../../../api/axiosClient';
import { ASSET_STATUS_META, formatDate, formatVnd } from '../../../utils/format';
import StatusBadge from '../../../components/common/StatusBadge';

export default function TenantRoomPage() {
  const [tab, setTab] = useState('contract');
  const [ruleSearch, setRuleSearch] = useState('');

  const { data: contractRes } = useQuery({
    queryKey: ['tenant-contract'],
    queryFn: () => axiosClient.get('/tenant/contract'),
  });

  const { data: readingsRes } = useQuery({
    queryKey: ['tenant-readings'],
    queryFn: () => axiosClient.get('/tenant/meter-readings'),
    enabled: tab === 'utilities',
  });

  const contract = contractRes?.data;
  const readings = readingsRes?.data || [];

  if (!contract) {
    return (
      <div className="bg-white rounded-2xl border border-surface-border p-8 text-center text-sm text-text-muted">
        Hiện tài khoản của bạn chưa gắn với hợp đồng thuê phòng nào đang hiệu lực.
      </div>
    );
  }

  const building = contract.room?.building;
  const rulesText = building?.rules_content || 'Chủ trọ chưa cập nhật nội quy.';
  const filteredRules = ruleSearch
    ? rulesText
        .split('\n')
        .filter((line) => line.toLowerCase().includes(ruleSearch.toLowerCase()))
        .join('\n')
    : rulesText;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Phòng {contract.room?.room_code} & Hợp đồng</h1>
          <p className="text-sm text-text-muted">{building?.name} • {building?.address}</p>
        </div>
        <div className="flex gap-2 bg-white p-1 rounded-xl border border-surface-border">
          <button onClick={() => setTab('contract')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${tab === 'contract' ? 'bg-brand-primary text-white' : ''}`}>
            Hợp đồng & Đồ đạc
          </button>
          <button onClick={() => setTab('utilities')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${tab === 'utilities' ? 'bg-brand-primary text-white' : ''}`}>
            Chỉ số Điện/Nước
          </button>
          <button onClick={() => setTab('rules')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${tab === 'rules' ? 'bg-brand-primary text-white' : ''}`}>
            Nội quy
          </button>
        </div>
      </div>

      {tab === 'contract' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-bold text-base">Hợp đồng {contract.contract_code}</div>
              <button
                onClick={() => downloadBlob('/tenant/contract/pdf', `HopDong-${contract.contract_code}.pdf`)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-surface-border text-xs font-semibold"
              >
                <FileDown className="w-3.5 h-3.5" /> Tải HĐ PDF
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div className="p-3 rounded-xl bg-surface-bg">
                <div className="text-xs text-text-muted">Giá thuê cố định</div>
                <div className="font-bold text-brand-primary">{formatVnd(contract.agreed_rent_price)}</div>
              </div>
              <div className="p-3 rounded-xl bg-surface-bg">
                <div className="text-xs text-text-muted">Tiền đặt cọc</div>
                <div className="font-bold">{formatVnd(contract.deposit_amount)}</div>
              </div>
              <div className="p-3 rounded-xl bg-surface-bg">
                <div className="text-xs text-text-muted">Ngày bắt đầu</div>
                <div className="font-semibold">{formatDate(contract.start_date)}</div>
              </div>
              <div className="p-3 rounded-xl bg-surface-bg">
                <div className="text-xs text-text-muted">Ngày hết hạn</div>
                <div className="font-semibold">{formatDate(contract.end_date)}</div>
              </div>
            </div>
            {contract.handover_note && (
              <div className="text-xs p-3 rounded-xl bg-amber-50 border border-amber-200">
                <strong>Ghi chú bàn giao:</strong> {contract.handover_note}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-2.5">
            <h2 className="font-bold text-base">Thành viên đang ở ({contract.active_contract_tenants?.length || 0})</h2>
            {(contract.active_contract_tenants || []).map((ct) => (
              <div key={ct.id} className="p-3 rounded-xl border border-surface-border flex justify-between items-center text-sm">
                <div>
                  <div className="font-semibold">{ct.tenant?.full_name} ({ct.is_representative ? 'Đại diện' : 'Ở ghép'})</div>
                  <div className="text-xs text-text-muted">CCCD: {ct.tenant?.identity_card}</div>
                </div>
                <span className={`text-xs px-2.5 py-0.5 rounded-full ${ct.tenant?.is_temp_registered ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                  {ct.tenant?.is_temp_registered ? 'Đã khai báo tạm trú' : 'Chờ khai báo'}
                </span>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-2.5">
            <h2 className="font-bold text-base">Trang thiết bị bàn giao trong phòng</h2>
            {(contract.room?.assets || []).map((a) => (
              <div key={a.id} className="p-3 rounded-xl border border-surface-border flex justify-between items-center text-sm">
                <div>
                  <div className="font-semibold">{a.name}</div>
                  <div className="text-xs text-text-muted">SL: {a.quantity} • Serial: {a.serial_code || '—'}</div>
                </div>
                <StatusBadge meta={ASSET_STATUS_META} status={a.condition_status} />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'utilities' && (
        <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-3">
          <h2 className="font-bold text-base flex items-center gap-2"><Zap className="w-4 h-4 text-brand-primary" /> Lịch sử chỉ số Điện / Nước</h2>
          {readings.length === 0 ? (
            <div className="text-sm text-text-muted">Chưa có dữ liệu chốt chỉ số nào.</div>
          ) : (
            <div className="space-y-2.5">
              {readings.map((r) => (
                <div key={r.id} className="p-3.5 rounded-xl border border-surface-border flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div>
                    <div className="font-semibold">Tháng {r.billing_month}/{r.billing_year} — {r.service?.name}</div>
                    <div className="text-xs text-text-muted">Cũ: {r.old_index} → Mới: {r.new_index} • Tiêu thụ: {r.new_index - r.old_index} {r.service?.unit_label}</div>
                  </div>
                  {r.meter_image_url && (
                    <a href={r.meter_image_url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-brand-primary underline">
                      Xem ảnh đồng hồ
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'rules' && (
        <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold text-base flex items-center gap-2"><BookOpen className="w-4 h-4 text-brand-primary" /> Nội quy khu trọ</h2>
            <input
              placeholder="Tìm từ khóa (VD: đóng cổng, xe)..."
              value={ruleSearch}
              onChange={(e) => setRuleSearch(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-surface-border text-xs w-56"
            />
          </div>
          <div className="p-4 rounded-xl bg-surface-bg border border-surface-border text-sm whitespace-pre-wrap leading-relaxed">
            {filteredRules || 'Không tìm thấy nội dung phù hợp.'}
          </div>
        </div>
      )}
    </div>
  );
}
