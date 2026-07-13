import { Add, ArrowBack, MoreVert } from '@mui/icons-material'
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Dropdown,
  IconButton,
  LinearProgress,
  Menu,
  MenuButton,
  MenuItem,
  Sheet,
  Typography,
} from '@mui/joy'
import { useQueryClient } from '@tanstack/react-query'
import moment from 'moment'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import { useLocalization } from '../../contexts/LocalizationContext'
import { useChores } from '../../queries/ChoreQueries'
import { useNotification } from '../../service/NotificationProvider'
import {
  getDueDateChipColor,
  getDueDateChipText,
} from '../../utils/ChoreCardHelpers'
import { ChoreSorter } from '../../utils/Chores'
import { getTextColorFromBackgroundColor } from '../../utils/Colors'
import Priorities from '../../utils/Priorities'
import { getIconComponent } from '../../utils/ProjectIcons'
import { getSafeBottomStyles } from '../../utils/SafeAreaUtils'
import TaskInput from '../components/AddTaskModal'
import ConfirmationModal from '../Modals/Inputs/ConfirmationModal'
import ProjectModal from '../Modals/Inputs/ProjectModal'
import {
  useArchiveProject,
  useCompleteProject,
  useDeleteProject,
  useProject,
  useUnArchiveProject,
} from './ProjectQueries'

