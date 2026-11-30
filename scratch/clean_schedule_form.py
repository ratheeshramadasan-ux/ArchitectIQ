with open('apps/web-studio/src/ManageFoldersStudio.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Remove scheduleForm state
old_state = '''  const [scheduleModal, setScheduleModal] = useState<{ isOpen: boolean; schedule: any | null }>({ isOpen: false, schedule: null })
  const [scheduleForm, setScheduleForm] = useState({
    name: '',
    project_id: '',
    cron_expression: '0 0 * * *',
    timezone: 'America/Denver',
    is_enabled: true
  })'''

new_state = '''  const [scheduleModal, setScheduleModal] = useState<{ isOpen: boolean; schedule: any | null }>({ isOpen: false, schedule: null })'''

text = text.replace(old_state, new_state)

# 2. Simplify handleOpenCreateSchedule & handleOpenEditSchedule
old_handlers = '''  const handleOpenCreateSchedule = () => {
    setScheduleForm({
      name: '',
      project_id: currentProject?.id || projectsList[0]?.id || '',
      cron_expression: '0 0 * * *',
      timezone: 'America/Denver',
      is_enabled: true
    })
    setScheduleModal({ isOpen: true, schedule: null })
  }

  const handleOpenEditSchedule = (sched: any) => {
    setScheduleForm({
      name: sched.name,
      project_id: sched.project_id,
      cron_expression: sched.cron_expression,
      timezone: sched.timezone || 'America/Denver',
      is_enabled: sched.is_enabled
    })
    setScheduleModal({ isOpen: true, schedule: sched })
  }'''

new_handlers = '''  const handleOpenCreateSchedule = () => {
    setScheduleModal({ isOpen: true, schedule: null })
  }

  const handleOpenEditSchedule = (sched: any) => {
    setScheduleModal({ isOpen: true, schedule: sched })
  }'''

text = text.replace(old_handlers, new_handlers)

with open('apps/web-studio/src/ManageFoldersStudio.tsx', 'w', encoding='utf-8') as f:
    f.write(text)

print("Updated scheduleForm and open handlers in ManageFoldersStudio.tsx!")
