import {
  Archive,
  BellOff,
  BookOpen,
  Flag,
  Mail,
  MailOpen,
  SkipForward,
  Star,
  TagPlus,
  Tags,
  TagX,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import type { ActionId } from '../core/types.ts';

/** How an action looks: its icon, and the tone that colors its buttons and swipe label. */
export const actionUi: Record<ActionId, { Icon: LucideIcon; tone: string }> = {
  archive: { Icon: Archive, tone: 'green' },
  delete: { Icon: Trash2, tone: 'red' },
  star: { Icon: Star, tone: 'orange' },
  important: { Icon: Flag, tone: 'orange' },
  markRead: { Icon: MailOpen, tone: 'teal' },
  markUnread: { Icon: Mail, tone: 'teal' },
  read: { Icon: BookOpen, tone: 'blue' },
  skip: { Icon: SkipForward, tone: 'gray' },
  addLabel: { Icon: TagPlus, tone: 'plum' },
  removeLabel: { Icon: TagX, tone: 'plum' },
  removeAllLabels: { Icon: Tags, tone: 'plum' },
  unsubscribe: { Icon: BellOff, tone: 'orange' },
};
