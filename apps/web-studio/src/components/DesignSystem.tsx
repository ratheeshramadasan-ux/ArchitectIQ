/**
 * ARCHITECTIQ — UNIFIED SHARED COMPONENT LIBRARY (v1.0)
 *
 * Provides standardized, theme-token-driven reusable UI components across all
 * ArchitectIQ studios, administration pages, operations screens, dashboards,
 * settings pages, and shared dialogs.
 *
 * Covered Component Families (22):
 *  1. Buttons (AiqButton)
 *  2. Inputs (AiqInput)
 *  3. Dropdowns / Selects (AiqSelect)
 *  4. Checkboxes (AiqCheckbox)
 *  5. Radio Controls (AiqRadioGroup)
 *  6. Tabs (AiqTabs)
 *  7. Cards (AiqCard)
 *  8. Tables (AiqTable)
 *  9. Modals (AiqModal)
 * 10. Drawers (AiqDrawer)
 * 11. Tooltips (AiqTooltip)
 * 12. Toast Notifications (AiqToast)
 * 13. Context Menus (AiqContextMenu)
 * 14. Navigation Components (AiqNavItem)
 * 15. Search Controls (AiqSearchControl)
 * 16. Tree Views (AiqTreeView)
 * 17. Workflow Nodes (AiqWorkflowNodeCard)
 * 18. Diagram Controls (AiqDiagramToolbar)
 * 19. Property Inspectors (AiqPropertyInspector)
 * 20. Status Indicators (AiqStatusBadge)
 * 21. Empty States (AiqEmptyState)
 * 22. Loading States (AiqLoadingState)
 */

import React from 'react';
import { createPortal } from 'react-dom';
import { Search, ChevronRight, ChevronDown, X, Loader2 } from 'lucide-react';

// 1. Buttons
export interface AiqButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

export const AiqButton: React.FC<AiqButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  icon,
  children,
  className = '',
  style,
  ...rest
}) => {
  const variantStyles: Record<NonNullable<AiqButtonProps['variant']>, React.CSSProperties> = {
    primary: {
      background: 'var(--primary)',
      color: '#ffffff',
      border: '1px solid var(--primary)',
    },
    secondary: {
      background: 'var(--bg-element)',
      color: 'var(--text-primary)',
      border: '1px solid var(--border-main)',
    },
    outline: {
      background: 'transparent',
      color: 'var(--text-primary)',
      border: '1px solid var(--border-strong)',
    },
    ghost: {
      background: 'transparent',
      color: 'var(--text-secondary)',
      border: '1px solid transparent',
    },
    danger: {
      background: 'rgba(239, 68, 68, 0.14)',
      color: 'var(--status-danger)',
      border: '1px solid rgba(239, 68, 68, 0.35)',
    },
    success: {
      background: 'rgba(16, 185, 129, 0.14)',
      color: 'var(--status-success)',
      border: '1px solid rgba(16, 185, 129, 0.35)',
    },
  };

  const sizeStyles: Record<NonNullable<AiqButtonProps['size']>, React.CSSProperties> = {
    sm: { padding: '5px 10px', fontSize: 'var(--type-caption-size)' },
    md: { padding: '8px 14px', fontSize: 'var(--type-button-size)' },
    lg: { padding: '10px 18px', fontSize: 'var(--type-body-size)' },
  };

  return (
    <button
      className={`aiq-btn aiq-btn-${variant} ${className}`.trim()}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '6px',
        borderRadius: 'var(--radius-sm)',
        fontFamily: 'var(--font-main)',
        fontWeight: 600,
        cursor: rest.disabled ? 'not-allowed' : 'pointer',
        opacity: rest.disabled ? 0.55 : 1,
        transition: 'var(--transition-fast)',
        ...variantStyles[variant],
        ...sizeStyles[size],
        ...style,
      }}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
};

// 2. Inputs
export interface AiqInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  monospace?: boolean;
}

