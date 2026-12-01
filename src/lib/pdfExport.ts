import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  Booking,
  Expense,
  ExternalBudgetAttachment,
  Inspection,
  OrderPerformanceReport,
  Vehicle,
} from '../../shared/types.ts';
import { formatDateTimeWib, formatDateWib, formatDurationMinutes, formatIdr } from './utils.ts';

export interface EnrichedBookingForPdf extends Booking {
  department_name?: string;
  requested_vehicle_type_name?: string;
  allocated_vehicles_summary?: { vehicle_name: string; plate_number: string }[];
  allocated_drivers_summary?: { full_name: string; phone: string }[];
  selected_vendor_name?: string;
}

export function exportBookingSlipPdf(booking: EnrichedBookingForPdf) {
  const doc = new jsPDF();

  doc.setFillColor(23, 85, 206);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text('SEKOLAH LAZUARDI', 14, 12);
  doc.setFontSize(10);
  doc.text('Bukti Pemesanan Kendaraan & Transportasi (TIME)', 14, 19);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.text(`Nomor Pengajuan: ${booking.booking_number}`, 14, 38);
  doc.setFontSize(10);
  doc.text(`Status Saat Ini: ${booking.status}`, 14, 44);
  doc.text(`Jenis Layanan: ${booking.booking_kind === 'INTERNAL' ? 'Kendaraan Operasional Sekolah' : 'Sewa Bus / Kendaraan Eksternal'}`, 14, 50);

  const rows: [string, string][] = [
    ['Pemohon', `${booking.requester_name} (${booking.requester_email})`],
    ['Unit / Departemen', booking.department_name || '-'],
    ['Nama Kegiatan', booking.activity_name],
    ['Tujuan Penggunaan', booking.purpose || '-'],
    ['Lokasi Keberangkatan', booking.departure_location || '-'],
    ['Lokasi Tujuan', booking.destination_location || '-'],
    ['Waktu Berangkat', formatDateTimeWib(booking.departure_at)],
    ['Waktu Kembali', formatDateTimeWib(booking.return_at)],
    ['Jumlah Penumpang', `${booking.passenger_count} orang`],
    ['Penanggung Jawab / Kontak', `${booking.pic_name} (${booking.contact_phone || '-'})`],
  ];

  if (booking.booking_kind === 'INTERNAL') {
    const vehText =
      booking.allocated_vehicles_summary && booking.allocated_vehicles_summary.length > 0
        ? booking.allocated_vehicles_summary.map((v) => `${v.vehicle_name} (${v.plate_number})`).join(', ')
        : 'Belum dialokasikan';
    const drvText =
      booking.allocated_drivers_summary && booking.allocated_drivers_summary.length > 0
        ? booking.allocated_drivers_summary.map((d) => `${d.full_name} (${d.phone})`).join(', ')
        : booking.needs_driver
        ? 'Menunggu penugasan pengemudi'
        : 'Tanpa pengemudi sekolah';
    rows.push(['Kendaraan Dialokasikan', vehText]);
    rows.push(['Pengemudi Bertugas', drvText]);
  } else {
    rows.push(['Jenis & Jumlah Unit Sewa', `${booking.external_unit_count} x ${booking.external_vehicle_type}`]);
    rows.push(['Vendor Terpilih', booking.selected_vendor_name || booking.external_budget_attachment?.vendor_name || 'Belum ditetapkan']);
  }

  autoTable(doc, {
    startY: 56,
    head: [['Informasi Pemesanan', 'Detail']],
    body: rows,
    headStyles: { fillColor: [23, 85, 206] },
    styles: { fontSize: 9, cellPadding: 3 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 160;
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Dicetak pada ${formatDateTimeWib(new Date().toISOString())} · Disetujui oleh: ${booking.approved_by || 'General Affairs'}`, 14, finalY + 12);

  doc.save(`${booking.booking_number}_Bukti_Pemesanan.pdf`);
}

export function exportExternalBudgetAttachmentPdf(
  booking: EnrichedBookingForPdf,
  attachmentInput?: ExternalBudgetAttachment
) {
  const att = attachmentInput || booking.external_budget_attachment;
  if (!att) return;

  const doc = new jsPDF();

  // Official Blue Header
  doc.setFillColor(23, 85, 206);
  doc.rect(0, 0, 210, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('SEKOLAH LAZUARDI', 14, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('LAMPIRAN PENGAJUAN ANGGARAN SEWA BUS / KENDARAAN EKSTERNAL', 14, 19);
  doc.setFontSize(8.5);
  doc.text(`Nomor Order: ${booking.booking_number}  |  Dicetak: ${formatDateTimeWib(new Date().toISOString())}`, 14, 25);

  // Section 1: Informasi Kegiatan & Pemohon
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('A. INFORMASI KEGIATAN & PEMOHON', 14, 38);

  autoTable(doc, {
    startY: 41,
    body: [
      ['Unit / Departemen', booking.department_name || '-', 'Pemohon / PIC', `${booking.requester_name} (${booking.contact_phone || '-'})`],
      ['Nama Kegiatan', booking.activity_name, 'Tujuan Kegiatan', booking.purpose || '-'],
      ['Rute Perjalanan', `${booking.departure_location} -> ${booking.destination_location}`, 'Peserta', `${booking.passenger_count} orang (${booking.student_count} siswa + ${booking.companion_count} pendamping)`],
      ['Waktu Berangkat', formatDateTimeWib(booking.departure_at), 'Waktu Kembali', formatDateTimeWib(booking.return_at)],
    ],
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [15, 23, 42] },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 33 },
      1: { cellWidth: 60 },
      2: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 32 },
      3: { cellWidth: 55 },
    },
  });

  const afterActivityY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 95;

  // Section 2: Pilihan Kendaraan & Catatan Admin GA
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('B. PILIHAN KENDARAAN & CATATAN PENAWARAN VENDOR', 14, afterActivityY + 8);

  autoTable(doc, {
    startY: afterActivityY + 11,
    body: [
      ['Vendor Penyedia', att.vendor_name || booking.selected_vendor_name || '-'],
      ['Pilihan Kendaraan Digunakan', `${att.vehicle_choice} (Kapasitas ${att.vehicle_capacity} kursi · Tahun ${att.vehicle_year})`],
      ['Jumlah Unit Disewa', `${att.unit_count} unit bis / kendaraan`],
      ['Catatan Pilihan & Pertimbangan GA', att.admin_notes || '-'],
    ],
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.8, textColor: [15, 23, 42] },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 55 },
      1: { cellWidth: 125 },
    },
  });

  const afterVehicleY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 140;

  // Section 3: Rincian Anggaran Biaya (sesuai jumlah unit/bis)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`C. RINCIAN PENGAJUAN ANGGARAN BIAYA (${att.unit_count} UNIT / BIS)`, 14, afterVehicleY + 8);

  const unitCount = Math.max(1, Number(att.unit_count || 1));
  const rentalUnit = Number(att.rental_price_per_unit || 0);
  const tollUnit = Number(att.toll_cost_per_unit || 0);
  const parkingUnit = Number(att.parking_cost_per_unit || 0);
  const portalUnit = Number(att.portal_cost_per_unit || 0);
  const lunchUnit = Number(att.lunch_cost_per_unit || 0);

  const totalRental = rentalUnit * unitCount;
  const totalToll = tollUnit * unitCount;
  const totalParking = parkingUnit * unitCount;
  const totalPortal = portalUnit * unitCount;
  const totalLunch = lunchUnit * unitCount;
  const grandTotal = totalRental + totalToll + totalParking + totalPortal + totalLunch;

  autoTable(doc, {
    startY: afterVehicleY + 11,
    head: [['No', 'Komponen Biaya', 'Biaya per Bis / Unit', 'Jumlah Sewa', 'Subtotal (IDR)']],
    body: [
      ['1', `Biaya Sewa Kendaraan (${att.vehicle_choice})`, formatIdr(rentalUnit), `${unitCount} unit`, formatIdr(totalRental)],
      ['2', 'Biaya Tol (PP / Rute Kegiatan)', formatIdr(tollUnit), `${unitCount} unit`, formatIdr(totalToll)],
      ['3', 'Biaya Parkir Lokasi / Wisata', formatIdr(parkingUnit), `${unitCount} unit`, formatIdr(totalParking)],
      ['4', 'Biaya Portal / Retribusi Kawasan', formatIdr(portalUnit), `${unitCount} unit`, formatIdr(totalPortal)],
      ['5', 'Biaya Makan Siang Kru / Pengemudi', formatIdr(lunchUnit), `${unitCount} unit`, formatIdr(totalLunch)],
    ],
    foot: [['', 'TOTAL PENGAJUAN ANGGARAN', '', `${unitCount} unit`, formatIdr(grandTotal)]],
    headStyles: { fillColor: [23, 85, 206], textColor: 255, fontSize: 8.5 },
    footStyles: { fillColor: [239, 246, 255], textColor: [15, 23, 42], fontStyle: 'bold', fontSize: 9.5 },
    styles: { fontSize: 8.5, cellPadding: 2.8, textColor: [15, 23, 42] },
    columnStyles: {
      0: { halign: 'center', cellWidth: 12 },
      1: { cellWidth: 66 },
      2: { halign: 'right', cellWidth: 38 },
      3: { halign: 'center', cellWidth: 24 },
      4: { halign: 'right', fontStyle: 'bold', cellWidth: 40 },
    },
  });

  let sigY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 205) + 10;
  if (sigY > 235) {
    doc.addPage();
    sigY = 20;
  }

  // Section 4: Blok Otorisasi Admin & Persetujuan Manajemen
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, sigY, 86, 48, 2, 2, 'FD');
  doc.roundedRect(110, sigY, 86, 48, 2, 2, 'FD');

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Diotorisasi Oleh (General Affairs Admin):', 18, sigY + 6);
  doc.text('Mengetahui / Menyetujui (Atasan / Manajemen):', 114, sigY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(
    `Tanggal: ${att.authorized_at ? formatDateTimeWib(att.authorized_at) : formatDateTimeWib(new Date().toISOString())}`,
    18,
    sigY + 11
  );
  doc.text('Tanggal: ................................................', 114, sigY + 11);

  if (att.signature_data_url && /^data:image\/(png|jpeg|jpg);base64,/i.test(att.signature_data_url)) {
    try {
      const format = att.signature_data_url.includes('image/jpeg') || att.signature_data_url.includes('image/jpg') ? 'JPEG' : 'PNG';
      doc.addImage(att.signature_data_url, format, 22, sigY + 13, 56, 18.6);
    } catch {
      doc.setTextColor(148, 163, 184);
      doc.text('[Tanda tangan digital terlampir]', 22, sigY + 24);
    }
  } else {
    doc.setTextColor(148, 163, 184);
    doc.text('[Belum ada tanda tangan digital]', 22, sigY + 24);
  }

  doc.setDrawColor(148, 163, 184);
  doc.line(18, sigY + 34, 96, sigY + 34);
  doc.line(114, sigY + 34, 192, sigY + 34);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(att.authorized_by_name || 'Administrator GA', 18, sigY + 39);
  doc.text('( ........................................... )', 114, sigY + 39);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`${att.authorized_by_role || 'GA Admin'} · ${att.authorized_by_email || ''}`, 18, sigY + 44);
  doc.text('Pimpinan Sekolah / Manajemen Keuangan', 114, sigY + 44);

  doc.save(`${booking.booking_number}_Lampiran_Anggaran_Bus.pdf`);
}

export function exportInspectionPdf(inspection: Inspection, vehicleName: string) {
  const doc = new jsPDF();
  doc.setFillColor(23, 85, 206);
  doc.rect(0, 0, 210, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text('LAPORAN INSPEKSI KENDARAAN SEKOLAH LAZUARDI', 14, 12);
  doc.setFontSize(9);
  doc.text(`No. Inspeksi: ${inspection.inspection_number} · Tanggal: ${formatDateTimeWib(inspection.inspected_at)}`, 14, 19);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.text(`Kendaraan: ${vehicleName} (${inspection.plate_number})`, 14, 35);
  doc.text(`Jenis: ${inspection.inspection_type} · Pemeriksa: ${inspection.inspector_name} · Odometer: ${inspection.odometer.toLocaleString('id-ID')} km`, 14, 41);
  doc.text(`Hasil Evaluasi: ${inspection.result}${inspection.triggered_block ? ' [BLOKIR OPERASIONAL AKTIF]' : ''}`, 14, 47);

  autoTable(doc, {
    startY: 53,
    head: [['Kategori', 'Item Pemeriksaan', 'Kritis', 'Hasil', 'Catatan']],
    body: inspection.items.map((item) => [
      item.category,
      item.label,
      item.is_critical ? 'Ya' : 'Tidak',
      item.value,
      item.notes || '-',
    ]),
    headStyles: { fillColor: [23, 85, 206] },
    styles: { fontSize: 8, cellPadding: 2.5 },
  });

  doc.save(`${inspection.inspection_number}_${inspection.plate_number.replace(/\s+/g, '_')}.pdf`);
}

export function exportExpensesExcel(expenses: Expense[], vehicles: Vehicle[]) {
  const vehMap = new Map(vehicles.map((v) => [v.vehicle_id, v]));
  const rows = expenses.map((e) => {
    const v = vehMap.get(e.vehicle_id);
    return {
      Tanggal: e.expense_date,
      'No. Polisi': v?.plate_number || '-',
      Kendaraan: v?.vehicle_name || '-',
      Kategori: e.category,
      Deskripsi: e.description,
      'Bengkel / Vendor': e.vendor_name,
      'Nominal (IDR)': Number(e.amount || 0),
      Sumber: e.reference_type,
      Catatan: e.notes,
    };
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Biaya Operasional');
  XLSX.writeFile(wb, `TIME_Biaya_Operasional_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportExpensesPdf(expenses: Expense[], vehicles: Vehicle[]) {
  const vehMap = new Map(vehicles.map((v) => [v.vehicle_id, v]));
  const doc = new jsPDF('landscape');
  doc.setFillColor(23, 85, 206);
  doc.rect(0, 0, 297, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.text('LAPORAN BIAYA OPERASIONAL ARMADA — SEKOLAH LAZUARDI', 14, 14);

  autoTable(doc, {
    startY: 28,
    head: [['Tanggal', 'Kendaraan', 'Kategori', 'Deskripsi', 'Vendor/Bengkel', 'Jumlah']],
    body: expenses.map((e) => {
      const v = vehMap.get(e.vehicle_id);
      return [
        formatDateWib(e.expense_date),
        v ? `${v.plate_number} — ${v.vehicle_name}` : '-',
        e.category,
        e.description,
        e.vendor_name || '-',
        formatIdr(e.amount),
      ];
    }),
    headStyles: { fillColor: [23, 85, 206] },
    styles: { fontSize: 8 },
  });

  doc.save(`TIME_Laporan_Biaya_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export interface ExternalCostRecapDeptRow {
  department_id: string;
  department_code: string;
  department_name: string;
  order_count: number;
  total_units_rented: number;
  total_rental_cost: number;
  total_toll_cost: number;
  total_parking_cost: number;
  total_portal_cost: number;
  total_lunch_cost: number;
  total_extra_cost: number;
  total_estimated_budget: number;
  total_realized_cost: number;
}

export interface ExternalCostRecapOrderRow {
  booking_id: string;
  booking_number: string;
  activity_name: string;
  department_code: string;
  department_name: string;
  departure_at: string;
  status: string;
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
}

export function exportExternalCostRecapExcel(
  deptRows: ExternalCostRecapDeptRow[],
  orderRows: ExternalCostRecapOrderRow[],
  unitLabel: string
) {
  const wb = XLSX.utils.book_new();

  const summarySheetRows = deptRows.map((d) => ({
    'Kode Unit': d.department_code,
    'Unit / Departemen': d.department_name,
    'Jumlah Order': d.order_count,
    'Jumlah Bis / Unit': d.total_units_rented,
    'Biaya Sewa (IDR)': d.total_rental_cost,
    'Biaya Tol (IDR)': d.total_toll_cost,
    'Biaya Parkir (IDR)': d.total_parking_cost,
    'Biaya Portal (IDR)': d.total_portal_cost,
    'Biaya Makan Siang (IDR)': d.total_lunch_cost,
    'Total Estimasi Anggaran (IDR)': d.total_estimated_budget,
    'Total Biaya Realisasi (IDR)': d.total_realized_cost,
  }));
  const wsSummary = XLSX.utils.json_to_sheet(summarySheetRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Rekap per Unit');

  const detailSheetRows = orderRows.map((r) => ({
    'No. Order': r.booking_number,
    'Unit / Departemen': r.department_name,
    'Nama Kegiatan': r.activity_name,
    'Tanggal Berangkat': formatDateTimeWib(r.departure_at),
    Vendor: r.vendor_name,
    'Pilihan Kendaraan': r.vehicle_choice,
    'Jumlah Unit': r.unit_count,
    'Sewa Kendaraan (IDR)': r.rental_cost,
    'Biaya Tol (IDR)': r.toll_cost,
    'Biaya Parkir (IDR)': r.parking_cost,
    'Biaya Portal (IDR)': r.portal_cost,
    'Biaya Makan Siang (IDR)': r.lunch_cost,
    'Estimasi Anggaran (IDR)': r.estimated_budget,
    'Total Realisasi (IDR)': r.realized_cost,
    Status: r.status,
  }));
  const wsDetail = XLSX.utils.json_to_sheet(detailSheetRows);
  XLSX.utils.book_append_sheet(wb, wsDetail, 'Rincian Order Eksternal');

  const safeUnit = unitLabel.replace(/[^a-zA-Z0-9_-]+/g, '_');
  XLSX.writeFile(
    wb,
    `TIME_Rekap_Biaya_Bus_Eksternal_${safeUnit}_${new Date().toISOString().slice(0, 10)}.xlsx`
  );
}

export function exportExternalCostRecapPdf(
  deptRows: ExternalCostRecapDeptRow[],
  orderRows: ExternalCostRecapOrderRow[],
  unitLabel: string
) {
  const doc = new jsPDF('landscape');
  doc.setFillColor(23, 85, 206);
  doc.rect(0, 0, 297, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('REKAPITULASI BIAYA PENGGUNAAN BUS & KENDARAAN EKSTERNAL', 14, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `Sekolah Lazuardi (TIME) · Filter Unit: ${unitLabel} · Dicetak: ${formatDateTimeWib(new Date().toISOString())}`,
    14,
    19
  );

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('A. REKAPITULASI BIAYA PER UNIT / DEPARTEMEN', 14, 34);

  const totals = deptRows.reduce(
    (acc, d) => ({
      orders: acc.orders + d.order_count,
      units: acc.units + d.total_units_rented,
      rental: acc.rental + d.total_rental_cost,
      toll: acc.toll + d.total_toll_cost,
      parking: acc.parking + d.total_parking_cost,
      portal: acc.portal + d.total_portal_cost,
      lunch: acc.lunch + d.total_lunch_cost,
      realized: acc.realized + d.total_realized_cost,
    }),
    { orders: 0, units: 0, rental: 0, toll: 0, parking: 0, portal: 0, lunch: 0, realized: 0 }
  );

  autoTable(doc, {
    startY: 37,
    head: [['Kode', 'Unit / Departemen', 'Order', 'Bis/Unit', 'Biaya Sewa', 'Tol', 'Parkir', 'Portal', 'Makan Siang', 'Total Biaya']],
    body: deptRows.map((d) => [
      d.department_code,
      d.department_name,
      String(d.order_count),
      String(d.total_units_rented),
      formatIdr(d.total_rental_cost),
      formatIdr(d.total_toll_cost),
      formatIdr(d.total_parking_cost),
      formatIdr(d.total_portal_cost),
      formatIdr(d.total_lunch_cost),
      formatIdr(d.total_realized_cost),
    ]),
    foot: [
      [
        '',
        'TOTAL KESELURUHAN',
        String(totals.orders),
        String(totals.units),
        formatIdr(totals.rental),
        formatIdr(totals.toll),
        formatIdr(totals.parking),
        formatIdr(totals.portal),
        formatIdr(totals.lunch),
        formatIdr(totals.realized),
      ],
    ],
    headStyles: { fillColor: [23, 85, 206], fontSize: 8 },
    footStyles: { fillColor: [239, 246, 255], textColor: [15, 23, 42], fontStyle: 'bold', fontSize: 8.5 },
    styles: { fontSize: 8, cellPadding: 2.3 },
    columnStyles: {
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right' },
      8: { halign: 'right' },
      9: { halign: 'right', fontStyle: 'bold' },
    },
  });

  const afterDeptY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 90) + 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('B. RINCIAN ORDER BUS & KENDARAAN EKSTERNAL', 14, afterDeptY);

  autoTable(doc, {
    startY: afterDeptY + 3,
    head: [['No. Order', 'Unit', 'Kegiatan & Jadwal', 'Vendor & Armada', 'Sewa', 'Operasional*', 'Total Realisasi', 'Status']],
    body: orderRows.map((r) => [
      r.booking_number,
      r.department_code,
      `${r.activity_name}\n${formatDateTimeWib(r.departure_at)}`,
      `${r.vendor_name}\n${r.unit_count} x ${r.vehicle_choice}`,
      formatIdr(r.rental_cost),
      formatIdr(r.extra_cost),
      formatIdr(r.realized_cost),
      r.status,
    ]),
    headStyles: { fillColor: [23, 85, 206], fontSize: 8 },
    styles: { fontSize: 7.5, cellPadding: 2.2 },
    columnStyles: {
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right', fontStyle: 'bold' },
    },
  });

  const finalY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 170) + 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('*Operasional mencakup Tol, Parkir, Portal, dan Makan Siang Kru. Order berstatus Ditolak/Dibatalkan tidak dihitung dalam total rekapitulasi.', 14, Math.min(finalY, 200));

  const safeUnit = unitLabel.replace(/[^a-zA-Z0-9_-]+/g, '_');
  doc.save(`TIME_Rekap_Biaya_Bus_Eksternal_${safeUnit}_${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportOrderPerformanceExcel(
  report: OrderPerformanceReport,
  unitLabel: string
) {
  const wb = XLSX.utils.book_new();
  const s = report.summary;

  const summaryRows = [
    { Indikator: 'Filter Unit / Departemen', Nilai: unitLabel },
    { Indikator: 'Target SLA Respon Awal GA', Nilai: `<= ${report.sla_target_response_hours} jam` },
    { Indikator: 'Target SLA Penyiapan / Penjadwalan', Nilai: `<= ${report.sla_target_process_hours} jam` },
    { Indikator: 'Total Order Diajukan (Non-Draft)', Nilai: s.total_submitted },
    { Indikator: 'Order Sudah Direspon GA', Nilai: s.responded_count },
    { Indikator: 'Order Menunggu Respon GA', Nilai: s.pending_response_count },
    { Indikator: 'Order Selesai (Selesai)', Nilai: s.completed_count },
    { Indikator: 'Order Masih Dalam Proses', Nilai: s.in_progress_count },
    { Indikator: 'Order Ditolak', Nilai: s.rejected_count },
    { Indikator: 'Order Dibatalkan', Nilai: s.cancelled_count },
    { Indikator: 'Tingkat Respon GA (%)', Nilai: `${s.response_rate_pct}%` },
    { Indikator: 'Kepatuhan SLA Respon <= 24 Jam (%)', Nilai: `${s.sla_response_rate_pct}%` },
    { Indikator: 'Tingkat Penyelesaian Order (%)', Nilai: `${s.completion_rate_pct}%` },
    { Indikator: 'Kesiapan Sebelum Berangkat (%)', Nilai: `${s.on_time_departure_rate_pct}%` },
    { Indikator: 'Rata-rata Waktu Respon Awal GA', Nilai: formatDurationMinutes(s.avg_response_minutes) },
    { Indikator: 'Median Waktu Respon Awal GA', Nilai: formatDurationMinutes(s.median_response_minutes) },
    { Indikator: 'Rata-rata Waktu Penyiapan / Penjadwalan', Nilai: formatDurationMinutes(s.avg_processing_minutes) },
    { Indikator: 'Rata-rata Waktu Penyelesaian Total (Selesai)', Nilai: formatDurationMinutes(s.avg_completion_minutes) },
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Ringkasan Kinerja');

  const deptRows = report.byDepartment.map((d) => ({
    'Kode Unit': d.department_code,
    'Unit / Departemen': d.department_name,
    'Total Order': d.total_submitted,
    'Sudah Direspon': d.responded_count,
    'Menunggu Respon': d.pending_response_count,
    'Order Selesai': d.completed_count,
    'Dalam Proses': d.in_progress_count,
    Ditolak: d.rejected_count,
    Dibatalkan: d.cancelled_count,
    'Kepatuhan SLA Respon (%)': d.sla_response_rate_pct,
    'Tingkat Penyelesaian (%)': d.completion_rate_pct,
    'Rata-rata Respon': formatDurationMinutes(d.avg_response_minutes),
    'Rata-rata Penyiapan': formatDurationMinutes(d.avg_processing_minutes),
    'Rata-rata Penyelesaian': formatDurationMinutes(d.avg_completion_minutes),
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(deptRows), 'Kinerja per Unit');

  const orderRows = report.orders.map((o) => ({
    'No. Order': o.booking_number,
    Jenis: o.booking_kind === 'INTERNAL' ? 'Internal Sekolah' : 'Bus / Eksternal',
    'Kode Unit': o.department_code,
    'Unit / Departemen': o.department_name,
    Kegiatan: o.activity_name,
    Pemohon: o.requester_name,
    'Waktu Diajukan': formatDateTimeWib(o.submitted_at),
    'Jadwal Berangkat': formatDateTimeWib(o.departure_at),
    'Respon Pertama GA': o.first_response_at ? formatDateTimeWib(o.first_response_at) : 'Belum direspon',
    'Admin Responden': o.first_responder_name || '-',
    'Durasi Respon': formatDurationMinutes(o.response_minutes),
    'Status SLA Respon': o.response_sla_label,
    'Durasi Penyiapan / Jadwal': formatDurationMinutes(o.processing_minutes),
    'Siap Sebelum Berangkat':
      o.ready_before_departure === null ? '-' : o.ready_before_departure ? 'Ya' : 'Terlambat',
    'Durasi Penyelesaian Total':
      o.completion_minutes !== null
        ? formatDurationMinutes(o.completion_minutes)
        : o.open_age_minutes !== null
          ? `Berjalan ${formatDurationMinutes(o.open_age_minutes)}`
          : '-',
    'Status Saat Ini': o.status,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(orderRows), 'Rincian Respon Order');

  const safeUnit = unitLabel.replace(/[^a-zA-Z0-9_-]+/g, '_');
  XLSX.writeFile(
    wb,
    `TIME_Kinerja_Respon_Order_${safeUnit}_${new Date().toISOString().slice(0, 10)}.xlsx`
  );
}

export function exportOrderPerformancePdf(
  report: OrderPerformanceReport,
  unitLabel: string
) {
  const doc = new jsPDF('landscape');
  doc.setFillColor(23, 85, 206);
  doc.rect(0, 0, 297, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('LAPORAN KINERJA RESPON & PENYELESAIAN ORDER TRANSPORTASI', 14, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    `Sekolah Lazuardi (TIME) · Filter Unit: ${unitLabel} · Target SLA Respon <= ${report.sla_target_response_hours} jam · Dicetak: ${formatDateTimeWib(new Date().toISOString())}`,
    14,
    19
  );

  const s = report.summary;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('A. RINGKASAN KINERJA RESPON & PENYELESAIAN ORDER', 14, 34);

  autoTable(doc, {
    startY: 37,
    head: [['Total Order', 'Direspon GA', 'Menunggu', 'SLA Respon <=24j', 'Rata-rata Respon', 'Rata-rata Penyiapan', 'Order Selesai', 'Rata-rata Selesai']],
    body: [
      [
        `${s.total_submitted} Order`,
        `${s.responded_count} (${s.response_rate_pct}%)`,
        `${s.pending_response_count} Order`,
        `${s.sla_response_met_count}/${s.responded_count} (${s.sla_response_rate_pct}%)`,
        formatDurationMinutes(s.avg_response_minutes),
        formatDurationMinutes(s.avg_processing_minutes),
        `${s.completed_count} (${s.completion_rate_pct}%)`,
        formatDurationMinutes(s.avg_completion_minutes),
      ],
    ],
    headStyles: { fillColor: [23, 85, 206], fontSize: 8 },
    styles: { fontSize: 8.5, cellPadding: 2.8, halign: 'center', fontStyle: 'bold' },
  });

  const afterSummaryY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 58) + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('B. REKAPITULASI KINERJA PER UNIT / DEPARTEMEN', 14, afterSummaryY);

  autoTable(doc, {
    startY: afterSummaryY + 3,
    head: [['Kode', 'Unit / Departemen', 'Order', 'Direspon', 'Menunggu', 'Selesai', 'SLA <=24j', 'Penyelesaian', 'Rata2 Respon', 'Rata2 Siap']],
    body: report.byDepartment.map((d) => [
      d.department_code,
      d.department_name,
      String(d.total_submitted),
      String(d.responded_count),
      String(d.pending_response_count),
      String(d.completed_count),
      `${d.sla_response_rate_pct}%`,
      `${d.completion_rate_pct}%`,
      formatDurationMinutes(d.avg_response_minutes),
      formatDurationMinutes(d.avg_processing_minutes),
    ]),
    headStyles: { fillColor: [23, 85, 206], fontSize: 8 },
    styles: { fontSize: 8, cellPadding: 2.2 },
    columnStyles: {
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right' },
      8: { halign: 'right' },
      9: { halign: 'right' },
    },
  });

  const afterDeptY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 110) + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('C. LOG KINERJA RESPON & PENYELESAIAN PER ORDER', 14, afterDeptY);

  autoTable(doc, {
    startY: afterDeptY + 3,
    head: [['No. Order', 'Jenis', 'Unit', 'Kegiatan & Pengajuan', 'Respon Awal GA', 'Penyiapan', 'Penyelesaian', 'Status']],
    body: report.orders.map((o) => [
      o.booking_number,
      o.booking_kind === 'INTERNAL' ? 'Internal' : 'Eksternal',
      o.department_code,
      `${o.activity_name}\nDiajukan: ${formatDateTimeWib(o.submitted_at)}`,
      o.response_minutes !== null
        ? `${formatDurationMinutes(o.response_minutes)} (${o.response_sla_met ? 'Tepat SLA' : '> 24j'})\n${o.first_responder_name || '-'}`
        : o.response_sla_label,
      formatDurationMinutes(o.processing_minutes),
      o.completion_minutes !== null
        ? formatDurationMinutes(o.completion_minutes)
        : o.open_age_minutes !== null
          ? `Berjalan ${formatDurationMinutes(o.open_age_minutes)}`
          : '-',
      o.status,
    ]),
    headStyles: { fillColor: [23, 85, 206], fontSize: 8 },
    styles: { fontSize: 7.5, cellPadding: 2.2 },
  });

  const safeUnit = unitLabel.replace(/[^a-zA-Z0-9_-]+/g, '_');
  doc.save(`TIME_Kinerja_Respon_Order_${safeUnit}_${new Date().toISOString().slice(0, 10)}.pdf`);
}


