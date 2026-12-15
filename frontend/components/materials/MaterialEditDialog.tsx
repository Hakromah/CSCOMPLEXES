/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useEffect, useState } from 'react';
import { Pencil, Loader2, Check, Globe, Users } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { MATERIAL_CATEGORIES_FR } from '@/lib/material-upload';
import type { LearningMaterial, MaterialCategory, MaterialVisibility } from '@/types/school';
import type { SimpleClassItem, SimpleSubjectItem, SimpleTeacherItem } from './MaterialUploadDialog';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface MaterialEditDialogProps {
  material: LearningMaterial | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'ADMIN' | 'TEACHER';
  classes: SimpleClassItem[];
  teachers?: SimpleTeacherItem[];
  subjects: SimpleSubjectItem[];
  onSaved: (updated: LearningMaterial) => void;
}

export default function MaterialEditDialog({
  material,
  open,
  onOpenChange,
  mode,
  classes,
  teachers = [],
  subjects,
  onSaved,
}: MaterialEditDialogProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<MaterialCategory>('COURSE_NOTES');
  const [visibility, setVisibility] = useState<MaterialVisibility>('CLASS_SPECIFIC');
  const [selectedClassIds, setSelectedClassIds] = useState<number[]>([]);
  const [subjectId, setSubjectId] = useState<string>('NONE');
  const [teacherId, setTeacherId] = useState<string>('NONE');
  const [pageCount, setPageCount] = useState<string>('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !material) return;
    setTitle(material.title || '');
    setDescription(material.description || '');
    setCategory((material.category as MaterialCategory) || 'COURSE_NOTES');
    setVisibility(material.visibility === 'GENERAL' ? 'GENERAL' : 'CLASS_SPECIFIC');
    const existingIds = (material.targetClasses || (material.classe ? [material.classe] : [])).map((c) => c.id);
    setSelectedClassIds(existingIds);
    setSubjectId(material.subject?.id ? String(material.subject.id) : 'NONE');
    setTeacherId(material.teacher?.id ? String(material.teacher.id) : 'NONE');
    setPageCount(material.pageCount ? String(material.pageCount) : '');
  }, [open, material]);

  if (!material) return null;

  const toggleClass = (id: number) => {
    setSelectedClassIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error('Le titre est obligatoire.');
      return;
    }
    if (visibility === 'CLASS_SPECIFIC' && selectedClassIds.length === 0) {
      toast.error('Veuillez sélectionner au moins une classe.');
      return;
    }

    setSaving(true);
    try {
      const endpoint =
        mode === 'ADMIN' ? `/admin/materials/${material.id}` : `/teacher/materials/${material.id}`;
      const payload: any = {
        title: title.trim(),
        description: description.trim(),
        category,
        subjectId: subjectId !== 'NONE' ? Number(subjectId) : null,
        pageCount: pageCount && Number(pageCount) > 0 ? Number(pageCount) : null,
        classIds: visibility === 'CLASS_SPECIFIC' ? selectedClassIds : [],
      };
      if (mode === 'ADMIN') {
        payload.visibility = visibility;
        payload.teacherId =
          visibility === 'CLASS_SPECIFIC' && teacherId !== 'NONE' ? Number(teacherId) : null;
      }

      const res = await api.put(endpoint, payload);
      toast.success('Ressource mise à jour avec succès.');
      onSaved(res.data);
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.error?.message || 'Erreur lors de la mise à jour.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Pencil className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-black text-slate-900 dark:text-white">
                Modifier la ressource
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Modifiez les informations sans avoir à téléverser à nouveau le fichier.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 mt-3">
          {mode === 'ADMIN' && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setVisibility('GENERAL')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  visibility === 'GENERAL'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                <Globe className="w-3.5 h-3.5" /> Général (Toute l’école)
              </button>
              <button
                type="button"
                onClick={() => setVisibility('CLASS_SPECIFIC')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  visibility === 'CLASS_SPECIFIC'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                <Users className="w-3.5 h-3.5" /> Classes spécifiques
              </button>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-bold">Titre *</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} className="h-10 rounded-xl" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Catégorie</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as MaterialCategory)}>
                <SelectTrigger className="h-10 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MATERIAL_CATEGORIES_FR.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Matière</Label>
              <Select value={subjectId} onValueChange={setSubjectId}>
                <SelectTrigger className="h-10 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Aucune matière spécifique</SelectItem>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {mode === 'ADMIN' && visibility === 'CLASS_SPECIFIC' && (
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Enseignant attribué</Label>
              <Select value={teacherId} onValueChange={setTeacherId}>
                <SelectTrigger className="h-10 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Administration (aucun enseignant spécifique)</SelectItem>
                  {teachers.map((t) => {
                    const name = `${t.firstName || ''} ${t.lastName || ''}`.trim() || t.username || t.email;
                    return (
                      <SelectItem key={t.id} value={String(t.id)}>
                        {name} {t.userId ? `(${t.userId})` : ''}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          )}

          {visibility === 'CLASS_SPECIFIC' && (
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Classes cibles *</Label>
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2.5 bg-slate-50 rounded-xl border border-slate-200">
                {classes.map((cls) => {
                  const active = selectedClassIds.includes(cls.id);
                  return (
                    <button
                      key={cls.id}
                      type="button"
                      onClick={() => toggleClass(cls.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                      {cls.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-bold">Nombre de pages (facultatif)</Label>
            <Input
              type="number"
              min={1}
              max={5000}
              value={pageCount}
              onChange={(e) => setPageCount(e.target.value)}
              className="h-10 w-36 rounded-xl"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold">Description</Label>
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded-xl resize-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-slate-100">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
            className="rounded-xl h-9 px-4 text-xs font-bold cursor-pointer"
          >
            Annuler
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="rounded-xl h-9 px-5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 cursor-pointer"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Enregistrer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
