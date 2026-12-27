import React, { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  Search,
  Download,
  Trash2,
  History,
  Share2,
  Eye,
  LayoutGrid,
  List,
  FileText,
  Image as ImageIcon,
  File as FileIcon,
  X,
  RotateCcw,
  Copy,
  Check,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatBytes, formatDate, getFileTypeLabel } from '../utils/format';

export default function FilesPage() {
  const { refreshTenant } = useAuth();
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [view, setView] = useState('grid');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sort, setSort] = useState('date');

  // Modals
  const [versionModal, setVersionModal] = useState(null); // { file, versions }
  const [shareModal, setShareModal] = useState(null); // { share_url, filename, expires_at }
  const [previewModal, setPreviewModal] = useState(null); // { url, filename, mime_type }
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef(null);

  const loadFiles = useCallback(async () => {
    try {
      const { data } = await api.get('/files', {
        params: { search, type: typeFilter, sort, order: sort === 'name' ? 'asc' : 'desc' },
      });
      setFiles(data.files || []);
    } catch {
      toast.error('Failed to load files.');
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, sort]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  const handleUpload = async (fileObj) => {
    if (!fileObj) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('file', fileObj);
    try {
      const { data } = await api.post('/files/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(data.message);
      if (data.duplicate_warning) {
        toast(data.duplicate_warning, { icon: '⚠️' });
      }
      await Promise.all([loadFiles(), refreshTenant()]);
    } catch (err) {
      const payload = err.response?.data;
      if (err.response?.status === 413 && payload?.requested_upload_mb !== undefined) {
        toast.error(
          `Quota exceeded! Used: ${payload.used_storage_mb} MB / ${payload.total_quota_mb} MB. File: ${payload.requested_upload_mb} MB.`,
          { duration: 6000 }
        );
      } else {
        toast.error(payload?.error || 'Upload failed.');
      }
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) handleUpload(dropped);
  };

  const handleDownload = async (file) => {
    try {
      const { data } = await api.get(`/files/${file.id}/download`);
      window.open(data.signed_url, '_blank', 'noopener,noreferrer');
      toast.success('Download started.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Download failed.');
    }
  };

  const handlePreview = async (file) => {
    try {
      const { data } = await api.get(`/files/${file.id}/download`);
      setPreviewModal({
        url: data.signed_url,
        filename: file.filename,
        mime_type: data.mime_type || file.mime_type,
      });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Preview unavailable.');
    }
  };

  const handleDelete = async (file) => {
    if (!window.confirm(`Delete "${file.filename}" and all its retained versions?`)) return;
    try {
      const { data } = await api.delete(`/files/${file.id}`);
      toast.success(data.message);
      await Promise.all([loadFiles(), refreshTenant()]);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed.');
    }
  };

  const openVersions = async (file) => {
    try {
      const { data } = await api.get(`/files/${file.id}/versions`);
      setVersionModal(data);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load versions.');
    }
  };

  const handleRestore = async (fileId, versionId) => {
    try {
      const { data } = await api.post(`/files/${fileId}/restore/${versionId}`);
      toast.success(data.message);
      const { data: updated } = await api.get(`/files/${fileId}/versions`);
      setVersionModal(updated);
      await Promise.all([loadFiles(), refreshTenant()]);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Restore failed.');
    }
  };

  const handleShare = async (file) => {
    try {
      const { data } = await api.post(`/files/${file.id}/share`);
      setShareModal(data);
      setCopied(false);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to generate share link.');
    }
  };

  const copyLink = async (url) => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success('Share link copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const renderIcon = (ext) => {
    const e = String(ext || '').toLowerCase();
    if (e === '.pdf') return <FileText className="h-5 w-5 text-red-400" />;
    if (['.png', '.jpg', '.jpeg'].includes(e)) return <ImageIcon className="h-5 w-5 text-cyan-400" />;
    return <FileIcon className="h-5 w-5 text-indigo-400" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">File Manager</h1>
          <p className="mt-1 text-sm text-slate-400">
            Upload PDF, PNG, JPG, or DOCX files. Same filename creates a new version (max 3 retained).
          </p>
        </div>
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-glow transition hover:bg-emerald-400 disabled:opacity-60"
        >
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          Upload File
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.docx"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleUpload(f);
            e.target.value = '';
          }}
        />
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition ${
          dragActive
            ? 'border-emerald-400 bg-emerald-500/10'
            : 'border-white/10 bg-white/[0.02] hover:border-emerald-500/40'
        }`}
      >
        <Upload className={`mx-auto h-7 w-7 ${dragActive ? 'text-emerald-400' : 'text-slate-400'}`} />
        <p className="mt-2 text-sm font-medium text-white">
          {uploading ? 'Uploading to private cloud storage...' : 'Drag & drop a file here, or click to browse'}
        </p>
        <p className="mt-1 text-xs text-slate-500">Allowed: PDF, PNG, JPG, DOCX · Tenant quota: 15 MB</p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search files..."
            className="w-full rounded-xl border border-white/10 bg-[#0D121C] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-emerald-500/50"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#0D121C] px-3 py-2 text-sm text-white outline-none"
        >
          <option value="all">All types</option>
          <option value="pdf">PDF</option>
          <option value="image">Images</option>
          <option value="docx">DOCX</option>
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-xl border border-white/10 bg-[#0D121C] px-3 py-2 text-sm text-white outline-none"
        >
          <option value="date">Sort by Date</option>
          <option value="name">Sort by Name</option>
          <option value="size">Sort by Size</option>
        </select>
        <div className="flex rounded-xl border border-white/10 bg-[#0D121C] p-1">
          <button
            onClick={() => setView('grid')}
            className={`rounded-lg p-1.5 ${view === 'grid' ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-400'}`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            onClick={() => setView('list')}
            className={`rounded-lg p-1.5 ${view === 'list' ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-400'}`}
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* File Grid / List */}
      {loading ? (
        <div className="py-12 text-center text-slate-400">Loading vault files...</div>
      ) : files.length === 0 ? (
        <div className="glass-card rounded-2xl py-16 text-center text-slate-400">
          No files found. Upload your first document above!
        </div>
      ) : view === 'grid' ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {files.map((file) => (
            <motion.div
              key={file.id}
              layout
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-card glass-card-hover flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 border border-white/10">
                    {renderIcon(file.extension)}
                  </div>
                  <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 border border-emerald-500/20">
                    v{file.version_number}
                  </span>
                </div>
                <h3 className="mt-3 truncate text-sm font-semibold text-white">{file.filename}</h3>
                <p className="mt-1 text-xs text-slate-400">
                  {getFileTypeLabel(file.extension)} · {formatBytes(file.size_bytes)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {file.uploaded_by_name} · {formatDate(file.updated_at)}
                </p>
              </div>
              <div className="mt-4 flex items-center gap-1 border-t border-white/5 pt-3">
                {['.pdf', '.png', '.jpg', '.jpeg'].includes(file.extension) && (
                  <button title="Preview" onClick={() => handlePreview(file)} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white">
                    <Eye className="h-4 w-4" />
                  </button>
                )}
                <button title="Download" onClick={() => handleDownload(file)} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-emerald-400">
                  <Download className="h-4 w-4" />
                </button>
                <button title="Versions" onClick={() => openVersions(file)} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-cyan-400">
                  <History className="h-4 w-4" />
                </button>
                <button title="Share (10 min)" onClick={() => handleShare(file)} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-amber-400">
                  <Share2 className="h-4 w-4" />
                </button>
                <button title="Delete" onClick={() => handleDelete(file)} className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-red-500/15 hover:text-red-400">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="glass-card overflow-x-auto rounded-2xl">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 text-xs text-slate-400">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Version</th>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Uploaded</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {files.map((file) => (
                <tr key={file.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-medium text-white">{file.filename}</td>
                  <td className="px-4 py-3 text-emerald-400">v{file.version_number}</td>
                  <td className="px-4 py-3 text-slate-400">{formatBytes(file.size_bytes)}</td>
                  <td className="px-4 py-3 text-slate-400">{formatDate(file.updated_at)}</td>
                  <td className="px-4 py-3 text-right space-x-1">
                    <button onClick={() => handleDownload(file)} className="p-1.5 text-slate-400 hover:text-emerald-400"><Download className="h-4 w-4 inline" /></button>
                    <button onClick={() => openVersions(file)} className="p-1.5 text-slate-400 hover:text-cyan-400"><History className="h-4 w-4 inline" /></button>
                    <button onClick={() => handleShare(file)} className="p-1.5 text-slate-400 hover:text-amber-400"><Share2 className="h-4 w-4 inline" /></button>
                    <button onClick={() => handleDelete(file)} className="p-1.5 text-slate-400 hover:text-red-400"><Trash2 className="h-4 w-4 inline" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Version History Modal */}
      <AnimatePresence>
        {versionModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={() => setVersionModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card w-full max-w-lg rounded-2xl p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-white">Version History</h3>
                  <p className="text-xs text-slate-400">
                    {versionModal.file?.filename} · Max {versionModal.max_retained_versions} retained
                  </p>
                </div>
                <button onClick={() => setVersionModal(null)} className="text-slate-400 hover:text-white">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-2.5">
                {versionModal.versions.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0D121C] p-3.5"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white">Version {v.version_number}</span>
                        {v.is_current && (
                          <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                            Current
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {formatBytes(v.size_bytes)} · {v.uploaded_by_name} · {formatDate(v.created_at)}
                      </p>
                    </div>
                    {!v.is_current && (
                      <button
                        onClick={() => handleRestore(versionModal.file.id, v.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/25"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Restore
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Share Link Modal */}
      <AnimatePresence>
        {shareModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={() => setShareModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card w-full max-w-md rounded-2xl p-6"
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-white">Expiring Share Link</h3>
                <button onClick={() => setShareModal(null)} className="text-slate-400 hover:text-white">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="text-xs text-slate-400">
                Anyone with this link can download <span className="text-white">{shareModal.filename}</span> without logging in. Expires in {shareModal.expires_in_minutes} minutes.
              </p>
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-[#0D121C] p-2">
                <input
                  readOnly
                  value={shareModal.share_url}
                  className="flex-1 bg-transparent px-2 text-xs text-emerald-300 outline-none"
                />
                <button
                  onClick={() => copyLink(shareModal.share_url)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="mt-3 text-[11px] text-amber-300">
                Expires at: {formatDate(shareModal.expires_at)}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Preview Modal */}
      <AnimatePresence>
        {previewModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setPreviewModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card flex h-[80vh] w-full max-w-4xl flex-col rounded-2xl p-4"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="truncate text-sm font-semibold text-white">{previewModal.filename}</h3>
                <button onClick={() => setPreviewModal(null)} className="text-slate-400 hover:text-white">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-hidden rounded-xl bg-[#0D121C]">
                {previewModal.mime_type === 'application/pdf' ? (
                  <iframe src={previewModal.url} title={previewModal.filename} className="h-full w-full" />
                ) : (
                  <img src={previewModal.url} alt={previewModal.filename} className="h-full w-full object-contain" />
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
