import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, Send } from 'lucide-react';
import axiosClient from '../../../api/axiosClient';
import { formatVnd, MAINTENANCE_CATEGORIES, MAINTENANCE_STATUS_META } from '../../../utils/format';
import StatusBadge from '../../../components/common/StatusBadge';
import { toast } from '../../../components/common/ToastContainer';

export default function TenantMaintenancePage() {
  const qc = useQueryClient();
  const [category, setCategory] = useState('appliance');
  const [roomAssetId, setRoomAssetId] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState(null);

  const { data: contractRes } = useQuery({
    queryKey: ['tenant-contract'],
    queryFn: () => axiosClient.get('/tenant/contract'),
  });
  const { data: listRes } = useQuery({
    queryKey: ['tenant-maintenance'],
    queryFn: () => axiosClient.get('/tenant/maintenance-requests'),
  });

  const assets = contractRes?.data?.room?.assets || [];
  const requests = listRes?.data || [];

  const createMut = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append('category', category);
      if (roomAssetId) fd.append('room_asset_id', roomAssetId);
      fd.append('description', description);
      if (imageFile) fd.append('image', imageFile);
      return axiosClient.post('/tenant/maintenance-requests', fd);
    },
    onSuccess: (res) => {
      toast.success(res.message);
      setDescription('');
      setRoomAssetId('');
      setImageFile(null);
      qc.invalidateQueries({ queryKey: ['tenant-maintenance'] });
      qc.invalidateQueries({ queryKey: ['tenant-contract'] });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Báo hỏng & Theo dõi Sửa chữa</h1>
        <p className="text-sm text-text-muted">Chọn thiết bị cụ thể trong phòng để hệ thống tự đồng bộ trạng thái bảo trì</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMut.mutate();
        }}
        className="bg-white rounded-2xl border border-surface-border p-5 space-y-4"
      >
        <div>
          <label className="text-xs font-semibold block mb-2">Loại sự cố *</label>
          <div className="flex flex-wrap gap-2">
            {MAINTENANCE_CATEGORIES.map((c) => (
              <button
                type="button"
                key={c.value}
                onClick={() => setCategory(c.value)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border ${
                  category === c.value ? 'bg-brand-primary text-white border-brand-primary' : 'border-surface-border'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold block mb-1">Thiết bị trong phòng (nếu hỏng đồ đạc cụ thể)</label>
          <select
            value={roomAssetId}
            onChange={(e) => setRoomAssetId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
          >
            <option value="">-- Sự cố chung (Không chọn thiết bị cụ thể) --</option>
            {assets.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} {a.serial_code ? `(${a.serial_code})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold block mb-1">Mô tả tình trạng hư hỏng *</label>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="VD: Máy lạnh bật nhưng không ra hơi lạnh, có tiếng kêu nhẹ..."
            className="w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-surface-border text-xs font-medium cursor-pointer">
            <Camera className="w-4 h-4 text-brand-primary" />
            <span>{imageFile ? imageFile.name : 'Đính kèm ảnh hiện trạng'}</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setImageFile(e.target.files?.[0] || null)} />
          </label>

          <button
            type="submit"
            disabled={createMut.isPending}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-primary text-white text-sm font-semibold"
          >
            <Send className="w-4 h-4" /> Gửi yêu cầu sửa chữa
          </button>
        </div>
      </form>

      <div className="space-y-3">
        <h2 className="font-bold text-base">Lịch sử báo hỏng của phòng ({requests.length})</h2>
        {requests.map((r) => (
          <div key={r.id} className="bg-white rounded-2xl border border-surface-border p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm">{r.room_asset?.name || r.category}</span>
              <StatusBadge meta={MAINTENANCE_STATUS_META} status={r.status} />
            </div>
            <p className="text-sm text-text-muted">{r.description}</p>
            {r.status === 'done' && (
              <div className="text-xs font-semibold text-brand-primary">
                {r.payer === 'tenant'
                  ? `Phí sửa chữa (Khách chịu): ${formatVnd(r.actual_cost)} — Tự động gộp vào hóa đơn kỳ tới`
                  : 'Chủ trọ chịu phí (0 đ)'}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
