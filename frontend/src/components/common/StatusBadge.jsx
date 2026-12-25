export default function StatusBadge({ meta, status }) {
  const info = meta?.[status] || {
    label: status || '—',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${info.className}`}>
      {info.label}
    </span>
  );
}