export const AiqInput: React.FC<AiqInputProps> = ({
  label,
  helperText,
  monospace = false,
  className = '',
  style,
  ...rest
}) => (
  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%' }}>
    {label && (
      <span
        style={{
          fontSize: 'var(--type-label-size)',
          fontWeight: 600,
          color: 'var(--text-secondary)',
          fontFamily: 'var(--font-main)',
        }}
      >
        {label}
      </span>
    )}
    <input
      className={`aiq-input ${className}`.trim()}
      style={{
        padding: '8px 12px',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border-main)',
        background: 'var(--bg-input)',
        color: 'var(--text-primary)',
        fontFamily: monospace ? 'var(--font-mono)' : 'var(--font-main)',
        fontSize: 'var(--type-body-size)',
        outline: 'none',
        transition: 'var(--transition-fast)',
        ...style,
      }}
      {...rest}
    />
    {helperText && (
      <span style={{ fontSize: 'var(--type-caption-size)', color: 'var(--text-muted)' }}>
        {helperText}
      </span>
    )}
  </label>
);

// 3. Dropdowns / Selects
export interface AiqSelectOption {
  value: string;
  label: string;
}

export interface AiqSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: AiqSelectOption[];
}

export const AiqSelect: React.FC<AiqSelectProps> = ({ label, options, className = '', style, ...rest }) => (
  <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%' }}>
    {label && (
      <span
        style={{
          fontSize: 'var(--type-label-size)',
          fontWeight: 600,
          color: 'var(--text-secondary)',
          fontFamily: 'var(--font-main)',
        }}
      >
        {label}
      </span>
    )}
    <select
      className={`aiq-select ${className}`.trim()}
      style={{
        padding: '8px 12px',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border-main)',
        background: 'var(--bg-input)',
        color: 'var(--text-primary)',
        fontFamily: 'var(--font-main)',
        fontSize: 'var(--type-body-size)',
        outline: 'none',
        ...style,
      }}
      {...rest}
    >
      {options.map((opt) => (
        <option
          key={opt.value}
          value={opt.value}
          style={{ background: 'var(--surface-elevated)', color: 'var(--text-primary)' }}
        >
          {opt.label}
        </option>
      ))}
    </select>
  </label>
);

// 4. Checkboxes
export interface AiqCheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  description?: string;
}

export const AiqCheckbox: React.FC<AiqCheckboxProps> = ({ label, description, style, ...rest }) => (
  <label
    className="aiq-checkbox"
    style={{
      display: 'inline-flex',
      alignItems: 'flex-start',
      gap: '8px',
      cursor: rest.disabled ? 'not-allowed' : 'pointer',
      color: 'var(--text-primary)',
      fontFamily: 'var(--font-main)',
      fontSize: 'var(--type-body-size)',
      ...style,
    }}
  >
    <input
      type="checkbox"
      style={{ accentColor: 'var(--primary)', marginTop: '3px' }}
      {...rest}
    />
    <span style={{ display: 'flex', flexDirection: 'column' }}>
      <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{label}</span>
      {description && (
        <span style={{ fontSize: 'var(--type-caption-size)', color: 'var(--text-muted)' }}>
          {description}
        </span>
      )}
    </span>
  </label>
);

// 5. Radio Controls
export interface AiqRadioOption {
  value: string;
  label: string;
  description?: string;
}

export interface AiqRadioGroupProps {
  name: string;
  value: string;
  options: AiqRadioOption[];
  onChange: (value: string) => void;
}

export const AiqRadioGroup: React.FC<AiqRadioGroupProps> = ({ name, value, options, onChange }) => (
  <div className="aiq-radio-group" role="radiogroup" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
    {options.map((opt) => (
      <label
        key={opt.value}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 12px',
          borderRadius: 'var(--radius-sm)',
          border: value === opt.value ? '1px solid var(--primary)' : '1px solid var(--border-main)',
          background: value === opt.value ? 'var(--interactive-active)' : 'var(--bg-element)',
          color: 'var(--text-primary)',
          fontFamily: 'var(--font-main)',
          cursor: 'pointer',
        }}
      >
        <input
          type="radio"
          name={name}
          value={opt.value}
          checked={value === opt.value}
          onChange={() => onChange(opt.value)}
          style={{ accentColor: 'var(--primary)' }}
        />
        <div>
          <div style={{ fontWeight: 600, fontSize: 'var(--type-body-size)' }}>{opt.label}</div>
          {opt.description && (
            <div style={{ fontSize: 'var(--type-caption-size)', color: 'var(--text-muted)' }}>
              {opt.description}
            </div>
          )}
        </div>
      </label>
    ))}
  </div>
);

