import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bus, Download, FileSpreadsheet, Filter, RotateCcw } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';
import {
  exportExternalCostRecapExcel,
  exportExternalCostRecapPdf,
  ExternalCostRecapDeptRow,
  ExternalCostRecapOrderRow,
} from '../lib/pdfExport.ts';
import { formatDateTimeWib, formatIdr } from '../lib/utils.ts';
import { OrderPerformanceReport } from '../../shared/types.ts';
import { OrderPerformanceSection } from '../components/OrderPerformanceSection.tsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card.tsx';
import { Button } from '../components/ui/button.tsx';
import { Select } from '../components/ui/input.tsx';
import { StatusLabel } from '../components/ui/status-label.tsx';

interface DepartmentOption {
  department_id: string;
  department_code: string;
  department_name: string;
}

interface IntegratedReportData {
  departments: DepartmentOption[];
  byDepartment: {
    department_id: string;
    department_code: string;
    department_name: string;
    internal_count: number;
    external_count: number;
    total_passengers: number;
  }[];
  vehicleUtilization: {
    vehicle_id: string;
    plate_number: string;
    vehicle_name: string;
    total_bookings: number;
    total_expense: number;
    eligibility_status: string;
    last_odometer: number;
  }[];
  externalRentalSummary: (ExternalCostRecapOrderRow & {
    department_id: string;
    has_budget_attachment: boolean;
  })[];
  externalCostByDepartment: ExternalCostRecapDeptRow[];
  costByCategory: { category: string; total: number }[];
  totalOperationalCost: number;
  totalExternalRentalCost: number;
  totalExternalEstimatedCost: number;
  orderPerformanceReport?: OrderPerformanceReport;
}

