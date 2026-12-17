import { DataTable, TBody, TCell, TCol, THead, TRow } from '../../components/ui/Table';
import { useEffect, useMemo, useState } from 'react';
import { PageHeader, Card, Button, Field, SelectInput, DateField, todayStr } from '../../components/ui';
import { listInstansi } from '../../services/masterService';
import { laporanPegawai } from '../../services/laporanService';
import { extractError } from '../../services/apiClient';
import { useToast } from '../../contexts/ToastContext';

const HARI_LABEL = ['', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function firstDayOfMonthStr() {
  const now = todayStr();
  return `${now.slice(0, 7)}-01`;
}

function buildDateRange(dari, sampai) {
  if (!dari || !sampai) return [];
  const start = new Date(`${dari}T00:00:00`);
  const end = new Date(`${sampai}T00:00:00`);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return [];
  const [from, to] = start <= end ? [start, end] : [end, start];
  const list = [];
  const cur = new Date(from);
  let guard = 0;
  while (cur <= to && guard < 366) {
    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, '0');
    const d = String(cur.getDate()).padStart(2, '0');
    list.push(`${y}-${m}-${d}`);
    cur.setDate(cur.getDate() + 1);
    guard += 1;
  }
  return list;
}

function fmtShort(iso) {
  const d = new Date(`${iso}T00:00:00`);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
}

