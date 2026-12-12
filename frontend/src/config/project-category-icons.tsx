import {
  Building2,
  FileText,
  Folder,
  MapPin,
  Ruler,
  SquareStack,
  Wrench,
  Waypoints,
  type LucideIcon,
} from 'lucide-react';

export type ProjectCategoryIconOption = {
  value: string;
  label: string;
  Icon: LucideIcon;
};

export const PROJECT_CATEGORY_ICONS: ProjectCategoryIconOption[] = [
  { value: 'ruler', label: 'Ruler', Icon: Ruler },
  { value: 'road', label: 'Road', Icon: Waypoints },
  { value: 'building', label: 'Building', Icon: Building2 },
  { value: 'bridge', label: 'Bridge', Icon: SquareStack },
  { value: 'tools', label: 'Tools', Icon: Wrench },
  { value: 'document', label: 'Document', Icon: FileText },
  { value: 'folder', label: 'Folder', Icon: Folder },
  { value: 'map-pin', label: 'Map pin', Icon: MapPin },
];

export function projectCategoryIcon(value?: string | null): ProjectCategoryIconOption {
  return (
    PROJECT_CATEGORY_ICONS.find((option) => option.value === value) ?? PROJECT_CATEGORY_ICONS[0]
  );
}
