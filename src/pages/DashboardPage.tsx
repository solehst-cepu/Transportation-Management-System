import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Bus,
  Car,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  Truck,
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
import { useAuth } from '../context/AuthContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { formatDateTimeWib, formatIdr } from '../lib/utils.ts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card.tsx';
import { StatusLabel } from '../components/ui/status-label.tsx';
import { Button } from '../components/ui/button.tsx';
import { RepairAnalysisData, RepairAnalysisSection } from '../components/RepairAnalysisSection.tsx';
import { Booking, BookingStatus, Vehicle, VehicleHistory } from '../../shared/types.ts';

interface ExternalCostAnalysisData {
  scope: 'all_executed' | 'completed_only' | 'all_active';
  executedOrderCount: number;
  executedCountAll?: number;
  completedOrderCount: number;
  inProgressOrderCount: number;
  activeNonCancelledCount?: number;
  pendingExternalCount: number;
  totalUnitsRented: number;
  totalRentalCost: number;
  totalTollCost: number;
  totalParkingCost: number;
  totalPortalCost: number;
  totalLunchCost: number;
  totalExtraCost: number;
  totalRealizedCost: number;
  completedRealizedCost: number;
  totalEstimatedBudget: number;
  budgetVariance: number;
  avgCostPerOrder: number;
  avgCostPerUnit: number;
  monthlyExternalCosts: {
    month: string;
    rental: number;
    operational: number;
    total: number;
    orders: number;
    units: number;
  }[];
  byDepartment: {
    department_id: string;
    department_code: string;
    department_name: string;
    order_count: number;
    unit_count: number;
    rental_cost: number;
    extra_cost: number;
    estimated_budget: number;
    total_cost: number;
  }[];
  byCostComponent: {
    name: string;
    amount: number;
    percentage: number;
  }[];
  byVendor: {
    vendor_name: string;
    order_count: number;
    unit_count: number;
    total_cost: number;
  }[];
  recentExecutedExternal: {
    booking_id: string;
    booking_number: string;
    activity_name: string;
    department_code: string;
    department_name: string;
    departure_at: string;
    status: BookingStatus;
    vendor_name: string;
    vehicle_choice: string;
    unit_count: number;
    rental_cost: number;
    toll_cost: number;
    parking_cost: number;
    portal_cost: number;
    lunch_cost: number;
    extra_cost: number;
    estimated_budget: number;
    realized_cost: number;
    has_budget_attachment: boolean;
  }[];
}

interface AdminDashboardData {
  role: 'ADMIN';
  bookingStats: {
    total: number;
    pendingReview: number;
    needsRevision: number;
    scheduled: number;
    externalActive: number;
    completed: number;
  };
  fleetStats: {
    totalVehicles: number;
    activeVehicles: number;
    availableVehicles: number;
    inUseVehicles: number;
    inRepairVehicles: number;
    inMaintenanceVehicles: number;
    unfitVehicles: number;
    inactiveVehicles: number;
    pendingInspections: number;
    upcomingMaintenance: number;
    expiringDocsCount: number;
    currentMonthCost: number;
  };
  externalCostAnalysis?: ExternalCostAnalysisData;
  repairAnalysis?: RepairAnalysisData;
  charts: {
    monthlyCosts: { month: string; total: number }[];
    vehicleUsage: { name: string; vehicle_name: string; trips: number; cost: number }[];
  };
  lists: {
    unfitVehicles: Vehicle[];
    recentBookings: (Booking & { department_name?: string })[];
    recentActivity: VehicleHistory[];
  };
}