export function ReportsPage() {
  const [selectedUnitId, setSelectedUnitId] = useState<string>('ALL');
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [data, setData] = useState<IntegratedReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadReport = useCallback(async (unitId: string) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = unitId && unitId !== 'ALL' ? `?department_id=${encodeURIComponent(unitId)}` : '';
      const res = await apiRequest<IntegratedReportData>(`/api/reports/integrated${qs}`);
      setData(res);
      if (res.departments && res.departments.length > 0) {
        setDepartments(res.departments);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyusun laporan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReport(selectedUnitId);
  }, [loadReport, selectedUnitId]);

  const selectedUnitLabel = useMemo(() => {
    if (selectedUnitId === 'ALL') return 'Semua Unit / Departemen';
    const dept = departments.find((d) => d.department_id === selectedUnitId);
    return dept ? `${dept.department_code} — ${dept.department_name}` : 'Unit Terpilih';
  }, [departments, selectedUnitId]);

  const recapTotals = useMemo(() => {
    const rows = data?.externalCostByDepartment || [];
    return rows.reduce(
      (acc, d) => ({
        orderCount: acc.orderCount + d.order_count,
        unitsRented: acc.unitsRented + d.total_units_rented,
        rental: acc.rental + d.total_rental_cost,
        toll: acc.toll + d.total_toll_cost,
        parking: acc.parking + d.total_parking_cost,
        portal: acc.portal + d.total_portal_cost,
        lunch: acc.lunch + d.total_lunch_cost,
        extra: acc.extra + d.total_extra_cost,
        estimated: acc.estimated + d.total_estimated_budget,
        realized: acc.realized + d.total_realized_cost,
      }),
      {
        orderCount: 0,
        unitsRented: 0,
        rental: 0,
        toll: 0,
        parking: 0,
        portal: 0,
        lunch: 0,
        extra: 0,
        estimated: 0,
        realized: 0,
      }
    );
  }, [data]);

  const deptBookingTotals = useMemo(() => {
    const rows = data?.byDepartment || [];
    return rows.reduce(
      (acc, d) => ({
        internal: acc.internal + d.internal_count,
        external: acc.external + d.external_count,
        passengers: acc.passengers + d.total_passengers,
      }),
      { internal: 0, external: 0, passengers: 0 }
    );
  }, [data]);

  if (errorMsg) {
    return <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">{errorMsg}</div>;
  }

  if (!data && loading) {
    return <div className="p-8 text-sm text-slate-500">Menyusun laporan terintegrasi...</div>;
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      {/* Unit / Departemen Filter Toolbar */}
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-[#1755CE] shrink-0">
              <Filter className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-900">Filter Laporan Sesuai Unit / Departemen</div>
              <div className="text-[11px] text-slate-500">
                Pilih unit sekolah untuk melihat rekapitulasi biaya bus/eksternal dan kebutuhan transportasinya.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:min-w-[320px] justify-end">
            <Select
              value={selectedUnitId}
              onChange={(e) => setSelectedUnitId(e.target.value)}
              className="w-full sm:w-64 text-xs"
              aria-label="Filter sesuai unit"
            >
              <option value="ALL">Semua Unit / Departemen</option>
              {departments.map((d) => (
                <option key={d.department_id} value={d.department_id}>
                  {d.department_code} — {d.department_name}
                </option>
              ))}
            </Select>
            {selectedUnitId !== 'ALL' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedUnitId('ALL')}
                title="Reset filter unit"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Semua Unit
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Ringkasan KPI Biaya Bus & Kendaraan Eksternal */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] font-medium text-slate-500">Order Bus & Eksternal ({selectedUnitId === 'ALL' ? 'Semua Unit' : departments.find((d) => d.department_id === selectedUnitId)?.department_code || 'Unit'})</div>
            <div className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
              {recapTotals.orderCount} Order
            </div>
            <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
              Total {recapTotals.unitsRented} unit bis / kendaraan disewa
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] font-medium text-slate-500">Total Biaya Sewa Unit</div>
            <div className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
              {formatIdr(recapTotals.rental)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500">Sewa dasar armada vendor</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-[11px] font-medium text-slate-500">Tol, Parkir, Portal & Makan Siang</div>
            <div className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
              {formatIdr(recapTotals.extra)}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
              Tol {formatIdr(recapTotals.toll)} · Lainnya {formatIdr(recapTotals.extra - recapTotals.toll)}
            </div>
          </CardContent>
        </Card>
        <Card className="border-blue-200 bg-blue-50/40">
          <CardContent className="p-4">
            <div className="text-[11px] font-semibold text-[#1755CE]">Total Biaya Penggunaan Bus & Eksternal</div>
            <div className="mt-1 text-xl font-bold text-[#1755CE] tabular-nums">
              {formatIdr(recapTotals.realized)}
            </div>
            <div className="mt-0.5 text-xs text-slate-600 tabular-nums">
              Estimasi Pengajuan: {formatIdr(recapTotals.estimated)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rekapitulasi Biaya Penggunaan Bus & Kendaraan Eksternal per Unit */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Bus className="h-4 w-4 text-[#1755CE]" />
              Rekapitulasi Biaya Penggunaan Bus & Kendaraan Eksternal per Unit
            </CardTitle>
            <CardDescription>
              Akumulasi biaya sewa, tol, parkir, portal, dan makan siang kru berdasarkan catatan penawaran &amp; lampiran anggaran (tidak termasuk order berstatus Ditolak/Dibatalkan).
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                exportExternalCostRecapExcel(
                  data.externalCostByDepartment,
                  data.externalRentalSummary,
                  selectedUnitLabel
                )
              }
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
              Unduh Excel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() =>
                exportExternalCostRecapPdf(
                  data.externalCostByDepartment,
                  data.externalRentalSummary,
                  selectedUnitLabel
                )
              }
            >
              <Download className="h-3.5 w-3.5" />
              Unduh PDF
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="p-3.5">Kode</th>
                <th className="p-3.5">Unit / Departemen</th>
                <th className="p-3.5 text-right">Order</th>
                <th className="p-3.5 text-right">Bis / Unit</th>
                <th className="p-3.5 text-right">Biaya Sewa</th>
                <th className="p-3.5 text-right">Tol</th>
                <th className="p-3.5 text-right">Parkir</th>
                <th className="p-3.5 text-right">Portal</th>
                <th className="p-3.5 text-right">Makan Siang</th>
                <th className="p-3.5 text-right">Total Biaya</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.externalCostByDepartment.map((d) => (
                <tr
                  key={d.department_id}
                  onClick={() =>
                    setSelectedUnitId((prev) =>
                      prev === d.department_id ? 'ALL' : d.department_id
                    )
                  }
                  className={`cursor-pointer transition-colors hover:bg-blue-50/50 ${
                    selectedUnitId === d.department_id ? 'bg-blue-50/70' : ''
                  }`}
                  title="Klik untuk memfilter laporan unit ini"
                >
                  <td className="p-3.5 font-mono font-semibold text-[#1755CE]">{d.department_code}</td>
                  <td className="p-3.5 font-medium text-slate-900">{d.department_name}</td>
                  <td className="p-3.5 text-right tabular-nums">{d.order_count}</td>
                  <td className="p-3.5 text-right tabular-nums">{d.total_units_rented}</td>
                  <td className="p-3.5 text-right font-mono tabular-nums">{formatIdr(d.total_rental_cost)}</td>
                  <td className="p-3.5 text-right font-mono tabular-nums">{formatIdr(d.total_toll_cost)}</td>
                  <td className="p-3.5 text-right font-mono tabular-nums">{formatIdr(d.total_parking_cost)}</td>
                  <td className="p-3.5 text-right font-mono tabular-nums">{formatIdr(d.total_portal_cost)}</td>
                  <td className="p-3.5 text-right font-mono tabular-nums">{formatIdr(d.total_lunch_cost)}</td>
                  <td className="p-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                    {formatIdr(d.total_realized_cost)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 border-t border-slate-200 font-semibold text-slate-900">
              <tr>
                <td colSpan={2} className="p-3.5">
                  TOTAL ({selectedUnitId === 'ALL' ? 'SEMUA UNIT' : selectedUnitLabel})
                </td>
                <td className="p-3.5 text-right tabular-nums">{recapTotals.orderCount}</td>
                <td className="p-3.5 text-right tabular-nums">{recapTotals.unitsRented}</td>
                <td className="p-3.5 text-right font-mono tabular-nums">{formatIdr(recapTotals.rental)}</td>
                <td className="p-3.5 text-right font-mono tabular-nums">{formatIdr(recapTotals.toll)}</td>
                <td className="p-3.5 text-right font-mono tabular-nums">{formatIdr(recapTotals.parking)}</td>
                <td className="p-3.5 text-right font-mono tabular-nums">{formatIdr(recapTotals.portal)}</td>
                <td className="p-3.5 text-right font-mono tabular-nums">{formatIdr(recapTotals.lunch)}</td>
                <td className="p-3.5 text-right font-mono text-[#1755CE] tabular-nums">
                  {formatIdr(recapTotals.realized)}
                </td>
              </tr>
            </tfoot>
          </table>
        </CardContent>
      </Card>

      {/* Laporan Kinerja Respon & Penyelesaian Order */}
      {data.orderPerformanceReport && (
        <OrderPerformanceSection
          report={data.orderPerformanceReport}
          selectedUnitId={selectedUnitId}
          selectedUnitLabel={selectedUnitLabel}
          onSelectUnit={(deptId) => setSelectedUnitId(deptId)}
        />
      )}

      {/* Pemesanan per Unit / Departemen */}
      <Card>
        <CardHeader>
          <CardTitle>Laporan Pemesanan & Kebutuhan Transportasi per Unit</CardTitle>
          <CardDescription>Rekapitulasi pengajuan kendaraan internal &amp; sewa eksternal per departemen</CardDescription>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="p-3.5">Kode</th>
                <th className="p-3.5">Unit / Departemen</th>
                <th className="p-3.5 text-right">Booking Internal</th>
                <th className="p-3.5 text-right">Sewa Eksternal</th>
                <th className="p-3.5 text-right">Total Penumpang</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.byDepartment.map((d) => (
                <tr key={d.department_id}>
                  <td className="p-3.5 font-mono font-semibold text-[#1755CE]">{d.department_code}</td>
                  <td className="p-3.5 font-medium text-slate-900">{d.department_name}</td>
                  <td className="p-3.5 text-right tabular-nums">{d.internal_count}</td>
                  <td className="p-3.5 text-right tabular-nums">{d.external_count}</td>
                  <td className="p-3.5 text-right tabular-nums">{d.total_passengers}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 border-t border-slate-200 font-semibold text-slate-900">
              <tr>
                <td colSpan={2} className="p-3.5">TOTAL</td>
                <td className="p-3.5 text-right tabular-nums">{deptBookingTotals.internal}</td>
                <td className="p-3.5 text-right tabular-nums">{deptBookingTotals.external}</td>
                <td className="p-3.5 text-right tabular-nums">{deptBookingTotals.passengers}</td>
              </tr>
            </tfoot>
          </table>
        </CardContent>
      </Card>

      {/* Rincian Order Penyewaan Bus & Kendaraan Eksternal + Biaya Kategori */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>Rincian Penggunaan & Biaya Bus / Kendaraan Eksternal</CardTitle>
            <CardDescription>
              Daftar transaksi sewa bus &amp; kendaraan eksternal ({data.externalRentalSummary.length} pengajuan)
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            {data.externalRentalSummary.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Belum ada order sewa bus / kendaraan eksternal untuk unit yang dipilih.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="p-3.5">Nomor</th>
                    <th className="p-3.5">Kegiatan &amp; Unit</th>
                    <th className="p-3.5">Vendor &amp; Pilihan Armada</th>
                    <th className="p-3.5 text-right">Rincian &amp; Total Biaya</th>
                    <th className="p-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.externalRentalSummary.map((r) => (
                    <tr key={r.booking_id}>
                      <td className="p-3.5 font-mono whitespace-nowrap">{r.booking_number}</td>
                      <td className="p-3.5">
                        <div className="font-medium text-slate-900">{r.activity_name}</div>
                        <div className="text-slate-500">
                          {r.department_name} · {formatDateTimeWib(r.departure_at)}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-medium text-slate-900">{r.vendor_name}</div>
                        <div className="text-[11px] text-slate-500">
                          {r.unit_count} x {r.vehicle_choice}
                        </div>
                      </td>
                      <td className="p-3.5 text-right font-mono tabular-nums">
                        <div className="font-semibold text-slate-900">{formatIdr(r.realized_cost)}</div>
                        <div className="text-[11px] text-slate-500">
                          Sewa {formatIdr(r.rental_cost)} · Ops {formatIdr(r.extra_cost)}
                        </div>
                        <div className="text-[11px] text-slate-400">Est: {formatIdr(r.estimated_budget)}</div>
                      </td>
                      <td className="p-3.5">
                        <StatusLabel status={r.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Biaya Operasional Armada Sekolah</CardTitle>
            <CardDescription>Berdasarkan kategori pengeluaran kendaraan sekolah</CardDescription>
          </CardHeader>
          <CardContent className="p-0 divide-y divide-slate-100">
            {data.costByCategory.map((c) => (
              <div key={c.category} className="p-3.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">{c.category}</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">{formatIdr(c.total)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Utilisasi & Biaya Armada Sekolah */}
      <Card>
        <CardHeader>
          <CardTitle>Laporan Utilisasi &amp; Biaya Kendaraan Sekolah</CardTitle>
          <CardDescription>
            Total Akumulasi Biaya Operasional Armada Sekolah:{' '}
            <span className="font-semibold text-slate-900">{formatIdr(data.totalOperationalCost)}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {data.vehicleUtilization.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Tidak ada kendaraan operasional sekolah yang ditugaskan khusus ke unit ini.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="p-3.5">No. Polisi</th>
                  <th className="p-3.5">Kendaraan</th>
                  <th className="p-3.5 text-right">Odometer</th>
                  <th className="p-3.5 text-right">Jumlah Trip</th>
                  <th className="p-3.5">Kelayakan</th>
                  <th className="p-3.5 text-right">Total Biaya</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.vehicleUtilization.map((v) => (
                  <tr key={v.vehicle_id}>
                    <td className="p-3.5 font-mono font-semibold">{v.plate_number}</td>
                    <td className="p-3.5 font-medium">{v.vehicle_name}</td>
                    <td className="p-3.5 text-right font-mono tabular-nums">{v.last_odometer.toLocaleString('id-ID')} km</td>
                    <td className="p-3.5 text-right tabular-nums">{v.total_bookings}</td>
                    <td className="p-3.5">
                      <StatusLabel status={v.eligibility_status} />
                    </td>
                    <td className="p-3.5 text-right font-mono font-semibold tabular-nums">{formatIdr(v.total_expense)}</td>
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
