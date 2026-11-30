import React, { useState, useEffect, useCallback } from 'react'
import {
  Calendar,
  Clock,
  Sliders,
  Code,
  CheckCircle2,
  AlertTriangle,
  Copy,
  RotateCw,
  X,
  Play,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
  Plus,
} from 'lucide-react'
import './AssistedScheduleBuilderModal.css'

export interface AssistedScheduleBuilderModalProps {
  isOpen: boolean
  onClose: () => void
  schedule?: any | null
  initialProjectId?: string
  initialFolderId?: string
  projectsList?: Array<{ id: string; name: string; project_type?: string }>
  tenantId: string
  token: string
  onSaveSuccess: (saved: any) => void
}

const COMMON_TIMEZONES = [
  { value: 'America/Edmonton', label: 'Calgary / Edmonton (Mountain Time) [MST/MDT]' },
  { value: 'America/Denver', label: 'Denver / Salt Lake City (Mountain Time) [MST/MDT]' },
  { value: 'America/New_York', label: 'New York / Eastern Time [EST/EDT]' },
  { value: 'America/Chicago', label: 'Chicago / Central Time [CST/CDT]' },
  { value: 'America/Los_Angeles', label: 'Los Angeles / Pacific Time [PST/PDT]' },
  { value: 'Europe/London', label: 'London / GMT & British Summer Time [BST]' },
  { value: 'Europe/Berlin', label: 'Frankfurt / Berlin / Paris [CET/CEST]' },
  { value: 'Asia/Dubai', label: 'Dubai / Gulf Standard Time [GST]' },
  { value: 'Asia/Singapore', label: 'Singapore [SGT]' },
  { value: 'Asia/Tokyo', label: 'Tokyo [JST]' },
  { value: 'UTC', label: 'Coordinated Universal Time [UTC]' },
]

const DAYS_OF_WEEK = [
  { day: 0, label: 'SU', name: 'Sunday' },
  { day: 1, label: 'MO', name: 'Monday' },
  { day: 2, label: 'TU', name: 'Tuesday' },
  { day: 3, label: 'WE', name: 'Wednesday' },
  { day: 4, label: 'TH', name: 'Thursday' },
  { day: 5, label: 'FR', name: 'Friday' },
  { day: 6, label: 'SA', name: 'Saturday' },
]

