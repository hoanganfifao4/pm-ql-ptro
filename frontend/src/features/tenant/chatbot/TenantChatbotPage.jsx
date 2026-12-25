import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Send, Sparkles, Trash2 } from 'lucide-react';
import axiosClient from '../../../api/axiosClient';
import { toast } from '../../../components/common/ToastContainer';

const QUICK_QUESTIONS = [
  'Tiền điện tháng này tính bao nhiêu?',
  'Mấy giờ đóng cổng khu trọ?',
  'Hóa đơn tháng này bao nhiêu tiền?',
  'Hợp đồng khi nào hết hạn?',
];

export default function TenantChatbotPage() {
  const qc = useQueryClient();
  const [input, setInput] = useState('');

  const { data: msgRes } = useQuery({
    queryKey: ['chatbot-messages'],
    queryFn: () => axiosClient.get('/chatbot/messages'),
  });
  const messages = msgRes?.data || [];

  const askMut = useMutation({
    mutationFn: (question) => axiosClient.post('/chatbot/tenant/ask', { question }),
    onSuccess: () => {
      setInput('');
      qc.invalidateQueries({ queryKey: ['chatbot-messages'] });
    },
    onError: (e) => toast.error(e.message),
  });

  const clearMut = useMutation({
    mutationFn: () => axiosClient.delete('/chatbot/messages'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['chatbot-messages'] }),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-primary" /> Trợ lý AI SmartStay (Google Gemini)
          </h1>
          <p className="text-xs text-text-muted">Chỉ đọc nội quy khu trọ & số liệu của chính phòng bạn (FR-7.3)</p>
        </div>
        <button onClick={() => clearMut.mutate()} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-surface-border bg-white text-xs">
          <Trash2 className="w-3.5 h-3.5" /> Làm mới
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-surface-border flex flex-col h-[540px]">
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 && (
            <div className="text-center text-sm text-text-muted py-12">
              Xin chào! Tôi có thể giải đáp tiền điện nước, hóa đơn, hợp đồng và nội quy khu trọ cho phòng của bạn.
            </div>
          )}
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-brand-primary text-white'
                    : 'bg-surface-bg border border-surface-border text-text-main'
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
          {askMut.isPending && <div className="text-xs text-text-muted italic">Trợ lý AI đang trả lời...</div>}
        </div>

        <div className="px-3 pt-2 flex flex-wrap gap-1.5 border-t border-surface-border bg-surface-bg/40">
          {QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => askMut.mutate(q)}
              className="px-2.5 py-1 rounded-full bg-white border border-surface-border text-[11px] font-medium hover:border-brand-primary"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!input.trim()) return;
            askMut.mutate(input.trim());
          }}
          className="p-3 flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Hỏi Trợ lý AI về tiền điện, hóa đơn, nội quy..."
            className="flex-1 px-3.5 py-2 rounded-xl border border-surface-border text-sm"
          />
          <button type="submit" disabled={askMut.isPending} className="px-4 py-2 rounded-xl bg-brand-primary text-white">
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
