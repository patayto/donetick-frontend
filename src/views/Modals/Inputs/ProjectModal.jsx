import { Add, HorizontalRule } from '@mui/icons-material'
import {
  Avatar,
  Box,
  Button,
  Checkbox,
  Chip,
  FormControl,
  FormHelperText,
  FormLabel,
  Input,
  MenuItem,
  Option,
  Select,
  Stack,
  Textarea,
  Typography,
} from '@mui/joy'
import moment from 'moment'
import { useEffect, useState } from 'react'
import { useResponsiveModal } from '../../../hooks/useResponsiveModal'
import PROJECT_COLORS, {
  getTextColorFromBackgroundColor,
} from '../../../utils/Colors'
import Priorities from '../../../utils/Priorities'
import PROJECT_ICONS, { getIconComponent } from '../../../utils/ProjectIcons'
import { useLabels } from '../../Labels/LabelQueries'
import {
  useCreateProject,
  useUpdateProject,
} from '../../Projects/ProjectQueries'
import IconPickerModal from './IconPickerModal'
import LabelModal from './LabelModal'

const ProjectModal = ({ isOpen, onClose, onSave, project }) => {
  const { ResponsiveModal } = useResponsiveModal()
  const [projectName, setProjectName] = useState('')
  const [projectDescription, setProjectDescription] = useState('')
  const [projectColor, setProjectColor] = useState(PROJECT_COLORS[0].value)
  const [projectIcon, setProjectIcon] = useState(PROJECT_ICONS[0].value)
  const [dueDate, setDueDate] = useState(null)
  const [dueDateOnly, setDueDateOnly] = useState(null)
  const [priority, setPriority] = useState(0)
  const [points, setPoints] = useState('')
  const [projectLabels, setProjectLabels] = useState([])
  const [error, setError] = useState('')
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false)
  const [addLabelModalOpen, setAddLabelModalOpen] = useState(false)

  const createProjectMutation = useCreateProject()
  const updateProjectMutation = useUpdateProject()

  const { data: userLabelsRaw } = useLabels()
  const [userLabels, setUserLabels] = useState([])

  useEffect(() => {
    if (userLabelsRaw) {
      setUserLabels(userLabelsRaw)
    }
  }, [userLabelsRaw])

  // Initialize form when modal opens or project changes
  useEffect(() => {
    if (isOpen) {
      if (project) {
        // Editing existing project
        setProjectName(project.name || '')
        setProjectDescription(project.description || '')
        setProjectColor(project.color || PROJECT_COLORS[0].value)
        setProjectIcon(project.icon || PROJECT_ICONS[0].value)
        if (project.dueDate) {
          const dueDateMoment = moment(project.dueDate)
          setDueDateOnly(dueDateMoment.format('YYYY-MM-DD'))
          setDueDate(dueDateMoment.format('YYYY-MM-DDTHH:mm:ss'))
        } else {
          setDueDateOnly(null)
          setDueDate(null)
        }
        setPriority(project.priority || 0)
        setPoints(project.points > 0 ? String(project.points) : '')
        setProjectLabels(project.labelsV2 || [])
      } else {
        // Creating new project
        setProjectName('')
        setProjectDescription('')
        setProjectColor(PROJECT_COLORS[0].value)
        setProjectIcon(PROJECT_ICONS[0].value)
        setDueDateOnly(null)
        setDueDate(null)
        setPriority(0)
        setPoints('')
        setProjectLabels([])
      }
      setError('')
    }
  }, [isOpen, project])

  const handleDueDateChange = e => {
    const dateValue = e.target.value // YYYY-MM-DD format
    setDueDateOnly(dateValue)
    setDueDate(
      dateValue
        ? moment(dateValue).endOf('day').format('YYYY-MM-DDTHH:mm:ss')
        : null,
    )
  }

  const handleSubmit = e => {
    e.preventDefault()

    if (!projectName.trim()) {
      setError('Project name is required')
      return
    }

    setError('')

    const projectData = {
      name: projectName.trim(),
      description: projectDescription.trim(),
      color: projectColor,
      icon: projectIcon,
      dueDate: dueDate ? new Date(dueDate).toISOString() : null,
      priority: priority,
      points: Number(points) > 0 ? Number(points) : null,
      labelsV2: projectLabels.map(l => ({ id: l.id })),
    }

    if (project) {
      // Update existing project
      updateProjectMutation.mutate(
        { projectId: project.id, projectData },
        {
          onSuccess: updatedProject => {
            onSave(updatedProject)
            onClose()
          },
          onError: error => {
            console.error('Error updating project:', error)
            setError('Failed to update project')
          },
        },
      )
    } else {
      // Create new project
      createProjectMutation.mutate(projectData, {
        onSuccess: newProject => {
          onSave(newProject)
          onClose()
        },
        onError: error => {
          console.error('Error creating project:', error)
          setError('Failed to create project')
        },
      })
    }
  }

  const handleClose = () => {
    const isLoading =
      createProjectMutation.isPending || updateProjectMutation.isPending
    if (!isLoading) {
      onClose()
    }
  }

  const isSubmitting =
    createProjectMutation.isPending || updateProjectMutation.isPending

  const handleIconSelect = iconValue => {
    setProjectIcon(iconValue)
    setIsIconPickerOpen(false)
  }

  return (
    <ResponsiveModal
      open={isOpen}
      onClose={handleClose}
      size='md'
      unmountDelay={250}
      fullWidth={true}
      title={project ? 'Edit Project' : 'Create New Project'}
      footer={
        <Box display='flex' justifyContent='space-around' gap={1}>
          <Button
            type='submit'
            form='project-form'
            loading={isSubmitting}
            disabled={!projectName.trim() || isSubmitting}
            fullWidth
            size='lg'
          >
            {project ? 'Update' : 'Create'}
          </Button>
          <Button
            variant='outlined'
            onClick={handleClose}
            disabled={isSubmitting}
            fullWidth
            size='lg'
          >
            Cancel
          </Button>
        </Box>
      }
    >
      <form onSubmit={handleSubmit} id='project-form'>
        <Stack spacing={3}>
          {/* Project Name */}
          <FormControl required>
            <FormLabel>Project Name</FormLabel>
            <Input
              value={projectName}
              onChange={e => setProjectName(e.target.value)}
              placeholder='Enter project name...'
              autoFocus
              disabled={isSubmitting}
            />
          </FormControl>

          {/* Project Description */}
          <FormControl>
            <FormLabel>Description</FormLabel>
            <Textarea
              value={projectDescription}
              onChange={e => setProjectDescription(e.target.value)}
              placeholder='Optional project description...'
              minRows={2}
              maxRows={4}
              disabled={isSubmitting}
            />
          </FormControl>

          {/* Icon Selection */}
          <FormControl>
            <FormLabel>Project Icon</FormLabel>
            <Button
              variant='outlined'
              onClick={() => setIsIconPickerOpen(true)}
              startDecorator={
                <Avatar
                  size='sm'
                  sx={{
                    width: 24,
                    height: 24,
                    bgcolor: projectColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    '& svg': {
                      display: 'block',
                      margin: '0 auto',
                    },
                  }}
                >
                  {(() => {
                    const IconComponent = getIconComponent(projectIcon)
                    return (
                      <IconComponent
                        sx={{
                          fontSize: 14,
                          color: getTextColorFromBackgroundColor(projectColor),
                          display: 'block',
                        }}
                      />
                    )
                  })()}
                </Avatar>
              }
              sx={{ justifyContent: 'flex-start' }}
            >
              {PROJECT_ICONS.find(icon => icon.value === projectIcon)?.name ||
                'Select Icon'}
            </Button>
          </FormControl>

          {/* Color Selection */}
          <FormControl>
            <FormLabel>Project Color</FormLabel>
            <Select
              value={projectColor}
              onChange={(e, value) => value && setProjectColor(value)}
              renderValue={selected => (
                <Typography
                  startDecorator={
                    <Box
                      className='size-4'
                      borderRadius={10}
                      sx={{ background: selected.value }}
                    />
                  }
                >
                  {selected.label}
                </Typography>
              )}
            >
              {PROJECT_COLORS.map(color => (
                <Option key={color.value} value={color.value}>
                  <Box className='flex items-center justify-between'>
                    <Box
                      width={20}
                      height={20}
                      borderRadius={10}
                      sx={{ background: color.value }}
                    />
                    <Typography sx={{ ml: 1 }} variant='caption'>
                      {color.name}
                    </Typography>
                  </Box>
                </Option>
              ))}
            </Select>
          </FormControl>

          {/* Due Date */}
          <FormControl>
            <FormLabel>Due Date</FormLabel>
            <Checkbox
              checked={dueDate !== null}
              onChange={e => {
                if (e.target.checked) {
                  const today = moment().format('YYYY-MM-DD')
                  setDueDateOnly(today)
                  setDueDate(
                    moment(today).endOf('day').format('YYYY-MM-DDTHH:mm:ss'),
                  )
                } else {
                  setDueDateOnly(null)
                  setDueDate(null)
                }
              }}
              overlay
              label='Give this project a due date'
              disabled={isSubmitting}
            />
            {dueDate && (
              <Input
                type='date'
                value={dueDateOnly || ''}
                onChange={handleDueDateChange}
                disabled={isSubmitting}
                sx={{ mt: 1 }}
              />
            )}
          </FormControl>

          {/* Priority */}
          <FormControl>
            <FormLabel>Priority</FormLabel>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {Priorities.map(priorityItem => (
                <Chip
                  key={priorityItem.value}
                  variant={
                    priority === priorityItem.value ? 'solid' : 'outlined'
                  }
                  color={
                    priority === priorityItem.value
                      ? priorityItem.color || 'primary'
                      : 'neutral'
                  }
                  size='lg'
                  onClick={() =>
                    !isSubmitting && setPriority(priorityItem.value)
                  }
                  startDecorator={priorityItem.icon}
                >
                  {priorityItem.name}
                </Chip>
              ))}
              <Chip
                variant={priority === 0 ? 'solid' : 'outlined'}
                color='neutral'
                size='lg'
                onClick={() => !isSubmitting && setPriority(0)}
                startDecorator={<HorizontalRule />}
              >
                No Priority
              </Chip>
            </Box>
          </FormControl>

          {/* Bonus Points */}
          <FormControl>
            <FormLabel>Bonus points</FormLabel>
            <Input
              type='number'
              value={points}
              onChange={e => setPoints(e.target.value)}
              placeholder='Optional'
              slotProps={{ input: { min: 0 } }}
              sx={{ maxWidth: 150 }}
              disabled={isSubmitting}
            />
            <FormHelperText>
              Awarded when the project is completed
            </FormHelperText>
          </FormControl>

          {/* Labels */}
          <FormControl>
            <FormLabel>Labels</FormLabel>
            <Select
              multiple
              onChange={(event, newValue) => {
                setProjectLabels(
                  userLabels.filter(l => newValue.indexOf(l.name) > -1),
                )
              }}
              value={projectLabels?.map(l => l.name)}
              renderValue={() => (
                <Box sx={{ display: 'flex', gap: '0.25rem' }}>
                  {projectLabels.map(selectedOption => (
                    <Chip
                      variant='soft'
                      color='primary'
                      key={selectedOption.id}
                      size='lg'
                      sx={{
                        background: selectedOption.color,
                        color: getTextColorFromBackgroundColor(
                          selectedOption.color,
                        ),
                      }}
                    >
                      {selectedOption.name}
                    </Chip>
                  ))}
                </Box>
              )}
              disabled={isSubmitting}
              slotProps={{
                listbox: {
                  sx: {
                    width: '100%',
                  },
                },
              }}
            >
              {userLabels &&
                userLabels.map(label => (
                  <Option key={label.id + label.name} value={label.name}>
                    <div
                      style={{
                        width: '20 px',
                        height: '20 px',
                        borderRadius: '50%',
                        background: label.color,
                      }}
                    />
                    {label.name}
                  </Option>
                ))}
              <MenuItem
                key={'addNewLabel'}
                value={' New Label'}
                onClick={() => {
                  setAddLabelModalOpen(true)
                }}
              >
                <Add />
                Add New Label
              </MenuItem>
            </Select>
          </FormControl>

          {/* Error Message */}
          {error && (
            <Typography color='danger' level='body-sm'>
              {error}
            </Typography>
          )}
        </Stack>
      </form>
      <IconPickerModal
        isOpen={isIconPickerOpen}
        onClose={() => setIsIconPickerOpen(false)}
        onSelect={handleIconSelect}
        currentIcon={projectIcon}
        projectColor={projectColor}
      />
      {addLabelModalOpen && (
        <LabelModal
          isOpen={addLabelModalOpen}
          onClose={() => setAddLabelModalOpen(false)}
        />
      )}
    </ResponsiveModal>
  )
}

export default ProjectModal
