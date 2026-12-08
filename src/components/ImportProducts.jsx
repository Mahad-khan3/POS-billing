import { useState } from 'react';
import { Download, FileSpreadsheet, LoaderCircle } from 'lucide-react';
import { apiFetch, downloadFile } from '../services/api.js';

export default function ImportProducts({ onClose, onImported }) {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleDownload = async () => {
    try {
      await downloadFile('/products/template', 'product-import-template.xlsx');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!file) return;
    setBusy(true);
    setError('');

    const body = new FormData();
    body.append('file', file);

    try {
      const response = await apiFetch('/products/import', { method: 'POST', body });
      setResult(response.data);
      onImported?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950 p-3">
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <FileSpreadsheet size={18} className="text-emerald-400" />
          Download the Excel template with the correct columns.
        </div>
        <button
          type="button"
          onClick={handleDownload}
          className="flex shrink-0 items-center gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800"
        >
          <Download size={15} />
          Template
        </button>
      </div>

      {!result ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm">
            <span className="text-slate-400">Excel file (.xlsx or .xls)</span>
            <input
              type="file"
              accept=".xlsx,.xls"
              required
              onChange={(event) => setFile(event.target.files?.[0] || null)}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-300 file:mr-3 file:rounded file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-slate-200"
            />
          </label>

          {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}

          <div className="flex justify-end gap-3 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || !file}
              className="flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-60"
            >
              {busy && <LoaderCircle size={16} className="animate-spin" />}
              Import products
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-center">
              <p className="text-2xl font-bold text-emerald-300">{result.created}</p>
              <p className="text-xs text-emerald-200">Imported</p>
            </div>
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-center">
              <p className="text-2xl font-bold text-rose-300">{result.failed}</p>
              <p className="text-xs text-rose-200">Failed</p>
            </div>
          </div>

          {result.errors.length > 0 && (
            <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-slate-950 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Error</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {result.errors.map((item, index) => (
                    <tr key={index} className="text-slate-300">
                      <td className="px-3 py-2">{item.row}</td>
                      <td className="px-3 py-2 text-rose-300">{item.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <button
            onClick={onClose}
            className="w-full rounded-lg bg-indigo-500 py-2.5 text-sm font-semibold text-white hover:bg-indigo-400"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}