// 6. Tabs
export interface AiqTabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
}

export interface AiqTabsProps {
  tabs: AiqTabItem[];
  activeTab: string;
  onChange: (id: string) => void;
}

export const AiqTabs: React.FC<AiqTabsProps> = ({ tabs, activeTab, onChange }) => (
  <div
    className="aiq-tabs"
    role="tablist"
    style={{
      display: 'flex',
      gap: '4px',
      padding: '4px',
      background: 'var(--bg-element)',
      border: '1px solid var(--border-main)',
      borderRadius: 'var(--radius-md)',
    }}
  >
    {tabs.map((tab) => {
      const isActive = tab.id === activeTab;
      return (
        <button
          key={tab.id}
          role="tab"
          aria-selected={isActive}
          onClick={() => onChange(tab.id)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 14px',
            borderRadius: 'var(--radius-sm)',
            border: isActive ? '1px solid var(--primary)' : '1px solid transparent',
            background: isActive ? 'var(--primary)' : 'transparent',
            color: isActive ? '#ffffff' : 'var(--text-secondary)',
            fontFamily: 'var(--font-main)',
            fontSize: 'var(--type-button-size)',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'var(--transition-fast)',
          }}
        >
          {tab.icon}
          <span>{tab.label}</span>
          {tab.badge !== undefined && (
            <span
              style={{
                padding: '1px 6px',
                borderRadius: '999px',
                fontSize: '0.7rem',
                background: isActive ? 'rgba(255,255,255,0.22)' : 'var(--bg-hover)',
                color: isActive ? '#ffffff' : 'var(--text-primary)',
              }}
            >
              {tab.badge}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

// 7. Cards
export interface AiqCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  elevated?: boolean;
}

export const AiqCard: React.FC<AiqCardProps> = ({
  title,
  subtitle,
  headerRight,
  elevated = false,
  children,
  className = '',
  style,
  ...rest
}) => (
  <div
    className={`aiq-card glass-panel ${className}`.trim()}
    style={{
      background: elevated ? 'var(--surface-elevated)' : 'var(--bg-card)',
      border: '1px solid var(--border-main)',
      borderRadius: 'var(--radius-md)',
      boxShadow: 'var(--shadow-card)',
      backdropFilter: 'var(--backdrop-blur)',
      padding: 'var(--space-md)',
      color: 'var(--text-primary)',
      fontFamily: 'var(--font-main)',
      ...style,
    }}
    {...rest}
  >
    {(title || subtitle || headerRight) && (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: children ? '12px' : 0,
          gap: '12px',
        }}
      >
        <div>
          {title && (
            <h3
              style={{
                margin: 0,
                fontSize: 'var(--type-card-title-size)',
                fontWeight: 600,
                color: 'var(--text-primary)',
              }}
            >
              {title}
            </h3>
          )}
          {subtitle && (
            <p
              style={{
                margin: '2px 0 0 0',
                fontSize: 'var(--type-secondary-size)',
                color: 'var(--text-secondary)',
              }}
            >
              {subtitle}
            </p>
          )}
        </div>
        {headerRight}
      </div>
    )}
    {children}
  </div>
);

// 8. Tables
export interface AiqTableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  width?: string;
}

export interface AiqTableProps<T> {
  columns: AiqTableColumn<T>[];
  data: T[];
  rowKey: (row: T) => string;
  emptyMessage?: string;
}

export function AiqTable<T>({
  columns,
  data,
  rowKey,
  emptyMessage = 'No records available.',
}: AiqTableProps<T>) {
  return (
    <div
      className="aiq-table-wrapper"
      style={{
        overflowX: 'auto',
        border: '1px solid var(--border-main)',
        borderRadius: 'var(--radius-md)',
        background: 'var(--bg-card)',
      }}
    >
      <table
        className="aiq-table"
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          fontFamily: 'var(--font-main)',
          fontSize: 'var(--type-table-cell-size)',
          color: 'var(--text-primary)',
        }}
      >
        <thead>
          <tr style={{ background: 'var(--bg-element)', borderBottom: '1px solid var(--border-main)' }}>
            {columns.map((col) => (
              <th
                key={col.key}
                style={{
                  textAlign: 'left',
                  padding: '10px 14px',
                  fontSize: 'var(--type-caption-size)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: 'var(--text-muted)',
                  fontWeight: 700,
                  width: col.width,
                }}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                style={{
                  padding: '24px',
                  textAlign: 'center',
                  color: 'var(--text-muted)',
                }}
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row) => (
              <tr
                key={rowKey(row)}
                style={{
                  borderBottom: '1px solid var(--divider)',
                  transition: 'var(--transition-fast)',
                }}
              >
                {columns.map((col) => (
                  <td key={col.key} style={{ padding: '10px 14px', color: 'var(--text-primary)' }}>
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

// 9. Modals (rendered inside theme scope or document.body inheriting root CSS variables)
export interface AiqModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
}

export const AiqModal: React.FC<AiqModalProps> = ({
  open,
  title,
  onClose,
  children,
  footer,
  maxWidth = '560px',
}) => {
  if (!open) return null;
  const content = (
    <div
      className="aiq-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(2, 6, 23, 0.65)',
        backdropFilter: 'blur(6px)',
        padding: '20px',
        fontFamily: 'var(--font-main)',
      }}
      onClick={onClose}
    >
      <div
        className="aiq-modal-surface"
        style={{
          width: '100%',
          maxWidth,
          background: 'var(--surface-elevated)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-strong)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-elevated)',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 18px',
            borderBottom: '1px solid var(--border-main)',
          }}
        >
          <h3 style={{ margin: 0, fontSize: 'var(--type-section-title-size)', fontWeight: 700 }}>
            {title}
          </h3>
          <button
            aria-label="Close modal"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              padding: '4px',
            }}
          >
            <X size={18} />
          </button>
        </div>
        <div style={{ padding: '18px' }}>{children}</div>
        {footer && (
          <div
            style={{
              padding: '12px 18px',
              borderTop: '1px solid var(--border-main)',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '8px',
              background: 'var(--bg-element)',
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};

// 10. Drawers
export interface AiqDrawerProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  width?: string;
}

export const AiqDrawer: React.FC<AiqDrawerProps> = ({
  open,
  title,
  onClose,
  children,
  width = '400px',
}) => {
  if (!open) return null;
  return (
    <aside
      className="aiq-drawer"
      aria-label={title}
      style={{
        width,
        background: 'var(--bg-sidebar)',
        color: 'var(--text-primary)',
        borderLeft: '1px solid var(--border-main)',
        backdropFilter: 'var(--backdrop-blur)',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'var(--font-main)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 16px',
          borderBottom: '1px solid var(--border-main)',
        }}
      >
        <strong style={{ fontSize: 'var(--type-card-title-size)' }}>{title}</strong>
        <button
          onClick={onClose}
          aria-label="Close drawer"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
          }}
        >
          <X size={16} />
        </button>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>{children}</div>
    </aside>
  );
};

// 11. Tooltips
export interface AiqTooltipProps {
  content: string;
  children: React.ReactNode;
}

export const AiqTooltip: React.FC<AiqTooltipProps> = ({ content, children }) => (
  <span className="aiq-tooltip-wrapper" title={content} style={{ position: 'relative', display: 'inline-flex' }}>
    {children}
  </span>
);

// 12. Toast Notifications
export interface AiqToastProps {
  message: string;
  tone?: 'info' | 'success' | 'warning' | 'danger';
  onDismiss?: () => void;
}

export const AiqToast: React.FC<AiqToastProps> = ({ message, tone = 'info', onDismiss }) => {
  const toneColors: Record<NonNullable<AiqToastProps['tone']>, string> = {
    info: 'var(--status-info)',
    success: 'var(--status-success)',
    warning: 'var(--status-warning)',
    danger: 'var(--status-danger)',
  };

  return (
    <div
      className="aiq-toast"
      role="status"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
        padding: '10px 14px',
        borderRadius: 'var(--radius-md)',
        background: 'var(--surface-elevated)',
        color: 'var(--text-primary)',
        border: `1px solid ${toneColors[tone]}`,
        boxShadow: 'var(--shadow-elevated)',
        fontFamily: 'var(--font-main)',
        fontSize: 'var(--type-body-size)',
      }}
    >
      <span
        style={{
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          background: toneColors[tone],
        }}
      />
      <span>{message}</span>
      {onDismiss && (
        <button
          onClick={onDismiss}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-muted)',
            cursor: 'pointer',
          }}
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
};

// 13. Context Menus
export interface AiqContextMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  danger?: boolean;
  onClick: () => void;
}

export interface AiqContextMenuProps {
  items: AiqContextMenuItem[];
}

export const AiqContextMenu: React.FC<AiqContextMenuProps> = ({ items }) => (
  <div
    className="aiq-context-menu"
    role="menu"
    style={{
      minWidth: '180px',
      padding: '4px',
      background: 'var(--surface-elevated)',
      border: '1px solid var(--border-strong)',
      borderRadius: 'var(--radius-sm)',
      boxShadow: 'var(--shadow-elevated)',
      fontFamily: 'var(--font-main)',
    }}
  >
    {items.map((item) => (
      <button
        key={item.id}
        role="menuitem"
        onClick={item.onClick}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '7px 10px',
          border: 'none',
          borderRadius: '6px',
          background: 'transparent',
          color: item.danger ? 'var(--status-danger)' : 'var(--text-primary)',
          fontFamily: 'var(--font-main)',
          fontSize: 'var(--type-body-size)',
          textAlign: 'left',
          cursor: 'pointer',
        }}
      >
        {item.icon}
        <span>{item.label}</span>
      </button>
    ))}
  </div>
);

