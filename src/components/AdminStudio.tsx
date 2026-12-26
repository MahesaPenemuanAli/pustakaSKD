'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  FileUp,
  FolderKanban,
  ImagePlus,
  Info,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SAMPLE_TEMPLATES, type ImportFormat, type ParsedQuestionInput } from '@/lib/importers';
import { SKD_CONFIG } from '@/lib/skd';
import type {
  OptionKey,
  QuestionCategory,
  QuestionDifficulty,
  QuestionImage,
  QuestionOption,
  QuestionUsageScope,
} from '@/db/schema';

export type AdminPillar = 'tryout' | 'latihan' | 'materi';
type TryoutSubTab = 'bank' | 'import';
type LatihanSubTab = 'packages' | 'bank' | 'import';

interface QuestionRow {
  id: number;
  category: QuestionCategory;
  subtopic: string;
  difficulty: QuestionDifficulty;
  usageScope: QuestionUsageScope;
  packageId: number | null;
  questionText: string;
  questionImages?: QuestionImage[];
  options: QuestionOption[];
  correctOption: OptionKey | null;
  explanation: string;
  sourceFormat: string;
}

interface PackageStats {
  TWK: number;
  TIU: number;
  TKP: number;
  total: number;
  isReady: boolean;
}

interface PackageRow {
  id: number;
  title: string;
  description: string;
  type: 'TRYOUT_SKD' | 'LATIHAN';
  category: 'CAMPURAN' | QuestionCategory;
  subtopic: string | null;
  questionCount: number;
  durationMinutes: number;
  shuffleQuestions: boolean;
  showInstantExplanation: boolean;
  passingScore: number | null;
  isActive: boolean;
  stats?: PackageStats;
}

interface MaterialRow {
  id: number;
  title: string;
  category: QuestionCategory;
  subtopic: string;
  summary: string;
  content: string;
  readMinutes: number;
  orderIndex: number;
  isPublished: boolean;
}

const DEFAULT_OPTIONS: QuestionOption[] = [
  { key: 'A', text: '', score: 5 },
  { key: 'B', text: '', score: 0 },
  { key: 'C', text: '', score: 0 },
  { key: 'D', text: '', score: 0 },
  { key: 'E', text: '', score: 0 },
];

const SCOPE_BADGE: Record<QuestionUsageScope, { label: string; className: string }> = {
  TRYOUT: { label: 'Khusus Tryout', className: 'bg-garuda-50 text-garuda-700 border-garuda-200' },
  LATIHAN: { label: 'Khusus Latihan', className: 'bg-ochre-50 text-ochre-800 border-ochre-200' },
  SEMUA: { label: 'Tryout & Latihan', className: 'bg-paper-100 text-ink-700 border-paper-300' },
};

