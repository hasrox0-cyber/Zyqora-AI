import React, { useEffect, useRef, useState } from 'react';
import { FileText, Send, Trash2, Upload } from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { useAuth } from '../context/AuthContext';
import {
  deleteUploadedFile,
  listUserFiles,
  recordUsage,
  saveUploadedFile,
  type UploadedFileDoc,
} from '../lib/firestoreStore';
import { streamSSE } from '../lib/sseClient';
import { estimateTokens, validateAttachment } from '../lib/zyqoraLogic';

export function DocumentIntelligencePage() {
  const { user, getToken } = useAuth();
  const [files, setFiles] = useState<UploadedFileDoc[]>([]);
  const [selected, setSelected] = useState<UploadedFileDoc | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [asking, setAsking] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const loadFiles = async () => {
    if (!user) return;
    const list = await listUserFiles(user.uid);
    setFiles(list);
    if (!selected && list.length > 0) {
      setSelected(list[0]);
    }
  };

  useEffect(() => {
    void loadFiles();
  }, [user]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setErrorMsg('');

    const check = validateAttachment(file.name, file.type, file.size);
    if (!check.valid) {
      setErrorMsg(check.error || 'Invalid file.');
      return;
    }

    if (!user.emailVerified) {
      setErrorMsg('Please verify your email address before saving document sessions.');
      return;
    }

    setUploading(true);
    try {
      const token = await getToken();
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/documents/extract', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Document extraction failed.');

      const saved = await saveUploadedFile({
        uid: user.uid,
        fileName: data.fileName,
        mimeType: data.mimeType || 'application/octet-stream',
        sizeBytes: data.sizeBytes,
        extractedText: data.extractedText,
        summary: data.summary,
      });
      await recordUsage({
        uid: user.uid,
        tool: 'document-extract',
        model: 'gemini-4-hydrogen',
        tokensUsed: estimateTokens(data.extractedText.slice(0, 8000)),
      });
      const updated = await listUserFiles(user.uid);
      setFiles(updated);
      setSelected(saved);
      setAnswer('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !question.trim() || asking || !user) return;
    setAsking(true);
    setAnswer('');
    setErrorMsg('');
    try {
      const token = await getToken();
      let accumulated = '';
      let tokensUsed = 0;

      await streamSSE({
        url: '/api/documents/ask/stream',
        token,
        body: {
          fileName: selected.fileName,
          extractedText: selected.extractedText,
          question: question.trim(),
          modelId: 'gemini-4-hydrogen',
        },
        onChunk: (chunk) => {
          accumulated += chunk;
          setAnswer(accumulated);
        },
        onDone: (meta) => {
          tokensUsed = meta.tokensUsed || estimateTokens(accumulated);
        },
      });

      await recordUsage({
        uid: user.uid,
        tool: 'document-qa',
        model: 'gemini-4-hydrogen',
        tokensUsed,
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Document Q&A failed.');
    } finally {
      setAsking(false);
    }
  };

  const handleDelete = async (fileId: string) => {
    await deleteUploadedFile(fileId);
    const remaining = files.filter((f) => f.id !== fileId);
    setFiles(remaining);
    if (selected?.id === fileId) {
      setSelected(remaining[0] || null);
      setAnswer('');
    }
  };

  return (
    <DashboardShell
      title="Document Intelligence"
      subtitle="Upload PDF, DOCX, TXT, CSV, or images for extraction and grounded Q&A"
      headerRight={
        <div>
          <input
            ref={inputRef}
            type="file"
            onChange={handleUpload}
            accept=".pdf,.docx,.txt,.csv,.md,.json,.png,.jpg,.jpeg,.webp"
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-[#4C1D95] to-[#2563EB] hover:brightness-110 text-xs font-medium text-white cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? 'Extracting...' : 'Upload Document'}</span>
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {errorMsg && (
          <div className="p-3.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Saved Documents List */}
          <aside className="lg:col-span-4 rounded-2xl border border-white/10 bg-[#080817]/80 p-4 space-y-3 h-fit">
            <h2 className="font-display text-sm font-semibold text-white px-1">
              Document Sessions ({files.length})
            </h2>
            {files.length === 0 ? (
              <p className="text-xs text-[#A1A1AA] py-6 text-center">
                No documents uploaded yet. Upload a PDF, DOCX, CSV, TXT, or image up to 10 MB.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-[480px] overflow-y-auto">
                {files.map((f) => {
                  const active = selected?.id === f.id;
                  return (
                    <div
                      key={f.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? 'border-[#A855F7] bg-[#4C1D95]/25'
                          : 'border-white/10 bg-[#03030A]/70 hover:border-white/25'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(f);
                          setAnswer('');
                        }}
                        className="flex-1 text-left min-w-0 flex items-center gap-2.5 cursor-pointer"
                      >
                        <FileText className="w-4 h-4 text-[#00D9FF] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-white truncate">{f.fileName}</div>
                          <div className="text-[11px] text-[#A1A1AA] tabular-nums">
                            {(f.sizeBytes / 1024).toFixed(1)} KB
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(f.id)}
                        aria-label={`Delete ${f.fileName}`}
                        className="p-1.5 text-zinc-400 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Active Document Workspace */}
          <section className="lg:col-span-8 space-y-6">
            {!selected ? (
              <div className="rounded-2xl border border-white/10 bg-[#080817]/80 p-12 text-center space-y-3">
                <p className="text-sm text-[#A1A1AA]">
                  Upload or select a document to inspect its extracted content, AI summary, and ask grounded questions.
                </p>
              </div>
            ) : (
              <>
                <div className="rounded-2xl border border-white/10 bg-[#080817]/80 p-6 space-y-4">
                  <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                    <h2 className="font-display text-lg font-semibold text-white truncate">
                      {selected.fileName}
                    </h2>
                    <span className="text-xs font-mono text-[#00D9FF] shrink-0">
                      Summary & Extraction
                    </span>
                  </div>
                  {selected.summary && <MarkdownRenderer content={selected.summary} />}
                  <details className="pt-2">
                    <summary className="text-xs text-[#00D9FF] cursor-pointer hover:text-white">
                      Inspect extracted text ({selected.extractedText.length.toLocaleString()} characters)
                    </summary>
                    <pre className="mt-3 p-4 rounded-xl bg-[#03030A] border border-white/10 text-xs text-zinc-300 max-h-64 overflow-y-auto whitespace-pre-wrap font-mono">
                      {selected.extractedText}
                    </pre>
                  </details>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#080817]/80 p-6 space-y-4">
                  <h3 className="font-display text-base font-semibold text-white">
                    Ask Questions About This Document
                  </h3>
                  <form onSubmit={handleAsk} className="flex gap-2.5">
                    <input
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      placeholder="Ask for specific clauses, figures, or insights from the file..."
                      aria-label="Document question"
                      className="flex-1 px-4 py-2.5 rounded-xl bg-[#03030A] border border-white/15 focus:border-[#00D9FF] focus:outline-none text-sm text-white"
                    />
                    <button
                      type="submit"
                      disabled={asking || !question.trim()}
                      className="px-4 py-2.5 rounded-xl bg-[#A855F7] hover:bg-[#9333EA] text-white text-sm font-medium inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>{asking ? 'Analyzing...' : 'Ask'}</span>
                    </button>
                  </form>
                  {answer && (
                    <div className="pt-3 border-t border-white/10">
                      <MarkdownRenderer content={answer} />
                    </div>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </DashboardShell>
  );
}
