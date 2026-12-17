import { Button as HeroButton } from '@heroui/react';
import { DataTable, TBody, TCell, TCol, THead, TRow } from '../../components/ui/Table';
import { useState, useEffect } from 'react';
import { PageHeader, Card, Button, Modal, Field, TextInput as Input } from '../../components/ui';
import { getDeviceRequests, getDevices, getDeviceAuditLogs, approveDeviceRequest, rejectDeviceRequest, revokeDevice } from '../../services/deviceService';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';

/* ====== Ikon platform perangkat (dari User-Agent) ====== */
function IconAndroid({ size = 24 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={size} height={size} fill="#3DDC84" aria-label="Android">
      <path d="M6 18c0 .55.45 1 1 1h1v3.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5V19h2v3.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5V19h1c.55 0 1-.45 1-1V8H6v10zM3.5 8C2.67 8 2 8.67 2 9.5v7c0 .83.67 1.5 1.5 1.5S5 17.33 5 16.5v-7C5 8.67 4.33 8 3.5 8zm17 0c-.83 0-1.5.67-1.5 1.5v7c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5v-7c0-.83-.67-1.5-1.5-1.5zm-4.97-5.84l1.43-1.43c.2-.2.2-.51 0-.71-.2-.2-.51-.2-.71 0l-1.64 1.64A8.95 8.95 0 0 0 12 1c-1.42 0-2.74.33-3.92.92L6.44.28c-.2-.2-.51-.2-.71 0-.2.2-.2.51 0 .71l1.43 1.43C5.81 3.53 5 5.17 5 7h14c0-1.83-.81-3.47-1.97-4.84zM9 5.5a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5zm6 0a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5z" />
    </svg>
  );
}

function IconApple({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
    </svg>
  );
}

function IconWindows({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M3 5.5l7-1v6.5H3V5.5zm8-1.2L21 3v8H11V4.3zM3 12h7v6.5l-7-1V12zm8 0h10v8l-10-1.3V12z" />
    </svg>
  );
}

function IconLinux({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M7 9l3 3-3 3" />
      <line x1="13" y1="15" x2="17" y2="15" />
    </svg>
  );
}

function IconPonsel({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="6" y="2" width="12" height="20" rx="2.5" />
      <line x1="11" y1="18" x2="13" y2="18" />
    </svg>
  );
}

const PLATFORMS = [
  { test: /android/i, name: 'Android', Icon: IconAndroid },
  { test: /iphone|ipad|ipod|macintosh|mac os/i, name: 'Apple', Icon: IconApple },
  { test: /windows/i, name: 'Windows', Icon: IconWindows },
  { test: /linux|x11|ubuntu|cros/i, name: 'Linux', Icon: IconLinux },
];

function DeviceIcon({ label }) {
  const p = PLATFORMS.find((x) => x.test.test(label || '')) || { name: 'Perangkat lain', Icon: IconPonsel };
  const Icon = p.Icon;
  return (
    <span
      title={`${p.name} — ${label || '-'}`}
      className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-brand-700 ring-1 ring-border-subtle transition-colors hover:bg-brand-100 hover:text-brand-900"
    >
      <Icon size={20} />
    </span>
  );
}

/* ====== Chip status ====== */
const STATUS_CHIP = {
  active: 'bg-status-success-bg text-status-success-text',
  approved: 'bg-status-success-bg text-status-success-text',
  pending: 'bg-status-warning-bg text-status-warning-text',
  rejected: 'bg-status-danger-bg text-status-danger-text',
  revoked: 'bg-status-info-bg text-status-info-text',
};

const STATUS_LABEL = {
  active: 'Aktif',
  approved: 'Disetujui',
  pending: 'Menunggu',
  rejected: 'Ditolak',
  revoked: 'Dicabut',
};

function StatusChip({ status }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_CHIP[status] || 'bg-status-info-bg text-status-info-text'}`}>
      {STATUS_LABEL[status] || status}
    </span>
  );
}

function EventChip({ event }) {
  const cls = {
    checkin_ok: 'bg-status-success-bg text-status-success-text',
    checkin_rejected: 'bg-status-warning-bg text-status-warning-text',
    anomaly: 'bg-status-danger-bg text-status-danger-text',
    device_registered: 'bg-status-info-bg text-status-info-text',
    change_requested: 'bg-status-warning-bg text-status-warning-text',
  }[event] || 'bg-status-info-bg text-status-info-text';
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${cls}`}>
      {String(event || '').replace(/_/g, ' ')}
    </span>
  );
}

