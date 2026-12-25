import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, Plus, Save, Trash2, Upload } from 'lucide-react';
import axiosClient from '../../../api/axiosClient';
import { useAuthStore } from '../../../stores/useAuthStore';
import { formatVnd, SERVICE_UNIT_LABELS } from '../../../utils/format';
import { toast } from '../../../components/common/ToastContainer';

export default function UtilitiesPage() {
  const { activeBuildingId, user } = useAuthStore();
  const buildingId = activeBuildingId || user?.buildings?.[0]?.id;
  const qc = useQueryClient();

  const [tab, setTab] = useState('readings');
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [readingDate, setReadingDate] = useState(new Date().toISOString().slice(0, 10));
  const [drafts, setDrafts] = useState({});

  const [showAddSvc, setShowAddSvc] = useState(false);
  const [svcForm, setSvcForm] = useState({ name: '', unit_type: 'metered', unit_label: 'kWh', default_price: 3500 });

  const { data: sheetRes } = useQuery({
    queryKey: ['meter-sheet', buildingId, month, year],
    queryFn: () => axiosClient.get(`/landlord/buildings/${buildingId}/meter-readings`, { params: { month, year } }),
    enabled: !!buildingId && tab === 'readings',
  });

  const { data: servicesRes } = useQuery({
    queryKey: ['services', buildingId],
    queryFn: () => axiosClient.get(`/landlord/buildings/${buildingId}/services`),
    enabled: !!buildingId,
  });

  const rooms = sheetRes?.data?.rooms || [];
  const services = servicesRes?.data || [];

  const saveReadingsMut = useMutation({
    mutationFn: (entries) =>
      axiosClient.post('/landlord/meter-readings/bulk', {
        building_id: buildingId,
        month,
        year,
        reading_date: readingDate,
        entries,
      }),
    onSuccess: () => {
      toast.success('Đã lưu bảng chỉ số điện/nước!');
      qc.invalidateQueries({ queryKey: ['meter-sheet', buildingId, month, year] });
    },
    onError: (e) => toast.error(e.message),
  });

  const handleSaveAll = () => {
    const entries = [];
    for (const r of rooms) {
      for (const s of r.services) {
        const key = `${r.contract_id}_${s.service_id}`;
        const d = drafts[key];
        const oldIdx = d?.old_index !== undefined ? Number(d.old_index) : s.old_index;
        const newIdx = d?.new_index !== undefined ? Number(d.new_index) : s.new_index;
        if (newIdx === null || newIdx === undefined || newIdx === '') continue;
        if (Number(newIdx) < Number(oldIdx)) {
          toast.error(`Lỗi BR-06 tại phòng ${r.room_code} (${s.service_name}): Số mới (${newIdx}) phải >= số cũ (${oldIdx})`);
          return;
        }
        entries.push({
          contract_id: r.contract_id,
          service_id: s.service_id,
          old_index: Number(oldIdx),
          new_index: Number(newIdx),
        });
      }
    }
    if (entries.length === 0) {
      toast.error('Chưa có chỉ số mới nào để lưu.');
      return;
    }
    saveReadingsMut.mutate(entries);
  };

  const uploadPhotoMut = useMutation({
    mutationFn: ({ readingId, file }) => {
      const fd = new FormData();
      fd.append('photo', file);
      return axiosClient.post(`/landlord/meter-readings/${readingId}/photo`, fd);
    },
    onSuccess: () => {
      toast.success('Đã tải ảnh đồng hồ!');
      qc.invalidateQueries({ queryKey: ['meter-sheet', buildingId, month, year] });
    },
    onError: (e) => toast.error(e.message),
  });

  const importExcelMut = useMutation({
    mutationFn: (file) => {
      const fd = new FormData();
      fd.append('building_id', buildingId);
      fd.append('month', month);
      fd.append('year', year);
      fd.append('reading_date', readingDate);
      fd.append('file', file);
      return axiosClient.post('/landlord/meter-readings/import', fd);
    },
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: ['meter-sheet', buildingId, month, year] });
    },
    onError: (e) => toast.error(e.message),
  });

  const createServiceMut = useMutation({
    mutationFn: (payload) => axiosClient.post(`/landlord/buildings/${buildingId}/services`, payload),
    onSuccess: () => {
      toast.success('Đã thêm dịch vụ mới!');
      setShowAddSvc(false);
      qc.invalidateQueries({ queryKey: ['services', buildingId] });
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteServiceMut = useMutation({
    mutationFn: (id) => axiosClient.delete(`/landlord/services/${id}`),
    onSuccess: () => {
      toast.success('Đã xóa mềm dịch vụ (BR-10).');
      qc.invalidateQueries({ queryKey: ['services', buildingId] });
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dịch vụ & Chốt chỉ số Điện / Nước</h1>
          <p className="text-sm text-text-muted">Kế thừa chỉ số cũ liên tục theo phòng (BR-06) & 4 cách tính phí (BR-05)</p>
        </div>

        <div className="flex gap-2 bg-white p-1 rounded-xl border border-surface-border">
          <button
            onClick={() => setTab('readings')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${tab === 'readings' ? 'bg-brand-primary text-white' : ''}`}
          >
            Chốt chỉ số Điện/Nước
          </button>
          <button
            onClick={() => setTab('services')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${tab === 'services' ? 'bg-brand-primary text-white' : ''}`}
          >
            Danh mục Dịch vụ
          </button>
        </div>
      </div>

      {tab === 'readings' ? (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-surface-border p-4 flex flex-wrap items-center gap-3">
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="px-3 py-1.5 rounded-xl border border-surface-border text-sm">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>Tháng {m}</option>
              ))}
            </select>
            <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-24 px-3 py-1.5 rounded-xl border border-surface-border text-sm" />
            <input type="date" value={readingDate} onChange={(e) => setReadingDate(e.target.value)} className="px-3 py-1.5 rounded-xl border border-surface-border text-sm" />

            <label className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-surface-border text-xs font-semibold cursor-pointer hover:bg-surface-bg">
              <Upload className="w-4 h-4" /> Nhập Excel
              <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => e.target.files?.[0] && importExcelMut.mutate(e.target.files[0])} />
            </label>
            <button
              onClick={handleSaveAll}
              disabled={saveReadingsMut.isPending}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-primary text-white text-xs font-semibold"
            >
              <Save className="w-4 h-4" /> Lưu bảng chỉ số
            </button>
          </div>

          <div className="space-y-3">
            {rooms.map((r) => (
              <div key={r.room_id} className="bg-white rounded-2xl border border-surface-border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-base">{r.room_code}</span>
                    <span className="text-xs text-text-muted ml-2">({r.room_type_name} • {r.contract_code})</span>
                  </div>
                </div>

                {r.services.length === 0 ? (
                  <div className="text-xs text-text-muted">Loại phòng này chưa cấu hình dịch vụ theo đồng hồ.</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {r.services.map((s) => {
                      const key = `${r.contract_id}_${s.service_id}`;
                      const oldVal = drafts[key]?.old_index ?? s.old_index;
                      const newVal = drafts[key]?.new_index ?? s.new_index ?? '';
                      const invalid = newVal !== '' && Number(newVal) < Number(oldVal);
                      const consumed = newVal !== '' && !invalid ? Number(newVal) - Number(oldVal) : 0;

                      return (
                        <div key={s.service_id} className={`p-3 rounded-xl border ${invalid ? 'border-red-400 bg-red-50/40' : 'border-surface-border bg-surface-bg/40'} space-y-2`}>
                          <div className="flex justify-between text-xs font-semibold">
                            <span>{s.service_name} ({formatVnd(s.unit_price)}/{s.unit_label})</span>
                            <span className="text-brand-primary">{consumed} {s.unit_label} = {formatVnd(consumed * s.unit_price)}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[11px] text-text-muted block">Số cũ {s.has_history ? '(Tự kế thừa)' : '(Nhập tay)'}</label>
                              <input
                                type="number"
                                disabled={s.has_history}
                                value={oldVal}
                                onChange={(e) => setDrafts({ ...drafts, [key]: { ...drafts[key], old_index: e.target.value } })}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-surface-border bg-white text-sm disabled:bg-slate-100"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] text-text-muted block">Số mới *</label>
                              <input
                                type="number"
                                value={newVal}
                                onChange={(e) => setDrafts({ ...drafts, [key]: { ...drafts[key], new_index: e.target.value } })}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-surface-border bg-white text-sm font-semibold"
                              />
                            </div>
                          </div>
                          {invalid && <div className="text-xs text-red-600">Lỗi BR-06: Số mới phải &gt;= số cũ ({oldVal})</div>}

                          {s.reading_id && (
                            <div className="flex items-center justify-between pt-1">
                              <label className="inline-flex items-center gap-1 text-xs text-brand-primary font-medium cursor-pointer">
                                <Camera className="w-3.5 h-3.5" /> {s.meter_image_url ? 'Đổi ảnh đồng hồ' : 'Tải ảnh đồng hồ'}
                                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadPhotoMut.mutate({ readingId: s.reading_id, file: e.target.files[0] })} />
                              </label>
                              {s.meter_image_url && (
                                <a href={s.meter_image_url} target="_blank" rel="noreferrer" className="text-xs underline text-emerald-700">
                                  Xem ảnh
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
            {rooms.length === 0 && (
              <div className="bg-white rounded-2xl border border-surface-border p-8 text-center text-sm text-text-muted">
                Chưa có phòng nào đang có hợp đồng hiệu lực để chốt chỉ số.
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-surface-border p-5 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-base">Danh mục Dịch vụ của khu trọ ({services.length})</h2>
            <button onClick={() => setShowAddSvc(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-primary text-white text-xs font-semibold">
              <Plus className="w-4 h-4" /> Thêm dịch vụ
            </button>
          </div>
          <div className="divide-y divide-surface-border">
            {services.map((s) => (
              <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-sm">{s.name}</div>
                  <div className="text-xs text-text-muted">{SERVICE_UNIT_LABELS[s.unit_type]} • Đơn vị: {s.unit_label}</div>
                </div>
                <button onClick={() => deleteServiceMut.mutate(s.id)} className="text-red-600 p-1.5 rounded-lg hover:bg-red-50">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {showAddSvc && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createServiceMut.mutate(svcForm);
            }}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3.5"
          >
            <h3 className="text-lg font-bold">Thêm Dịch vụ mới (BR-05)</h3>
            <input required placeholder="Tên dịch vụ (VD: Điện, Nước, Wifi, Rác, Gửi xe)" value={svcForm.name} onChange={(e) => setSvcForm({ ...svcForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm" />
            <select value={svcForm.unit_type} onChange={(e) => setSvcForm({ ...svcForm, unit_type: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm">
              <option value="metered">Theo đồng hồ (kWh / m³)</option>
              <option value="per_room">Theo phòng</option>
              <option value="per_person">Theo đầu người</option>
              <option value="fixed">Theo số lượng đăng ký (VD: Xe)</option>
            </select>
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Đơn vị (kWh, m³, Xe...)" value={svcForm.unit_label} onChange={(e) => setSvcForm({ ...svcForm, unit_label: e.target.value })} className="px-3 py-2 rounded-xl border border-surface-border text-sm" />
              <input type="number" min={0} placeholder="Đơn giá mặc định" value={svcForm.default_price} onChange={(e) => setSvcForm({ ...svcForm, default_price: Number(e.target.value) })} className="px-3 py-2 rounded-xl border border-surface-border text-sm" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddSvc(false)} className="px-4 py-2 rounded-xl border text-sm">Hủy</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-primary text-white text-sm font-semibold">Lưu dịch vụ</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
