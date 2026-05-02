import { Icon } from '@/components/ui/icon';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { VFolder } from '@/hooks/useVirtualFileSystem';
import type { LibraryBrowserItem } from '@/lib/library-browser-items';

export function LibraryFolderCardRow({
  listVariant,
  sub,
  onOpen,
  onDuplicate,
  onDelete,
  pickerMode = false,
}: {
  listVariant: 'root' | 'nested';
  sub: VFolder;
  onOpen: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  pickerMode?: boolean;
}) {
  const innerIcon =
    sub.systemType === 'company-root'
      ? 'business'
      : sub.isSystem
        ? sub.systemType?.includes('job')
          ? 'folder_shared'
          : 'folder_special'
        : 'folder';
  const typeLabel =
    listVariant === 'root'
      ? sub.systemType === 'company-root'
        ? 'Racine entreprise'
        : sub.isSystem
          ? 'Dossier système'
          : 'Dossier personnalisé'
      : sub.isSystem
        ? 'Dossier système'
        : 'Personnalisé';

  return (
    <div className="flex items-stretch gap-1 min-h-[5.5rem] p-2 rounded-[20px] border border-slate-200 bg-white shadow-sm hover:shadow-md hover:border-primary/25 transition-all group">
      <button
        type="button"
        onClick={onOpen}
        className="flex flex-1 items-center gap-4 min-w-0 px-2 py-2 rounded-xl text-left cursor-pointer hover:bg-slate-50/80 transition-colors"
      >
        <div className="h-12 w-12 rounded-xl flex items-center justify-center shrink-0 bg-secondary text-primary border border-primary/10 group-hover:bg-primary/10 transition-colors">
          <Icon name={innerIcon} className="h-6 w-6" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-black text-slate-800 text-[11px] truncate uppercase tracking-tight" title={sub.name}>
            {sub.name}
          </p>
          <span className="inline-block mt-1 text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
            {typeLabel}
          </span>
        </div>
        <Icon name="chevron_right" className="h-4 w-4 text-slate-300 group-hover:text-primary transition-colors shrink-0" />
      </button>
      {!sub.isSystem && !pickerMode && (
        <div className="flex items-center shrink-0 pr-1">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-xl text-slate-400 hover:text-primary hover:bg-primary/10"
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <span className="sr-only">Actions dossier</span>
                <Icon name="more_vert" className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="rounded-xl">
              <DropdownMenuItem
                className="font-semibold text-xs cursor-pointer"
                onSelect={(e) => {
                  e.preventDefault();
                  void onDuplicate();
                }}
              >
                <Icon name="copy" className="h-4 w-4 mr-2" />
                Dupliquer
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive font-semibold text-xs cursor-pointer"
                onSelect={(e) => {
                  e.preventDefault();
                  onDelete();
                }}
              >
                <Icon name="trash" className="h-4 w-4 mr-2" />
                Supprimer
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </div>
  );
}

export function LibraryTemplatePickerCard({
  item,
  selected,
  onPick,
}: {
  item: LibraryBrowserItem;
  selected: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPick}
      className={cn(
        'text-left rounded-[24px] border-2 transition-all duration-200 overflow-hidden flex flex-col w-full',
        selected
          ? 'border-primary bg-primary/5 shadow-lg shadow-primary/15 ring-2 ring-primary/20'
          : 'border-transparent shadow-xl shadow-slate-200/40 hover:shadow-2xl hover:shadow-primary/10 hover:border-primary/20 bg-white'
      )}
    >
      <Card className="border-0 shadow-none rounded-none">
        <CardContent className="p-5 flex flex-col h-full bg-transparent">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center justify-center h-12 w-12 rounded-2xl bg-secondary border border-primary/15 shrink-0">
              <Icon name={item.icon} className="h-6 w-6 text-primary" />
            </div>
            <div
              className={cn(
                'h-7 w-7 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5',
                selected ? 'bg-primary border-primary text-primary-foreground' : 'border-slate-300 bg-white'
              )}
            >
              {selected && <Icon name="check" className="h-4 w-4" />}
            </div>
          </div>
          <h3 className="font-black text-slate-900 text-base tracking-tight mb-2 leading-tight line-clamp-2">
            {item.title}
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed font-medium line-clamp-3">{item.description}</p>
          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-2">
            {item.isStatic && (
              <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                Catalogue
              </span>
            )}
            {item.isLibraryImport && (
              <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-50 text-amber-800">
                Import
              </span>
            )}
            {!item.isStatic && item.source === 'template' && !item.isLibraryImport && (
              <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                Modèle
              </span>
            )}
            {item.jobDocument && (
              <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                Document
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </button>
  );
}
