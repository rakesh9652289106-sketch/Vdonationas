'use client';

import React, { useState, useEffect } from 'react';
import {
  Plus,
  Flame,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  Edit2,
  Trash2,
  X,
  Send,
  Eye,
  EyeOff,
  Building2,
} from 'lucide-react';
import { useLanguage } from '@/lib/language-context';
import { DEVOTIONAL_SEVAS } from '@/lib/seva-data';
import {
  getCustomApprovedCategoriesForTemple,
  getCategoryChangeRequests,
  submitCategoryChangeRequest,
  cancelCategoryChangeRequest,
  getTempleSevaVisibility,
  CategoryChangeRequest,
} from '@/lib/temple-governance-store';
import { DonationCategory } from '@/lib/types';

export default function TempleCategoriesAdminPage() {
  const { t } = useLanguage();
  const [templeId, setTempleId] = useState<string>('a0000000-0000-0000-0000-000000000001');
  const [templeName, setTempleName] = useState<string>('Sri Vasavi Kanyaka Parameswari Matha');
  const [templeCode, setTempleCode] = useState<string>('TPL-VASAVI-001');
  const [adminName, setAdminName] = useState<string>('Temple Admin');

  const [visibilityMap, setVisibilityMap] = useState<Record<string, boolean>>({});
  const [customCategories, setCustomCategories] = useState<DonationCategory[]>([]);
  const [pendingRequests, setPendingRequests] = useState<CategoryChangeRequest[]>([]);

  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<DonationCategory | null>(null);
  const [deleteConfirmTarget, setDeleteConfirmTarget] = useState<DonationCategory | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);

  const loadData = (activeTempleId?: string) => {
    const targetId = activeTempleId || templeId;
    setVisibilityMap(getTempleSevaVisibility(targetId));
    setCustomCategories(getCustomApprovedCategoriesForTemple(targetId));
    setPendingRequests(
      getCategoryChangeRequests().filter((r) => r.templeId === targetId)
    );
  };

  useEffect(() => {
    let activeId = 'a0000000-0000-0000-0000-000000000001';
    if (typeof window !== 'undefined') {
      activeId = localStorage.getItem('vdonations_temple_id') || activeId;
      setTempleId(activeId);
      setTempleName(
        localStorage.getItem('vdonations_temple_name') ||
          'Sri Vasavi Kanyaka Parameswari Matha'
      );
      setTempleCode(localStorage.getItem('vdonations_temple_code') || 'TPL-VASAVI-001');
      setAdminName(localStorage.getItem('vdonations_devotee_name') || 'Temple Admin');
    }

    loadData(activeId);

    const onUpdate = () => loadData(activeId);
    window.addEventListener('categories_updated', onUpdate);
    window.addEventListener('category_requests_updated', onUpdate);
    window.addEventListener('temple_seva_visibility_updated', onUpdate);
    return () => {
      window.removeEventListener('categories_updated', onUpdate);
      window.removeEventListener('category_requests_updated', onUpdate);
      window.removeEventListener('temple_seva_visibility_updated', onUpdate);
    };
  }, []);

  const handleRequestSevaVisibility = (
    sevaId: string,
    sevaName: string,
    sevaDesc: string,
    sevaIcon: string
  ) => {
    const currentlyVisible = visibilityMap[sevaId] !== false;
    const action = currentlyVisible ? 'HIDE' : 'SHOW';

    submitCategoryChangeRequest(
      action,
      {
        id: sevaId,
        templeId,
        name: sevaName,
        description: sevaDesc,
        icon: sevaIcon,
        isActive: !currentlyVisible,
      },
      `${adminName} (${templeCode})`,
      undefined,
      `Temple Admin requested to ${currentlyVisible ? 'HIDE' : 'SHOW'} "${sevaName}" for ${templeName} (${templeCode}).`
    );

    setStatusMsg({
      type: 'info',
      text: `✓ Request to ${currentlyVisible ? 'HIDE' : 'SHOW'} "${sevaName}" sent to Super Admin for approval. Visibility will update once approved.`,
    });
    loadData();
    setTimeout(() => setStatusMsg(null), 5000);
  };

  const handleOpenAddModal = () => {
    setEditingCategory(null);
    setName('');
    setDescription('');
    setShowModal(true);
  };

  const handleOpenEditModal = (cat: DonationCategory) => {
    setEditingCategory(cat);
    setName(cat.name);
    setDescription(cat.description);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingCategory) {
      const updatedCat: DonationCategory = {
        ...editingCategory,
        templeId,
        name: name.trim(),
        description: description.trim(),
      };
      submitCategoryChangeRequest(
        'EDIT',
        updatedCat,
        `${adminName} (${templeCode})`,
        editingCategory,
        `Temple Admin modified temple-specific seva for ${templeName}.`
      );
      setStatusMsg({
        type: 'success',
        text: `✓ Modification request for "${name}" submitted to Super Admin for approval.`,
      });
    } else {
      const newCat: DonationCategory = {
        id: `cat-${templeCode.toLowerCase()}-${Date.now()}`,
        templeId,
        name: name.trim(),
        description: description.trim(),
        isActive: false, // Inactive until Super Admin approves
      };
      submitCategoryChangeRequest(
        'CREATE',
        newCat,
        `${adminName} (${templeCode})`,
        undefined,
        `Requested new extra seva exclusively for ${templeName} (${templeCode}).`
      );
      setStatusMsg({
        type: 'success',
        text: `✓ Request for extra seva "${name}" sent to Super Admin! Once approved, it will appear ONLY for ${templeName}.`,
      });
    }

    setName('');
    setDescription('');
    setShowModal(false);
    loadData();
    setTimeout(() => setStatusMsg(null), 6000);
  };

  const handleRequestDelete = (cat: DonationCategory) => {
    submitCategoryChangeRequest(
      'DELETE',
      cat,
      `${adminName} (${templeCode})`,
      cat,
      `Temple Admin requested removal of "${cat.name}" for ${templeName}.`
    );
    setDeleteConfirmTarget(null);
    setStatusMsg({
      type: 'info',
      text: `✓ Removal request for "${cat.name}" submitted to Super Admin for approval.`,
    });
    loadData();
    setTimeout(() => setStatusMsg(null), 6000);
  };

  const handleCancelRequest = (requestId: string) => {
    cancelCategoryChangeRequest(requestId);
    setStatusMsg({
      type: 'info',
      text: 'Pending seva request has been cancelled.',
    });
    loadData();
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const getPendingForCategory = (catId: string) =>
    pendingRequests.find((r) => r.status === 'PENDING_APPROVAL' && r.category.id === catId);

  const pendingCreations = pendingRequests.filter(
    (r) => r.status === 'PENDING_APPROVAL' && r.action === 'CREATE'
  );

  const visibleStandardCount = DEVOTIONAL_SEVAS.filter(
    (s) => visibilityMap[s.id] !== false
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 font-sans">
      {/* HEADER BANNER */}
      <div className="bg-gradient-to-r from-devotional-maroon via-devotional-maroon-dark to-stone-950 text-white p-6 sm:p-8 rounded-3xl shadow-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-2 border-devotional-gold/60 relative overflow-hidden">
        <div className="space-y-1.5 relative z-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold uppercase border border-amber-400/30">
              <Flame className="w-3.5 h-3.5 text-devotional-saffron" /> {t('sidebarSevaCategories')}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400 text-stone-950 font-mono text-[11px] font-bold">
              <Building2 className="w-3 h-3" /> {templeCode}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-amber-300">
            Donation Categories &amp; Seva Visibility
          </h1>
          <p className="text-amber-100/80 text-xs max-w-2xl">
            Toggle which of the 7 standard offering options are visible to devotees for{' '}
            <strong>{templeName}</strong>. Any extra seva requires Super Admin approval and appears
            only for this temple.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddModal}
          className="px-5 py-3 rounded-2xl bg-gradient-to-r from-devotional-saffron via-amber-400 to-amber-500 text-stone-950 font-serif font-bold text-xs shadow-gold hover:scale-105 transition-transform flex items-center gap-1.5 border border-amber-300 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-devotional-maroon" /> Propose Extra Seva
        </button>
      </div>

      {statusMsg && (
        <div
          className={`p-4 rounded-2xl text-xs font-bold shadow-md flex items-center gap-2.5 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/80 border-2 border-emerald-500/60 text-emerald-900 dark:text-emerald-200'
              : 'bg-amber-50 dark:bg-stone-900 border-2 border-amber-400/60 text-amber-900 dark:text-amber-200'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* SECTION 1: ALL 7 STANDARD DONATION CATEGORIES (MATCHING /donate/) */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-serif font-bold text-lg text-stone-900 dark:text-stone-100">
              Standard Offering Causes (7 Options)
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Request to Hide or Show any option below — changes apply after Super Admin approval.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold border border-emerald-300/60 self-start sm:self-auto">
            {visibleStandardCount} of {DEVOTIONAL_SEVAS.length} Visible to Users
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {DEVOTIONAL_SEVAS.map((seva) => {
            const isVisible = visibilityMap[seva.id] !== false;
            const pendingVisReq = pendingRequests.find(
              (r) =>
                r.status === 'PENDING_APPROVAL' &&
                r.category.id === seva.id &&
                (r.action === 'HIDE' || r.action === 'SHOW')
            );

            return (
              <div
                key={seva.id}
                className={`p-5 rounded-3xl border-2 shadow-lg transition-all duration-200 flex flex-col justify-between gap-4 ${
                  pendingVisReq
                    ? 'bg-amber-50/40 dark:bg-stone-900 border-amber-400/80 ring-2 ring-amber-400/20'
                    : isVisible
                    ? 'bg-white dark:bg-stone-900 border-devotional-gold/50'
                    : 'bg-stone-100/80 dark:bg-stone-950 border-stone-300 dark:border-stone-800 opacity-75'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-2xl">{seva.icon}</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          isVisible
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                            : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                        }`}
                      >
                        {isVisible ? 'Visible to Users' : 'Hidden from Users'}
                      </span>
                      {pendingVisReq && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300/70">
                          <Clock className="w-2.5 h-2.5" />
                          Pending {pendingVisReq.action === 'HIDE' ? 'Hide' : 'Show'} Approval
                        </span>
                      )}
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 text-[11px] font-bold shrink-0">
                      ₹{seva.amount.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-serif font-bold text-base text-stone-900 dark:text-stone-100">
                      {seva.name}
                    </h3>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-devotional-saffron mt-0.5">
                      {seva.subtitle}
                    </p>
                  </div>

                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed line-clamp-3">
                    {seva.desc}
                  </p>
                </div>

                {pendingVisReq ? (
                  <button
                    type="button"
                    onClick={() => handleCancelRequest(pendingVisReq.id)}
                    className="w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-400/70 hover:bg-amber-200 dark:hover:bg-amber-900/50 transition-all cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Cancel {pendingVisReq.action === 'HIDE' ? 'Hide' : 'Show'} Request
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      handleRequestSevaVisibility(seva.id, seva.name, seva.desc, seva.icon)
                    }
                    className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      isVisible
                        ? 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 border border-stone-300 dark:border-stone-700 hover:bg-red-50 hover:text-red-700 hover:border-red-300 dark:hover:bg-red-950/40 dark:hover:text-red-300'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                    }`}
                  >
                    {isVisible ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" /> Request Hide from Users
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" /> Request Show to Users
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: PENDING EXTRA SEVA REQUESTS (AWAITING SUPER ADMIN APPROVAL) */}
      {pendingCreations.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            <h2 className="font-serif font-bold text-lg text-amber-600 dark:text-amber-400">
              Extra Sevas Pending Super Admin Approval ({pendingCreations.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {pendingCreations.map((req) => (
              <div
                key={req.id}
                className="bg-amber-50/50 dark:bg-stone-900/90 border-2 border-dashed border-amber-400/80 p-5 rounded-3xl shadow-md space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-amber-400/20 text-amber-800 dark:text-amber-300 text-[10px] font-bold uppercase border border-amber-400/40 flex items-center gap-1.5">
                    <Clock className="w-3 h-3" /> Awaiting Super Admin Approval
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCancelRequest(req.id)}
                    className="text-stone-500 hover:text-red-600 px-2 py-1 rounded-lg hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-all text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Cancel
                  </button>
                </div>

                <div className="space-y-1">
                  <h3 className="font-serif font-bold text-lg text-stone-900 dark:text-stone-100">
                    {req.category.name}
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                    {req.category.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-amber-200/60 dark:border-stone-800 text-[11px] text-stone-500 flex items-center justify-between">
                  <span>Temple-only ({templeCode})</span>
                  <span>Requested: {req.requestedAt}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 3: APPROVED EXTRA SEVAS EXCLUSIVELY FOR THIS TEMPLE */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif font-bold text-lg text-stone-900 dark:text-stone-100">
              Extra Temple-Specific Sevas ({customCategories.length})
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Approved by Super Admin — visible exclusively when devotees select {templeName}.
            </p>
          </div>
        </div>

        {customCategories.length === 0 ? (
          <div className="bg-white dark:bg-stone-900 border border-dashed border-stone-300 dark:border-stone-700 rounded-3xl p-8 text-center space-y-2">
            <ShieldCheck className="w-8 h-8 text-amber-500/70 mx-auto" />
            <p className="font-serif font-bold text-sm text-stone-800 dark:text-stone-200">
              No extra sevas added for {templeName} yet
            </p>
            <p className="text-xs text-stone-500 max-w-md mx-auto">
              Need a special seva unique to this temple? Click{' '}
              <strong>&ldquo;Propose Extra Seva&rdquo;</strong> above to request approval from Super Admin.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {customCategories.map((cat) => {
              const pending = getPendingForCategory(cat.id);
              return (
                <div
                  key={cat.id}
                  className={`bg-white dark:bg-stone-900 p-5 rounded-3xl border-2 shadow-lg space-y-3 ${
                    pending
                      ? 'border-amber-400/80 ring-2 ring-amber-400/30'
                      : 'border-emerald-400/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold uppercase">
                      ✓ Approved • {templeCode} Only
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(cat)}
                        className="p-1.5 rounded-lg text-stone-500 hover:text-amber-600 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                        title="Request edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmTarget(cat)}
                        className="p-1.5 rounded-lg text-stone-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        title="Request removal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <h3 className="font-serif font-bold text-lg text-stone-900 dark:text-stone-100">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                    {cat.description}
                  </p>
                  {pending && (
                    <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                      Pending {pending.action} approval from Super Admin
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ADD / EDIT EXTRA SEVA MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 w-full max-w-lg rounded-3xl p-6 sm:p-7 space-y-5 border-2 border-devotional-gold/60 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3">
              <div>
                <h3 className="font-serif font-bold text-xl text-devotional-maroon dark:text-amber-400">
                  {editingCategory ? 'Request Seva Modification' : 'Propose Extra Temple Seva'}
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Requires Super Admin approval • Exclusive to {templeName} ({templeCode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-2 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="block font-bold uppercase tracking-wide text-stone-700 dark:text-stone-300">
                  Seva / Offering Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Gau Seva (Cow Protection)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 font-semibold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-bold uppercase tracking-wide text-stone-700 dark:text-stone-300">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what devotees support through this special temple seva..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 font-bold text-stone-700 dark:text-stone-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-devotional-maroon to-amber-700 text-amber-100 font-bold flex items-center gap-1.5 shadow-md hover:brightness-110 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Submit to Super Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE REQUEST CONFIRMATION */}
      {deleteConfirmTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 w-full max-w-md rounded-3xl p-6 space-y-4 border border-red-400/60 shadow-2xl">
            <h3 className="font-serif font-bold text-lg text-red-600 dark:text-red-400">
              Request Removal of Extra Seva?
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
              This will submit a removal request for <strong>&ldquo;{deleteConfirmTarget.name}&rdquo;</strong> to Super Admin. It will stay live until approved.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmTarget(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleRequestDelete(deleteConfirmTarget)}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
              >
                Submit Removal Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