export default function PerangkatPage() {
  const [tab, setTab] = useState('perangkat');
  const { role } = useAuth();
  const toast = useToast();
  const isSuperadmin = ['superadmin', 'admin_instansi', 'admin'].includes(role);

  const [devices, setDevices] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      if (tab === 'perangkat') setDevices(await getDevices());
      if (tab === 'log') setLogs(await getDeviceAuditLogs());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadData(); }, [tab]);

  return (
    <>
      <PageHeader
        title="Pengelolaan Perangkat"
        subtitle="Kelola perangkat (device binding) pegawai untuk mengontrol akses absensi."
      />

      <div className="mb-5 inline-flex rounded-xl border border-border-subtle bg-surface-card p-1">
        {[['perangkat', 'Daftar Perangkat'], ['log', 'Log Aktivitas']].map(([key, label]) => (
          <button
            key={key}
            className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-medium transition-colors ${tab === key ? 'bg-brand-900 text-text-inverse shadow-sm' : 'text-text-muted hover:bg-surface hover:text-text-primary'}`}
            onClick={() => setTab(key)}
          >{label}</button>
        ))}
      </div>

      <Card className="overflow-hidden p-0">
        {loading ? (
          <p className="px-4 py-10 text-center text-sm text-text-muted">Memuat data...</p>
        ) : (
          <>
            {tab === 'perangkat' && <TabPerangkat data={devices} onReload={loadData} isSuperadmin={isSuperadmin} />}
            {tab === 'log' && <TabLog data={logs} />}
          </>
        )}
      </Card>
    </>
  );
}

function TabPermintaan({ data, onReload, isSuperadmin }) {
  const toast = useToast();
  const [rejectId, setRejectId] = useState(null);
  const [note, setNote] = useState('');

  async function handleApprove(id) {
    if (!confirm('Setujui permintaan ini? Perangkat lama akan dinonaktifkan.')) return;
    try {
      await approveDeviceRequest(id);
      toast.success('Permintaan disetujui');
      onReload();
    } catch (err) {
      toast.error('Gagal menyetujui');
    }
  }

  async function handleReject() {
    try {
      await rejectDeviceRequest(rejectId, note);
      toast.success('Permintaan ditolak');
      setRejectId(null);
      setNote('');
      onReload();
    } catch (err) {
      toast.error('Gagal menolak');
    }
  }

  return (
    <div>
      <DataTable className="w-full text-sm">
        <THead>
          <TRow>
            <TCol>Tanggal</TCol>
            <TCol>Guru</TCol>
            <TCol>Perangkat Baru</TCol>
            <TCol>Alasan</TCol>
            <TCol>Status</TCol>
            {isSuperadmin && <TCol>Aksi</TCol>}
          </TRow>
        </THead>
        <TBody>
          {data.length === 0 ? (
            <TRow><TCell colSpan={6} className="px-4 py-10 text-center text-text-muted">Tidak ada permintaan.</TCell></TRow>
          ) : data.map(r => (
            <TRow key={r.id}>
              <TCell className="whitespace-nowrap text-text-muted">{new Date(r.created_at).toLocaleString('id-ID')}</TCell>
              <TCell className="font-medium text-text-primary">{r.teacher?.name}</TCell>
              <TCell><DeviceIcon label={r.device?.label} /></TCell>
              <TCell className="max-w-[220px] text-text-muted">{r.reason || '-'}</TCell>
              <TCell><StatusChip status={r.status} /></TCell>
              {isSuperadmin && (
                <TCell>
                  {r.status === 'pending' && (
                    <div className="flex gap-2">
                      <Button onClick={() => handleApprove(r.id)} size="sm">Setujui</Button>
                      <Button onClick={() => setRejectId(r.id)} variant="secondary" size="sm">Tolak</Button>
                    </div>
                  )}
                </TCell>
              )}
            </TRow>
          ))}
        </TBody>
      </DataTable>

      <Modal isOpen={!!rejectId} onClose={() => setRejectId(null)} title="Tolak Permintaan">
        <Field label="Alasan Penolakan (Opsional)">
          <Input value={note} onChange={e => setNote(e.target.value)} placeholder="Tulis catatan penolakan..." />
        </Field>
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setRejectId(null)}>Batal</Button>
          <Button onClick={handleReject}>Tolak Permintaan</Button>
        </div>
      </Modal>
    </div>
  );
}

function TabPerangkat({ data, onReload, isSuperadmin }) {
  const toast = useToast();

  async function handleRevoke(id) {
    if (!confirm('Anda yakin ingin mencabut izin perangkat ini? Guru harus mendaftar ulang.')) return;
    try {
      await revokeDevice(id);
      toast.success('Perangkat dicabut');
      onReload();
    } catch (err) {
      toast.error('Gagal mencabut perangkat');
    }
  }

  return (
    <DataTable className="w-full text-sm">
      <THead>
        <TRow>
          <TCol>Guru / Pegawai</TCol>
          <TCol>Perangkat</TCol>
          <TCol>Status</TCol>
          <TCol>Terakhir Dipakai</TCol>
          {isSuperadmin && <TCol className="text-right">Aksi</TCol>}
        </TRow>
      </THead>
      <TBody>
        {data.length === 0 ? (
          <TRow><TCell colSpan={5} className="px-4 py-10 text-center text-text-muted">Tidak ada perangkat terdaftar.</TCell></TRow>
        ) : data.map(d => (
          <TRow key={d.id}>
            <TCell className="font-medium text-text-primary">{d.teacher?.name}</TCell>
            <TCell><DeviceIcon label={d.label} /></TCell>
            <TCell><StatusChip status={d.status} /></TCell>
            <TCell className="whitespace-nowrap text-xs text-text-muted">{d.last_used_at ? new Date(d.last_used_at).toLocaleString('id-ID') : '-'}</TCell>
            {isSuperadmin && (
              <TCell className="text-right">
                {d.status !== 'revoked' && (
                  <HeroButton variant="danger-soft" size="sm" className="gap-1.5" onPress={() => handleRevoke(d.id)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                      <path d="M3 3v5h5" />
                    </svg>
                    Reset Perangkat
                  </HeroButton>
                )}
              </TCell>
            )}
          </TRow>
        ))}
      </TBody>
    </DataTable>
  );
}

function TabLog({ data }) {
  return (
    <DataTable className="w-full text-sm">
      <THead>
        <TRow>
          <TCol>Waktu</TCol>
          <TCol>Guru / Pegawai</TCol>
          <TCol>Event</TCol>
          <TCol>Alasan / Meta</TCol>
          <TCol>Perangkat / IP</TCol>
        </TRow>
      </THead>
      <TBody>
        {data.length === 0 ? (
          <TRow><TCell colSpan={5} className="px-4 py-10 text-center text-text-muted">Belum ada log aktivitas.</TCell></TRow>
        ) : data.map(log => (
          <TRow key={log.id} className={['anomaly', 'unauthorized_attempt'].includes(log.event) ? 'bg-status-danger-bg/40' : ''}>
            <TCell className="whitespace-nowrap text-text-muted">{new Date(log.created_at).toLocaleString('id-ID')}</TCell>
            <TCell className="font-medium text-text-primary">{log.teacher?.nama || log.teacher_id}</TCell>
            <TCell><EventChip event={log.event} /></TCell>
            <TCell className="max-w-[220px] truncate text-text-muted" title={(log.reason_code || '') + (log.meta ? ' ' + JSON.stringify(log.meta) : '')}>
              {log.reason_code || '-'}{log.meta ? ' ' + JSON.stringify(log.meta) : ''}
            </TCell>
            <TCell>
              <div className="flex items-center gap-2">
                <DeviceIcon label={log.user_agent} />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-text-primary">{log.ip}</p>
                  <p className="max-w-[180px] truncate text-[11px] text-text-muted" title={log.user_agent || ''}>{log.user_agent}</p>
                </div>
              </div>
            </TCell>
          </TRow>
        ))}
      </TBody>
    </DataTable>
  );
}
