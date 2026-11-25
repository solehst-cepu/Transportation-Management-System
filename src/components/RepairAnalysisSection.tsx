import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  ClipboardList,
  ShieldAlert,
  Wrench,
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
import { formatDateWib, formatIdr } from '../lib/utils.ts';
import { Button } from './ui/button.tsx';
import { StatusLabel } from './ui/status-label.tsx';

export interface FrequentRepairVehicleItem {
  vehicle_id: string;
  plate_number: string;
  vehicle_name: string;
  brand: string;
  model: string;
  eligibility_status: string;
  admin_status: string;
  repair_count: number;
  active_repair_count: number;
  completed_repair_count: number;
  damage_report_count: number;
  total_estimated_cost: number;
  total_actual_cost: number;
  effective_cost: number;
  last_repair_date: string;
  last_diagnosis: string;
  last_workshop: string;
  last_status: string;
  is_frequent: boolean;
}

export interface RepairAnalysisData {
  totalRepairs: number;
  activeRepairsCount: number;
  completedRepairsCount: number;
  waitingCount: number;
  totalDamageReports: number;
  openDamageReports: number;
  totalEstimatedCost: number;
  totalActualCost: number;
  totalEffectiveCost: number;
  avgRepairDurationDays: number;
  frequentVehiclesCount: number;
  vehiclesWithRepairsCount: number;
  frequentRepairVehicles: FrequentRepairVehicleItem[];
  monthlyRepairs: {
    month: string;
    repair_count: number;
    estimated_cost: number;
    actual_cost: number;
  }[];
  byStatus: {
    status: string;
    count: number;
  }[];
  byWorkshop: {
    workshop_name: string;
    repair_count: number;
    total_cost: number;
  }[];
  recentRepairs: {
    repair_id: string;
    repair_number: string;
    vehicle_id: string;
    plate_number: string;
    vehicle_name: string;
    workshop_name: string;
    entry_date: string;
    diagnosis: string;
    estimated_cost: number;
    actual_cost: number;
    effective_cost: number;
    status: string;
  }[];
}

interface RepairAnalysisSectionProps {
  analysis: RepairAnalysisData;
  showFleetLink?: boolean;
}