// 14. Navigation Components
export interface AiqNavItemProps {
  label: string;
  icon?: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
}

export const AiqNavItem: React.FC<AiqNavItemProps> = ({ label, icon, active = false, onClick }) => (
  <button
    className={`aiq-nav-item ${active ? 'active' : ''}`.trim()}
    onClick={onClick}
    style={{
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      padding: '8px 12px',
      borderRadius: 'var(--radius-sm)',
      border: active ? '1px solid var(--primary)' : '1px solid transparent',
      background: active ? 'var(--interactive-active)' : 'transparent',
      color: active ? 'var(--primary)' : 'var(--text-secondary)',
      fontFamily: 'var(--font-main)',
      fontSize: 'var(--type-nav-size)',
      fontWeight: active ? 600 : 500,
      cursor: 'pointer',
      transition: 'var(--transition-fast)',
    }}
  >
    {icon}
    <span>{label}</span>
  </button>
);

// 15. Search Controls
export interface AiqSearchControlProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export const AiqSearchControl: React.FC<AiqSearchControlProps> = ({
  value,
  onChange,
  placeholder = 'Search...',
}) => (
  <div
    className="aiq-search-control"
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '6px 12px',
      borderRadius: 'var(--radius-sm)',
      border: '1px solid var(--border-main)',
      background: 'var(--bg-input)',
      color: 'var(--text-primary)',
      fontFamily: 'var(--font-main)',
    }}
  >
    <Search size={15} style={{ color: 'var(--text-muted)' }} />
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      style={{
        border: 'none',
        outline: 'none',
        background: 'transparent',
        color: 'var(--text-primary)',
        fontFamily: 'var(--font-main)',
        fontSize: 'var(--type-body-size)',
        width: '100%',
      }}
    />
  </div>
);

