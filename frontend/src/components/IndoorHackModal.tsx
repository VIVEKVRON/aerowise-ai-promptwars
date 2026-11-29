import React from "react";
import { CheckCircle2 } from "lucide-react";
import { IndoorHack } from "@/types/aerowise";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface IndoorHackModalProps {
  hack: IndoorHack | null;
  onClose: () => void;
}

export const IndoorHackModal: React.FC<IndoorHackModalProps> = ({ hack, onClose }) => {
  return (
    <Dialog open={Boolean(hack)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {hack && (
          <>
            <DialogHeader>
              <div className="mb-2 flex items-center gap-2">
                <Badge variant="emerald">{hack.tag}</Badge>
              </div>
              <DialogTitle>{hack.title}</DialogTitle>
              <DialogDescription>{hack.summary}</DialogDescription>
            </DialogHeader>
            <ol className="space-y-2.5">
              {hack.steps.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-lg border border-[#1E2D45] bg-[#0B1220] p-3"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  <p className="text-xs leading-relaxed text-slate-200">{step}</p>
                </li>
              ))}
            </ol>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
