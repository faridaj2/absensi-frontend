import { DataTable, TBody, TCell, TCol, THead, TRow } from '../../components/ui/Table';
import { useEffect, useState } from 'react';
import { PageHeader, Card, Button, Field, TextInput, SelectInput, Modal } from '../../components/ui';
import {
  createAdmin,
  deleteAdmin,
  listAdmin,
  listInstansi,
  updateAdmin,
} from '../../services/masterService';
import { extractError } from '../../services/apiClient';
import { useToast } from '../../contexts/ToastContext';

const EMPTY = { name: '', email: '', password: '', role: 'admin', instansi_id: '', instansi_ids: [] };

export default function AdminPage() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [instansi, setInstansi] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  async function load() {
    const [a, i] = await Promise.all([listAdmin(), listInstansi()]);
    setRows(a);
    setInstansi(i);
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setForm(EMPTY);
    setEditing(null);
    setOpen(true);
  }

  function openEdit(row) {
    setEditing(row);
    const linkedIds = (row.instansis?.length ? row.instansis : (row.instansi ? [row.instansi] : []))
      .map((x) => String(x.id));
    setForm({
      name: row.name,
      email: row.email,
      password: '',
      role: row.role || 'admin',
      instansi_id: row.instansi_id ? String(row.instansi_id) : (linkedIds[0] || ''),
      instansi_ids: linkedIds,
    });
    setOpen(true);
  }

  function toggleInstansi(idStr) {
    setForm((prev) => {
      const exists = prev.instansi_ids.includes(idStr);
      const nextIds = exists
        ? prev.instansi_ids.filter((x) => x !== idStr)
        : [...prev.instansi_ids, idStr];
      const nextPrimary = nextIds.includes(prev.instansi_id) ? prev.instansi_id : (nextIds[0] || '');
      return { ...prev, instansi_ids: nextIds, instansi_id: nextPrimary };
    });
  }

  async function submit(e) {
    e.preventDefault();
    if (form.role === 'admin' && form.instansi_ids.length === 0) {
      toast.error('Pilih minimal satu instansi untuk admin.');
      return;
    }
    setLoading(true);
    const payload = {
      name: form.name,
      email: form.email,
      role: form.role,
      instansi_id: form.role === 'admin' ? (form.instansi_id || form.instansi_ids[0] || null) : null,
      instansi_ids: form.role === 'admin' ? form.instansi_ids.map(Number) : [],
      ...(form.password ? { password: form.password } : {}),
    };
    try {
      if (editing) {
        await updateAdmin(editing.id, payload);
        toast.success('Admin diperbarui.');
      } else {
        await createAdmin(payload);
        toast.success('Admin ditambahkan.');
      }
      setOpen(false);
      load();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }

  async function remove(row) {
    if (!window.confirm(`Hapus admin ${row.name}?`)) return;
    try {
      await deleteAdmin(row.id);
      toast.success('Admin dihapus.');
      load();
    } catch (err) {
      toast.error(extractError(err));
    }
  }

  return (
    <>
      <PageHeader
        title="Manajemen Admin"
        subtitle="Kelola akun admin tiap instansi."
      >
        <Button onClick={openCreate}>+ Tambah Admin</Button>
      </PageHeader>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-text-primary">Daftar Admin</h2>
          <span className="text-xs text-text-muted">{rows.length} admin</span>
        </div>

        {rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-text-muted">Belum ada data.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border-subtle">
            <DataTable className="w-full min-w-[520px] text-sm">
              <THead>
                <TRow>
                  <TCol className="px-4 py-3 font-medium">Nama</TCol>
                  <TCol className="px-4 py-3 font-medium">Role</TCol>
                  <TCol className="px-4 py-3 font-medium">Email</TCol>
                  <TCol className="px-4 py-3 font-medium">Instansi</TCol>
                  <TCol className="px-4 py-3 text-right font-medium">Aksi</TCol>
                </TRow>
              </THead>
              <TBody>
                {rows.map((r) => {
                  const listInst = r.instansis?.length ? r.instansis : (r.instansi ? [r.instansi] : []);
                  return (
                    <TRow key={r.id} className="border-t border-border-subtle">
                      <TCell className="px-4 py-3 font-medium text-text-primary">{r.name}</TCell>
                      <TCell className="px-4 py-3 text-text-muted">
                        <span className={`rounded px-2 py-1 text-xs font-semibold ${r.role === 'superadmin' ? 'bg-primary/10 text-primary' : 'bg-surface-hover text-text-secondary'}`}>
                          {r.role === 'superadmin' ? 'Superadmin' : 'Admin'}
                        </span>
                      </TCell>
                      <TCell className="px-4 py-3 text-text-muted">{r.email}</TCell>
                      <TCell className="px-4 py-3 text-text-muted">
                        {listInst.length === 0 ? '-' : (
                          <div className="flex flex-wrap gap-1">
                            {listInst.map((inst) => (
                              <span
                                key={inst.id}
                                className="rounded-full border border-border-subtle bg-surface px-2 py-0.5 text-[11px] text-text-muted"
                              >
                                {inst.nama}
                              </span>
                            ))}
                          </div>
                        )}
                      </TCell>
                      <TCell className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <Button variant="secondary" size="sm" onClick={() => openEdit(r)}>Edit</Button>
                          <Button variant="ghost" size="sm" onClick={() => remove(r)}>Hapus</Button>
                        </div>
                      </TCell>
                    </TRow>
                  );
                })}
              </TBody>
            </DataTable>
          </div>
        )}
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit Admin' : 'Tambah Admin'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
            <Button type="submit" form="form-admin" disabled={loading}>
              {loading ? 'Menyimpan...' : editing ? 'Simpan' : 'Tambah'}
            </Button>
          </>
        }
      >
        <form id="form-admin" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama">
            <TextInput
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              autoFocus
            />
          </Field>
          <Field label="Email">
            <TextInput
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </Field>
          <Field label={editing ? 'Password (kosongkan jika tetap)' : 'Password'}>
            <TextInput
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required={!editing}
            />
          </Field>
          <Field label="Role">
            <SelectInput
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              options={[
                { value: 'admin', label: 'Admin Instansi' },
                { value: 'superadmin', label: 'Superadmin' }
              ]}
              required
            />
          </Field>
          {form.role === 'admin' && (
            <div className="sm:col-span-2">
              <Field label="Instansi yang Dikelola (bisa lebih dari satu)">
                <div className="grid gap-2 rounded-xl border border-border-subtle bg-surface p-3 sm:grid-cols-2">
                  {instansi.map((i) => {
                    const idStr = String(i.id);
                    const checked = form.instansi_ids.includes(idStr);
                    return (
                      <label
                        key={i.id}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-text-primary transition hover:bg-surface-card"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleInstansi(idStr)}
                          className="h-4 w-4 rounded border-border-subtle accent-brand-800"
                        />
                        <span className="truncate">{i.nama}</span>
                      </label>
                    );
                  })}
                </div>
              </Field>
            </div>
          )}
        </form>
      </Modal>
    </>
  );
}