export function RepairAnalysisSection({
  analysis,
  showFleetLink = false,
}: RepairAnalysisSectionProps) {
  const topVehicle = analysis.frequentRepairVehicles[0];

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Wrench className="h-4 w-4" />
            </div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Analisis Perbaikan Kendaraan &amp; Armada Sering Bermasalah
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Pemantauan frekuensi perbaikan, laporan kerusakan, estimasi vs realisasi biaya bengkel, dan daftar kendaraan yang paling sering menjalani perbaikan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {showFleetLink && (
            <Button variant="outline" size="sm" asChild>
              <Link to="/transportation">Dashboard Armada</Link>
            </Button>
          )}
          <Button variant="outline" size="sm" asChild>
            <Link to="/transportation/repairs">
              Kelola Perbaikan <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Repair KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Perbaikan Kendaraan</span>
            <Wrench className="h-4 w-4 text-[#1755CE]" />
          </div>
          <div className="mt-2 text-xl font-bold text-slate-900 tabular-nums">
            {analysis.totalRepairs} Pekerjaan
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {analysis.activeRepairsCount} aktif · {analysis.completedRepairsCount} selesai/verifikasi
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Kendaraan Sering Perbaikan</span>
            <ShieldAlert className="h-4 w-4 text-red-600" />
          </div>
          <div className="mt-2 text-xl font-bold text-slate-900 tabular-nums">
            {analysis.frequentVehiclesCount} Unit (&ge; 2x)
          </div>
          <div className="mt-1 text-[11px] text-slate-500 truncate">
            {topVehicle
              ? `Terbanyak: ${topVehicle.plate_number} (${topVehicle.repair_count}x perbaikan)`
              : `${analysis.vehiclesWithRepairsCount} unit tercatat memiliki riwayat`}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Beban Biaya Perbaikan</span>
            <Banknote className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-xl font-bold text-slate-900 tabular-nums">
            {formatIdr(analysis.totalEffectiveCost)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            Aktual {formatIdr(analysis.totalActualCost)} · Est {formatIdr(analysis.totalEstimatedCost)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Laporan Kerusakan &amp; Durasi</span>
            <ClipboardList className="h-4 w-4 text-slate-600" />
          </div>
          <div className="mt-2 text-xl font-bold text-slate-900 tabular-nums">
            {analysis.totalDamageReports} Laporan
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {analysis.openDamageReports} belum selesai · Rata-rata {analysis.avgRepairDurationDays} hari
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 p-4">
          <div className="mb-3">
            <div className="text-sm font-semibold text-slate-900">
              Frekuensi Perbaikan &amp; Kerusakan per Kendaraan
            </div>
            <div className="text-xs text-slate-500">
              Perbandingan jumlah perbaikan dan laporan kerusakan setiap unit kendaraan
            </div>
          </div>
          {analysis.frequentRepairVehicles.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-slate-400 text-center px-4">
              Belum ada kendaraan dengan catatan perbaikan atau laporan kerusakan.
            </div>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analysis.frequentRepairVehicles.slice(0, 8)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="plate_number" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="repair_count"
                    name="Jumlah Perbaikan"
                    fill="#D97706"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="damage_report_count"
                    name="Laporan Kerusakan"
                    fill="#DC2626"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <div className="mb-3">
            <div className="text-sm font-semibold text-slate-900">
              Tren Biaya Perbaikan Kendaraan per Bulan
            </div>
            <div className="text-xs text-slate-500">
              Akumulasi estimasi vs biaya aktual perbaikan berdasarkan tanggal masuk bengkel
            </div>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analysis.monthlyRepairs}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => `${Math.round(Number(v || 0) / 1000000)}jt`}
                />
                <Tooltip formatter={(val) => formatIdr(Number(val || 0))} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="estimated_cost"
                  name="Estimasi Biaya"
                  fill="#94A3B8"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="actual_cost"
                  name="Biaya Aktual"
                  fill="#1755CE"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Status & Top Workshops Strip */}
      {(analysis.byStatus.length > 0 || analysis.byWorkshop.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
              Distribusi Status Pekerjaan Perbaikan
            </div>
            <div className="flex flex-wrap gap-2">
              {analysis.byStatus.map((s) => (
                <div
                  key={s.status}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                >
                  <StatusLabel status={s.status} />
                  <span className="font-bold text-slate-900 tabular-nums">{s.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
              Bengkel &amp; Rekanan Perbaikan Terbanyak
            </div>
            <div className="space-y-2">
              {analysis.byWorkshop.map((w) => (
                <div
                  key={w.workshop_name}
                  className="flex items-center justify-between text-xs border-b border-slate-100 pb-1.5 last:border-b-0 last:pb-0"
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-medium text-slate-900 truncate">{w.workshop_name}</div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {w.repair_count} kali perbaikan
                    </div>
                  </div>
                  <div className="font-semibold text-slate-900 tabular-nums shrink-0">
                    {formatIdr(w.total_cost)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Ranked Table: Kendaraan yang Sering Melakukan Perbaikan */}
      <div className="rounded-xl border border-slate-200 overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 px-4 py-3 border-b border-slate-200">
          <div>
            <div className="text-sm font-semibold text-slate-900">
              Peringkat Kendaraan yang Sering Melakukan Perbaikan
            </div>
            <div className="text-xs text-slate-500">
              Diurutkan berdasarkan frekuensi perbaikan terbanyak, laporan kerusakan, dan total biaya perbaikan
            </div>
          </div>
          <Button variant="outline" size="sm" asChild className="bg-white">
            <Link to="/transportation/damage-reports">Lihat Laporan Kerusakan</Link>
          </Button>
        </div>

        {analysis.frequentRepairVehicles.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Belum ada kendaraan yang tercatat menjalani perbaikan atau memiliki laporan kerusakan.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-white text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Peringkat</th>
                  <th className="px-4 py-2.5 font-medium">Kendaraan</th>
                  <th className="px-4 py-2.5 font-medium text-center">Frekuensi Perbaikan</th>
                  <th className="px-4 py-2.5 font-medium text-center">Laporan Kerusakan</th>
                  <th className="px-4 py-2.5 font-medium text-right">Biaya Aktual / Estimasi</th>
                  <th className="px-4 py-2.5 font-medium">Keluhan &amp; Bengkel Terakhir</th>
                  <th className="px-4 py-2.5 font-medium">Kelayakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analysis.frequentRepairVehicles.map((v, idx) => (
                  <tr
                    key={v.vehicle_id}
                    className={v.is_frequent ? 'bg-amber-50/35 hover:bg-amber-50/60' : 'hover:bg-slate-50'}
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-md font-bold tabular-nums ${
                          idx === 0
                            ? 'bg-red-100 text-red-700'
                            : v.is_frequent
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/transportation/vehicles/${v.vehicle_id}`}
                        className="font-semibold text-[#1755CE] hover:underline"
                      >
                        {v.plate_number}
                      </Link>
                      <div className="text-[11px] text-slate-700 font-medium">{v.vehicle_name}</div>
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <div className="font-bold text-slate-900 tabular-nums">{v.repair_count}x</div>
                      {v.is_frequent ? (
                        <span className="mt-0.5 inline-flex items-center gap-1 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-800">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          Sering Perbaikan
                        </span>
                      ) : (
                        <div className="text-[10px] text-slate-500">
                          {v.active_repair_count > 0 ? `${v.active_repair_count} aktif` : 'Selesai'}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center font-medium text-slate-700 tabular-nums whitespace-nowrap">
                      {v.damage_report_count} laporan
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                      <div className="font-bold text-slate-900">
                        {formatIdr(v.total_actual_cost > 0 ? v.total_actual_cost : v.total_estimated_cost)}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {v.total_actual_cost > 0
                          ? `Est: ${formatIdr(v.total_estimated_cost)}`
                          : 'Masih estimasi'}
                      </div>
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <div className="text-slate-800 truncate" title={v.last_diagnosis}>
                        {v.last_diagnosis}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {v.last_workshop}
                        {v.last_repair_date ? ` · ${formatDateWib(v.last_repair_date)}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusLabel status={v.eligibility_status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
