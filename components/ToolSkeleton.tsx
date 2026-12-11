// Kerangka yang tampil selama chunk sebuah tool diunduh (navigasi pertama ke tool itu), supaya klik terasa direspons.
export default function ToolSkeleton() {
  return (
    <div className="sk" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Memuat tool…</span>
      <div className="sk-bar" style={{ width: '38%' }} />
      <div className="sk-bar" style={{ width: '100%', height: 120 }} />
      <div className="sk-bar" style={{ width: '64%' }} />
    </div>
  );
}
