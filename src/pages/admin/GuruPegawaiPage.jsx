import { useEffect, useState } from 'react';
import { PageHeader, Card, Button, Field, TextInput, SelectInput, StatusBadge, Modal } from '../../components/ui';
import { createUser, deleteUser, listUsers, updateUser } from '../../services/masterService';
import { extractError } from '../../services/apiClient';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';

const EMPTY = { name: '', email: '', password: '', role: 'guru', mode: 'baru' };

export default function GuruPegawaiPage() {
  const toast = useToast();
  const { user: currentUser } = useAuth();
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  async function load() {
    setRows(await listUsers());
  }

  useEffect(() => {
    load();
  }, []);

  function openModal() {
    setForm(EMPTY);
    setEditing(null);
    setOpen(true);
  }

  function openEdit(row) {
    setForm({
      name: row.name,
      email: row.email,
      role: row.role,
      password: '',
      mode: 'baru',
    });
    setEditing(row);
    setOpen(true);
  }

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      if (editing) {
        const payload = {
          name: form.name,
          email: form.email,
          role: form.role,
          ...(form.password ? { password: form.password } : {}),
        };
        await updateUser(editing.id, payload);
        toast.success('Akun diperbarui.');
      } else if (form.mode === 'tautkan') {
        await createUser({
          email: form.email,
          role: form.role,
        });
        toast.success('Akun existing berhasil ditautkan ke instansi ini.');
      } else {
        await createUser({
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
        });
        toast.success('Akun berhasil ditambahkan.');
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
    const isMulti = (row.instansis?.length || 0) > 1;
    const msg = isMulti
      ? `Lepas ${row.name} dari instansi ini? (Akun tetap aktif di instansi lainnya)`
      : `Hapus akun ${row.name}?`;
    if (!window.confirm(msg)) return;
    try {
      await deleteUser(row.id);
      toast.success(isMulti ? 'Akses guru di instansi ini dilepas.' : 'Akun dihapus.');
      load();
    } catch (err) {
      toast.error(extractError(err));
    }
  }

  return (
    <>
      <PageHeader
        title="Guru & Pegawai"
        subtitle="Kelola akun guru dan pegawai instansi."
      >
        <Button onClick={openModal}>+ Tambah Akun</Button>
      </PageHeader>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-text-primary">Daftar Akun</h2>
          <span className="text-xs text-text-muted">{rows.length} akun</span>
        </div>

        {rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-text-muted">Belum ada data.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border-subtle">
            <table className="w-full min-w-[600px] text-sm">
              <thead className="bg-surface text-left text-xs uppercase tracking-wide text-text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Nama</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Instansi</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const listInst = r.instansis?.length ? r.instansis : (r.instansi ? [r.instansi] : []);
                  const isMulti = listInst.length > 1;
                  return (
                    <tr key={r.id} className="border-t border-border-subtle">
                      <td className="px-4 py-3 font-medium text-text-primary">{r.name}</td>
                      <td className="px-4 py-3 text-text-muted">{r.email}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={r.role === 'guru' ? 'aktif' : 'pending'} label={r.role} />
                      </td>
                      <td className="px-4 py-3 text-text-muted">
                        <div className="flex flex-wrap gap-1">
                          {listInst.map((inst) => (
                            <span
                              key={inst.id}
                              className={`rounded-full border px-2 py-0.5 text-[11px] ${
                                inst.id === currentUser?.instansi_id
                                  ? 'border-brand-700/40 bg-brand-100 text-brand-900 font-medium'
                                  : 'border-border-subtle bg-surface text-text-muted'
                              }`}
                            >
                              {inst.nama}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(r)}>Edit</Button>
                        <Button variant="ghost" size="sm" onClick={() => remove(r)}>
                          {isMulti ? 'Lepas' : 'Hapus'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit Akun' : 'Tambah Akun'}
        subtitle="Buat akun baru atau tautkan guru/pegawai yang sudah punya akun di instansi lain."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
            <Button type="submit" form="form-user" disabled={loading}>
              {loading ? 'Menyimpan...' : form.mode === 'tautkan' && !editing ? 'Tautkan Akun' : 'Simpan'}
            </Button>
          </>
        }
      >
        {!editing && (
          <div className="mb-4 flex gap-2 rounded-xl border border-border-subtle bg-surface p-1">
            <button
              type="button"
              onClick={() => setForm({ ...form, mode: 'baru' })}
              className={`flex-1 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                form.mode === 'baru'
                  ? 'bg-brand-900 text-text-inverse shadow-sm'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              Akun Baru
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, mode: 'tautkan', name: '', password: '' })}
              className={`flex-1 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                form.mode === 'tautkan'
                  ? 'bg-brand-900 text-text-inverse shadow-sm'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              Tautkan Akun Existing
            </button>
          </div>
        )}

        <form id="form-user" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          {(editing || form.mode === 'baru') && (
            <Field label="Nama">
              <TextInput
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Nama lengkap"
                required
                autoFocus
              />
            </Field>
          )}
          <Field label="Role">
            <SelectInput
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              options={[
                { value: 'guru', label: 'Guru' },
                { value: 'pegawai', label: 'Pegawai' },
              ]}
            />
          </Field>
          <div className={form.mode === 'tautkan' && !editing ? 'sm:col-span-2' : ''}>
            <Field label="Email">
              <TextInput
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="nama@sekolah.sch.id"
                required
                autoFocus={form.mode === 'tautkan' && !editing}
              />
            </Field>
          </div>
          {(editing || form.mode === 'baru') && (
            <Field label="Password">
              <TextInput
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={editing ? 'Kosongkan jika tidak diubah' : 'Min. 8 karakter'}
                required={!editing}
              />
            </Field>
          )}
          {form.mode === 'tautkan' && !editing && (
            <p className="sm:col-span-2 text-xs text-text-muted">
              Masukkan email akun guru/pegawai yang sudah terdaftar di instansi lain. Akun tersebut akan langsung bisa berpindah ke instansi ini dengan login yang sama.
            </p>
          )}
        </form>
      </Modal>
    </>
  );
}