interface UserDashboardData {
  role: 'USER';
  stats: {
    totalBookings: number;
    pendingReview: number;
    needsRevision: number;
    scheduledOrBooked: number;
    completed: number;
  };
  recentBookings: Booking[];
  unreadNotifications: number;
}

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<AdminDashboardData | UserDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshingScope, setRefreshingScope] = useState(false);
  const [extScope, setExtScope] = useState<'all_executed' | 'completed_only' | 'all_active'>(
    'all_executed'
  );
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    if (data) {
      setRefreshingScope(true);
    }
    apiRequest<AdminDashboardData | UserDashboardData>(
      `/api/dashboard/summary?ext_scope=${encodeURIComponent(extScope)}`
    )
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat ringkasan dashboard.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setRefreshingScope(false);
        }
      });
    return () => {
      active = false;
    };
  }, [extScope]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl border border-slate-200 bg-white animate-pulse" />
          ))}
        </div>
        <div className="h-72 rounded-xl border border-slate-200 bg-white animate-pulse" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {errorMsg || 'Data dashboard tidak tersedia.'}
      </div>
    );
  }

  if (data.role === 'USER') {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Selamat Datang, {user?.name}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Ajukan pemesanan kendaraan dinas sekolah atau sewa bus kegiatan secara terpusat ke General Affairs.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link to="/bookings/internal">
                <Car className="h-4 w-4" />
                Order Kendaraan Sekolah
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/bookings/external">
                <Bus className="h-4 w-4" />
                Order Bus / Eksternal
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/bookings/my" className="block">
            <Card className="hover:border-[#1755CE] transition-colors h-full">
              <CardContent className="p-5">
                <div className="text-xs font-medium text-slate-500">Total Pengajuan Saya</div>
                <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{data.stats.totalBookings}</div>
              </CardContent>
            </Card>
          </Link>
          <Link to="/bookings/my" className="block">
            <Card className="hover:border-[#1755CE] transition-colors h-full">
              <CardContent className="p-5">
                <div className="text-xs font-medium text-slate-500">Menunggu Review GA</div>
                <div className="mt-2 text-2xl font-bold text-[#1755CE] tabular-nums">{data.stats.pendingReview}</div>
              </CardContent>
            </Card>
          </Link>
          <Link to="/bookings/my" className="block">
            <Card className="hover:border-[#1755CE] transition-colors h-full">
              <CardContent className="p-5">
                <div className="text-xs font-medium text-slate-500">Dijadwalkan / Dipesan</div>
                <div className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">{data.stats.scheduledOrBooked}</div>
              </CardContent>
            </Card>
          </Link>
          <Link to="/bookings/my" className="block">
            <Card className="hover:border-[#1755CE] transition-colors h-full">
              <CardContent className="p-5">
                <div className="text-xs font-medium text-slate-500">Perlu Revisi</div>
                <div className="mt-2 text-2xl font-bold text-amber-600 tabular-nums">{data.stats.needsRevision}</div>
              </CardContent>
            </Card>
          </Link>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Pengajuan Kendaraan Terbaru</CardTitle>
              <CardDescription>Daftar permintaan pemesanan yang Anda ajukan</CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/bookings/my">Lihat Semua</Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            {data.recentBookings.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Belum ada pengajuan kendaraan. Klik &ldquo;Order Kendaraan Sekolah&rdquo; untuk memulai.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">No. Pengajuan</th>
                    <th className="px-5 py-3 font-medium">Kegiatan</th>
                    <th className="px-5 py-3 font-medium">Jenis</th>
                    <th className="px-5 py-3 font-medium">Keberangkatan</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentBookings.map((b) => (
                    <tr key={b.booking_id} className="hover:bg-slate-50">
                      <td className="px-5 py-3 font-mono text-xs font-medium text-slate-900 tabular-nums">
                        {b.booking_number}
                      </td>
                      <td className="px-5 py-3">
                        <div className="font-medium text-slate-900">{b.activity_name}</div>
                        <div className="text-xs text-slate-500">{b.destination_location}</div>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600">
                        {b.booking_kind === 'INTERNAL' ? 'Kendaraan Sekolah' : 'Sewa Eksternal'}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600 tabular-nums">
                        {formatDateTimeWib(b.departure_at)}
                      </td>
                      <td className="px-5 py-3">
                        <StatusLabel status={b.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/bookings/approval" className="block">
          <Card className="hover:border-[#1755CE] transition-colors h-full">
            <CardContent className="p-5 flex items-start justify-between">
              <div>
                <div className="text-xs font-medium text-slate-500">Menunggu Review GA</div>
                <div className="mt-2 text-2xl font-bold text-[#1755CE] tabular-nums">
                  {data.bookingStats.pendingReview}
                </div>
                <div className="mt-1 text-xs text-slate-500">Approval terpusat</div>
              </div>
              <Clock className="h-5 w-5 text-[#1755CE]" />
            </CardContent>
          </Card>
        </Link>

        <Link to="/transportation/vehicles" className="block">
          <Card className="hover:border-[#1755CE] transition-colors h-full">
            <CardContent className="p-5 flex items-start justify-between">
              <div>
                <div className="text-xs font-medium text-slate-500">Armada Siap Operasi</div>
                <div className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
                  {data.fleetStats.availableVehicles} / {data.fleetStats.activeVehicles}
                </div>
                <div className="mt-1 text-xs text-slate-500">Layak & bebas blokir</div>
              </div>
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            </CardContent>
          </Card>
        </Link>

        <Link to="/transportation/repairs" className="block">
          <Card className="hover:border-[#1755CE] transition-colors h-full">
            <CardContent className="p-5 flex items-start justify-between">
              <div>
                <div className="text-xs font-medium text-slate-500">Unit Diblokir / Perbaikan</div>
                <div className="mt-2 text-2xl font-bold text-red-600 tabular-nums">
                  {data.fleetStats.unfitVehicles}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {data.fleetStats.inRepairVehicles} perbaikan aktif
                </div>
              </div>
              <ShieldAlert className="h-5 w-5 text-red-600" />
            </CardContent>
          </Card>
        </Link>

        <Link to="/transportation/costs" className="block">
          <Card className="hover:border-[#1755CE] transition-colors h-full">
            <CardContent className="p-5 flex items-start justify-between">
              <div>
                <div className="text-xs font-medium text-slate-500">Biaya Perawatan Bulan Ini</div>
                <div className="mt-2 text-xl font-bold text-slate-900 tabular-nums">
                  {formatIdr(data.fleetStats.currentMonthCost)}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {data.fleetStats.upcomingMaintenance} servis mendekati jatuh tempo
                </div>
              </div>
              <Wrench className="h-5 w-5 text-slate-600" />
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Operational Alerts Banner if any unfit vehicles */}
      {data.lists.unfitVehicles.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-red-900">
                Peringatan Keselamatan Armada ({data.lists.unfitVehicles.length} Unit Diblokir)
              </div>
              <div className="text-xs text-red-800 mt-0.5">
                {data.lists.unfitVehicles
                  .map((v) => `${v.plate_number} (${v.safety_block_reason || 'Tidak Layak'})`)
                  .join(' · ')}
              </div>
            </div>
          </div>
          <Button variant="outline" size="sm" asChild className="bg-white border-red-200 text-red-800 hover:bg-red-100">
            <Link to="/transportation/repairs">Kelola Perbaikan</Link>
          </Button>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Tren Biaya Operasional Armada (6 Bulan)</CardTitle>
            <CardDescription>Akumulasi servis, perbaikan, suku cadang, pajak, KIR, dan asuransi</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.monthlyCosts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1000000)}jt`} />
                <Tooltip formatter={(val) => formatIdr(Number(val || 0))} />
                <Bar dataKey="total" name="Biaya Operasional" fill="#1755CE" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Utilisasi Kendaraan Operasional</CardTitle>
            <CardDescription>Jumlah perjalanan terjadwal & selesai per unit sekolah</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.vehicleUsage}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="trips" name="Total Pemakaian" fill="#0F766E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* External Bus & Vehicle Rental Cost Analysis (Executed) */}
      {data.externalCostAnalysis && (() => {
        const ext = data.externalCostAnalysis;
        const isSaving = ext.budgetVariance < 0;
        const isOver = ext.budgetVariance > 0;
        const variancePct =
          ext.totalEstimatedBudget > 0
            ? Math.round((Math.abs(ext.budgetVariance) / ext.totalEstimatedBudget) * 100)
            : 0;

        return (
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-blue-50 text-[#1755CE] flex items-center justify-center">
                    <Bus className="h-4 w-4" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Analisis Biaya Sewa Bus &amp; Kendaraan Eksternal (Dilaksanakan)
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Evaluasi realisasi biaya sewa unit dan operasional (tol, parkir, portal, makan siang) berdasarkan order bus/eksternal yang telah disetujui, dipesan, berjalan, atau selesai.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setExtScope('all_executed')}
                    disabled={refreshingScope}
                    className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                      extScope === 'all_executed'
                        ? 'bg-white text-[#1755CE] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Dilaksanakan ({ext.executedCountAll ?? ext.completedOrderCount + ext.inProgressOrderCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setExtScope('completed_only')}
                    disabled={refreshingScope}
                    className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                      extScope === 'completed_only'
                        ? 'bg-white text-[#1755CE] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Hanya Selesai ({ext.completedOrderCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setExtScope('all_active')}
                    disabled={refreshingScope}
                    className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                      extScope === 'all_active'
                        ? 'bg-white text-[#1755CE] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Semua Aktif ({ext.activeNonCancelledCount ?? ext.completedOrderCount + ext.inProgressOrderCount + ext.pendingExternalCount})
                  </button>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link to="/reports">
                    Laporan Terintegrasi <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>

            {/* External Cost KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Total Realisasi Sewa Eksternal</span>
                  <Banknote className="h-4 w-4 text-[#1755CE]" />
                </div>
                <div className="mt-2 text-xl font-bold text-slate-900 tabular-nums">
                  {formatIdr(ext.totalRealizedCost)}
                </div>
                <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                  Sewa {formatIdr(ext.totalRentalCost)} · Ops {formatIdr(ext.totalExtraCost)}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Order &amp; Unit Armada Terlaksana</span>
                  <Bus className="h-4 w-4 text-emerald-600" />
                </div>
                <div className="mt-2 text-xl font-bold text-slate-900 tabular-nums">
                  {ext.executedOrderCount} Order · {ext.totalUnitsRented} Unit
                </div>
                <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                  {ext.completedOrderCount} Selesai · {ext.inProgressOrderCount} Dipesan/Berjalan
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Rata-rata Biaya per Unit Armada</span>
                  <FileText className="h-4 w-4 text-slate-600" />
                </div>
                <div className="mt-2 text-xl font-bold text-slate-900 tabular-nums">
                  {formatIdr(ext.avgCostPerUnit)}
                </div>
                <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                  Rata-rata / order: {formatIdr(ext.avgCostPerOrder)}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Selisih vs Estimasi Anggaran</span>
                  {isOver ? (
                    <TrendingUp className="h-4 w-4 text-amber-600" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-emerald-600" />
                  )}
                </div>
                <div
                  className={`mt-2 text-xl font-bold tabular-nums ${
                    isOver ? 'text-amber-700' : isSaving ? 'text-emerald-700' : 'text-slate-900'
                  }`}
                >
                  {isOver ? '+' : isSaving ? '-' : ''}
                  {formatIdr(Math.abs(ext.budgetVariance))}
                </div>
                <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                  {ext.totalEstimatedBudget > 0
                    ? `${isOver ? 'Melebihi' : isSaving ? 'Hemat' : 'Sesuai'} ${variancePct}% dari estimasi ${formatIdr(ext.totalEstimatedBudget)}`
                    : 'Belum ada estimasi anggaran pembanding'}
                </div>
              </div>
            </div>

            {/* External Cost Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="mb-3">
                  <div className="text-sm font-semibold text-slate-900">
                    Tren Realisasi Biaya Sewa Eksternal (6 Bulan)
                  </div>
                  <div className="text-xs text-slate-500">
                    Perbandingan komponen biaya sewa unit vs operasional perjalanan per bulan keberangkatan
                  </div>
                </div>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ext.monthlyExternalCosts}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        tickFormatter={(v) => `${Math.round(Number(v || 0) / 1000000)}jt`}
                      />
                      <Tooltip formatter={(val) => formatIdr(Number(val || 0))} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="rental" stackId="ext" name="Biaya Sewa Unit" fill="#1755CE" />
                      <Bar
                        dataKey="operational"
                        stackId="ext"
                        name="Tol, Parkir, Portal & Makan"
                        fill="#0F766E"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <div className="mb-3">
                  <div className="text-sm font-semibold text-slate-900">
                    Realisasi Biaya Sewa Eksternal per Unit / Departemen
                  </div>
                  <div className="text-xs text-slate-500">
                    Akumulasi pengeluaran sewa bus &amp; kendaraan eksternal per unit sekolah
                  </div>
                </div>
                {ext.byDepartment.length === 0 ? (
                  <div className="h-60 flex items-center justify-center text-xs text-slate-400 text-center px-4">
                    Belum ada data realisasi biaya per unit pada cakupan status yang dipilih.
                  </div>
                ) : (
                  <div className="h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={ext.byDepartment}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="department_code" tick={{ fontSize: 11 }} />
                        <YAxis
                          tick={{ fontSize: 11 }}
                          tickFormatter={(v) => `${Math.round(Number(v || 0) / 1000000)}jt`}
                        />
                        <Tooltip formatter={(val) => formatIdr(Number(val || 0))} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="rental_cost" stackId="dept" name="Biaya Sewa" fill="#1755CE" />
                        <Bar
                          dataKey="extra_cost"
                          stackId="dept"
                          name="Biaya Operasional"
                          fill="#F59E0B"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Cost Component & Vendor Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 rounded-xl border border-slate-200 p-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
                  Komposisi Komponen Biaya Sewa &amp; Operasional
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {ext.byCostComponent.map((comp) => (
                    <div key={comp.name} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="truncate">{comp.name}</span>
                        <span className="font-semibold text-slate-700 tabular-nums">{comp.percentage}%</span>
                      </div>
                      <div className="mt-1 text-xs font-bold text-slate-900 tabular-nums">
                        {formatIdr(comp.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-xl border border-slate-200 p-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
                  Ringkasan Realisasi per Vendor Terlaksana
                </div>
                {ext.byVendor.length === 0 ? (
                  <div className="text-xs text-slate-400">Belum ada vendor dengan realisasi order terlaksana.</div>
                ) : (
                  <div className="space-y-2">
                    {ext.byVendor.map((v) => (
                      <div
                        key={v.vendor_name}
                        className="flex items-center justify-between text-xs border-b border-slate-100 pb-1.5 last:border-b-0 last:pb-0"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="font-medium text-slate-900 truncate">{v.vendor_name}</div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            {v.order_count} order · {v.unit_count} unit
                          </div>
                        </div>
                        <div className="font-semibold text-slate-900 tabular-nums shrink-0">
                          {formatIdr(v.total_cost)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Recent Executed External Rentals Table */}
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 px-4 py-3 border-b border-slate-200">
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    Daftar Order Sewa Bus &amp; Kendaraan Eksternal Terlaksana
                  </div>
                  <div className="text-xs text-slate-500">
                    Menampilkan maksimal 8 order terbaru sesuai filter status pelaksanaan
                  </div>
                </div>
                <Button variant="outline" size="sm" asChild className="bg-white">
                  <Link to="/bookings/approval">Lihat di Approval Center</Link>
                </Button>
              </div>
              {ext.recentExecutedExternal.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500 space-y-2">
                  <div>
                    Belum ada order sewa bus/eksternal yang berstatus{' '}
                    {extScope === 'completed_only'
                      ? 'Selesai.'
                      : extScope === 'all_active'
                        ? 'aktif (selain Draft/Ditolak/Dibatalkan).'
                        : 'Disetujui, Vendor Dipilih, Dipesan, Dalam Perjalanan, atau Selesai.'}
                  </div>
                  {ext.pendingExternalCount > 0 && extScope !== 'all_active' && (
                    <div className="text-xs text-slate-500">
                      Terdapat {ext.pendingExternalCount} pengajuan eksternal dalam tahap penawaran/review.{' '}
                      <button
                        type="button"
                        onClick={() => setExtScope('all_active')}
                        className="font-semibold text-[#1755CE] underline hover:no-underline"
                      >
                        Tampilkan Semua Order Aktif
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-white text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5 font-medium">No. Order</th>
                        <th className="px-4 py-2.5 font-medium">Kegiatan &amp; Unit</th>
                        <th className="px-4 py-2.5 font-medium">Vendor &amp; Armada</th>
                        <th className="px-4 py-2.5 font-medium text-right">Biaya Sewa</th>
                        <th className="px-4 py-2.5 font-medium text-right">Tol/Parkir/Portal/Makan</th>
                        <th className="px-4 py-2.5 font-medium text-right">Realisasi (vs Estimasi)</th>
                        <th className="px-4 py-2.5 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ext.recentExecutedExternal.map((row) => (
                        <tr key={row.booking_id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-mono font-medium text-slate-800 tabular-nums whitespace-nowrap">
                            <div>{row.booking_number}</div>
                            <div className="text-[11px] font-sans text-slate-400">
                              {formatDateTimeWib(row.departure_at)}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900">{row.activity_name}</div>
                            <div className="text-[11px] text-slate-500">
                              {row.department_code} — {row.department_name}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-800">{row.vendor_name}</div>
                            <div className="text-[11px] text-slate-500">
                              {row.unit_count} unit · {row.vehicle_choice}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-slate-800 tabular-nums whitespace-nowrap">
                            {formatIdr(row.rental_cost)}
                          </td>
                          <td className="px-4 py-3 text-right text-slate-600 tabular-nums whitespace-nowrap">
                            {formatIdr(row.extra_cost)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                            <div className="font-bold text-slate-900">{formatIdr(row.realized_cost)}</div>
                            {row.estimated_budget > 0 && (
                              <div className="text-[11px] text-slate-400">
                                Est: {formatIdr(row.estimated_budget)}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <StatusLabel status={row.status} />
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
      })()}

      {/* Vehicle Repair Analysis & Frequent Repair Vehicles */}
      {data.repairAnalysis && (
        <RepairAnalysisSection analysis={data.repairAnalysis} showFleetLink />
      )}

      {/* Recent Bookings & Fleet Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Antrean Pengajuan Kendaraan Terbaru</CardTitle>
              <CardDescription>Internal sekolah & sewa kendaraan eksternal</CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/bookings/approval">
                Approval Center <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">No.</th>
                  <th className="px-5 py-3 font-medium">Kegiatan & Pemohon</th>
                  <th className="px-5 py-3 font-medium">Berangkat</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.lists.recentBookings.map((b) => (
                  <tr key={b.booking_id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-mono text-xs text-slate-700 tabular-nums">
                      {b.booking_number}
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">{b.activity_name}</div>
                      <div className="text-xs text-slate-500">
                        {b.requester_name} · {b.booking_kind === 'INTERNAL' ? 'Internal' : 'Eksternal'}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600 tabular-nums">
                      {formatDateTimeWib(b.departure_at)}
                    </td>
                    <td className="px-5 py-3">
                      <StatusLabel status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Aktivitas Armada Terkini</CardTitle>
              <CardDescription>Jejak inspeksi, penggunaan, perbaikan & blokir</CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/transportation/history">Semua</Link>
            </Button>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {data.lists.recentActivity.map((item) => (
              <div key={item.history_id} className="p-4 flex items-start gap-3">
                <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 shrink-0">
                  {item.activity_type === 'Inspeksi' ? (
                    <ClipboardCheck className="h-4 w-4" />
                  ) : item.activity_type === 'Penggunaan' ? (
                    <Truck className="h-4 w-4" />
                  ) : (
                    <FileText className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-slate-900">{item.activity_type}</div>
                  <div className="text-xs text-slate-600 mt-0.5 leading-relaxed">{item.summary}</div>
                  <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
                    {formatDateTimeWib(item.occurred_at)} · {item.actor_name}
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
