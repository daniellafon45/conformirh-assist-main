import * as React from "react"
import { cn } from "@/lib/utils"

export interface IconProps extends React.HTMLAttributes<HTMLSpanElement> {
  name: string;
  size?: number | string;
  color?: string;
  fill?: boolean;
  weight?: number;
}

export const Icon = React.forwardRef<HTMLSpanElement, IconProps>(
  ({ className, name, size = 24, color, fill = false, weight = 400, ...props }, ref) => {
    // Map some common lucide names to precise Material alternatives if needed
    const nameMap: Record<string, string> = {
      'chevron_right': 'chevron_right',
      'chevron_left': 'chevron_left',
      'chevron_down': 'keyboard_arrow_down',
      'chevron_up': 'keyboard_arrow_up',
      'more_vertical': 'more_vert',
      'more_horizontal': 'more_horiz',
      'settings': 'settings',
      'home': 'home',
      'user': 'person',
      'users': 'group',
      'file_text': 'description',
      'folder': 'folder',
      'search': 'search',
      'trash': 'delete',
      'trash2': 'delete',
      'edit': 'edit',
      'plus': 'add',
      'minus': 'remove',
      'check': 'check',
      'check_square': 'check_box',
      'x': 'close',
      'log_out': 'logout',
      'log_in': 'login',
      'bell': 'notifications',
      'menu': 'menu',
      'layout_dashboard': 'dashboard',
      'scale': 'balance',
      'loader_2': 'progress_activity',
      'loader2': 'progress_activity',
      'loader': 'progress_activity',
      'alert_circle': 'error',
      'alert_triangle': 'warning',
      'check_circle_2': 'check_circle',
      'check_circle2': 'check_circle',
      'info': 'info',
      'book_open': 'menu_book',
      'sparkles': 'magic_button',
      'key': 'key',
      'clipboard_list': 'content_paste',
      'grip_vertical': 'drag_indicator',
      'corner_down_right': 'subdirectory_arrow_right',
      'folder_open': 'folder_open',
      'building_2': 'domain',
      'building2': 'domain',
      'building': 'corporate_fare',
      'library': 'local_library',
      'panel_left': 'view_sidebar',
      'panel_left_close': 'menu_open',
      'map_pin': 'location_on',
      'file': 'insert_drive_file',
      'file_pen': 'edit_document',
      'upload': 'upload',
      'copy': 'content_copy',
      'cut': 'content_cut',
      'content_paste': 'content_paste',
      'briefcase': 'work',
      'file_check': 'task',
      'download': 'download',
      'clock': 'schedule',
      'calendar_days': 'calendar_month',
      'calendar': 'calendar_today',
      'dollar_sign': 'attach_money',
      'arrow_right': 'arrow_forward',
      'arrow_left': 'arrow_back',
      'credit_card': 'credit_card',
      'phone': 'phone',
      'image': 'image',
      'mail': 'mail',
      'circle_user_round': 'account_circle',
      'sun': 'light_mode',
      'moon': 'dark_mode',
      'eye': 'visibility',
      'eye_off': 'visibility_off',
      'rocket': 'rocket_launch',
      'save': 'save',
      'refresh_cw': 'refresh',
      'x_circle': 'cancel',
      'shield_check': 'verified_user',
      'highlighter': 'ink_highlighter'
    };

    const mappedName = nameMap[name] || name;

    let iconSize = size;
    // Auto-detect size from tailwind w-* classes
    if (size === 24 && className) {
      const wMatch = className.match(/w-(\d+(\.\d+)?)/);
      if (wMatch) {
         const val = parseFloat(wMatch[1]);
         iconSize = val * 4; // Tailwind scale (w-4 = 16px)
      }
    }

    return (
      <span
        ref={ref}
        className={cn("material-symbols-rounded select-none inline-flex items-center justify-center shrink-0 leading-none", className)}
        style={{ 
          fontSize: typeof iconSize === 'number' ? `${iconSize}px` : iconSize,
          width: typeof iconSize === 'number' ? `${iconSize}px` : iconSize,
          height: typeof iconSize === 'number' ? `${iconSize}px` : iconSize,
          color: color,
          fontVariationSettings: `'FILL' ${fill ? 1 : 0}, 'wght' ${weight}, 'GRAD' 0, 'opsz' 24`,
          ...props.style
        }}
        {...props}
      >
        {mappedName}
      </span>
    )
  }
)
Icon.displayName = "Icon"