// Simple, action-free chore row used by the project detail's task list.
// CompactChoreCard's onAction contract expects the full useChoreActions
// machinery (multi-select, toasts, undo, modal orchestration) which this
// page doesn't have - so we render a minimal native-looking row instead and
// let the click navigate to the chore's own detail page for actions.
const ProjectChoreRow = ({ chore, timeFormat, onClick }) => {
  const statusChip =
    chore.status === 3
      ? { label: 'Pending Approval', color: 'warning' }
      : chore.status === 2
        ? { label: 'Paused', color: 'neutral' }
        : null

  return (
    <Box
      onClick={onClick}
      sx={{
        display: 'flex',
        alignItems: 'center',
        minHeight: 56,
        width: '100%',
        px: 2,
        py: 1.25,
        bgcolor: 'background.body',
        borderBottom: '1px solid',
        borderColor: 'divider',
        cursor: 'pointer',
        '&:last-child': { borderBottom: 'none' },
        '&:hover': { bgcolor: 'background.level1' },
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          level='title-sm'
          sx={{
            fontWeight: 600,
            fontSize: 14,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {chore.name}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
          <Chip
            variant='soft'
            size='sm'
            color={getDueDateChipColor(chore.nextDueDate, chore)}
            sx={{ fontSize: 10, height: 18, px: 0.75 }}
          >
            {getDueDateChipText(chore.nextDueDate, chore, timeFormat)}
          </Chip>
          {chore.points > 0 && (
            <Chip
              variant='soft'
              size='sm'
              sx={{ fontSize: 10, height: 18, px: 0.75 }}
            >
              {chore.points}pts
            </Chip>
          )}
          {statusChip && (
            <Chip
              variant='soft'
              size='sm'
              color={statusChip.color}
              sx={{ fontSize: 9, height: 16, px: 0.5 }}
            >
              {statusChip.label}
            </Chip>
          )}
        </Box>
      </Box>
    </Box>
  )
}

const ProjectDetailView = () => {
  const { t } = useTranslation('common')
  const { projectId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { showSuccess } = useNotification()
  const { timeFormat } = useLocalization()

  const { data: project, isLoading, isError } = useProject(projectId)
  const { data: chores = { res: [] } } = useChores(false)

  const completeProjectMutation = useCompleteProject()
  const archiveProjectMutation = useArchiveProject()
  const unArchiveProjectMutation = useUnArchiveProject()
  const deleteProjectMutation = useDeleteProject()

  const [editModalOpen, setEditModalOpen] = useState(false)
  const [addTaskModalOpen, setAddTaskModalOpen] = useState(false)
  const [confirmationModal, setConfirmationModal] = useState({})

  const invalidateAfterTaskChange = () => {
    queryClient.invalidateQueries(['chores'])
    queryClient.invalidateQueries(['projects', projectId])
    queryClient.invalidateQueries(['projects'])
  }

  if (isLoading) {
    return (
      <Box
        display='flex'
        justifyContent='center'
        alignItems='center'
        height='100vh'
      >
        <CircularProgress />
      </Box>
    )
  }

  if (isError || !project) {
    return (
      <Container maxWidth='md' sx={{ px: 2, py: 4, textAlign: 'center' }}>
        <Typography level='h4' sx={{ mb: 2 }}>
          Project not found
        </Typography>
        <Button variant='outlined' onClick={() => navigate('/projects')}>
          Back to Projects
        </Button>
      </Container>
    )
  }

  const projectChores = (chores.res || [])
    .filter(c => (c.projectId || c.project_id) === Number(projectId))
    .sort(ChoreSorter)

  const progress = project.progress || {}
  const totalTasks = progress.totalTasks || 0
  const completedTasks = progress.completedTasks || 0
  const progressPercent =
    totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0
  const isActive = project.status === 0
  const isCompleted = project.status === 1
  const isArchived = project.status === 2
  const isOverdue =
    project.dueDate && isActive && moment(project.dueDate).isBefore(moment())
  const priorityInfo = project.priority
    ? Priorities.find(p => p.value === project.priority)
    : null
  const allTasksComplete =
    isActive && totalTasks > 0 && completedTasks === totalTasks
  const ProjectIconComponent = getIconComponent(project.icon)

  const handleEdit = () => setEditModalOpen(true)

  const handleArchive = () => archiveProjectMutation.mutate(project.id)

  const handleUnarchive = () => unArchiveProjectMutation.mutate(project.id)

  const handleDeleteClick = () => {
    setConfirmationModal({
      isOpen: true,
      title: 'Delete Project',
      message: `Are you sure you want to delete "${project.name}"? This will remove the project but keep all tasks (they'll move to the Default Project).`,
      confirmText: 'Delete',
      color: 'danger',
      cancelText: 'Cancel',
      onClose: confirmed => {
        if (confirmed === true) {
          deleteProjectMutation.mutate(project.id, {
            onSuccess: () => navigate('/projects'),
          })
        }
        setConfirmationModal({})
      },
    })
  }

  const doCompleteProject = () => {
    completeProjectMutation.mutate(project.id, {
      onSuccess: updatedProject => {
        const bonusPoints = updatedProject?.points || project.points
        showSuccess(
          bonusPoints
            ? t('projects.detail.bonusPointsOnCompletion', {
                points: bonusPoints,
              })
            : 'Project marked complete',
        )
      },
    })
  }

  const handleCompleteClick = () => {
    if (completedTasks < totalTasks) {
      setConfirmationModal({
        isOpen: true,
        title: t('projects.detail.completeConfirmTitle'),
        message: t('projects.detail.completeConfirmMessage', {
          count: totalTasks - completedTasks,
        }),
        confirmText: t('projects.detail.markComplete'),
        color: 'primary',
        cancelText: t('cancel'),
        onClose: confirmed => {
          if (confirmed === true) {
            doCompleteProject()
          }
          setConfirmationModal({})
        },
      })
    } else {
      doCompleteProject()
    }
  }

  return (
    <Container maxWidth='md' sx={{ px: 0, pb: 10 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, p: 2 }}>
        <IconButton
          variant='plain'
          color='neutral'
          onClick={() => navigate('/projects')}
        >
          <ArrowBack />
        </IconButton>
        <Avatar
          size='lg'
          sx={{
            width: 48,
            height: 48,
            bgcolor: project.color || 'primary.500',
          }}
        >
          <ProjectIconComponent
            sx={{
              fontSize: 22,
              color: getTextColorFromBackgroundColor(
                project.color || '#1976d2',
              ),
            }}
          />
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              flexWrap: 'wrap',
            }}
          >
            <Typography level='h3' sx={{ fontWeight: 'lg' }}>
              {project.name}
            </Typography>
            {isCompleted && (
              <Chip size='sm' variant='soft' color='success'>
                Completed
              </Chip>
            )}
            {isArchived && (
              <Chip size='sm' variant='soft' color='neutral'>
                Archived
              </Chip>
            )}
            {priorityInfo && (
              <Chip
                size='sm'
                variant='soft'
                color={priorityInfo.color || 'neutral'}
                startDecorator={priorityInfo.icon}
              >
                {priorityInfo.name}
              </Chip>
            )}
            {project.dueDate && (
              <Chip
                size='sm'
                variant='soft'
                color={isOverdue ? 'danger' : 'neutral'}
              >
                {moment(project.dueDate).format('MMM D, YYYY')}
              </Chip>
            )}
            {project.labelsV2?.map(label => (
              <Chip
                key={label.id}
                size='sm'
                variant='soft'
                sx={{
                  bgcolor: label.color,
                  color: getTextColorFromBackgroundColor(label.color),
                }}
              >
                {label.name}
              </Chip>
            ))}
          </Box>
          {project.description && (
            <Typography
              level='body-sm'
              sx={{ color: 'text.secondary', mt: 0.5 }}
            >
              {project.description}
            </Typography>
          )}
        </Box>
        <Dropdown>
          <MenuButton
            slots={{ root: IconButton }}
            slotProps={{ root: { variant: 'plain', color: 'neutral' } }}
          >
            <MoreVert />
          </MenuButton>
          <Menu placement='bottom-end'>
            <MenuItem onClick={handleEdit}>
              {t('projects.detail.edit')}
            </MenuItem>
            {isArchived ? (
              <MenuItem onClick={handleUnarchive}>
                {t('projects.detail.unarchive')}
              </MenuItem>
            ) : (
              <MenuItem onClick={handleArchive}>
                {t('projects.detail.archive')}
              </MenuItem>
            )}
            <Divider />
            <MenuItem color='danger' onClick={handleDeleteClick}>
              {t('projects.detail.delete')}
            </MenuItem>
          </Menu>
        </Dropdown>
      </Box>

      <Box sx={{ px: 2 }}>
        {/* Progress card */}
        <Sheet variant='outlined' sx={{ p: 2, borderRadius: 'md', mb: 2 }}>
          <LinearProgress
            determinate
            value={progressPercent}
            size='md'
            sx={{ mb: 1 }}
          />
          <Typography level='body-sm'>
            {t('projects.detail.tasksCompleted', {
              completed: completedTasks,
              total: totalTasks,
            })}
          </Typography>
          {totalTasks > 0 && progress.totalTaskPoints > 0 && (
            <Typography
              level='body-xs'
              sx={{ color: 'text.secondary', mt: 0.5 }}
            >
              {t('projects.detail.taskPointsEarned', {
                earned: progress.earnedTaskPoints || 0,
                total: progress.totalTaskPoints,
              })}
            </Typography>
          )}
          {project.points > 0 && (
            <Typography level='body-xs' sx={{ color: 'primary.500', mt: 0.5 }}>
              {t('projects.detail.bonusPointsOnCompletion', {
                points: project.points,
              })}
            </Typography>
          )}
        </Sheet>

        {/* Completion banner / button */}
        {isActive && allTasksComplete && (
          <Sheet
            variant='soft'
            color='success'
            sx={{ p: 1.5, borderRadius: 'md', mb: 1.5 }}
          >
            <Typography level='body-sm' color='success'>
              {t('projects.detail.allTasksComplete')}
            </Typography>
          </Sheet>
        )}
        {isActive && (
          <Button
            fullWidth
            size='lg'
            color='primary'
            loading={completeProjectMutation.isPending}
            onClick={handleCompleteClick}
            sx={{ mb: 3 }}
          >
            {t('projects.detail.markComplete')}
          </Button>
        )}
        {isCompleted && (
          <Typography level='body-sm' sx={{ color: 'text.secondary', mb: 3 }}>
            {t('projects.detail.completedOn', {
              date: project.completedAt
                ? moment(project.completedAt).format('MMM D, YYYY')
                : '',
            })}
          </Typography>
        )}

        {/* Tasks */}
        <Typography level='h4' sx={{ mb: 1 }}>
          Tasks
        </Typography>
        {projectChores.length === 0 ? (
          <Sheet
            variant='soft'
            sx={{ p: 3, borderRadius: 'md', textAlign: 'center' }}
          >
            <Typography level='body-md' sx={{ color: 'text.secondary', mb: 2 }}>
              {t('projects.detail.noTasks')}
            </Typography>
            <Button
              startDecorator={<Add />}
              onClick={() => setAddTaskModalOpen(true)}
            >
              {t('projects.detail.addTask')}
            </Button>
          </Sheet>
        ) : (
          <Sheet
            variant='outlined'
            sx={{ borderRadius: 'md', overflow: 'hidden' }}
          >
            {projectChores.map(chore => (
              <ProjectChoreRow
                key={chore.id}
                chore={chore}
                timeFormat={timeFormat}
                onClick={() => navigate(`/chores/${chore.id}`)}
              />
            ))}
          </Sheet>
        )}
      </Box>

      {editModalOpen && (
        <ProjectModal
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          onSave={() => setEditModalOpen(false)}
          project={project}
        />
      )}

      {addTaskModalOpen && (
        <TaskInput
          isModalOpen={addTaskModalOpen}
          defaultProjectId={Number(projectId)}
          onChoreUpdate={invalidateAfterTaskChange}
          onClose={() => setAddTaskModalOpen(false)}
        />
      )}

      <ConfirmationModal config={confirmationModal} />

      {projectChores.length > 0 && (
        <Box
          sx={{
            ...getSafeBottomStyles({ bottom: 0, padding: 16 }),
            left: 10,
            display: 'flex',
            justifyContent: 'flex-end',
            'z-index': 1000,
          }}
        >
          <IconButton
            color='primary'
            variant='solid'
            sx={{ borderRadius: '50%', width: 50, height: 50 }}
            onClick={() => setAddTaskModalOpen(true)}
          >
            <Add />
          </IconButton>
        </Box>
      )}
    </Container>
  )
}

export default ProjectDetailView
