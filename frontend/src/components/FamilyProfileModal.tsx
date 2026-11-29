import React, { useState, useEffect } from "react";
import { COMMUTE_OPTIONS, SENSITIVITY_OPTIONS } from "@/constants/aerowise";
import { FamilyProfile } from "@/types/aerowise";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface FamilyProfileModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: FamilyProfile;
  onSave: (updated: FamilyProfile) => void;
}

export const FamilyProfileModal: React.FC<FamilyProfileModalProps> = ({
  open,
  onOpenChange,
  profile,
  onSave,
}) => {
  const [form, setForm] = useState<FamilyProfile>(profile);

  useEffect(() => {
    setForm(profile);
  }, [profile, open]);

  const toggleSensitivity = (item: string) => {
    setForm((prev) => ({
      ...prev,
      sensitivities: prev.sensitivities.includes(item)
        ? prev.sensitivities.filter((s) => s !== item)
        : [...prev.sensitivities, item],
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Customize Household Profile</DialogTitle>
          <DialogDescription>
            AeroWise AI tailors daily routines, ventilation windows, and commute routes to your household.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="family-name-input" className="mb-1 block text-xs font-medium text-slate-200">
                Family Name
              </label>
              <input
                id="family-name-input"
                type="text"
                value={form.family_name}
                onChange={(e) => setForm({ ...form, family_name: e.target.value })}
                className="w-full rounded-lg border border-[#1E2D45] bg-[#0B1220] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label htmlFor="child-name-input" className="mb-1 block text-xs font-medium text-slate-200">
                Child Name / Age
              </label>
              <input
                id="child-name-input"
                type="text"
                value={form.child_name}
                onChange={(e) => setForm({ ...form, child_name: e.target.value })}
                className="w-full rounded-lg border border-[#1E2D45] bg-[#0B1220] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="members-count-input" className="mb-1 block text-xs font-medium text-slate-200">
                Members
              </label>
              <input
                id="members-count-input"
                type="number"
                min={1}
                max={12}
                value={form.members_count}
                onChange={(e) => setForm({ ...form, members_count: Number(e.target.value) || 1 })}
                className="w-full rounded-lg border border-[#1E2D45] bg-[#0B1220] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="children-count-input" className="mb-1 block text-xs font-medium text-slate-200">
                Children
              </label>
              <input
                id="children-count-input"
                type="number"
                min={0}
                max={8}
                value={form.children_count}
                onChange={(e) => setForm({ ...form, children_count: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-[#1E2D45] bg-[#0B1220] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="seniors-count-input" className="mb-1 block text-xs font-medium text-slate-200">
                Seniors
              </label>
              <input
                id="seniors-count-input"
                type="number"
                min={0}
                max={8}
                value={form.seniors_count}
                onChange={(e) => setForm({ ...form, seniors_count: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-[#1E2D45] bg-[#0B1220] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <fieldset>
            <legend className="mb-1.5 block text-xs font-medium text-slate-200">
              Health Sensitivities
            </legend>
            <div className="flex flex-wrap gap-2">
              {SENSITIVITY_OPTIONS.map((item) => {
                const active = form.sensitivities.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleSensitivity(item)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      active
                        ? "border-emerald-500/50 bg-emerald-500/20 text-emerald-200"
                        : "border-[#1E2D45] bg-[#0B1220] text-slate-300 hover:text-white"
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label htmlFor="commute-mode-select" className="mb-1.5 block text-xs font-medium text-slate-200">
              Primary Commute Mode
            </label>
            <select
              id="commute-mode-select"
              value={form.commute_mode}
              onChange={(e) => setForm({ ...form, commute_mode: e.target.value })}
              className="w-full rounded-lg border border-[#1E2D45] bg-[#0B1220] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
            >
              {COMMUTE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-lg border border-[#1E2D45] px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="save-profile-btn"
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              Save &amp; Re-tailor Routine
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
