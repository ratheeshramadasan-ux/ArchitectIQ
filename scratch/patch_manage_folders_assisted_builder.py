with open('apps/web-studio/src/ManageFoldersStudio.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

# 1. Add import
if 'AssistedScheduleBuilderModal' not in text:
    text = "import { AssistedScheduleBuilderModal } from './components/scheduling/AssistedScheduleBuilderModal'\n" + text

# 2. Replace the modal block
old_modal_start = '{/* Modal: Schedule CRUD */}\n      {scheduleModal.isOpen && ('
old_modal_end = '        </div>\n      )}\n\n      {/* Modal: Runtime Pool CRUD */}'

new_modal = '''{/* Modal: Assisted Schedule Builder */}
      {scheduleModal.isOpen && (
        <AssistedScheduleBuilderModal
          isOpen={scheduleModal.isOpen}
          onClose={() => setScheduleModal({ isOpen: false, schedule: null })}
          schedule={scheduleModal.schedule}
          initialProjectId={currentProject?.id || projectsList[0]?.id}
          initialFolderId={selectedFolder?.id}
          projectsList={projectsList}
          tenantId={tenant}
          token={token}
          onSaveSuccess={(saved) => {
            showToast(
              scheduleModal.schedule ? 'Schedule updated successfully' : 'Schedule created and activated',
              'success'
            )
            loadOperationsCatalog('Schedules')
          }}
        />
      )}

      {/* Modal: Runtime Pool CRUD */}'''

# Find index of old modal
start_idx = text.find('{/* Modal: Schedule CRUD */}')
if start_idx != -1:
    end_marker = '{/* Modal: Runtime Pool CRUD */}'
    end_idx = text.find(end_marker, start_idx)
    if end_idx != -1:
        text = text[:start_idx] + new_modal + text[end_idx + len(end_marker):]
        print('Successfully replaced old schedule modal in ManageFoldersStudio.tsx!')
    else:
        print('End marker not found!')
else:
    print('Start marker not found!')

with open('apps/web-studio/src/ManageFoldersStudio.tsx', 'w', encoding='utf-8') as f:
    f.write(text)

print('Updated ManageFoldersStudio.tsx!')
