import {
  ArrowRight, Download, Pencil, ArrowUpRight, BookOpen, ChartNoAxesCombined, ChevronsLeft, ChevronsRight,
  CircleHelp, ClipboardCheck, FilePenLine, Files, FileUp, House, Layers, LayoutGrid,
  List, LogIn, MessagesSquare, Mic, Plus, ScanLine, Search, X, type LucideIcon,
} from 'lucide-react';

// Keep primary controls legible before the Material Symbols font loads and offline.
export const toolIcons: Record<string, LucideIcon | undefined> = {
  arrow_forward: ArrowRight, download: Download, edit: Pencil,
  add: Plus, arrow_outward: ArrowUpRight, close: X, document_scanner: ScanLine,
  edit_note: FilePenLine, fact_check: ClipboardCheck, forum: MessagesSquare,
  grid_view: LayoutGrid, home: House, keyboard_double_arrow_left: ChevronsLeft,
  keyboard_double_arrow_right: ChevronsRight, library_books: BookOpen, list: List,
  login: LogIn, mic: Mic, monitoring: ChartNoAxesCombined, note_stack: Files,
  quiz: CircleHelp, search: Search, style: Layers, upload_file: FileUp,
};