export const AssistedScheduleBuilderModal: React.FC<AssistedScheduleBuilderModalProps> = ({
  isOpen,
  onClose,
  schedule,
  initialProjectId,
  initialFolderId,
  projectsList = [],
  tenantId,
  token,
  onSaveSuccess,
}) => {
  // Mode: Assisted Builder (default) vs Advanced Cron
  const [mode, setMode] = useState<'assisted' | 'advanced'>('assisted')
  const [scheduleName, setScheduleName] = useState('')
  const [selectedProjectId, setSelectedProjectId] = useState('')
  const [isEnabled, setIsEnabled] = useState(true)

  // Assisted Recurrence Form
  const [pattern, setPattern] = useState<'weekly' | 'daily' | 'minutes' | 'hourly' | 'monthly' | 'financial' | 'one_time'>('weekly')
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5]) // Default Mon-Fri
  const [hour, setHour] = useState<number>(8)
  const [minute, setMinute] = useState<number>(0)
  const [intervalMinutes, setIntervalMinutes] = useState<number>(15)
  const [intervalHours, setIntervalHours] = useState<number>(1)
  const [timezone, setTimezone] = useState<string>('America/Edmonton')
  const [monthlyType, setMonthlyType] = useState<'day_of_month' | 'first_business_day' | 'last_business_day' | 'month_end'>('day_of_month')
  const [dayOfMonth, setDayOfMonth] = useState<number>(1)
  const [financialType, setFinancialType] = useState<'quarter_end' | 'fiscal_close'>('quarter_end')

  // Enterprise Policies
  const [excludeWeekends, setExcludeWeekends] = useState<boolean>(true)
  const [excludeHolidays, setExcludeHolidays] = useState<boolean>(true)
  const [holidays, setHolidays] = useState<string[]>(['2026-11-26', '2026-12-25'])
  const [newHolidayInput, setNewHolidayInput] = useState<string>('')
  const [misfirePolicy, setMisfirePolicy] = useState<string>('SKIP')
  const [overlapPolicy, setOverlapPolicy] = useState<string>('SKIP')
  const [isAccordionOpen, setIsAccordionOpen] = useState<boolean>(false)

  // Compiled / Synchronized States
  const [cronExpression, setCronExpression] = useState<string>('0 8 * * 1,2,3,4,5')
  const [humanReadable, setHumanReadable] = useState<string>('Every selected weekday at 08:00 (America/Edmonton)')
  const [occurrences, setOccurrences] = useState<any[]>([])
  const [previewCount, setPreviewCount] = useState<number>(10)
  const [isValid, setIsValid] = useState<boolean>(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [isTesting, setIsTesting] = useState<boolean>(false)
  const [copyNotice, setCopyNotice] = useState<boolean>(false)
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null)

  const showNotification = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToastMessage({ text, type })
    setTimeout(() => setToastMessage(null), 3500)
  }

  // Populate initial state from schedule or defaults
  useEffect(() => {
    if (isOpen) {
      if (schedule) {
        setScheduleName(schedule.name || '')
        setSelectedProjectId(schedule.project_id || '')
        setIsEnabled(schedule.is_enabled ?? true)
        setTimezone(schedule.timezone || 'America/Edmonton')
        setCronExpression(schedule.cron_expression || '0 8 * * 1,2,3,4,5')

        if (schedule.assisted_config && Object.keys(schedule.assisted_config).length > 0) {
          const cfg = schedule.assisted_config
          setPattern(cfg.pattern || 'weekly')
          if (cfg.days) setSelectedDays(cfg.days)
          if (cfg.hour !== undefined) setHour(cfg.hour)
          if (cfg.minute !== undefined) setMinute(cfg.minute)
          if (cfg.interval_minutes) setIntervalMinutes(cfg.interval_minutes)
          if (cfg.interval_hours) setIntervalHours(cfg.interval_hours)
          if (cfg.monthly_type) setMonthlyType(cfg.monthly_type)
          if (cfg.day_of_month) setDayOfMonth(cfg.day_of_month)
          setMode('assisted')
        } else {
          setMode('assisted')
        }

        if (schedule.business_calendar_rules) {
          setExcludeWeekends(schedule.business_calendar_rules.exclude_weekends ?? true)
          setExcludeHolidays(Boolean(schedule.business_calendar_rules.holidays?.length))
          if (schedule.business_calendar_rules.holidays) setHolidays(schedule.business_calendar_rules.holidays)
        }
        if (schedule.misfire_policy) setMisfirePolicy(schedule.misfire_policy)
        if (schedule.overlap_policy) setOverlapPolicy(schedule.overlap_policy)
      } else {
        setScheduleName('')
        setSelectedProjectId(initialProjectId || (projectsList[0]?.id || ''))
        setIsEnabled(true)
        setMode('assisted')
        setPattern('weekly')
        setSelectedDays([1, 2, 3, 4, 5])
        setHour(8)
        setMinute(0)
        setTimezone('America/Edmonton')
        setExcludeWeekends(true)
        setExcludeHolidays(true)
        setHolidays(['2026-11-26', '2026-12-25'])
        setCronExpression('0 8 * * 1,2,3,4,5')
      }
    }
  }, [isOpen, schedule, initialProjectId, projectsList])

  // Toggle day of week in Assisted mode
  const handleToggleDay = (day: number) => {
    if (selectedDays.includes(day)) {
      if (selectedDays.length === 1) return // Keep at least one day
      setSelectedDays(selectedDays.filter((d) => d !== day))
    } else {
      setSelectedDays([...selectedDays, day].sort())
    }
  }

  // Live Compile: Requests backend to parse, generate cron, explain, and preview occurrences
  const compileCurrentSchedule = useCallback(async () => {
    try {
      const activeHolidays = excludeHolidays ? holidays : []
      const bRules: Record<string, any> = {
        exclude_weekends: excludeWeekends,
        holidays: activeHolidays,
      }

      let payload: Record<string, any> = {
        mode,
        timezone,
        count: previewCount,
        business_calendar_rules: bRules,
      }

      if (mode === 'assisted') {
        payload.assisted_config = {
          pattern,
          days: selectedDays,
          hour,
          minute,
          interval_minutes: intervalMinutes,
          interval_hours: intervalHours,
          monthly_type: monthlyType,
          day_of_month: dayOfMonth,
          financial_type: financialType,
          timezone,
          business_calendar_rules: bRules,
        }
      } else {
        payload.cron_expression = cronExpression
      }

      const res = await fetch(`/api/v1/tenants/${tenantId}/control-plane/schedules/compile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        const data = await res.json()
        setIsValid(data.valid)
        setErrorMessage(data.error || null)
        if (data.cron_expression) setCronExpression(data.cron_expression)
        if (data.human_readable) setHumanReadable(data.human_readable)
        if (data.occurrences) setOccurrences(data.occurrences)
      } else {
        const err = await res.json().catch(() => null)
        setIsValid(false)
        setErrorMessage(err?.detail || 'Failed to compile schedule')
      }
    } catch (err: any) {
      setIsValid(false)
      setErrorMessage(err.message || 'Network error compiling schedule')
    }
  }, [
    mode,
    timezone,
    previewCount,
    excludeWeekends,
    excludeHolidays,
    holidays,
    pattern,
    selectedDays,
    hour,
    minute,
    intervalMinutes,
    intervalHours,
    monthlyType,
    dayOfMonth,
    financialType,
    cronExpression,
    tenantId,
    token,
  ])

  // Trigger compilation whenever relevant fields change
  useEffect(() => {
    if (isOpen) {
      compileCurrentSchedule()
    }
  }, [
    isOpen,
    mode,
    pattern,
    selectedDays,
    hour,
    minute,
    intervalMinutes,
    intervalHours,
    timezone,
    monthlyType,
    dayOfMonth,
    financialType,
    excludeWeekends,
    excludeHolidays,
    holidays,
    previewCount,
  ])

  // Handle Copy Expression
  const handleCopyExpression = () => {
    navigator.clipboard.writeText(cronExpression)
    setCopyNotice(true)
    setTimeout(() => setCopyNotice(false), 2000)
    showNotification('Cron expression copied to clipboard', 'info')
  }

  // Handle Add Holiday
  const handleAddHoliday = () => {
    if (!newHolidayInput.trim()) return
    const trimmed = newHolidayInput.trim()
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      showNotification('Please enter holiday date in YYYY-MM-DD format', 'error')
      return
    }
    if (!holidays.includes(trimmed)) {
      setHolidays([...holidays, trimmed].sort())
      setNewHolidayInput('')
      showNotification(`Added holiday: ${trimmed}`, 'success')
    }
  }

  const handleRemoveHoliday = (hDate: string) => {
    setHolidays(holidays.filter((h) => h !== hDate))
  }

  // Deep Validation
  const handleValidateSchedule = async () => {
    try {
      const res = await fetch(`/api/v1/tenants/${tenantId}/control-plane/schedules/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          project_id: selectedProjectId || undefined,
          cron_expression: cronExpression,
          timezone,
        }),
      })
      const data = await res.json()
      if (data.valid) {
        showNotification(data.message || 'Schedule configuration is valid!', 'success')
      } else {
        showNotification(data.error || 'Validation failed', 'error')
      }
    } catch (e: any) {
      showNotification(e.message || 'Validation request failed', 'error')
    }
  }

  // Test Schedule (Immediate dry-run fire)
  const handleTestSchedule = async () => {
    if (!schedule?.id) {
      showNotification('Schedule must be saved before running a live test execution.', 'info')
      return
    }
    setIsTesting(true)
    try {
      const res = await fetch(`/api/v1/tenants/${tenantId}/control-plane/schedules/${schedule.id}/test`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        showNotification(`Test fire completed: ${data.status} (Dispatched: ${data.dispatched})`, 'success')
      } else {
        showNotification('Test dispatch failed', 'error')
      }
    } catch (e: any) {
      showNotification('Test fire failed: ' + e.message, 'error')
    } finally {
      setIsTesting(false)
    }
  }

  // Save Schedule
  const handleSave = async () => {
    if (!scheduleName.trim()) {
      showNotification('Please provide a name for this schedule.', 'error')
      return
    }
    const projId = selectedProjectId || initialProjectId || projectsList[0]?.id
    if (!projId) {
      showNotification('Please select a target Project.', 'error')
      return
    }

    setIsSaving(true)
    try {
      const bRules: Record<string, any> = {
        exclude_weekends: excludeWeekends,
        holidays: excludeHolidays ? holidays : [],
      }

      const assistedCfg = {
        pattern,
        days: selectedDays,
        hour,
        minute,
        interval_minutes: intervalMinutes,
        interval_hours: intervalHours,
        monthly_type: monthlyType,
        day_of_month: dayOfMonth,
        financial_type: financialType,
        timezone,
      }

      const payload = {
        name: scheduleName.trim(),
        project_id: projId,
        folder_id: initialFolderId || undefined,
        cron_expression: cronExpression,
        timezone,
        is_enabled: isEnabled,
        assisted_config: mode === 'assisted' ? assistedCfg : {},
        business_calendar_rules: bRules,
        misfire_policy: misfirePolicy,
        overlap_policy: overlapPolicy,
      }

      const url = schedule?.id
        ? `/api/v1/tenants/${tenantId}/control-plane/schedules/${schedule.id}`
        : `/api/v1/tenants/${tenantId}/control-plane/schedules`

      const method = schedule?.id ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      })

      if (res.ok) {
        const savedData = await res.json()
        showNotification(
          schedule?.id ? 'Schedule updated successfully!' : 'Schedule created and activated!',
          'success'
        )
        onSaveSuccess(savedData)
        onClose()
      } else {
        const err = await res.json().catch(() => null)
        showNotification(err?.detail || 'Failed to save schedule.', 'error')
      }
    } catch (e: any) {
      showNotification('Network error saving schedule: ' + e.message, 'error')
    } finally {
      setIsSaving(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="asb-modal-overlay" onClick={onClose} data-testid="assisted-schedule-modal">
      <div className="asb-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Head */}
        <div className="asb-modal-head">
          <div>
            <h3 className="asb-modal-title">
              <Calendar size={18} color="var(--accent, #BA9731)" />
              <span>{schedule ? `Edit Schedule: ${schedule.name}` : 'Schedule Configuration'}</span>
            </h3>
            <div className="asb-modal-subtitle">
              {mode === 'assisted' ? 'Assisted Recurrence & Business Calendar Builder' : 'Advanced Cron Expression Configuration'}
            </div>
          </div>
          <button className="v44-icon-btn" onClick={onClose} title="Close">
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="asb-modal-body">
          {/* Mode Switcher */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div className="asb-mode-toggle" data-testid="asb-mode-toggle">
              <button
                type="button"
                className={`asb-mode-btn ${mode === 'assisted' ? 'active' : ''}`}
                onClick={() => setMode('assisted')}
                data-testid="mode-assisted-btn"
              >
                <Sliders size={13} />
                <span>Assisted Builder</span>
              </button>
              <button
                type="button"
                className={`asb-mode-btn ${mode === 'advanced' ? 'active' : ''}`}
                onClick={() => setMode('advanced')}
                data-testid="mode-advanced-btn"
              >
                <Code size={13} />
                <span>Advanced Cron</span>
              </button>
            </div>

            {/* Status Indicator */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem' }}>
              {isValid ? (
                <span style={{ color: '#10b981', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                  <CheckCircle2 size={13} /> Valid Schedule
                </span>
              ) : (
                <span style={{ color: '#ef4444', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                  <AlertTriangle size={13} /> {errorMessage || 'Invalid Expression'}
                </span>
              )}
            </div>
          </div>

          {/* Schedule Identity & Target Project */}
          <div className="asb-controls-row">
            <div className="asb-input-group" style={{ gridColumn: 'span 2' }}>
              <label className="asb-input-label">Schedule Name *</label>
              <input
                type="text"
                placeholder="e.g. Run Claims Processing Mon-Fri"
                value={scheduleName}
                onChange={(e) => setScheduleName(e.target.value)}
                className="asb-input-field"
                data-testid="schedule-name-input"
                autoFocus
              />
            </div>

            <div className="asb-input-group">
              <label className="asb-input-label">Target Project *</label>
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="asb-input-field"
                data-testid="schedule-project-select"
              >
                {projectsList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.project_type ? `(${p.project_type})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="asb-input-group">
              <label className="asb-input-label">Timezone (IANA) *</label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="asb-input-field"
                data-testid="schedule-timezone-select"
              >
                {COMMON_TIMEZONES.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* ASSISTED BUILDER CONTROLS */}
          {mode === 'assisted' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Recurrence Frequency */}
              <div className="asb-section">
                <span className="asb-section-label">How often should this job run?</span>
                <div className="asb-freq-grid" data-testid="asb-frequency-pills">
                  {[
                    { id: 'one_time', label: 'One time' },
                    { id: 'minutes', label: 'Every few minutes' },
                    { id: 'hourly', label: 'Hourly' },
                    { id: 'daily', label: 'Daily' },
                    { id: 'weekly', label: 'Weekly / selected days' },
                    { id: 'monthly', label: 'Monthly' },
                    { id: 'financial', label: 'Financial calendar' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`asb-freq-pill ${pattern === f.id ? 'selected' : ''}`}
                      onClick={() => setPattern(f.id as any)}
                      data-testid={`freq-pill-${f.id}`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Weekly Day Selector */}
              {pattern === 'weekly' && (
                <div className="asb-section" data-testid="asb-weekly-days-section">
                  <span className="asb-section-label">Run on these days</span>
                  <div className="asb-days-row">
                    {DAYS_OF_WEEK.map((d) => {
                      const isSelected = selectedDays.includes(d.day)
                      return (
                        <button
                          key={d.day}
                          type="button"
                          className={`asb-day-pill ${isSelected ? 'selected' : ''}`}
                          onClick={() => handleToggleDay(d.day)}
                          title={d.name}
                          data-testid={`day-pill-${d.label}`}
                        >
                          {d.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Minutes Interval */}
              {pattern === 'minutes' && (
                <div className="asb-controls-row">
                  <div className="asb-input-group">
                    <label className="asb-input-label">Repeat Every (Minutes)</label>
                    <input
                      type="number"
                      min={1}
                      max={59}
                      value={intervalMinutes}
                      onChange={(e) => setIntervalMinutes(Math.max(1, parseInt(e.target.value) || 1))}
                      className="asb-input-field"
                    />
                  </div>
                </div>
              )}

              {/* Hourly Interval */}
              {pattern === 'hourly' && (
                <div className="asb-controls-row">
                  <div className="asb-input-group">
                    <label className="asb-input-label">Repeat Every (Hours)</label>
                    <input
                      type="number"
                      min={1}
                      max={23}
                      value={intervalHours}
                      onChange={(e) => setIntervalHours(Math.max(1, parseInt(e.target.value) || 1))}
                      className="asb-input-field"
                    />
                  </div>
                  <div className="asb-input-group">
                    <label className="asb-input-label">At Minute</label>
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={minute}
                      onChange={(e) => setMinute(Math.min(59, Math.max(0, parseInt(e.target.value) || 0)))}
                      className="asb-input-field"
                    />
                  </div>
                </div>
              )}

              {/* Monthly Type Selector */}
              {pattern === 'monthly' && (
                <div className="asb-controls-row">
                  <div className="asb-input-group">
                    <label className="asb-input-label">Monthly Recurrence Rule</label>
                    <select
                      value={monthlyType}
                      onChange={(e) => setMonthlyType(e.target.value as any)}
                      className="asb-input-field"
                    >
                      <option value="day_of_month">Specific Day of Month</option>
                      <option value="first_business_day">First Business Day of Month</option>
                      <option value="last_business_day">Last Business Day of Month</option>
                      <option value="month_end">Month-End (Last Calendar Day)</option>
                    </select>
                  </div>
                  {monthlyType === 'day_of_month' && (
                    <div className="asb-input-group">
                      <label className="asb-input-label">Day (1-31)</label>
                      <input
                        type="number"
                        min={1}
                        max={31}
                        value={dayOfMonth}
                        onChange={(e) => setDayOfMonth(Math.min(31, Math.max(1, parseInt(e.target.value) || 1)))}
                        className="asb-input-field"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Financial Type Selector */}
              {pattern === 'financial' && (
                <div className="asb-controls-row">
                  <div className="asb-input-group">
                    <label className="asb-input-label">Financial Calendar Event</label>
                    <select
                      value={financialType}
                      onChange={(e) => setFinancialType(e.target.value as any)}
                      className="asb-input-field"
                    >
                      <option value="quarter_end">Quarter-End Close (Mar, Jun, Sep, Dec)</option>
                      <option value="fiscal_close">Fiscal Year-End Close</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Time Pickers (Hour & Minute) */}
              {pattern !== 'minutes' && (
                <div className="asb-controls-row">
                  <div className="asb-input-group">
                    <label className="asb-input-label">Hour (24h format)</label>
                    <input
                      type="number"
                      min={0}
                      max={23}
                      value={hour}
                      onChange={(e) => setHour(Math.min(23, Math.max(0, parseInt(e.target.value) || 0)))}
                      className="asb-input-field"
                      data-testid="hour-input"
                    />
                  </div>

                  <div className="asb-input-group">
                    <label className="asb-input-label">Minute</label>
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={minute}
                      onChange={(e) => setMinute(Math.min(59, Math.max(0, parseInt(e.target.value) || 0)))}
                      className="asb-input-field"
                      data-testid="minute-input"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ADVANCED CRON MODE */}
          {mode === 'advanced' && (
            <div className="asb-section">
              <span className="asb-section-label">Raw Cron Expression (5 fields)</span>
              <input
                type="text"
                placeholder="0 8 * * 1,2,3,4,5"
                value={cronExpression}
                onChange={(e) => setCronExpression(e.target.value)}
                className="asb-input-field"
                style={{ fontFamily: 'monospace', fontSize: '0.95rem' }}
                data-testid="advanced-cron-input"
              />
              <div className="asb-section-hint">
                Format: <code>Minute (0-59) Hour (0-23) Day-of-Month (1-31) Month (1-12) Day-of-Week (0-6)</code>. Also supports macros like <code>@daily</code>, <code>@hourly</code>.
              </div>
            </div>
          )}

          {/* Generated Expression & Human Explanation Box */}
          <div className="asb-expression-box" data-testid="asb-expression-card">
            <div className="asb-expression-header">
              <span className="asb-expression-label">Generated Expression</span>
              <button type="button" className="asb-copy-btn" onClick={handleCopyExpression} data-testid="copy-cron-btn">
                <Copy size={11} />
                <span>{copyNotice ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>
            <p className="asb-expression-code" data-testid="generated-cron-display">
              {cronExpression}
            </p>
            <div className="asb-explanation-text" data-testid="human-explanation-display">
              <Clock size={13} color="var(--accent, #BA9731)" />
              <span>{humanReadable}</span>
            </div>
          </div>

          {/* Accordion: Enterprise Calendar, Holidays, Misfire, Overlap */}
          <div className="asb-accordion">
            <div
              className="asb-accordion-head"
              onClick={() => setIsAccordionOpen(!isAccordionOpen)}
              data-testid="enterprise-rules-toggle"
            >
              <span>Enterprise Scheduling Policies & Holidays</span>
              {isAccordionOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </div>

            {isAccordionOpen && (
              <div className="asb-accordion-body">
                {/* Business Days & Holiday Toggles */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label className="asb-checkbox-row">
                    <input
                      type="checkbox"
                      checked={excludeWeekends}
                      onChange={(e) => setExcludeWeekends(e.target.checked)}
                      data-testid="exclude-weekends-checkbox"
                    />
                    <span>Exclude weekends (Saturday & Sunday)</span>
                  </label>

                  <label className="asb-checkbox-row">
                    <input
                      type="checkbox"
                      checked={excludeHolidays}
                      onChange={(e) => setExcludeHolidays(e.target.checked)}
                      data-testid="exclude-holidays-checkbox"
                    />
                    <span>Exclude configured organization holidays</span>
                  </label>
                </div>

                {/* Holiday Dates List */}
                {excludeHolidays && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--muted-foreground)' }}>
                      Configured Holiday Dates ({holidays.length})
                    </span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {holidays.map((hDate) => (
                        <span
                          key={hDate}
                          style={{
                            background: 'color-mix(in srgb, var(--border, #e7e5e4) 60%, transparent)',
                            padding: '3px 8px',
                            borderRadius: 4,
                            fontSize: '0.72rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          {hDate}
                          <X
                            size={11}
                            style={{ cursor: 'pointer' }}
                            onClick={() => handleRemoveHoliday(hDate)}
                          />
                        </span>
                      ))}
                    </div>

                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      <input
                        type="text"
                        placeholder="YYYY-MM-DD (e.g. 2026-11-26)"
                        value={newHolidayInput}
                        onChange={(e) => setNewHolidayInput(e.target.value)}
                        className="asb-input-field"
                        style={{ maxWidth: 220, fontSize: '0.75rem', padding: '4px 8px' }}
                      />
                      <button
                        type="button"
                        className="asb-btn-secondary"
                        onClick={handleAddHoliday}
                        style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                      >
                        <Plus size={12} />
                        <span>Add Holiday</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Overlap & Misfire Policies */}
                <div className="asb-controls-row">
                  <div className="asb-input-group">
                    <label className="asb-input-label">Overlap Policy</label>
                    <select
                      value={overlapPolicy}
                      onChange={(e) => setOverlapPolicy(e.target.value)}
                      className="asb-input-field"
                    >
                      <option value="SKIP">Skip (Default - do not run if previous job running)</option>
                      <option value="QUEUE">Queue (Run after previous job completes)</option>
                      <option value="ALLOW">Allow Parallel (Execute concurrently)</option>
                      <option value="COALESCE">Coalesce (Combine missed executions)</option>
                    </select>
                  </div>

                  <div className="asb-input-group">
                    <label className="asb-input-label">Missed Execution (Misfire)</label>
                    <select
                      value={misfirePolicy}
                      onChange={(e) => setMisfirePolicy(e.target.value)}
                      className="asb-input-field"
                    >
                      <option value="SKIP">Skip (Default - ignore missed runs)</option>
                      <option value="FIRE_ONCE">Fire Once (Execute immediately on recovery)</option>
                      <option value="CATCH_UP">Catch Up (Execute bounded missed runs)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Schedule Preview (Next 10-50 Occurrences) */}
          <div className="asb-preview-wrap">
            <div className="asb-preview-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Clock size={13} color="var(--accent, #BA9731)" />
                <span>Upcoming Schedule Occurrences ({occurrences.length})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <select
                  value={previewCount}
                  onChange={(e) => setPreviewCount(parseInt(e.target.value))}
                  style={{
                    background: 'transparent',
                    border: '1px solid var(--border)',
                    borderRadius: 4,
                    fontSize: '0.7rem',
                    padding: '2px 6px',
                  }}
                  data-testid="preview-count-select"
                >
                  <option value={10}>Next 10 runs</option>
                  <option value={20}>Next 20 runs</option>
                  <option value={50}>Next 50 runs</option>
                </select>
                <button
                  type="button"
                  className="asb-copy-btn"
                  onClick={compileCurrentSchedule}
                  title="Refresh Occurrences"
                >
                  <RotateCw size={11} />
                </button>
              </div>
            </div>

            <div style={{ maxHeight: 180, overflowY: 'auto' }}>
              <table className="asb-preview-table" data-testid="schedule-preview-table">
                <thead>
                  <tr>
                    <th style={{ width: 36 }}>#</th>
                    <th>Local Execution Time ({timezone})</th>
                    <th>UTC Time</th>
                    <th>Day</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {occurrences.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: 18, color: 'var(--muted-foreground)' }}>
                        No upcoming occurrences calculated for this schedule.
                      </td>
                    </tr>
                  ) : (
                    occurrences.map((occ, idx) => (
                      <tr key={idx}>
                        <td style={{ color: 'var(--muted-foreground)' }}>{idx + 1}</td>
                        <td style={{ fontWeight: 600 }}>{occ.formatted_local}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: '0.7rem', opacity: 0.8 }}>{occ.utc_iso}</td>
                        <td>{occ.day_of_week}</td>
                        <td>
                          <span
                            style={{
                              background: 'rgba(16, 185, 129, 0.1)',
                              color: '#10b981',
                              padding: '2px 6px',
                              borderRadius: 4,
                              fontSize: '0.68rem',
                              fontWeight: 700,
                            }}
                          >
                            Scheduled
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="asb-modal-footer">
          {/* Toast Notice */}
          <div style={{ flex: 1, fontSize: '0.76rem', fontWeight: 600 }}>
            {toastMessage && (
              <span
                style={{
                  color:
                    toastMessage.type === 'success'
                      ? '#10b981'
                      : toastMessage.type === 'error'
                      ? '#ef4444'
                      : 'var(--accent, #BA9731)',
                }}
              >
                {toastMessage.text}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button type="button" className="asb-btn-secondary" onClick={handleValidateSchedule} data-testid="validate-btn">
              <ShieldCheck size={13} />
              <span>Validate</span>
            </button>

            {schedule?.id && (
              <button
                type="button"
                className="asb-btn-secondary"
                onClick={handleTestSchedule}
                disabled={isTesting}
                data-testid="test-schedule-btn"
              >
                <Play size={13} className={isTesting ? 'spin' : ''} />
                <span>{isTesting ? 'Testing...' : 'Test Run'}</span>
              </button>
            )}

            <button type="button" className="asb-btn-secondary" onClick={onClose}>
              Cancel
            </button>

            <button
              type="button"
              className="asb-btn-primary"
              onClick={handleSave}
              disabled={isSaving || !isValid}
              data-testid="save-schedule-btn"
            >
              <CheckCircle2 size={13} />
              <span>{isSaving ? 'Saving...' : schedule ? 'Update Schedule' : 'Activate Schedule'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
