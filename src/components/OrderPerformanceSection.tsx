import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Gauge,
  Search,
  Timer,
  UserCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { OrderPerformanceReport } from '../../shared/types.ts';
import {
  exportOrderPerformanceExcel,
  exportOrderPerformancePdf,
} from '../lib/pdfExport.ts';
import { formatDateTimeWib, formatDurationMinutes } from '../lib/utils.ts';
import { Button } from './ui/button.tsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card.tsx';
import { Input, Select } from './ui/input.tsx';
import { StatusLabel } from './ui/status-label.tsx';

interface OrderPerformanceSectionProps {
  report: OrderPerformanceReport;
  selectedUnitId: string;
  selectedUnitLabel: string;
  onSelectUnit: (departmentId: string) => void;
}

type OrderLogFilter = 'ALL' | 'OPEN' | 'COMPLETED' | 'SLA_ATTENTION';

export function OrderPerformanceSection({
  report,
  selectedUnitId,
  selectedUnitLabel,
  onSelectUnit,
}: OrderPerformanceSectionProps) {
  const [logFilter, setLogFilter] = useState<OrderLogFilter>('ALL');
  const [kindFilter, setKindFilter] = useState<'ALL' | 'INTERNAL' | 'EXTERNAL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const s = report.summary;

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return report.orders.filter((o) => {
      if (kindFilter !== 'ALL' && o.booking_kind !== kindFilter) return false;
      if (logFilter === 'OPEN') {
        if (['Selesai', 'Ditolak', 'Dibatalkan'].includes(o.status)) return false;
      } else if (logFilter === 'COMPLETED') {
        if (o.status !== 'Selesai') return false;
      } else if (logFilter === 'SLA_ATTENTION') {
        const needsAttention =
          o.response_sla_met === false ||
          o.response_sla_label === 'Menunggu (> 24 Jam)' ||
          o.ready_before_departure === false;
        if (!needsAttention) return false;
      }

      if (!q) return true;
      return (
        o.booking_number.toLowerCase().includes(q) ||
        o.activity_name.toLowerCase().includes(q) ||
        o.department_name.toLowerCase().includes(q) ||
        o.department_code.toLowerCase().includes(q) ||
        o.requester_name.toLowerCase().includes(q) ||
        (o.first_responder_name || '').toLowerCase().includes(q)
      );
    });
  }, [report.orders, kindFilter, logFilter, searchQuery]);

  const slaAttentionCount = useMemo(
    () =>
      report.orders.filter(
        (o) =>
          o.response_sla_met === false ||
          o.response_sla_label === 'Menunggu (> 24 Jam)' ||
          o.ready_before_departure === false
      ).length,
    [report.orders]
  );

  const renderSlaBadge = (label: string) => {
    if (label === 'Respon Tepat SLA') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
          <CheckCircle2 className="h-3 w-3" />
          Tepat SLA (&le; 24j)
        </span>
      );
    }
    if (label === 'Respon Melebihi SLA' || label === 'Menunggu (> 24 Jam)') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
          <AlertCircle className="h-3 w-3" />
          {label}
        </span>
      );
    }
    if (label === 'Dibatalkan Pemohon') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
          Dibatalkan Pemohon
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
        <Clock className="h-3 w-3" />
        Menunggu Respon GA
      </span>
    );
  };

  return (
    <section className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-[#1755CE]" />
              Laporan Kinerja Respon &amp; Penyelesaian Order
            </CardTitle>
            <CardDescription>
              Evaluasi kecepatan respon awal GA (Target SLA &le; {report.sla_target_response_hours} jam), penyiapan/penjadwalan (&le; {report.sla_target_process_hours} jam), dan tingkat penyelesaian seluruh pengajuan transportasi ({selectedUnitLabel}).
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => exportOrderPerformanceExcel(report, selectedUnitLabel)}
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
              Unduh Excel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => exportOrderPerformancePdf(report, selectedUnitLabel)}
            >
              <Download className="h-3.5 w-3.5" />
              Unduh PDF
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-5 space-y-6">
          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                <span>Kepatuhan SLA Respon (&le; 24 Jam)</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                {s.sla_response_rate_pct}%
              </div>
              <div className="mt-1 text-[11px] text-slate-600 tabular-nums">
                {s.sla_response_met_count} dari {s.responded_count} order direspon tepat waktu
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                {s.pending_response_count} order masih menunggu respon GA
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                <span>Rata-rata Waktu Respon Awal GA</span>
                <Timer className="h-4 w-4 text-[#1755CE]" />
              </div>
              <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                {formatDurationMinutes(s.avg_response_minutes)}
              </div>
              <div className="mt-1 text-[11px] text-slate-600 tabular-nums">
                Median: {formatDurationMinutes(s.median_response_minutes)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                Tercepat {formatDurationMinutes(s.min_response_minutes)} · Terlama {formatDurationMinutes(s.max_response_minutes)}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                <span>Kecepatan Penyiapan &amp; Jadwal</span>
                <Clock className="h-4 w-4 text-amber-600" />
              </div>
              <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                {formatDurationMinutes(s.avg_processing_minutes)}
              </div>
              <div className="mt-1 text-[11px] text-slate-600 tabular-nums">
                SLA Penyiapan (&le; 48j): {s.sla_process_rate_pct}% ({s.sla_process_met_count}/{s.ready_count})
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                Siap sebelum berangkat: {s.on_time_departure_rate_pct}% ({s.on_time_departure_count}/{s.on_time_departure_eligible_count})
              </div>
            </div>

            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#1755CE]">
                <span>Tingkat Penyelesaian Order</span>
                <Gauge className="h-4 w-4 text-[#1755CE]" />
              </div>
              <div className="mt-1.5 text-2xl font-bold text-[#1755CE] tabular-nums">
                {s.completion_rate_pct}%
              </div>
              <div className="mt-1 text-[11px] text-slate-700 tabular-nums">
                {s.completed_count} Selesai · {s.in_progress_count} Dalam Proses
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                Rata-rata tuntas: {formatDurationMinutes(s.avg_completion_minutes)} · {s.rejected_count} ditolak / {s.cancelled_count} batal
              </div>
            </div>
          </div>

          {/* Charts & Kind Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-xl border border-slate-200 p-4">
              <div className="mb-3">
                <div className="text-sm font-semibold text-slate-900">
                  Tren Volume Pengajuan, Respon, &amp; Penyelesaian Order per Bulan
                </div>
                <div className="text-xs text-slate-500">
                  Perbandingan jumlah order masuk, order direspon GA, dan order berstatus Selesai
                </div>
              </div>
              {report.monthlyTrend.length === 0 ? (
                <div className="h-60 flex items-center justify-center text-xs text-slate-400">
                  Belum ada data order diajukan untuk ditampilkan pada grafik tren.
                </div>
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.monthlyTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="total_submitted" name="Order Diajukan" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="responded_count" name="Direspon GA" fill="#1755CE" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="completed_count" name="Selesai" fill="#16A34A" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="text-sm font-semibold text-slate-900 mb-3">
                  Kinerja Berdasarkan Jenis Layanan
                </div>
                <div className="space-y-3">
                  {report.byKind.map((k) => (
                    <div
                      key={k.kind}
                      className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">{k.label}</span>
                        <span className="font-mono font-semibold text-[#1755CE] tabular-nums">
                          {k.total_submitted} Order
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-[11px] pt-1">
                        <div>
                          <div className="text-slate-500">SLA Respon</div>
                          <div className="font-semibold text-slate-900 tabular-nums">{k.sla_response_rate_pct}%</div>
                        </div>
                        <div>
                          <div className="text-slate-500">Rata2 Respon</div>
                          <div className="font-semibold text-slate-900 tabular-nums">
                            {formatDurationMinutes(k.avg_response_minutes)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">Selesai</div>
                          <div className="font-semibold text-emerald-700 tabular-nums">
                            {k.completed_count} ({k.completion_rate_pct}%)
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2.5">
                  Distribusi Status Order Saat Ini ({report.total_drafts} draft belum dikirim)
                </div>
                {report.byStatus.length === 0 ? (
                  <div className="text-xs text-slate-400">Belum ada order diajukan.</div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {report.byStatus.map((st) => (
                      <div
                        key={st.status}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
                      >
                        <StatusLabel status={st.status} />
                        <span className="font-bold text-slate-900 tabular-nums">{st.count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Kinerja per Unit & Per Admin GA */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 rounded-xl border border-slate-200 overflow-hidden">
              <div className="bg-slate-50 px-4 py-3 border-b border-slate-200">
                <div className="text-sm font-semibold text-slate-900">
                  Rekapitulasi Kinerja Respon &amp; Penyelesaian Order per Unit
                </div>
                <div className="text-xs text-slate-500">
                  Klik baris unit untuk menyaring laporan terintegrasi ke unit tertentu
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="p-3">Kode</th>
                      <th className="p-3">Unit / Departemen</th>
                      <th className="p-3 text-right">Order</th>
                      <th className="p-3 text-right">Direspon</th>
                      <th className="p-3 text-right">Selesai</th>
                      <th className="p-3 text-right">SLA &le; 24j</th>
                      <th className="p-3 text-right">Rata2 Respon</th>
                      <th className="p-3 text-right">Rata2 Siap</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.byDepartment.map((d) => (
                      <tr
                        key={d.department_id}
                        onClick={() => onSelectUnit(selectedUnitId === d.department_id ? 'ALL' : d.department_id)}
                        className={`cursor-pointer transition-colors hover:bg-blue-50/50 ${
                          selectedUnitId === d.department_id ? 'bg-blue-50/70' : ''
                        }`}
                      >
                        <td className="p-3 font-mono font-semibold text-[#1755CE]">{d.department_code}</td>
                        <td className="p-3 font-medium text-slate-900">{d.department_name}</td>
                        <td className="p-3 text-right tabular-nums">{d.total_submitted}</td>
                        <td className="p-3 text-right tabular-nums">
                          {d.responded_count}
                          {d.pending_response_count > 0 && (
                            <span className="ml-1 text-[10px] text-amber-700 font-semibold">
                              (+{d.pending_response_count} tgg)
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-right tabular-nums font-medium text-emerald-700">
                          {d.completed_count} ({d.completion_rate_pct}%)
                        </td>
                        <td className="p-3 text-right tabular-nums font-semibold">
                          {d.responded_count > 0 ? `${d.sla_response_rate_pct}%` : '-'}
                        </td>
                        <td className="p-3 text-right font-mono tabular-nums">
                          {formatDurationMinutes(d.avg_response_minutes)}
                        </td>
                        <td className="p-3 text-right font-mono tabular-nums">
                          {formatDurationMinutes(d.avg_processing_minutes)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-xl border border-slate-200 overflow-hidden">
              <div className="bg-slate-50 px-4 py-3 border-b border-slate-200">
                <div className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <UserCheck className="h-4 w-4 text-[#1755CE]" />
                  Kinerja Respon Admin GA
                </div>
                <div className="text-xs text-slate-500">
                  Berdasarkan petugas yang memberikan respon pertama
                </div>
              </div>
              {report.byResponder.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Belum ada catatan respon admin pada order yang difilter.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {report.byResponder.map((r) => (
                    <div key={r.actor_email + r.actor_name} className="p-3.5 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 truncate">{r.actor_name}</span>
                        <span className="font-mono font-bold text-[#1755CE] tabular-nums shrink-0">
                          {r.handled_count} Order
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{r.actor_email}</div>
                      <div className="flex items-center justify-between pt-1 text-[11px] tabular-nums">
                        <span className="text-slate-600">
                          Rata2 Respon: <strong className="text-slate-900">{formatDurationMinutes(r.avg_response_minutes)}</strong>
                        </span>
                        <span className="font-semibold text-emerald-700">
                          SLA {r.sla_rate_pct}% ({r.sla_met_count}/{r.handled_count})
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Detail Log Kinerja Respon & Penyelesaian Order */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  Rincian Kinerja Respon &amp; Penyelesaian per Order ({filteredOrders.length} order)
                </div>
                <div className="text-xs text-slate-500">
                  Melacak waktu pengajuan, respon pertama GA, penjadwalan/penetapan vendor, hingga status selesai
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setLogFilter('ALL')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      logFilter === 'ALL' ? 'bg-[#1755CE] text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Semua ({report.orders.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setLogFilter('OPEN')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      logFilter === 'OPEN' ? 'bg-[#1755CE] text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Aktif ({s.in_progress_count})
                  </button>
                  <button
                    type="button"
                    onClick={() => setLogFilter('COMPLETED')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      logFilter === 'COMPLETED' ? 'bg-[#1755CE] text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Selesai ({s.completed_count})
                  </button>
                  <button
                    type="button"
                    onClick={() => setLogFilter('SLA_ATTENTION')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      logFilter === 'SLA_ATTENTION' ? 'bg-red-600 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Perlu Perhatian ({slaAttentionCount})
                  </button>
                </div>

                <Select
                  value={kindFilter}
                  onChange={(e) => setKindFilter(e.target.value as 'ALL' | 'INTERNAL' | 'EXTERNAL')}
                  className="w-36 text-xs h-8"
                  aria-label="Filter jenis layanan order"
                >
                  <option value="ALL">Semua Jenis</option>
                  <option value="INTERNAL">Internal Sekolah</option>
                  <option value="EXTERNAL">Bus / Eksternal</option>
                </Select>

                <div className="relative w-52">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nomor / kegiatan..."
                    className="pl-8 h-8 text-xs"
                  />
                </div>
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Tidak ada order yang cocok dengan filter kinerja saat ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="p-3.5">No. Order &amp; Jenis</th>
                      <th className="p-3.5">Kegiatan &amp; Unit</th>
                      <th className="p-3.5">Waktu Pengajuan</th>
                      <th className="p-3.5">Respon Awal GA</th>
                      <th className="p-3.5">Penyiapan / Jadwal</th>
                      <th className="p-3.5">Penyelesaian Total</th>
                      <th className="p-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map((o) => (
                      <tr key={o.booking_id} className="hover:bg-slate-50/70">
                        <td className="p-3.5 whitespace-nowrap">
                          <div className="font-mono font-semibold text-slate-900">{o.booking_number}</div>
                          <span
                            className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              o.booking_kind === 'INTERNAL'
                                ? 'bg-blue-50 text-[#1755CE]'
                                : 'bg-purple-50 text-purple-700'
                            }`}
                          >
                            {o.booking_kind === 'INTERNAL' ? 'Internal' : 'Bus / Eksternal'}
                          </span>
                        </td>
                        <td className="p-3.5 max-w-xs">
                          <div className="font-medium text-slate-900 truncate" title={o.activity_name}>
                            {o.activity_name}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {o.department_code} · {o.requester_name}
                          </div>
                        </td>
                        <td className="p-3.5 whitespace-nowrap">
                          <div className="text-slate-900">{formatDateTimeWib(o.submitted_at)}</div>
                          <div className="text-[11px] text-slate-500">
                            Brkt: {formatDateTimeWib(o.departure_at)}
                          </div>
                        </td>
                        <td className="p-3.5">
                          <div className="font-mono font-semibold text-slate-900 tabular-nums">
                            {o.response_minutes !== null
                              ? formatDurationMinutes(o.response_minutes)
                              : o.open_age_minutes !== null
                                ? `Tunggu ${formatDurationMinutes(o.open_age_minutes)}`
                                : '-'}
                          </div>
                          <div className="mt-1">{renderSlaBadge(o.response_sla_label)}</div>
                          {o.first_responder_name && (
                            <div className="text-[10px] text-slate-500 mt-0.5 truncate max-w-[160px]">
                              Oleh: {o.first_responder_name}
                            </div>
                          )}
                        </td>
                        <td className="p-3.5 whitespace-nowrap">
                          <div className="font-mono font-semibold text-slate-900 tabular-nums">
                            {formatDurationMinutes(o.processing_minutes)}
                          </div>
                          {o.ready_before_departure !== null && (
                            <div
                              className={`text-[10px] mt-0.5 font-medium ${
                                o.ready_before_departure ? 'text-emerald-700' : 'text-red-600'
                              }`}
                            >
                              {o.ready_before_departure ? 'Siap sebelum berangkat' : 'Lewat jadwal berangkat'}
                            </div>
                          )}
                        </td>
                        <td className="p-3.5 whitespace-nowrap">
                          {o.completion_minutes !== null ? (
                            <div>
                              <div className="font-mono font-semibold text-emerald-700 tabular-nums">
                                {formatDurationMinutes(o.completion_minutes)}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                Selesai: {formatDateTimeWib(o.completed_at)}
                              </div>
                            </div>
                          ) : o.open_age_minutes !== null ? (
                            <div>
                              <div className="font-mono font-medium text-slate-700 tabular-nums">
                                {formatDurationMinutes(o.open_age_minutes)}
                              </div>
                              <div className="text-[10px] text-slate-400">Sedang berjalan</div>
                            </div>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="p-3.5 whitespace-nowrap">
                          <StatusLabel status={o.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