// 16. Tree Views
export interface AiqTreeNode {
  id: string;
  label: string;
  children?: AiqTreeNode[];
}

export interface AiqTreeViewProps {
  nodes: AiqTreeNode[];
  selectedId?: string;
  onSelect?: (id: string) => void;
}

export const AiqTreeView: React.FC<AiqTreeViewProps> = ({ nodes, selectedId, onSelect }) => {
  const [expanded, setExpanded] = React.useState<Record<string, boolean>>({});
  const toggle = (id: string) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const renderNode = (node: AiqTreeNode, depth = 0): React.ReactNode => {
    const hasChildren = Boolean(node.children && node.children.length > 0);
    const isOpen = expanded[node.id] ?? true;
    const isSelected = selectedId === node.id;

    return (
      <div key={node.id} style={{ paddingLeft: depth * 14 }}>
        <div
          onClick={() => {
            if (hasChildren) toggle(node.id);
            onSelect?.(node.id);
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 8px',
            borderRadius: '6px',
            cursor: 'pointer',
            background: isSelected ? 'var(--interactive-active)' : 'transparent',
            color: isSelected ? 'var(--primary)' : 'var(--text-primary)',
            fontFamily: 'var(--font-main)',
            fontSize: 'var(--type-body-size)',
          }}
        >
          {hasChildren ? (
            isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />
          ) : (
            <span style={{ width: 14 }} />
          )}
          <span>{node.label}</span>
        </div>
        {hasChildren && isOpen && node.children!.map((child) => renderNode(child, depth + 1))}
      </div>
    );
  };

  return <div className="aiq-tree-view">{nodes.map((n) => renderNode(n))}</div>;
};