function fmtLong(iso) {
  if (!iso) return '-';
  const d = new Date(`${iso}T00:00:00`);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function formatPersen(hadir, total) {
  if (!total) return '0%';
  const pct = (hadir / total) * 100;
  return `${Number.isInteger(pct) ? pct : pct.toFixed(1).replace('.', ',')}%`;
}

function summarizeCell(items) {
  if (!items || items.length === 0) return { kode: '-', cls: 'text-text-muted/50' };
  let adaMasuk = false;
  let ket = null;
  for (const r of items) {
    if (String(r.jenis || '').toLowerCase() === 'masuk') adaMasuk = true;
    if (r.keterangan) ket = String(r.keterangan).toLowerCase();
  }
  if (ket === 'izin') return { kode: 'I', cls: 'text-status-warning-text font-semibold' };
  if (ket === 'sakit') return { kode: 'S', cls: 'text-status-info-text font-semibold' };
  if (ket === 'alpa') return { kode: 'A', cls: 'text-status-danger-text font-bold' };
  if (adaMasuk) return { kode: 'H', cls: 'text-status-success-text font-semibold' };
  return { kode: 'A', cls: 'text-status-danger-text font-bold' };
}

export default function RekapSuperadminPage() {
  const toast = useToast();
  const [tanggalAwal, setTanggalAwal] = useState(firstDayOfMonthStr);
  const [tanggalAkhir, setTanggalAkhir] = useState(todayStr);
  const [instansiId, setInstansiId] = useState('');
  const [instansiList, setInstansiList] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);

  useEffect(() => {
    listInstansi()
      .then((list) => setInstansiList(list || []))
      .catch((err) => toast.error(extractError(err)));
  }, []);

  async function handleTampilkan(e) {
    if (e) e.preventDefault();
    if (!tanggalAwal || !tanggalAkhir) {
      toast.error('Silakan pilih tanggal awal dan tanggal akhir.');
      return;
    }
    if (tanggalAwal > tanggalAkhir) {
      toast.error('Tanggal awal tidak boleh lebih besar dari tanggal akhir.');
      return;
    }

    setLoading(true);
    try {
      const params = {
        dari: tanggalAwal,
        sampai: tanggalAkhir,
      };
      if (instansiId) {
        params.instansi_id = instansiId;
      }
      const data = await laporanPegawai(params);
      setRows(data || []);
      setLoadedOnce(true);
      if (!data || data.length === 0) {
        toast.info('Tidak ada data rekap pada rentang tanggal tersebut.');
      }
    } catch (err) {
      setRows([]);
      toast.error(`Gagal memuat rekap: ${extractError(err)}`);
    } finally {
      setLoading(false);
    }
  }

  const instansiMap = useMemo(() => {
    const m = new Map();
    for (const inst of instansiList) {
      m.set(String(inst.id), inst.nama);
    }
    return m;
  }, [instansiList]);

  const tanggalList = useMemo(
    () => buildDateRange(tanggalAwal, tanggalAkhir),
    [tanggalAwal, tanggalAkhir]
  );

  const cellMap = useMemo(() => {
    const map = new Map();
    for (const r of rows) {
      const uid = r.user?.id ?? r.user_id;
      const key = `${uid}|${r.tanggal}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    }
    return map;
  }, [rows]);

  const rekapUsers = useMemo(() => {
    const map = new Map();
    for (const r of rows) {
      const uid = r.user?.id ?? r.user_id;
      if (!map.has(uid)) {
        const names = [];
        const addName = (nm) => {
          if (nm && !names.includes(nm)) names.push(nm);
        };
        if (Array.isArray(r.user?.instansis)) {
          for (const inst of r.user.instansis) {
            addName(inst?.nama || (inst?.id ? instansiMap.get(String(inst.id)) : ''));
          }
        }
        if (r.user?.instansi?.nama) addName(r.user.instansi.nama);
        else if (r.user?.instansi_id) addName(instansiMap.get(String(r.user.instansi_id)));
        if (r.instansi?.nama) addName(r.instansi.nama);
        else if (r.instansi_id) addName(instansiMap.get(String(r.instansi_id)));

        map.set(uid, {
          id: uid,
          nama: r.user?.name || '-',
          role: r.user?.role || '-',
          instansis: names,
          instansi: names.length > 0 ? names.join(', ') : '-',
        });
      }
    }

    return Array.from(map.values())
      .map((u) => {
        let hadir = 0;
        let izin = 0;
        let sakit = 0;
        let alpa = 0;
        for (const tgl of tanggalList) {
          const info = summarizeCell(cellMap.get(`${u.id}|${tgl}`));
          if (info.kode === 'H') hadir += 1;
          else if (info.kode === 'I') izin += 1;
          else if (info.kode === 'S') sakit += 1;
          else if (info.kode === 'A') alpa += 1;
        }
        const total = hadir + izin + sakit + alpa;
        const persen = total > 0 ? (hadir / total) * 100 : 0;
        return { ...u, hadir, izin, sakit, alpa, total, persen };
      })
      .sort((a, b) => a.nama.localeCompare(b.nama));
  }, [rows, tanggalList, cellMap, instansiMap]);

  const totals = useMemo(() => {
    const sum = rekapUsers.reduce(
      (acc, u) => ({
        hadir: acc.hadir + u.hadir,
        izin: acc.izin + u.izin,
        sakit: acc.sakit + u.sakit,
        alpa: acc.alpa + u.alpa,
      }),
      { hadir: 0, izin: 0, sakit: 0, alpa: 0 }
    );
    const totalAll = sum.hadir + sum.izin + sum.sakit + sum.alpa;
    return {
      ...sum,
      total: totalAll,
      persen: totalAll > 0 ? (sum.hadir / totalAll) * 100 : 0,
    };
  }, [rekapUsers]);

  const selectedInstansiLabel = instansiId
    ? instansiMap.get(String(instansiId)) || 'Instansi Terpilih'
    : 'Semua Instansi';

  return (
    <>
      <PageHeader
        title="Rekap Kehadiran"
        subtitle="Rekap absensi guru dan pegawai berdasarkan rentang tanggal dan instansi."
      />

      <Card className="mb-5 overflow-visible">
        <form onSubmit={handleTampilkan} className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <DateField
            label="Tanggal Awal"
            value={tanggalAwal}
            onChange={setTanggalAwal}
          />
          <DateField
            label="Tanggal Akhir"
            value={tanggalAkhir}
            onChange={setTanggalAkhir}
          />
          <Field label="Instansi">
            <SelectInput
              value={instansiId}
              onChange={(e) => setInstansiId(e.target.value)}
              placeholder="Semua instansi"
              options={instansiList.map((i) => ({ value: String(i.id), label: i.nama }))}
            />
          </Field>
          <div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Memuat...' : 'Tampilkan Rekap'}
            </Button>
          </div>
        </form>
      </Card>

      {loadedOnce && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-text-muted">
          <span className="inline-flex items-center rounded-full bg-surface px-3 py-1 ring-1 ring-border-subtle">
            Periode: <b className="ml-1 text-text-primary">{fmtLong(tanggalAwal)} — {fmtLong(tanggalAkhir)}</b>
          </span>
          <span className="inline-flex items-center rounded-full bg-surface px-3 py-1 ring-1 ring-border-subtle">
            Instansi: <b className="ml-1 text-text-primary">{selectedInstansiLabel}</b>
          </span>
          <span className="inline-flex items-center rounded-full bg-surface px-3 py-1 ring-1 ring-border-subtle">
            Total Pegawai/Guru: <b className="ml-1 text-text-primary">{rekapUsers.length}</b>
          </span>
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 ring-1 ${
              totals.persen > 75
                ? 'bg-status-success-bg text-status-success-text ring-status-success-text/20'
                : 'bg-status-danger-bg text-status-danger-text ring-status-danger-text/20'
            }`}
          >
            Kehadiran Keseluruhan: <b className="ml-1">{formatPersen(totals.hadir, totals.total)}</b>
          </span>
        </div>
      )}

      <Card className="overflow-hidden p-0">
        <div className="border-b border-border-subtle px-5 py-4">
          <h2 className="text-base font-semibold text-text-primary">Ringkasan Kehadiran</h2>
          <p className="mt-0.5 text-xs text-text-muted">
            {rekapUsers.length > 0
              ? `Menampilkan ${rekapUsers.length} pegawai/guru`
              : 'Pilih tanggal awal, tanggal akhir, dan instansi lalu klik Tampilkan Rekap'}
          </p>
        </div>

        <div className="p-4 sm:p-5">
          {loading ? (
            <p className="py-10 text-center text-sm text-text-muted">Memuat data rekap...</p>
          ) : rekapUsers.length === 0 ? (
            <p className="py-10 text-center text-sm text-text-muted">
              {loadedOnce ? 'Tidak ada data absensi pada periode dan instansi ini.' : 'Belum ada data yang ditampilkan.'}
            </p>
          ) : (
            <div className="space-y-6">
              {/* Tabel Ringkasan */}
              <div className="overflow-x-auto rounded-xl border border-border-subtle">
                <DataTable className="w-full min-w-[700px] text-sm">
                  <THead>
                    <TRow>
                      <TCol className="px-4 py-3 font-medium">No</TCol>
                      <TCol className="px-4 py-3 font-medium">Nama</TCol>
                      <TCol className="px-4 py-3 font-medium">Role</TCol>
                      <TCol className="px-4 py-3 font-medium">Instansi</TCol>
                      <TCol className="px-3 py-3 text-center font-medium text-status-success-text">Hadir</TCol>
                      <TCol className="px-3 py-3 text-center font-medium text-status-warning-text">Izin</TCol>
                      <TCol className="px-3 py-3 text-center font-medium text-status-info-text">Sakit</TCol>
                      <TCol className="px-3 py-3 text-center font-medium text-status-danger-text">Alpa</TCol>
                      <TCol className="px-3 py-3 text-center font-medium text-text-primary">Kehadiran</TCol>
                    </TRow>
                  </THead>
                  <TBody>
                    {rekapUsers.map((u, idx) => {
                      const badgeCls =
                        u.persen > 75
                          ? 'bg-status-success-bg text-status-success-text ring-status-success-text/20'
                          : 'bg-status-danger-bg text-status-danger-text ring-status-danger-text/20';
                      return (
                        <TRow key={u.id} className="border-t border-border-subtle">
                          <TCell className="px-4 py-2.5 text-text-muted">{idx + 1}</TCell>
                          <TCell className="px-4 py-2.5 font-medium text-text-primary">{u.nama}</TCell>
                          <TCell className="px-4 py-2.5 capitalize text-text-muted">{u.role}</TCell>
                          <TCell className="px-4 py-2.5 text-text-muted">
                          {u.instansis?.length > 1 ? (
                            <div className="flex flex-wrap gap-1">
                              {u.instansis.map((nm) => (
                                <span
                                  key={nm}
                                  className="rounded-full border border-border-subtle bg-surface px-2 py-0.5 text-[11px] font-medium text-text-primary"
                                >
                                  {nm}
                                </span>
                              ))}
                            </div>
                          ) : (
                            u.instansi
                          )}
                        </TCell>
                          <TCell className="px-3 py-2.5 text-center font-semibold text-status-success-text">{u.hadir}</TCell>
                          <TCell className="px-3 py-2.5 text-center font-semibold text-status-warning-text">{u.izin}</TCell>
                          <TCell className="px-3 py-2.5 text-center font-semibold text-status-info-text">{u.sakit}</TCell>
                          <TCell className="px-3 py-2.5 text-center font-semibold text-status-danger-text">{u.alpa}</TCell>
                          <TCell className="px-3 py-2.5 text-center">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${badgeCls}`}>
                              {formatPersen(u.hadir, u.total)}
                            </span>
                          </TCell>
                        </TRow>
                      );
                    })}
                  </TBody>
                  <tfoot>
                    <TRow className="border-t-2 border-border-strong bg-surface font-semibold">
                      <TCell colSpan={4} className="px-4 py-2.5 text-right text-text-primary">TOTAL</TCell>
                      <TCell className="px-3 py-2.5 text-center text-status-success-text">{totals.hadir}</TCell>
                      <TCell className="px-3 py-2.5 text-center text-status-warning-text">{totals.izin}</TCell>
                      <TCell className="px-3 py-2.5 text-center text-status-info-text">{totals.sakit}</TCell>
                      <TCell className="px-3 py-2.5 text-center text-status-danger-text">{totals.alpa}</TCell>
                      <TCell className="px-3 py-2.5 text-center text-text-primary">
                        {formatPersen(totals.hadir, totals.total)}
                      </TCell>
                    </TRow>
                  </tfoot>
                </DataTable>
              </div>

              {/* Matriks Harian */}
              {tanggalList.length > 0 && tanggalList.length <= 62 && (
                <div className="overflow-x-auto rounded-xl border border-border-subtle">
                  <DataTable className="w-full text-xs">
                    <THead>
                      <TRow>
                        <TCol className="sticky left-0 z-10 bg-surface px-3 py-2 text-left text-[10px] uppercase tracking-wide">
                          Nama
                        </TCol>
                        {tanggalList.map((t) => {
                          const d = new Date(`${t}T00:00:00`);
                          const hari = d.getDay() === 0 ? 7 : d.getDay();
                          const libur = hari === 6 || hari === 7;
                          return (
                            <TCol key={t} className={`px-1.5 py-1 text-center text-[10px] ${libur ? 'bg-status-danger-bg' : ''}`}>
                              <div className="font-bold">{fmtShort(t)}</div>
                              <div className="font-normal opacity-70">{HARI_LABEL[hari]}</div>
                            </TCol>
                          );
                        })}
                        <TCol className="px-2.5 py-2 text-center text-[10px] uppercase tracking-wide">
                          % Hadir
                        </TCol>
                      </TRow>
                    </THead>
                    <TBody>
                      {rekapUsers.map((u) => (
                        <TRow key={u.id} className="border-t border-border-subtle">
                          <TCell className="sticky left-0 z-10 whitespace-nowrap bg-surface-card px-3 py-1.5 font-medium text-text-primary">
                            {u.nama}
                          </TCell>
                          {tanggalList.map((t) => {
                            const info = summarizeCell(cellMap.get(`${u.id}|${t}`));
                            return (
                              <TCell key={t} className={`px-1.5 py-1.5 text-center ${info.cls}`}>
                                {info.kode}
                              </TCell>
                            );
                          })}
                          <TCell
                            className={`px-2.5 py-1.5 text-center font-semibold ${
                              u.persen > 75 ? 'text-status-success-text' : 'text-status-danger-text'
                            }`}
                          >
                            {formatPersen(u.hadir, u.total)}
                          </TCell>
                        </TRow>
                      ))}
                    </TBody>
                  </DataTable>
                  <div className="border-t border-border-subtle bg-surface px-3 py-1.5 text-[11px] text-text-muted">
                    Kode: <b>H</b>=Hadir, <b>I</b>=Izin, <b>S</b>=Sakit, <b>A</b>=Alpa · Persentase dihitung dari <b>Hadir ÷ (Hadir + Izin + Sakit + Alpa)</b>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </Card>
    </>
  );
}