export function AdminStudio({ initialTab = 'tryout' }: { initialTab?: AdminPillar }) {
  const [pillar, setPillar] = useState<AdminPillar>(initialTab);
  const [tryoutSub, setTryoutSub] = useState<TryoutSubTab>('bank');
  const [latihanSub, setLatihanSub] = useState<LatihanSubTab>('packages');

  // Tryout SKD packages (multi-package support)
  const [tryoutPackages, setTryoutPackages] = useState<PackageRow[]>([]);
  const [selectedTryoutId, setSelectedTryoutId] = useState<number | null>(null);

  // Tryout Package Create/Edit Modal
  const [toModalOpen, setToModalOpen] = useState(false);
  const [editingToId, setEditingToId] = useState<number | null>(null);
  const [toTitle, setToTitle] = useState('');
  const [toDesc, setToDesc] = useState('');
  const [toShuffle, setToShuffle] = useState(true);
  const [toActive, setToActive] = useState(true);
  const [savingTo, setSavingTo] = useState(false);

  // Questions state (scoped dynamically by selected Tryout package OR Latihan scope)
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [scopeStats, setScopeStats] = useState({ TWK: 0, TIU: 0, TKP: 0, total: 0 });
  const [latihanTotal, setLatihanTotal] = useState(0);
  const [qCategory, setQCategory] = useState<string>('');
  const [qSearch, setQSearch] = useState('');
  const [qPage, setQPage] = useState(1);
  const [qTotalPages, setQTotalPages] = useState(1);
  const [loadingQ, setLoadingQ] = useState(false);

  // Manual question modal state
  const [qModalOpen, setQModalOpen] = useState(false);
  const [editingQId, setEditingQId] = useState<number | null>(null);
  const [formCategory, setFormCategory] = useState<QuestionCategory>('TWK');
  const [formSubtopic, setFormSubtopic] = useState('Pilar Negara');
  const [formDifficulty, setFormDifficulty] = useState<QuestionDifficulty>('SEDANG');
  const [formUsageScope, setFormUsageScope] = useState<QuestionUsageScope>('TRYOUT');
  const [formPackageId, setFormPackageId] = useState<number | null>(null);
  const [formQuestionText, setFormQuestionText] = useState('');
  const [formQuestionImages, setFormQuestionImages] = useState<QuestionImage[]>([]);
  const [formOptions, setFormOptions] = useState<QuestionOption[]>(DEFAULT_OPTIONS);
  const [formCorrect, setFormCorrect] = useState<OptionKey>('A');
  const [formExplanation, setFormExplanation] = useState('');
  const [savingQ, setSavingQ] = useState(false);
  const [qFormError, setQFormError] = useState<string | null>(null);

  // Multi-format Import state
  const [importFormat, setImportFormat] = useState<ImportFormat>('CSV');
  const [importDefaultCat, setImportDefaultCat] = useState<QuestionCategory>('TWK');
  const [importScope, setImportScope] = useState<QuestionUsageScope>('TRYOUT');
  const [importText, setImportText] = useState('');
  const [importFileMeta, setImportFileMeta] = useState<{ name: string; size: number } | null>(null);
  const [previewList, setPreviewList] = useState<ParsedQuestionInput[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  // Custom Practice Packages state (type = LATIHAN)
  const [packages, setPackages] = useState<PackageRow[]>([]);
  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPkgId, setEditingPkgId] = useState<number | null>(null);
  const [pkgTitle, setPkgTitle] = useState('');
  const [pkgDesc, setPkgDesc] = useState('');
  const [pkgCat, setPkgCat] = useState<'CAMPURAN' | QuestionCategory>('CAMPURAN');
  const [pkgSubtopic, setPkgSubtopic] = useState('');
  const [pkgCount, setPkgCount] = useState(20);
  const [pkgDuration, setPkgDuration] = useState(20);
  const [pkgPassing, setPkgPassing] = useState<string>('65');
  const [pkgShuffle, setPkgShuffle] = useState(true);
  const [pkgInstant, setPkgInstant] = useState(true);
  const [pkgActive, setPkgActive] = useState(true);
  const [savingPkg, setSavingPkg] = useState(false);

  // Materials state
  const [materials, setMaterials] = useState<MaterialRow[]>([]);
  const [matFilterCat, setMatFilterCat] = useState<string>('');
  const [matSearch, setMatSearch] = useState('');
  const [matModalOpen, setMatModalOpen] = useState(false);
  const [editingMatId, setEditingMatId] = useState<number | null>(null);
  const [matTitle, setMatTitle] = useState('');
  const [matCat, setMatCat] = useState<QuestionCategory>('TWK');
  const [matSubtopic, setMatSubtopic] = useState('');
  const [matSummary, setMatSummary] = useState('');
  const [matContent, setMatContent] = useState('');
  const [matReadMinutes, setMatReadMinutes] = useState(8);
  const [matPublished, setMatPublished] = useState(true);
  const [savingMat, setSavingMat] = useState(false);

  const selectedTryout = tryoutPackages.find((p) => p.id === selectedTryoutId) || null;
  const activeScope: 'TRYOUT' | 'LATIHAN' = pillar === 'latihan' ? 'LATIHAN' : 'TRYOUT';

  const fetchPackages = useCallback(async () => {
    const [resTo, resLat] = await Promise.all([
      fetch('/api/packages?all=true&type=TRYOUT_SKD', { cache: 'no-store' }),
      fetch('/api/packages?all=true&type=LATIHAN', { cache: 'no-store' }),
    ]);
    if (resTo.ok) {
      const data = await resTo.json();
      const list: PackageRow[] = data.packages || [];
      setTryoutPackages(list);
      setSelectedTryoutId((prev) => {
        if (prev && list.some((item) => item.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    }
    if (resLat.ok) {
      const data = await resLat.json();
      setPackages(data.packages || []);
    }
  }, []);

  const fetchQuestions = useCallback(async () => {
    if (pillar === 'tryout' && !selectedTryoutId) {
      setQuestions([]);
      setScopeStats({ TWK: 0, TIU: 0, TKP: 0, total: 0 });
      setQTotalPages(1);
      return;
    }

    setLoadingQ(true);
    try {
      const params = new URLSearchParams({
        page: String(qPage),
        pageSize: '20',
      });
      if (pillar === 'tryout' && selectedTryoutId) {
        params.set('packageId', String(selectedTryoutId));
      } else {
        params.set('scope', activeScope);
      }
      if (qCategory) params.set('category', qCategory);
      if (qSearch.trim()) params.set('q', qSearch.trim());

      const res = await fetch(`/api/questions?${params.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setQuestions(data.questions || []);
        setScopeStats(data.stats || { TWK: 0, TIU: 0, TKP: 0, total: 0 });
        if (typeof data.latihanTotal === 'number') setLatihanTotal(data.latihanTotal);
        setQTotalPages(Math.max(1, data.pagination?.totalPages || 1));
      }
    } finally {
      setLoadingQ(false);
    }
  }, [activeScope, pillar, qCategory, qPage, qSearch, selectedTryoutId]);

  const fetchMaterials = useCallback(async () => {
    const res = await fetch('/api/materials?all=true', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      setMaterials(data.materials || []);
    }
  }, []);

  useEffect(() => {
    fetchPackages();
    fetchMaterials();
  }, [fetchPackages, fetchMaterials]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  // Reset filters & import preview when switching pillar or selected Tryout package
  useEffect(() => {
    setImportScope(pillar === 'latihan' ? 'LATIHAN' : 'TRYOUT');
    setPreviewList([]);
    setImportErrors([]);
    setImportSuccess(null);
    setQPage(1);
    setQCategory('');
    setQSearch('');
  }, [pillar, selectedTryoutId]);

  // --- TRYOUT PACKAGE HANDLERS ---
  function openCreateTryoutPackage() {
    setEditingToId(null);
    setToTitle(`Tryout SKD Paket ${tryoutPackages.length + 1}`);
    setToDesc('Simulasi penuh 110 soal SKD CPNS (30 TWK, 35 TIU, 45 TKP) dalam 100 menit.');
    setToShuffle(true);
    setToActive(true);
    setToModalOpen(true);
  }

  function openEditTryoutPackage(p: PackageRow) {
    setEditingToId(p.id);
    setToTitle(p.title);
    setToDesc(p.description || '');
    setToShuffle(p.shuffleQuestions);
    setToActive(p.isActive);
    setToModalOpen(true);
  }

  async function saveTryoutPackage(e: React.FormEvent) {
    e.preventDefault();
    setSavingTo(true);
    try {
      const url = editingToId ? `/api/packages/${editingToId}` : '/api/packages';
      const method = editingToId ? 'PATCH' : 'POST';
      const payload = editingToId
        ? {
            title: toTitle.trim(),
            description: toDesc.trim(),
            shuffleQuestions: toShuffle,
            isActive: toActive,
          }
        : {
            type: 'TRYOUT_SKD',
            title: toTitle.trim(),
            description: toDesc.trim(),
            category: 'CAMPURAN',
            questionCount: SKD_CONFIG.TOTAL_QUESTIONS,
            durationMinutes: SKD_CONFIG.DURATION_MINUTES,
            shuffleQuestions: toShuffle,
            showInstantExplanation: false,
            passingScore: 311,
            isActive: toActive,
          };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setToModalOpen(false);
        await fetchPackages();
        if (!editingToId && data.package?.id) {
          setSelectedTryoutId(data.package.id);
        }
      }
    } finally {
      setSavingTo(false);
    }
  }

  async function deleteTryoutPackage(p: PackageRow) {
    if (
      !confirm(
        `Hapus "${p.title}"? Paket ini akan dihapus dari daftar Tryout (soal-soal yang ada tidak dihapus permanen, hanya dilepas dari paket ini).`
      )
    ) {
      return;
    }
    await fetch(`/api/packages/${p.id}`, { method: 'DELETE' });
    await fetchPackages();
  }

  // --- MANUAL QUESTION HANDLERS ---
  function openCreateQuestion(defaultScope: QuestionUsageScope, targetPackageId: number | null = null) {
    setEditingQId(null);
    setFormCategory('TWK');
    setFormSubtopic('Pilar Negara');
    setFormDifficulty('SEDANG');
    setFormUsageScope(defaultScope);
    setFormPackageId(targetPackageId);
    setFormQuestionText('');
    setFormQuestionImages([]);
    setFormOptions([
      { key: 'A', text: '', score: 5 },
      { key: 'B', text: '', score: 0 },
      { key: 'C', text: '', score: 0 },
      { key: 'D', text: '', score: 0 },
      { key: 'E', text: '', score: 0 },
    ]);
    setFormCorrect('A');
    setFormExplanation('');
    setQFormError(null);
    setQModalOpen(true);
  }

  function openEditQuestion(q: QuestionRow) {
    setEditingQId(q.id);
    setFormCategory(q.category);
    setFormSubtopic(q.subtopic);
    setFormDifficulty(q.difficulty);
    setFormUsageScope(q.usageScope || 'SEMUA');
    setFormPackageId(q.packageId ?? null);
    setFormQuestionText(q.questionText);
    setFormQuestionImages(q.questionImages || []);
    const keys: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];
    setFormOptions(
      keys.map((k, idx) => {
        const found = q.options.find((o) => o.key === k);
        return found || { key: k, text: '', score: q.category === 'TKP' ? Math.max(1, 5 - idx) : 0 };
      })
    );
    setFormCorrect(q.correctOption || 'A');
    setFormExplanation(q.explanation || '');
    setQFormError(null);
    setQModalOpen(true);
  }

  function readImageAsBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Gagal membaca gambar'));
      reader.readAsDataURL(file);
    });
  }

  async function handleQuestionImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const added: QuestionImage[] = [];
    for (const f of files) {
      if (f.size > 4 * 1024 * 1024) {
        setQFormError(`Gambar "${f.name}" melebihi batas 4 MB.`);
        continue;
      }
      const dataUrl = await readImageAsBase64(f);
      if (dataUrl) added.push({ url: dataUrl, alt: f.name });
    }
    if (added.length > 0) {
      setFormQuestionImages((prev) => [...prev, ...added]);
    }
    e.target.value = '';
  }

  async function handleOptionImageUpload(optIdx: number, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setQFormError(`Gambar "${file.name}" melebihi batas 4 MB.`);
      e.target.value = '';
      return;
    }
    const dataUrl = await readImageAsBase64(file);
    if (dataUrl) {
      setFormOptions((prev) =>
        prev.map((o, i) =>
          i === optIdx
            ? { ...o, images: [...(o.images || []), { url: dataUrl, alt: `Pilihan ${o.key}` }] }
            : o
        )
      );
    }
    e.target.value = '';
  }

  async function saveManualQuestion(e: React.FormEvent) {
    e.preventDefault();
    setSavingQ(true);
    setQFormError(null);

    if (formQuestionText.trim().length < 3 && formQuestionImages.length === 0) {
      setQFormError('Isi teks pertanyaan minimal 3 karakter atau unggah minimal 1 gambar soal.');
      setSavingQ(false);
      return;
    }

    const validOptions = formOptions
      .filter((o) => o.text.trim().length > 0 || (o.images && o.images.length > 0))
      .map((o) => ({
        key: o.key,
        text: o.text.trim() || o.key,
        score: formCategory === 'TKP' ? Number(o.score) || 1 : o.key === formCorrect ? 5 : 0,
        ...(o.images && o.images.length > 0 ? { images: o.images } : {}),
      }));

    if (validOptions.length < 2) {
      setQFormError('Minimal harus mengisi 2 pilihan jawaban (teks atau gambar).');
      setSavingQ(false);
      return;
    }

    const payload = {
      category: formCategory,
      subtopic: formSubtopic.trim() || 'Umum',
      difficulty: formDifficulty,
      usageScope: formUsageScope,
      packageId: formUsageScope === 'LATIHAN' ? null : formPackageId,
      questionText: formQuestionText.trim() || 'Perhatikan gambar berikut!',
      questionImages: formQuestionImages,
      options: validOptions,
      correctOption: formCategory === 'TKP' ? null : formCorrect,
      explanation: formExplanation.trim(),
    };

    try {
      const url = editingQId ? `/api/questions/${editingQId}` : '/api/questions';
      const method = editingQId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setQFormError(data.error || 'Gagal menyimpan soal.');
        setSavingQ(false);
        return;
      }
      setQModalOpen(false);
      await Promise.all([fetchQuestions(), fetchPackages()]);
    } finally {
      setSavingQ(false);
    }
  }

  async function deleteQuestion(id: number) {
    if (!confirm('Hapus soal ini dari bank soal?')) return;
    await fetch(`/api/questions/${id}`, { method: 'DELETE' });
    await Promise.all([fetchQuestions(), fetchPackages()]);
  }

  // --- MULTI-FORMAT IMPORT HANDLERS ---
  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.toLowerCase();
    if (ext.endsWith('.csv')) setImportFormat('CSV');
    else if (ext.endsWith('.json')) setImportFormat('JSON');
    else if (ext.endsWith('.xml')) setImportFormat('MOODLE_XML');
    else if (ext.endsWith('.gift')) setImportFormat('GIFT');

    const reader = new FileReader();
    reader.onload = () => {
      setImportText(String(reader.result || ''));
      setImportFileMeta({ name: file.name, size: file.size });
      setPreviewList([]);
      setImportErrors([]);
      setImportSuccess(null);
    };
    reader.readAsText(file);
  }

  function downloadTemplate(format: ImportFormat) {
    const tpl = SAMPLE_TEMPLATES[format];
    const blob = new Blob([tpl.content], { type: tpl.mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = tpl.filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function runImport(dryRun: boolean) {
    if (!importText.trim()) {
      setImportErrors(['Silakan unggah file atau tempel konten soal terlebih dahulu.']);
      return;
    }
    const targetPackageId = pillar === 'tryout' ? selectedTryoutId : null;
    if (pillar === 'tryout' && !targetPackageId) {
      setImportErrors(['Pilih atau buat Paket Tryout SKD terlebih dahulu sebelum mengimpor soal.']);
      return;
    }

    setImporting(true);
    setImportErrors([]);
    setImportSuccess(null);

    try {
      const res = await fetch('/api/questions/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          format: importFormat,
          content: importText,
          defaultCategory: importDefaultCat,
          usageScope: pillar === 'tryout' ? 'TRYOUT' : importScope,
          packageId: targetPackageId,
          dryRun,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setImportErrors(data.errors?.length ? data.errors : [data.error || 'Gagal memproses impor.']);
        setImporting(false);
        return;
      }

      if (dryRun) {
        setPreviewList(data.preview || []);
        setImportErrors(data.errors || []);
      } else {
        const destLabel =
          pillar === 'tryout' && selectedTryout
            ? `paket "${selectedTryout.title}"`
            : `kategori "${SCOPE_BADGE[importScope].label}"`;
        setImportSuccess(`Berhasil mengimpor ${data.importedCount} soal ke ${destLabel}!`);
        setPreviewList([]);
        setImportText('');
        setImportFileMeta(null);
        await Promise.all([fetchQuestions(), fetchPackages()]);
      }
    } finally {
      setImporting(false);
    }
  }

  // --- CUSTOM PRACTICE PACKAGE HANDLERS ---
  function openCreatePackage() {
    setEditingPkgId(null);
    setPkgTitle('');
    setPkgDesc('');
    setPkgCat('CAMPURAN');
    setPkgSubtopic('');
    setPkgCount(20);
    setPkgDuration(20);
    setPkgPassing('65');
    setPkgShuffle(true);
    setPkgInstant(true);
    setPkgActive(true);
    setPkgModalOpen(true);
  }

  function openEditPackage(p: PackageRow) {
    setEditingPkgId(p.id);
    setPkgTitle(p.title);
    setPkgDesc(p.description || '');
    setPkgCat(p.category);
    setPkgSubtopic(p.subtopic || '');
    setPkgCount(p.questionCount);
    setPkgDuration(p.durationMinutes);
    setPkgPassing(p.passingScore !== null ? String(p.passingScore) : '');
    setPkgShuffle(p.shuffleQuestions);
    setPkgInstant(p.showInstantExplanation);
    setPkgActive(p.isActive);
    setPkgModalOpen(true);
  }

  async function savePackage(e: React.FormEvent) {
    e.preventDefault();
    setSavingPkg(true);
    const payload = {
      type: 'LATIHAN',
      title: pkgTitle.trim(),
      description: pkgDesc.trim(),
      category: pkgCat,
      subtopic: pkgSubtopic.trim() || null,
      questionCount: Number(pkgCount),
      durationMinutes: Number(pkgDuration),
      passingScore: pkgPassing.trim() ? Number(pkgPassing) : null,
      shuffleQuestions: pkgShuffle,
      showInstantExplanation: pkgInstant,
      isActive: pkgActive,
    };

    try {
      const url = editingPkgId ? `/api/packages/${editingPkgId}` : '/api/packages';
      const method = editingPkgId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setPkgModalOpen(false);
        await fetchPackages();
      }
    } finally {
      setSavingPkg(false);
    }
  }

  async function togglePackageActive(p: PackageRow) {
    await fetch(`/api/packages/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !p.isActive }),
    });
    await fetchPackages();
  }

  async function deletePackage(id: number) {
    if (!confirm('Hapus paket latihan ini?')) return;
    await fetch(`/api/packages/${id}`, { method: 'DELETE' });
    await fetchPackages();
  }

  // --- MATERIAL HANDLERS ---
  function openCreateMaterial() {
    setEditingMatId(null);
    setMatTitle('');
    setMatCat('TWK');
    setMatSubtopic('');
    setMatSummary('');
    setMatContent('## Pokok Bahasan\nTulis ringkasan materi dalam format Markdown di sini...');
    setMatReadMinutes(8);
    setMatPublished(true);
    setMatModalOpen(true);
  }

  function openEditMaterial(m: MaterialRow) {
    setEditingMatId(m.id);
    setMatTitle(m.title);
    setMatCat(m.category);
    setMatSubtopic(m.subtopic);
    setMatSummary(m.summary);
    setMatContent(m.content);
    setMatReadMinutes(m.readMinutes);
    setMatPublished(m.isPublished);
    setMatModalOpen(true);
  }

  async function saveMaterial(e: React.FormEvent) {
    e.preventDefault();
    setSavingMat(true);
    const payload = {
      title: matTitle.trim(),
      category: matCat,
      subtopic: matSubtopic.trim() || 'Umum',
      summary: matSummary.trim(),
      content: matContent.trim(),
      readMinutes: Number(matReadMinutes) || 8,
      isPublished: matPublished,
    };
    try {
      const url = editingMatId ? `/api/materials/${editingMatId}` : '/api/materials';
      const method = editingMatId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setMatModalOpen(false);
        await fetchMaterials();
      }
    } finally {
      setSavingMat(false);
    }
  }

  async function deleteMaterial(id: number) {
    if (!confirm('Hapus modul materi ini?')) return;
    await fetch(`/api/materials/${id}`, { method: 'DELETE' });
    await fetchMaterials();
  }

  const readyTryoutCount = tryoutPackages.filter((p) => p.stats?.isReady).length;
  const selectedStats = selectedTryout?.stats || {
    TWK: 0,
    TIU: 0,
    TKP: 0,
    total: 0,
    isReady: false,
  };

  const filteredMaterials = materials.filter((m) => {
    if (matFilterCat && m.category !== matFilterCat) return false;
    if (matSearch.trim()) {
      const q = matSearch.toLowerCase();
      return m.title.toLowerCase().includes(q) || m.subtopic.toLowerCase().includes(q);
    }
    return true;
  });

  // Reusable Bank Soal Table renderer for both Tryout (per-package) & Latihan pillars
  function renderQuestionBank(scope: 'TRYOUT' | 'LATIHAN', targetPkg: PackageRow | null = null) {
    const label = targetPkg ? `Soal ke ${targetPkg.title}` : 'Soal Latihan';
    const exportQuery = targetPkg
      ? `packageId=${targetPkg.id}`
      : `scope=${scope}`;

    return (
      <div className="mt-5 rounded-lg border border-paper-300 bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-400" />
              <input
                type="text"
                value={qSearch}
                onChange={(e) => {
                  setQSearch(e.target.value);
                  setQPage(1);
                }}
                placeholder="Cari teks soal atau subtopik..."
                className="w-full rounded-md border border-paper-300 bg-paper-50 py-2 pl-9 pr-3 text-xs text-ink-900 outline-none focus:border-ink-900 focus:bg-white"
              />
            </div>
            <select
              value={qCategory}
              onChange={(e) => {
                setQCategory(e.target.value);
                setQPage(1);
              }}
              className="rounded-md border border-paper-300 bg-paper-50 px-3 py-2 text-xs font-medium text-ink-800 outline-none focus:border-ink-900"
            >
              <option value="">Semua Subtes ({scopeStats.total})</option>
              <option value="TWK">TWK ({scopeStats.TWK})</option>
              <option value="TIU">TIU ({scopeStats.TIU})</option>
              <option value="TKP">TKP ({scopeStats.TKP})</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/api/questions/export?format=csv&${exportQuery}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-paper-300 bg-paper-50 px-3 py-2 text-xs font-medium text-ink-700 hover:bg-paper-100"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </a>
            <a
              href={`/api/questions/export?format=json&${exportQuery}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-paper-300 bg-paper-50 px-3 py-2 text-xs font-medium text-ink-700 hover:bg-paper-100"
            >
              <Download className="h-3.5 w-3.5" />
              JSON
            </a>
            <button
              onClick={() => openCreateQuestion(scope, targetPkg?.id ?? null)}
              className="inline-flex items-center gap-1.5 rounded-md bg-garuda-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-garuda-700"
            >
              <Plus className="h-4 w-4" />
              Tambah {targetPkg ? 'Soal ke Paket Ini' : label}
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-paper-300 font-mono text-[11px] uppercase text-ink-500">
                <th className="py-2.5 pr-3">ID</th>
                <th className="py-2.5 px-2">Subtes &amp; Cakupan</th>
                <th className="py-2.5 px-2">Pertanyaan</th>
                <th className="py-2.5 px-2">Kunci / Sumber</th>
                <th className="py-2.5 pl-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-paper-200">
              {loadingQ ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-ink-500">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                  </td>
                </tr>
              ) : questions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-ink-500">
                    {targetPkg
                      ? `Belum ada soal di "${targetPkg.title}". Klik "Tambah Soal ke Paket Ini" atau gunakan tab Impor Massal.`
                      : 'Belum ada soal untuk kategori ini. Klik tombol Tambah atau gunakan tab Impor Massal.'}
                  </td>
                </tr>
              ) : (
                questions.map((q) => {
                  const badge = SCOPE_BADGE[q.usageScope || 'SEMUA'];
                  return (
                    <tr key={q.id} className="hover:bg-paper-50">
                      <td className="py-3 pr-3 font-mono text-ink-400">#{q.id}</td>
                      <td className="py-3 px-2 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-ink-950 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                            {q.category}
                          </span>
                          <span
                            className={cn(
                              'rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium',
                              badge.className
                            )}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-ink-500">{q.subtopic}</p>
                      </td>
                      <td className="max-w-md py-3 px-2 align-top text-ink-900">
                        <div className="flex items-start gap-2.5">
                          {q.questionImages && q.questionImages[0] ? (
                            <img
                              src={q.questionImages[0].url}
                              alt="Thumb"
                              className="h-10 w-10 shrink-0 rounded border border-paper-300 bg-white object-contain p-0.5"
                            />
                          ) : null}
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 leading-relaxed">{q.questionText}</p>
                            {(() => {
                              const totalImgs =
                                (q.questionImages?.length || 0) +
                                q.options.reduce((acc, o) => acc + (o.images?.length || 0), 0);
                              return totalImgs > 0 ? (
                                <span className="mt-1 inline-flex items-center gap-1 rounded bg-paper-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-700">
                                  <ImagePlus className="h-3 w-3" />
                                  {totalImgs} Gambar
                                </span>
                              ) : null;
                            })()}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-2 align-top font-mono">
                        <span className="font-semibold text-emerald-700">
                          {q.category === 'TKP'
                            ? `Poin 5: ${q.correctOption}`
                            : `Kunci: ${q.correctOption}`}
                        </span>
                        <p className="mt-0.5 text-[10px] text-ink-400">{q.sourceFormat}</p>
                      </td>
                      <td className="py-3 pl-2 text-right align-top">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => openEditQuestion(q)}
                            className="rounded p-1.5 text-ink-600 hover:bg-paper-200 hover:text-ink-950"
                            title="Edit soal"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => deleteQuestion(q.id)}
                            className="rounded p-1.5 text-ink-500 hover:bg-garuda-50 hover:text-garuda-700"
                            title="Hapus soal"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-paper-200 pt-4 font-mono text-xs text-ink-600">
          <span>
            Halaman {qPage} dari {qTotalPages}
          </span>
          <div className="flex gap-2">
            <button
              disabled={qPage <= 1}
              onClick={() => setQPage((p) => Math.max(1, p - 1))}
              className="rounded border border-paper-300 px-3 py-1 hover:bg-paper-50 disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <button
              disabled={qPage >= qTotalPages}
              onClick={() => setQPage((p) => p + 1)}
              className="rounded border border-paper-300 px-3 py-1 hover:bg-paper-50 disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Reusable Multi-Format Moodle Importer renderer for both Tryout (scoped to package) & Latihan pillars
  function renderImporter(scopeLabel: string, targetPkg: PackageRow | null = null) {
    return (
      <div className="mt-5 rounded-lg border border-paper-300 bg-white p-6">
        <div className="border-b border-paper-200 pb-4">
          <h3 className="font-serif text-xl font-medium text-ink-950">
            Impor Massal {targetPkg ? `ke ${targetPkg.title}` : scopeLabel} (Ala Moodle)
          </h3>
          <p className="mt-1 text-xs text-ink-600">
            Mendukung 5 format standar: CSV, JSON, Moodle XML (termasuk bobot TKP 100/80/60/40/20), Aiken (.txt), dan GIFT (.gift). Cek hasil lewat Pratinjau &amp; Validasi sebelum menyimpan.
          </p>
        </div>

        {/* Format Cards */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {(
            [
              ['CSV', 'CSV Spreadsheet', '.csv (koma / titik koma)'],
              ['JSON', 'JSON / CAT BKN', '.json standar & gambar base64'],
              ['MOODLE_XML', 'Moodle XML', '.xml ekspor Moodle'],
              ['AIKEN', 'Aiken Format', '.txt plain-text Moodle'],
              ['GIFT', 'GIFT Format', '.gift bobot TKP/TWK'],
            ] as const
          ).map(([fmt, title, desc]) => (
            <button
              key={fmt}
              type="button"
              onClick={() => {
                setImportFormat(fmt);
                setPreviewList([]);
                setImportErrors([]);
              }}
              className={cn(
                'rounded-md border p-3 text-left transition-colors',
                importFormat === fmt
                  ? 'border-ink-950 bg-paper-100 ring-1 ring-ink-950'
                  : 'border-paper-300 bg-white hover:bg-paper-50'
              )}
            >
              <p className="font-mono text-xs font-bold text-ink-950">{title}</p>
              <p className="mt-0.5 text-[11px] text-ink-500">{desc}</p>
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-paper-200 bg-paper-50 p-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-ink-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-ink-700">
              <Upload className="h-3.5 w-3.5" />
              Pilih File ({importFormat})
              <input
                type="file"
                accept=".csv,.json,.xml,.txt,.gift"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-ink-600">Subtes Bawaan:</span>
              <select
                value={importDefaultCat}
                onChange={(e) => setImportDefaultCat(e.target.value as QuestionCategory)}
                className="rounded border border-paper-300 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-ink-900"
              >
                <option value="TWK">TWK</option>
                <option value="TIU">TIU</option>
                <option value="TKP">TKP</option>
              </select>
            </div>

            {targetPkg ? (
              <div className="flex items-center gap-1.5 rounded border border-garuda-200 bg-garuda-50 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-garuda-700">
                <FolderKanban className="h-3.5 w-3.5" />
                Target: {targetPkg.title}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-ink-600">Peruntukan:</span>
                <select
                  value={importScope}
                  onChange={(e) => setImportScope(e.target.value as QuestionUsageScope)}
                  className="rounded border border-paper-300 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-ink-900"
                >
                  <option value="LATIHAN">Khusus Latihan Soal</option>
                  <option value="SEMUA">Keduanya (Tryout &amp; Latihan)</option>
                </select>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setImportText(SAMPLE_TEMPLATES[importFormat].content);
                setImportFileMeta(null);
                setPreviewList([]);
                setImportErrors([]);
              }}
              className="rounded-md border border-paper-300 bg-white px-3 py-1.5 text-xs font-medium text-ink-800 hover:bg-paper-100"
            >
              Muat Contoh ke Editor
            </button>
            <button
              type="button"
              onClick={() => downloadTemplate(importFormat)}
              className="inline-flex items-center gap-1 rounded-md border border-paper-300 bg-white px-3 py-1.5 text-xs font-medium text-ink-800 hover:bg-paper-100"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh Template
            </button>
          </div>
        </div>

        {importText.length > 200000 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950">
            <div>
              <p className="font-semibold">
                File siap diproses: {importFileMeta?.name || `Data ${importFormat}`} (
                {((importFileMeta?.size || importText.length) / (1024 * 1024)).toFixed(2)} MB)
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-800">
                Konten berukuran besar (misalnya berisi gambar base64) disembunyikan dari editor teks agar browser tetap ringan. Klik &quot;Pratinjau &amp; Validasi&quot; untuk memeriksa soal.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setImportText('');
                setImportFileMeta(null);
                setPreviewList([]);
                setImportErrors([]);
              }}
              className="rounded border border-emerald-300 bg-white px-3 py-1.5 font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              Ganti File
            </button>
          </div>
        ) : (
          <textarea
            rows={9}
            value={importText}
            onChange={(e) => {
              setImportText(e.target.value);
              setImportFileMeta(null);
            }}
            placeholder={`Tempel isi file ${importFormat} di sini atau unggah file di atas...`}
            className="mt-4 w-full rounded-md border border-paper-300 bg-paper-50 p-3.5 font-mono text-xs leading-relaxed text-ink-900 outline-none focus:border-ink-900 focus:bg-white"
          />
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={importing}
            onClick={() => runImport(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-ink-950 bg-white px-4 py-2 text-xs font-semibold text-ink-950 hover:bg-ink-950 hover:text-white disabled:opacity-50"
          >
            {importing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Pratinjau &amp; Validasi
          </button>

          <button
            type="button"
            disabled={importing || previewList.length === 0}
            onClick={() => runImport(false)}
            className="inline-flex items-center gap-1.5 rounded-md bg-garuda-600 px-4 py-2 text-xs font-semibold text-white hover:bg-garuda-700 disabled:opacity-40"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Simpan {previewList.length > 0 ? `${previewList.length} Soal ` : ''}
            {targetPkg ? `ke ${targetPkg.title}` : 'ke Database'}
          </button>
        </div>

        {importSuccess ? (
          <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
            {importSuccess}
          </div>
        ) : null}

        {importErrors.length > 0 ? (
          <div className="mt-4 rounded-md border border-garuda-200 bg-garuda-50 p-4 text-xs text-garuda-800">
            <p className="font-semibold">Catatan Validasi ({importErrors.length}):</p>
            <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
              {importErrors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {previewList.length > 0 ? (
          <div className="mt-5">
            <p className="font-mono text-xs font-semibold text-emerald-700">
              Pratinjau Berhasil: {previewList.length} soal siap disimpan ke{' '}
              {targetPkg ? targetPkg.title : SCOPE_BADGE[importScope].label}
            </p>
            <div className="mt-2 max-h-72 overflow-y-auto rounded-md border border-paper-300">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-paper-100 font-mono text-[11px] uppercase text-ink-600">
                  <tr>
                    <th className="p-2.5">#</th>
                    <th className="p-2.5">Subtes</th>
                    <th className="p-2.5">Pertanyaan</th>
                    <th className="p-2.5">Opsi &amp; Kunci</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-paper-200">
                  {previewList.map((q, i) => (
                    <tr key={i}>
                      <td className="p-2.5 font-mono text-ink-400">{i + 1}</td>
                      <td className="p-2.5 font-mono font-semibold">
                        {q.category}
                        <span className="block font-sans text-[10px] font-normal text-ink-500">
                          {q.subtopic}
                        </span>
                      </td>
                      <td className="p-2.5 text-ink-900">
                        <div className="flex items-start gap-2">
                          {q.questionImages && q.questionImages[0] ? (
                            <img
                              src={q.questionImages[0].url}
                              alt="Thumb"
                              className="h-9 w-9 shrink-0 rounded border border-paper-300 bg-white object-contain p-0.5"
                            />
                          ) : null}
                          <span>{q.questionText}</span>
                        </div>
                      </td>
                      <td className="p-2.5 font-mono text-[11px]">
                        <div>
                          {q.options.length} opsi · Kunci {q.correctOption}
                        </div>
                        {(() => {
                          const imgCount =
                            (q.questionImages?.length || 0) +
                            q.options.reduce((acc, o) => acc + (o.images?.length || 0), 0);
                          return imgCount > 0 ? (
                            <span className="mt-0.5 inline-flex items-center gap-1 rounded bg-paper-200 px-1.5 py-0.5 text-[10px] font-semibold text-ink-700">
                              <ImagePlus className="h-3 w-3" />
                              {imgCount} gambar
                            </span>
                          ) : null;
                        })()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mt-8">
      {/* 3 Main Logical Pillars Navigation Cards */}
      <div className="grid gap-3 md:grid-cols-3">
        <button
          type="button"
          onClick={() => setPillar('tryout')}
          className={cn(
            'flex flex-col justify-between rounded-lg border p-5 text-left transition-colors',
            pillar === 'tryout'
              ? 'border-ink-950 bg-white ring-1 ring-ink-950'
              : 'border-paper-300 bg-white/70 hover:border-ink-400 hover:bg-white'
          )}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-garuda-700">
              <ClipboardCheck className="h-4 w-4" />
              1. Tryout SKD 110
            </span>
            <span className="rounded bg-garuda-50 px-2 py-0.5 font-mono text-[10px] font-bold text-garuda-700">
              {tryoutPackages.length} PAKET
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-ink-600">
            Buat banyak paket Tryout SKD terpisah (Paket 1, 2, 3, dst.), masing-masing dengan bank 110 soal (30 TWK · 35 TIU · 45 TKP).
          </p>
          <p className="mt-3 font-mono text-xs font-semibold text-ink-900">
            {readyTryoutCount} dari {tryoutPackages.length} paket siap digunakan
          </p>
        </button>

        <button
          type="button"
          onClick={() => setPillar('latihan')}
          className={cn(
            'flex flex-col justify-between rounded-lg border p-5 text-left transition-colors',
            pillar === 'latihan'
              ? 'border-ink-950 bg-white ring-1 ring-ink-950'
              : 'border-paper-300 bg-white/70 hover:border-ink-400 hover:bg-white'
          )}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-ochre-800">
              <SlidersHorizontal className="h-4 w-4" />
              2. Latihan Soal Kustom
            </span>
            <span className="rounded bg-paper-200 px-2 py-0.5 font-mono text-[10px] font-bold text-ink-800">
              {packages.length} PAKET
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-ink-600">
            Atur paket latihan (jumlah soal, durasi, pembahasan langsung) serta kelola &amp; impor bank soal khusus Latihan.
          </p>
          <p className="mt-3 font-mono text-xs font-semibold text-ink-900">
            {latihanTotal} soal tersedia untuk Latihan
          </p>
        </button>

        <button
          type="button"
          onClick={() => setPillar('materi')}
          className={cn(
            'flex flex-col justify-between rounded-lg border p-5 text-left transition-colors',
            pillar === 'materi'
              ? 'border-ink-950 bg-white ring-1 ring-ink-950'
              : 'border-paper-300 bg-white/70 hover:border-ink-400 hover:bg-white'
          )}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-ink-800">
              <BookOpen className="h-4 w-4" />
              3. Materi Belajar
            </span>
            <span className="rounded bg-paper-200 px-2 py-0.5 font-mono text-[10px] font-bold text-ink-800">
              {materials.length} MODUL
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-ink-600">
            Susun modul bacaan TWK, TIU, dan TKP dalam format Markdown lengkap dengan estimasi waktu baca.
          </p>
          <p className="mt-3 font-mono text-xs font-semibold text-ink-900">
            {materials.filter((m) => m.isPublished).length} terbit ·{' '}
            {materials.filter((m) => !m.isPublished).length} draf
          </p>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* PILLAR 1: TRYOUT SKD 110 (MULTI-PACKAGE)                              */}
      {/* ===================================================================== */}
      {pillar === 'tryout' ? (
        <section className="mt-6">
          {/* Daftar Paket Tryout SKD */}
          <div className="rounded-lg border border-paper-300 bg-white p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-3 border-b border-paper-200 pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-serif text-xl font-medium text-ink-950">
                  Daftar Paket Tryout SKD 110
                </h2>
                <p className="mt-0.5 text-xs text-ink-600">
                  Klik salah satu paket di bawah untuk mengelola bank soal (30 TWK · 35 TIU · 45 TKP) atau mengimpor soal khusus ke paket tersebut.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateTryoutPackage}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-garuda-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-garuda-700"
              >
                <Plus className="h-4 w-4" />
                Buat Paket Tryout Baru
              </button>
            </div>

            {tryoutPackages.length === 0 ? (
              <p className="py-8 text-center text-xs text-ink-500">
                Belum ada paket Tryout SKD. Klik &quot;Buat Paket Tryout Baru&quot; untuk menambahkan Paket 1.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {tryoutPackages.map((tp, idx) => {
                  const st = tp.stats || { TWK: 0, TIU: 0, TKP: 0, total: 0, isReady: false };
                  const isSelected = tp.id === selectedTryoutId;
                  return (
                    <div
                      key={tp.id}
                      onClick={() => setSelectedTryoutId(tp.id)}
                      className={cn(
                        'flex cursor-pointer flex-col justify-between rounded-md border p-4 transition-colors',
                        isSelected
                          ? 'border-ink-950 bg-paper-50 ring-1 ring-ink-950'
                          : 'border-paper-300 bg-white hover:border-ink-400'
                      )}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-bold uppercase text-ink-500">
                            Paket #{idx + 1} · {tp.isActive ? 'AKTIF' : 'NONAKTIF'}
                          </span>
                          <span
                            className={cn(
                              'rounded px-1.5 py-0.5 font-mono text-[10px] font-bold',
                              st.isReady
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-garuda-50 text-garuda-700'
                            )}
                          >
                            {st.isReady ? 'SIAP 110' : `${st.total}/110`}
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-sm font-semibold text-ink-950">{tp.title}</h3>
                        <p className="mt-1 line-clamp-2 text-[11px] text-ink-500">
                          {tp.description || 'Simulasi SKD CPNS 110 soal · 100 menit.'}
                        </p>
                        <p className="mt-2.5 font-mono text-[11px] text-ink-700">
                          TWK <strong>{st.TWK}</strong>/30 · TIU <strong>{st.TIU}</strong>/35 · TKP{' '}
                          <strong>{st.TKP}</strong>/45
                        </p>
                      </div>

                      <div
                        className="mt-3 flex items-center justify-between border-t border-paper-200 pt-2.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => togglePackageActive(tp)}
                          className="text-[11px] font-medium text-ink-600 hover:text-ink-950 hover:underline"
                        >
                          {tp.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditTryoutPackage(tp)}
                            className="rounded p-1 text-ink-600 hover:bg-paper-200 hover:text-ink-950"
                            title="Edit paket"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteTryoutPackage(tp)}
                            className="rounded p-1 text-ink-500 hover:bg-garuda-50 hover:text-garuda-700"
                            title="Hapus paket"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Detail Kesiapan & Bank Soal untuk Paket Tryout Terpilih */}
          {selectedTryout ? (
            <>
              <div className="mt-5 rounded-lg border border-paper-300 bg-white p-5 sm:p-6">
                <div className="flex flex-col justify-between gap-3 border-b border-paper-200 pb-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-garuda-700">
                      Paket Terpilih
                    </p>
                    <h3 className="mt-0.5 font-serif text-xl font-medium text-ink-950">
                      {selectedTryout.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="inline-flex items-center gap-1 rounded border border-paper-300 bg-paper-50 px-2.5 py-1 text-ink-800">
                      <Clock className="h-3.5 w-3.5" /> 100 Menit
                    </span>
                    <span className="rounded border border-paper-300 bg-paper-50 px-2.5 py-1 text-ink-800">
                      Skor Maks 550
                    </span>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  {[
                    {
                      code: 'TWK',
                      avail: selectedStats.TWK,
                      quota: SKD_CONFIG.QUOTA.TWK,
                      nab: SKD_CONFIG.PASSING_GRADE.TWK,
                      rule: 'Benar +5 · Salah/Kosong 0',
                    },
                    {
                      code: 'TIU',
                      avail: selectedStats.TIU,
                      quota: SKD_CONFIG.QUOTA.TIU,
                      nab: SKD_CONFIG.PASSING_GRADE.TIU,
                      rule: 'Benar +5 · Salah/Kosong 0',
                    },
                    {
                      code: 'TKP',
                      avail: selectedStats.TKP,
                      quota: SKD_CONFIG.QUOTA.TKP,
                      nab: SKD_CONFIG.PASSING_GRADE.TKP,
                      rule: 'Skala 1–5 per opsi · Kosong 0',
                    },
                  ].map((s) => {
                    const ok = s.avail >= s.quota;
                    const pct = Math.min(100, Math.round((s.avail / s.quota) * 100));
                    return (
                      <div key={s.code} className="rounded-md border border-paper-200 bg-paper-50 p-4">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold text-ink-950">
                            {s.code} · {s.quota} Soal
                          </span>
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 font-mono text-[10px] font-bold',
                              ok ? 'text-emerald-700' : 'text-garuda-700'
                            )}
                          >
                            {ok ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <AlertCircle className="h-3 w-3" />
                            )}
                            {s.avail}/{s.quota}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-ink-600">{s.rule}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-garuda-700">
                          Ambang Batas: ≥ {s.nab}
                        </p>
                        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-paper-200">
                          <div
                            className={cn('h-full rounded-full', ok ? 'bg-emerald-700' : 'bg-garuda-600')}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sub-tabs inside Selected Tryout Package */}
              <div className="mt-6 flex flex-wrap gap-2 border-b border-paper-300">
                <button
                  type="button"
                  onClick={() => setTryoutSub('bank')}
                  className={cn(
                    'border-b-2 px-4 py-2 text-xs font-semibold transition-colors',
                    tryoutSub === 'bank'
                      ? 'border-garuda-600 text-ink-950'
                      : 'border-transparent text-ink-500 hover:text-ink-900'
                  )}
                >
                  Bank Soal — {selectedTryout.title} ({selectedStats.total})
                </button>
                <button
                  type="button"
                  onClick={() => setTryoutSub('import')}
                  className={cn(
                    'inline-flex items-center gap-1.5 border-b-2 px-4 py-2 text-xs font-semibold transition-colors',
                    tryoutSub === 'import'
                      ? 'border-garuda-600 text-ink-950'
                      : 'border-transparent text-ink-500 hover:text-ink-900'
                  )}
                >
                  <FileUp className="h-3.5 w-3.5" />
                  Impor Massal ke Paket Ini (Ala Moodle)
                </button>
              </div>

              {tryoutSub === 'bank'
                ? renderQuestionBank('TRYOUT', selectedTryout)
                : renderImporter('Soal Tryout SKD', selectedTryout)}
            </>
          ) : null}
        </section>
      ) : null}

      {/* ===================================================================== */}
      {/* PILLAR 2: LATIHAN SOAL KUSTOM                                         */}
      {/* ===================================================================== */}
      {pillar === 'latihan' ? (
        <section className="mt-6">
          {/* Latihan Rules Info Strip */}
          <div className="flex items-start gap-3 rounded-lg border border-paper-300 bg-white px-5 py-4 text-xs text-ink-700">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-ochre-700" />
            <div>
              <p className="font-semibold text-ink-950">Aturan Mode Latihan Soal Kustom</p>
              <p className="mt-0.5 leading-relaxed text-ink-600">
                Jumlah soal, durasi waktu, subtes, dan mode pembahasan langsung dapat dikustomisasi per paket. Saat mengerjakan Latihan Soal, jawaban peserta otomatis <strong>terkunci setelah diklik</strong> dan tidak dapat diubah kembali agar evaluasi belajar lebih objektif.
              </p>
            </div>
          </div>

          {/* Sub-tabs inside Latihan */}
          <div className="mt-6 flex flex-wrap gap-2 border-b border-paper-300">
            <button
              type="button"
              onClick={() => setLatihanSub('packages')}
              className={cn(
                'border-b-2 px-4 py-2 text-xs font-semibold transition-colors',
                latihanSub === 'packages'
                  ? 'border-garuda-600 text-ink-950'
                  : 'border-transparent text-ink-500 hover:text-ink-900'
              )}
            >
              Daftar Paket Latihan ({packages.length})
            </button>
            <button
              type="button"
              onClick={() => setLatihanSub('bank')}
              className={cn(
                'border-b-2 px-4 py-2 text-xs font-semibold transition-colors',
                latihanSub === 'bank'
                  ? 'border-garuda-600 text-ink-950'
                  : 'border-transparent text-ink-500 hover:text-ink-900'
              )}
            >
              Bank Soal Latihan ({latihanTotal})
            </button>
            <button
              type="button"
              onClick={() => setLatihanSub('import')}
              className={cn(
                'inline-flex items-center gap-1.5 border-b-2 px-4 py-2 text-xs font-semibold transition-colors',
                latihanSub === 'import'
                  ? 'border-garuda-600 text-ink-950'
                  : 'border-transparent text-ink-500 hover:text-ink-900'
              )}
            >
              <FileUp className="h-3.5 w-3.5" />
              Impor Massal Soal Latihan (Ala Moodle)
            </button>
          </div>

          {latihanSub === 'packages' ? (
            <div className="mt-5 rounded-lg border border-paper-300 bg-white p-6">
              <div className="flex flex-col justify-between gap-3 border-b border-paper-200 pb-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-serif text-xl font-medium text-ink-950">
                    Paket Latihan Soal (Kustom Jumlah &amp; Waktu)
                  </h3>
                  <p className="mt-0.5 text-xs text-ink-600">
                    Setiap paket menarik soal dari Bank Soal Latihan sesuai kategori dan subtopik yang dipilih.
                  </p>
                </div>
                <button
                  onClick={openCreatePackage}
                  className="inline-flex items-center gap-1.5 rounded-md bg-garuda-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-garuda-700"
                >
                  <Plus className="h-4 w-4" />
                  Buat Paket Latihan
                </button>
              </div>

              <div className="mt-4 divide-y divide-paper-200">
                {packages.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                        <span className="rounded bg-ink-950 px-2 py-0.5 font-bold text-white">
                          {p.category}
                        </span>
                        <span className="font-semibold text-ink-800">
                          {p.questionCount} Soal · {p.durationMinutes} Menit
                        </span>
                        {p.passingScore ? (
                          <span className="text-ink-500">· Target ≥ {p.passingScore}</span>
                        ) : null}
                        <span
                          className={cn(
                            'rounded px-2 py-0.5 font-semibold',
                            p.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-paper-200 text-ink-500'
                          )}
                        >
                          {p.isActive ? 'AKTIF' : 'NONAKTIF'}
                        </span>
                        {p.showInstantExplanation ? (
                          <span className="text-emerald-700">· Pembahasan Langsung</span>
                        ) : null}
                      </div>
                      <h4 className="mt-1 text-sm font-semibold text-ink-950">{p.title}</h4>
                      <p className="mt-0.5 text-xs text-ink-500">{p.description}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => togglePackageActive(p)}
                        className="rounded border border-paper-300 px-2.5 py-1.5 text-xs font-medium text-ink-700 hover:bg-paper-50"
                      >
                        {p.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                      <button
                        onClick={() => openEditPackage(p)}
                        className="inline-flex items-center gap-1 rounded border border-paper-300 px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-paper-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        onClick={() => deletePackage(p.id)}
                        className="inline-flex items-center gap-1 rounded border border-garuda-200 px-3 py-1.5 text-xs font-medium text-garuda-700 hover:bg-garuda-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
                {packages.length === 0 ? (
                  <p className="py-10 text-center text-xs text-ink-500">
                    Belum ada paket latihan. Klik &quot;Buat Paket Latihan&quot; untuk menambahkan.
                  </p>
                ) : null}
              </div>
            </div>
          ) : latihanSub === 'bank' ? (
            renderQuestionBank('LATIHAN', null)
          ) : (
            renderImporter('Soal Latihan', null)
          )}
        </section>
      ) : null}

      {/* ===================================================================== */}
      {/* PILLAR 3: MATERI BELAJAR                                              */}
      {/* ===================================================================== */}
      {pillar === 'materi' ? (
        <section className="mt-6 rounded-lg border border-paper-300 bg-white p-6">
          <div className="flex flex-col justify-between gap-3 border-b border-paper-200 pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-serif text-xl font-medium text-ink-950">Manajemen Materi Belajar</h2>
              <p className="mt-0.5 text-xs text-ink-600">
                Susun modul belajar TWK, TIU, dan TKP menggunakan format Markdown.
              </p>
            </div>
            <button
              onClick={openCreateMaterial}
              className="inline-flex items-center gap-1.5 rounded-md bg-garuda-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-garuda-700"
            >
              <Plus className="h-4 w-4" />
              Tambah Materi
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-400" />
              <input
                type="text"
                value={matSearch}
                onChange={(e) => setMatSearch(e.target.value)}
                placeholder="Cari judul atau subtopik materi..."
                className="w-full rounded-md border border-paper-300 bg-paper-50 py-2 pl-9 pr-3 text-xs text-ink-900 outline-none focus:border-ink-900 focus:bg-white"
              />
            </div>
            <select
              value={matFilterCat}
              onChange={(e) => setMatFilterCat(e.target.value)}
              className="rounded-md border border-paper-300 bg-paper-50 px-3 py-2 text-xs font-medium text-ink-800"
            >
              <option value="">Semua Subtes</option>
              <option value="TWK">TWK</option>
              <option value="TIU">TIU</option>
              <option value="TKP">TKP</option>
            </select>
          </div>

          <div className="mt-4 divide-y divide-paper-200">
            {filteredMaterials.map((m) => (
              <div
                key={m.id}
                className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span className="rounded bg-ink-950 px-2 py-0.5 font-bold text-white">
                      {m.category}
                    </span>
                    <span className="text-ink-500">{m.subtopic}</span>
                    <span className="text-ink-400">· {m.readMinutes} menit</span>
                    <span
                      className={cn(
                        'rounded px-1.5 py-0.5 font-semibold',
                        m.isPublished
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-paper-200 text-ink-500'
                      )}
                    >
                      {m.isPublished ? 'TERBIT' : 'DRAF'}
                    </span>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-ink-950">{m.title}</h3>
                  <p className="mt-0.5 line-clamp-1 text-xs text-ink-500">{m.summary}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEditMaterial(m)}
                    className="inline-flex items-center gap-1 rounded border border-paper-300 px-3 py-1.5 text-xs font-medium text-ink-700 hover:bg-paper-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    onClick={() => deleteMaterial(m.id)}
                    className="inline-flex items-center gap-1 rounded border border-garuda-200 px-3 py-1.5 text-xs font-medium text-garuda-700 hover:bg-garuda-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                </div>
              </div>
            ))}
            {filteredMaterials.length === 0 ? (
              <p className="py-10 text-center text-xs text-ink-500">Tidak ada materi ditemukan.</p>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* MODAL: BUAT / EDIT PAKET TRYOUT SKD */}
      {toModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink-950/50 p-4">
          <div className="my-8 w-full max-w-lg rounded-lg border border-paper-300 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-paper-200 pb-3">
              <h3 className="font-serif text-xl font-medium text-ink-950">
                {editingToId ? 'Edit Paket Tryout SKD' : 'Buat Paket Tryout SKD Baru'}
              </h3>
              <button onClick={() => setToModalOpen(false)} className="text-ink-500 hover:text-ink-900">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={saveTryoutPackage} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-700">
                  Nama Paket Tryout
                </label>
                <input
                  type="text"
                  required
                  value={toTitle}
                  onChange={(e) => setToTitle(e.target.value)}
                  placeholder="Contoh: Tryout SKD Paket 2 — Prediksi HOTS"
                  className="w-full rounded-md border border-paper-300 bg-paper-50 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-700">Deskripsi</label>
                <textarea
                  rows={2}
                  value={toDesc}
                  onChange={(e) => setToDesc(e.target.value)}
                  className="w-full rounded-md border border-paper-300 bg-paper-50 p-2.5 text-xs"
                />
              </div>

              <div className="rounded-md border border-paper-200 bg-paper-50 p-3 text-[11px] text-ink-600">
                <p className="font-semibold text-ink-900">Aturan Resmi BKN Otomatis Diterapkan:</p>
                <p className="mt-1">
                  110 soal (30 TWK · 35 TIU · 45 TKP), durasi 100 menit, NAB 65/80/166, dan pembahasan tampil setelah ujian selesai.
                </p>
              </div>

              <div className="space-y-2 pt-1 text-xs text-ink-800">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={toShuffle}
                    onChange={(e) => setToShuffle(e.target.checked)}
                  />
                  Acak urutan soal dalam tiap subtes saat peserta memulai
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={toActive}
                    onChange={(e) => setToActive(e.target.checked)}
                  />
                  Aktifkan paket (tampil di halaman Tryout SKD peserta)
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setToModalOpen(false)}
                  className="rounded-md border border-paper-300 px-4 py-2 text-xs font-semibold text-ink-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingTo}
                  className="rounded-md bg-garuda-600 px-4 py-2 text-xs font-semibold text-white hover:bg-garuda-700 disabled:opacity-50"
                >
                  {savingTo ? 'Menyimpan...' : 'Simpan Paket Tryout'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* MODAL: TAMBAH / EDIT SOAL MANUAL */}
      {qModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink-950/50 p-4">
          <div className="my-8 w-full max-w-2xl rounded-lg border border-paper-300 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-paper-200 pb-3">
              <h3 className="font-serif text-xl font-medium text-ink-950">
                {editingQId ? `Edit Soal #${editingQId}` : 'Tambah Soal Manual'}
              </h3>
              <button onClick={() => setQModalOpen(false)} className="text-ink-500 hover:text-ink-900">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={saveManualQuestion} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-700">Peruntukan</label>
                  <select
                    value={formUsageScope}
                    onChange={(e) => {
                      const sc = e.target.value as QuestionUsageScope;
                      setFormUsageScope(sc);
                      if (sc === 'LATIHAN') setFormPackageId(null);
                      else if (!formPackageId && tryoutPackages[0]) setFormPackageId(tryoutPackages[0].id);
                    }}
                    className="w-full rounded-md border border-paper-300 bg-paper-50 px-2.5 py-2 text-xs font-semibold"
                  >
                    <option value="TRYOUT">Khusus Tryout</option>
                    <option value="LATIHAN">Khusus Latihan</option>
                    <option value="SEMUA">Tryout &amp; Latihan</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-700">Subtes</label>
                  <select
                    value={formCategory}
                    onChange={(e) => {
                      const cat = e.target.value as QuestionCategory;
                      setFormCategory(cat);
                      if (cat === 'TKP') {
                        setFormOptions((prev) =>
                          prev.map((o, i) => ({ ...o, score: Math.max(1, 5 - i) }))
                        );
                      }
                    }}
                    className="w-full rounded-md border border-paper-300 bg-paper-50 px-2.5 py-2 text-xs font-semibold"
                  >
                    <option value="TWK">TWK</option>
                    <option value="TIU">TIU</option>
                    <option value="TKP">TKP (1–5)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-700">Subtopik</label>
                  <input
                    type="text"
                    required
                    value={formSubtopic}
                    onChange={(e) => setFormSubtopic(e.target.value)}
                    className="w-full rounded-md border border-paper-300 bg-paper-50 px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-700">Kesulitan</label>
                  <select
                    value={formDifficulty}
                    onChange={(e) => setFormDifficulty(e.target.value as QuestionDifficulty)}
                    className="w-full rounded-md border border-paper-300 bg-paper-50 px-2.5 py-2 text-xs"
                  >
                    <option value="MUDAH">Mudah</option>
                    <option value="SEDANG">Sedang</option>
                    <option value="SULIT">Sulit</option>
                  </select>
                </div>
              </div>

              {formUsageScope !== 'LATIHAN' && tryoutPackages.length > 0 ? (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-700">
                    Paket Tryout SKD Tujuan
                  </label>
                  <select
                    value={formPackageId ?? ''}
                    onChange={(e) =>
                      setFormPackageId(e.target.value ? Number(e.target.value) : null)
                    }
                    className="w-full rounded-md border border-paper-300 bg-paper-50 px-2.5 py-2 text-xs font-semibold"
                  >
                    <option value="">— Tanpa Paket Tryout —</option>
                    {tryoutPackages.map((tp) => (
                      <option key={tp.id} value={tp.id}>
                        {tp.title}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-ink-700">Teks Pertanyaan</label>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-paper-300 bg-paper-50 px-2.5 py-1 text-[11px] font-medium text-ink-800 hover:bg-paper-100">
                    <ImagePlus className="h-3.5 w-3.5" />
                    Tambah Gambar Soal
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleQuestionImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <textarea
                  required={formQuestionImages.length === 0}
                  rows={3}
                  value={formQuestionText}
                  onChange={(e) => setFormQuestionText(e.target.value)}
                  placeholder="Tulis teks soal di sini (atau unggah gambar soal di kanan atas)..."
                  className="w-full rounded-md border border-paper-300 bg-paper-50 p-3 text-xs leading-relaxed outline-none focus:border-ink-900 focus:bg-white"
                />
                {formQuestionImages.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {formQuestionImages.map((img, i) => (
                      <div
                        key={i}
                        className="relative rounded-md border border-paper-300 bg-white p-1.5"
                      >
                        <img
                          src={img.url}
                          alt={img.alt || `Gambar soal ${i + 1}`}
                          className="h-20 w-auto max-w-[160px] object-contain"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setFormQuestionImages((prev) => prev.filter((_, idxImg) => idxImg !== i))
                          }
                          className="absolute -right-1.5 -top-1.5 rounded-full bg-garuda-600 p-0.5 text-white hover:bg-garuda-700"
                          title="Hapus gambar"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-ink-700">
                  Pilihan Jawaban{' '}
                  {formCategory === 'TKP'
                    ? '(Atur bobot 1–5 per opsi)'
                    : '(Pilih radio kunci jawaban benar)'}
                </label>
                {formOptions.map((opt, idx) => (
                  <div key={opt.key} className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-6 text-center font-mono text-xs font-bold text-ink-700">
                        {opt.key}
                      </span>
                      <input
                        type="text"
                        value={opt.text}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormOptions((prev) =>
                            prev.map((o, i) => (i === idx ? { ...o, text: val } : o))
                          );
                        }}
                        placeholder={`Teks pilihan ${opt.key} (opsional jika pakai gambar)`}
                        className="flex-1 rounded-md border border-paper-300 bg-paper-50 px-3 py-1.5 text-xs outline-none focus:border-ink-900 focus:bg-white"
                      />
                      <label
                        className="inline-flex cursor-pointer items-center justify-center rounded-md border border-paper-300 bg-paper-50 p-1.5 text-ink-700 hover:bg-paper-100"
                        title={`Unggah gambar pilihan ${opt.key}`}
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleOptionImageUpload(idx, e)}
                          className="hidden"
                        />
                      </label>
                      {formCategory === 'TKP' ? (
                        <select
                          value={opt.score}
                          onChange={(e) => {
                            const sc = Number(e.target.value);
                            setFormOptions((prev) =>
                              prev.map((o, i) => (i === idx ? { ...o, score: sc } : o))
                            );
                          }}
                          className="w-20 rounded-md border border-paper-300 bg-white px-2 py-1.5 font-mono text-xs font-semibold"
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>
                              {n} pt
                            </option>
                          ))}
                        </select>
                      ) : (
                        <label className="flex w-20 cursor-pointer items-center justify-center gap-1 rounded border border-paper-200 py-1.5 text-[11px]">
                          <input
                            type="radio"
                            name="correctOption"
                            checked={formCorrect === opt.key}
                            onChange={() => setFormCorrect(opt.key)}
                          />
                          Benar
                        </label>
                      )}
                    </div>
                    {opt.images && opt.images.length > 0 ? (
                      <div className="flex flex-wrap gap-2 pl-8">
                        {opt.images.map((img, imgIdx) => (
                          <div
                            key={imgIdx}
                            className="relative rounded border border-paper-300 bg-white p-1"
                          >
                            <img
                              src={img.url}
                              alt={img.alt || `Pilihan ${opt.key}`}
                              className="h-14 w-auto max-w-[120px] object-contain"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setFormOptions((prev) =>
                                  prev.map((o, i) =>
                                    i === idx
                                      ? {
                                          ...o,
                                          images: (o.images || []).filter(
                                            (_, j) => j !== imgIdx
                                          ),
                                        }
                                      : o
                                  )
                                )
                              }
                              className="absolute -right-1.5 -top-1.5 rounded-full bg-garuda-600 p-0.5 text-white hover:bg-garuda-700"
                              title="Hapus gambar opsi"
                            >
                              <X className="h-2.5 w-2.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-700">Pembahasan</label>
                <textarea
                  rows={2}
                  value={formExplanation}
                  onChange={(e) => setFormExplanation(e.target.value)}
                  className="w-full rounded-md border border-paper-300 bg-paper-50 p-3 text-xs outline-none focus:border-ink-900 focus:bg-white"
                />
              </div>

              {qFormError ? (
                <p className="text-xs font-semibold text-garuda-700">{qFormError}</p>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQModalOpen(false)}
                  className="rounded-md border border-paper-300 px-4 py-2 text-xs font-semibold text-ink-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingQ}
                  className="rounded-md bg-garuda-600 px-4 py-2 text-xs font-semibold text-white hover:bg-garuda-700 disabled:opacity-50"
                >
                  {savingQ ? 'Menyimpan...' : 'Simpan Soal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* MODAL: BUAT / EDIT PAKET LATIHAN KUSTOM */}
      {pkgModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink-950/50 p-4">
          <div className="my-8 w-full max-w-lg rounded-lg border border-paper-300 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-paper-200 pb-3">
              <h3 className="font-serif text-xl font-medium text-ink-950">
                {editingPkgId ? 'Edit Paket Latihan' : 'Buat Paket Latihan Kustom'}
              </h3>
              <button onClick={() => setPkgModalOpen(false)} className="text-ink-500 hover:text-ink-900">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={savePackage} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-700">Judul Paket</label>
                <input
                  type="text"
                  required
                  value={pkgTitle}
                  onChange={(e) => setPkgTitle(e.target.value)}
                  placeholder="Contoh: Drill Cepat TIU 20 Soal"
                  className="w-full rounded-md border border-paper-300 bg-paper-50 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-700">Deskripsi</label>
                <textarea
                  rows={2}
                  value={pkgDesc}
                  onChange={(e) => setPkgDesc(e.target.value)}
                  className="w-full rounded-md border border-paper-300 bg-paper-50 p-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-700">Subtes Soal</label>
                  <select
                    value={pkgCat}
                    onChange={(e) => setPkgCat(e.target.value as 'CAMPURAN' | QuestionCategory)}
                    className="w-full rounded-md border border-paper-300 bg-paper-50 px-3 py-2 text-xs font-semibold"
                  >
                    <option value="CAMPURAN">Campuran (TWK+TIU+TKP)</option>
                    <option value="TWK">Khusus TWK</option>
                    <option value="TIU">Khusus TIU</option>
                    <option value="TKP">Khusus TKP</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-700">
                    Filter Subtopik (Opsional)
                  </label>
                  <input
                    type="text"
                    value={pkgSubtopic}
                    onChange={(e) => setPkgSubtopic(e.target.value)}
                    placeholder="Kosongkan untuk semua"
                    className="w-full rounded-md border border-paper-300 bg-paper-50 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-700">Jumlah Soal</label>
                  <input
                    type="number"
                    min={1}
                    max={150}
                    required
                    value={pkgCount}
                    onChange={(e) => setPkgCount(Number(e.target.value))}
                    className="w-full rounded-md border border-paper-300 bg-paper-50 px-3 py-2 font-mono text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-700">
                    Waktu (Menit)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={240}
                    required
                    value={pkgDuration}
                    onChange={(e) => setPkgDuration(Number(e.target.value))}
                    className="w-full rounded-md border border-paper-300 bg-paper-50 px-3 py-2 font-mono text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-700">
                    Target Skor
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={750}
                    value={pkgPassing}
                    onChange={(e) => setPkgPassing(e.target.value)}
                    placeholder="Opsional"
                    className="w-full rounded-md border border-paper-300 bg-paper-50 px-3 py-2 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1 text-xs text-ink-800">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={pkgShuffle}
                    onChange={(e) => setPkgShuffle(e.target.checked)}
                  />
                  Acak urutan soal setiap kali peserta memulai
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={pkgInstant}
                    onChange={(e) => setPkgInstant(e.target.checked)}
                  />
                  Tampilkan pembahasan langsung setelah peserta memilih jawaban
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={pkgActive}
                    onChange={(e) => setPkgActive(e.target.checked)}
                  />
                  Aktifkan paket (tampil di halaman Latihan Soal peserta)
                </label>
              </div>

              <div className="flex items-start gap-2 rounded-md border border-paper-200 bg-paper-50 p-3 text-[11px] text-ink-600">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-500" />
                <span>
                  Jawaban peserta di semua paket Latihan otomatis terkunci setelah diklik agar tidak dapat diubah kembali.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPkgModalOpen(false)}
                  className="rounded-md border border-paper-300 px-4 py-2 text-xs font-semibold text-ink-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingPkg}
                  className="rounded-md bg-garuda-600 px-4 py-2 text-xs font-semibold text-white hover:bg-garuda-700 disabled:opacity-50"
                >
                  {savingPkg ? 'Menyimpan...' : 'Simpan Paket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* MODAL: TAMBAH / EDIT MATERI */}
      {matModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink-950/50 p-4">
          <div className="my-8 w-full max-w-2xl rounded-lg border border-paper-300 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-paper-200 pb-3">
              <h3 className="font-serif text-xl font-medium text-ink-950">
                {editingMatId ? 'Edit Modul Materi' : 'Tambah Modul Materi Baru'}
              </h3>
              <button onClick={() => setMatModalOpen(false)} className="text-ink-500 hover:text-ink-900">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={saveMaterial} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-700">Judul Materi</label>
                <input
                  type="text"
                  required
                  value={matTitle}
                  onChange={(e) => setMatTitle(e.target.value)}
                  className="w-full rounded-md border border-paper-300 bg-paper-50 px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-700">Subtes</label>
                  <select
                    value={matCat}
                    onChange={(e) => setMatCat(e.target.value as QuestionCategory)}
                    className="w-full rounded-md border border-paper-300 bg-paper-50 px-3 py-2 text-xs font-semibold"
                  >
                    <option value="TWK">TWK</option>
                    <option value="TIU">TIU</option>
                    <option value="TKP">TKP</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-700">Subtopik</label>
                  <input
                    type="text"
                    required
                    value={matSubtopic}
                    onChange={(e) => setMatSubtopic(e.target.value)}
                    className="w-full rounded-md border border-paper-300 bg-paper-50 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink-700">
                    Estimasi Baca (Menit)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={matReadMinutes}
                    onChange={(e) => setMatReadMinutes(Number(e.target.value))}
                    className="w-full rounded-md border border-paper-300 bg-paper-50 px-3 py-2 font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-700">Ringkasan Singkat</label>
                <input
                  type="text"
                  value={matSummary}
                  onChange={(e) => setMatSummary(e.target.value)}
                  className="w-full rounded-md border border-paper-300 bg-paper-50 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-700">
                  Konten Materi (Markdown: ## Heading, **Tebal**, - List, `Kode`)
                </label>
                <textarea
                  required
                  rows={8}
                  value={matContent}
                  onChange={(e) => setMatContent(e.target.value)}
                  className="w-full rounded-md border border-paper-300 bg-paper-50 p-3 font-mono text-xs leading-relaxed"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-ink-800">
                <input
                  type="checkbox"
                  checked={matPublished}
                  onChange={(e) => setMatPublished(e.target.checked)}
                />
                Terbitkan materi agar tampil di halaman Peserta
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMatModalOpen(false)}
                  className="rounded-md border border-paper-300 px-4 py-2 text-xs font-semibold text-ink-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingMat}
                  className="rounded-md bg-garuda-600 px-4 py-2 text-xs font-semibold text-white hover:bg-garuda-700 disabled:opacity-50"
                >
                  {savingMat ? 'Menyimpan...' : 'Simpan Materi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