// 17. Workflow Nodes
export interface AiqWorkflowNodeCardProps {
  title: string;
  category: string;
  accentColor?: string;
  selected?: boolean;
  status?: 'idle' | 'running' | 'completed' | 'failed';
  children?: React.ReactNode;
}

export const AiqWorkflowNodeCard: React.FC<AiqWorkflowNodeCardProps> = ({
  title,
  category,
  accentColor = 'var(--primary)',
  selected = false,
  status = 'idle',
  children,
}) => (
  <div
    className="aiq-workflow-node"
    style={{
      minWidth: '210px',
      background: 'var(--bg-card)',
      color: 'var(--text-primary)',
      border: selected ? `2px solid ${accentColor}` : '1px solid var(--border-strong)',
      borderRadius: 'var(--radius-md)',
      boxShadow: 'var(--shadow-card)',
      backdropFilter: 'var(--backdrop-blur)',
      padding: '10px 12px',
      fontFamily: 'var(--font-main)',
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
      <span
        style={{
          fontSize: '0.68rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: accentColor,
        }}
      >
        {category}
      </span>
      <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{status.toUpperCase()}</span>
    </div>
    <div style={{ fontWeight: 700, fontSize: 'var(--type-card-title-size)', color: 'var(--text-primary)' }}>
      {title}
    </div>
    {children && <div style={{ marginTop: '8px', fontSize: 'var(--type-caption-size)', color: 'var(--text-secondary)' }}>{children}</div>}
  </div>
);

// 18. Diagram Controls
export interface AiqDiagramToolbarProps {
  children: React.ReactNode;
}

export const AiqDiagramToolbar: React.FC<AiqDiagramToolbarProps> = ({ children }) => (
  <div
    className="aiq-diagram-toolbar"
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      padding: '6px 10px',
      background: 'var(--bg-card)',
      border: '1px solid var(--border-main)',
      borderRadius: 'var(--radius-md)',
      boxShadow: 'var(--shadow-card)',
      backdropFilter: 'var(--backdrop-blur)',
      fontFamily: 'var(--font-main)',
    }}
  >
    {children}
  </div>
);

// 19. Property Inspectors
export interface AiqPropertyField {
  label: string;
  value: React.ReactNode;
  technical?: boolean;
}

export interface AiqPropertyInspectorProps {
  title: string;
  fields: AiqPropertyField[];
}

