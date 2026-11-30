with open("scratch/update_execution_and_logs.py", "r", encoding="utf-8") as f:
    c = f.read()

# Replace the variables update and debugState update block
old_block = """        // Update output variable in workflow variables state
        setVariables((prev) => {
          const idx = prev.findIndex((v) => v.name === cleanVarName)
          if (idx >= 0) {
            const next = [...prev]
            next[idx] = { ...next[idx], value: userChoice, defaultValue: userChoice }
            return next
          }
          return [
            ...prev,
            {
              id: `var-${cleanVarName}`,
              name: cleanVarName,
              dataType: 'String',
              scope: 'WORKFLOW',
              value: userChoice,
              defaultValue: userChoice,
              description: `Output result from Message Box activity`,
            },
          ]
        })

        // Also sync to debugState.variables
        setDebugState((prev) => ({
          ...prev,
          variables: {
            ...prev.variables,
            [cleanVarName]: userChoice,
            [mbOutputVar]: userChoice,
          },
        }))"""

new_block = """        // Update output variable in workflow variables state
        setVariables((prev) => {
          const idx = prev.findIndex((v) => v.name === cleanVarName)
          if (idx >= 0) {
            const next = [...prev]
            next[idx] = { ...next[idx], defaultValue: userChoice }
            return next
          }
          return [
            ...prev,
            {
              id: `var-${cleanVarName}`,
              name: cleanVarName,
              type: 'string',
              scope: 'WORKFLOW',
              defaultValue: userChoice,
              description: `Output result from Message Box activity`,
            },
          ]
        })

        // Also sync to debugState.variables
        setDebugState((prev) => ({
          ...prev,
          variables: {
            ...prev.variables,
            [cleanVarName]: {
              name: cleanVarName,
              scope: 'Flow',
              type: 'string',
              currentValue: userChoice,
              lastUpdated: new Date().toISOString(),
              isChanged: true,
            },
          },
        }))"""

if old_block in c:
    c = c.replace(old_block, new_block)
    with open("scratch/update_execution_and_logs.py", "w", encoding="utf-8") as f:
        f.write(c)
    print("Updated update_execution_and_logs.py")
else:
    print("old_block not found in script!")