export const AiqPropertyInspector: React.FC<AiqPropertyInspectorProps> = ({ title, fields }) => (
  <div
    className="aiq-property-inspector"
    style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border-main)',
      borderRadius: 'var(--radius-md)',
      padding: '14px',
      fontFamily: 'var(--font-main)',
      color: 'var(--text-primary)',
    }}
  >
    <h4 style={{ margin: '0 0 12px 0', fontSize: 'var(--type-card-title-size)', color: 'var(--text-primary)' }}>
      {title}
    </h4>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {fields.map((f) => (
        <div
          key={f.label}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '12px',
            paddingBottom: '6px',
            borderBottom: '1px solid var(--divider)',
          }}
        >
          <span style={{ fontSize: 'var(--type-label-size)', color: 'var(--text-secondary)' }}>{f.label}</span>
          <span
            style={{
              fontSize: f.technical ? 'var(--type-technical-size)' : 'var(--type-body-size)',
              fontFamily: f.technical ? 'var(--font-mono)' : 'var(--font-main)',
              color: 'var(--text-primary)',
              fontWeight: 600,
            }}
          >
            {f.value}
          </span>
        </div>
      ))}
    </div>
  </div>
);

// 20. Status Indicators
export interface AiqStatusBadgeProps {
  label: string;
  status?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
}

export const AiqStatusBadge: React.FC<AiqStatusBadgeProps> = ({ label, status = 'neutral' }) => {
  const palette: Record<NonNullable<AiqStatusBadgeProps['status']>, { bg: string; fg: string; border: string }> = {
    success: {
      bg: 'rgba(16, 185, 129, 0.14)',
      fg: 'var(--status-success)',
      border: 'rgba(16, 185, 129, 0.35)',
    },
    warning: {
      bg: 'rgba(245, 158, 11, 0.14)',
      fg: 'var(--status-warning)',
      border: 'rgba(245, 158, 11, 0.35)',
    },
    danger: {
      bg: 'rgba(239, 68, 68, 0.14)',
      fg: 'var(--status-danger)',
      border: 'rgba(239, 68, 68, 0.35)',
    },
    info: {
      bg: 'rgba(56, 189, 248, 0.14)',
      fg: 'var(--status-info)',
      border: 'rgba(56, 189, 248, 0.35)',
    },
    neutral: {
      bg: 'var(--bg-element)',
      fg: 'var(--text-secondary)',
      border: 'var(--border-main)',
    },
  };

  const c = palette[status];
  return (
    <span
      className={`aiq-status-badge aiq-status-${status}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '3px 9px',
        borderRadius: '999px',
        background: c.bg,
        color: c.fg,
        border: `1px solid ${c.border}`,
        fontFamily: 'var(--font-main)',
        fontSize: 'var(--type-caption-size)',
        fontWeight: 700,
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: c.fg }} />
      {label}
    </span>
  );
};

// 21. Empty States
export interface AiqEmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export const AiqEmptyState: React.FC<AiqEmptyStateProps> = ({ title, description, icon, action }) => (
  <div
    className="aiq-empty-state"
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      textAlign: 'center',
      padding: '36px 24px',
      borderRadius: 'var(--radius-md)',
      border: '1px dashed var(--border-strong)',
      background: 'var(--bg-element)',
      color: 'var(--text-secondary)',
      fontFamily: 'var(--font-main)',
      gap: '8px',
    }}
  >
    {icon && <div style={{ color: 'var(--primary)', marginBottom: '4px' }}>{icon}</div>}
    <strong style={{ fontSize: 'var(--type-card-title-size)', color: 'var(--text-primary)' }}>{title}</strong>
    {description && (
      <p style={{ margin: 0, maxWidth: '420px', fontSize: 'var(--type-secondary-size)', color: 'var(--text-muted)' }}>
        {description}
      </p>
    )}
    {action && <div style={{ marginTop: '8px' }}>{action}</div>}
  </div>
);

// 22. Loading States
export interface AiqLoadingStateProps {
  label?: string;
}

export const AiqLoadingState: React.FC<AiqLoadingStateProps> = ({ label = 'Loading...' }) => (
  <div
    className="aiq-loading-state"
    role="status"
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '10px',
      padding: '12px 16px',
      borderRadius: 'var(--radius-sm)',
      background: 'var(--bg-element)',
      border: '1px solid var(--border-main)',
      color: 'var(--text-secondary)',
      fontFamily: 'var(--font-main)',
      fontSize: 'var(--type-body-size)',
    }}
  >
    <Loader2 size={16} className="spin" style={{ color: 'var(--primary)' }} />
    <span>{label}</span>
  </div>
);
