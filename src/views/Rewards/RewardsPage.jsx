import { Add, CardGiftcard, Delete, Edit, Toll } from '@mui/icons-material'
import {
  Box,
  Button,
  Card,
  Chip,
  Container,
  Divider,
  FormControl,
  FormLabel,
  Grid,
  IconButton,
  Input,
  Stack,
  Textarea,
  Typography,
} from '@mui/joy'
import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'

import { useCircleRewards } from '../../queries/UserQueries.jsx'
import { useUserProfile } from '../../queries/UserQueries.jsx'
import {
  CreateCircleReward,
  UpdateCircleReward,
  DeleteCircleReward,
  GetUserCircle,
} from '../../utils/Fetcher.jsx'
import { useResponsiveModal } from '../../hooks/useResponsiveModal.js'
import ConfirmationModal from '../Modals/Inputs/ConfirmationModal'

const emptyForm = { name: '', description: '', cost: '' }

function RewardFormModal({ isOpen, onClose, reward, circleID, onSaved }) {
  const { ResponsiveModal } = useResponsiveModal()
  const [form, setForm] = useState(
    reward
      ? {
          name: reward.name,
          description: reward.description,
          cost: String(reward.cost),
        }
      : emptyForm,
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const isEdit = !!reward

  const handleSave = () => {
    if (!form.name.trim() || !form.cost || Number(form.cost) <= 0) {
      setError('Name and a positive cost are required.')
      return
    }
    setSaving(true)
    setError(null)
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      cost: Number(form.cost),
    }
    const request = isEdit
      ? UpdateCircleReward(circleID, reward.id, payload)
      : CreateCircleReward(circleID, payload)

    request
      .then(() => {
        onSaved()
        onClose()
      })
      .catch(() => setError('Failed to save reward. Please try again.'))
      .finally(() => setSaving(false))
  }

  return (
    <ResponsiveModal open={isOpen} onClose={onClose} size='md'>
      <Stack spacing={2}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <CardGiftcard sx={{ fontSize: '1.5rem' }} />
          <Typography level='h4' sx={{ fontWeight: 600 }}>
            {isEdit ? 'Edit Reward' : 'Add Reward'}
          </Typography>
        </Box>
        <Divider />
        <FormControl required>
          <FormLabel>Name</FormLabel>
          <Input
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            placeholder='e.g. Free day off'
          />
        </FormControl>
        <FormControl>
          <FormLabel>Description (optional)</FormLabel>
          <Textarea
            value={form.description}
            onChange={e =>
              setForm(f => ({ ...f, description: e.target.value }))
            }
            placeholder='Short description...'
            minRows={2}
          />
        </FormControl>
        <FormControl required>
          <FormLabel>Cost (points)</FormLabel>
          <Input
            type='number'
            value={form.cost}
            onChange={e => setForm(f => ({ ...f, cost: e.target.value }))}
            startDecorator={<Toll />}
            slotProps={{ input: { min: 1 } }}
            placeholder='100'
          />
        </FormControl>
        {error && (
          <Typography level='body-sm' color='danger'>
            {error}
          </Typography>
        )}
        <Divider />
        <Stack direction='row' spacing={2}>
          <Button
            variant='outlined'
            color='neutral'
            fullWidth
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button fullWidth onClick={handleSave} loading={saving}>
            {isEdit ? 'Save' : 'Add Reward'}
          </Button>
        </Stack>
      </Stack>
    </ResponsiveModal>
  )
}

export default function RewardsPage() {
  const { data: userProfile } = useUserProfile()
  const circleID = userProfile?.circleID
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    GetUserCircle().then(resp =>
      resp.json().then(data => {
        setIsAdmin(data.res?.[0]?.userRole === 'admin')
      }),
    )
  }, [])

  const { data: rewardsData, isLoading } = useCircleRewards(circleID)
  const rewards = rewardsData?.res || []

  const queryClient = useQueryClient()
  const refetch = () =>
    queryClient.invalidateQueries(['circleRewards', circleID])

  const [formModal, setFormModal] = useState({ isOpen: false, reward: null })
  const [confirmModal, setConfirmModal] = useState({})

  const openAdd = () => setFormModal({ isOpen: true, reward: null })
  const openEdit = reward => setFormModal({ isOpen: true, reward })
  const closeForm = () => setFormModal({ isOpen: false, reward: null })

  const handleDeleteClicked = reward => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Reward',
      message: `Are you sure you want to delete "${reward.name}"? This cannot be undone.`,
      confirmText: 'Delete',
      color: 'danger',
      onClose: confirmed => {
        if (confirmed) {
          DeleteCircleReward(circleID, reward.id).then(refetch)
        }
        setConfirmModal({})
      },
    })
  }

  return (
    <Container maxWidth='md' sx={{ py: 4 }}>
      <Stack
        direction='row'
        alignItems='center'
        justifyContent='space-between'
        mb={3}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <CardGiftcard sx={{ fontSize: '2rem' }} />
          <Typography level='h3' sx={{ fontWeight: 700 }}>
            Rewards
          </Typography>
        </Box>
        {isAdmin && (
          <Button startDecorator={<Add />} onClick={openAdd}>
            Add Reward
          </Button>
        )}
      </Stack>

      {isLoading ? (
        <Typography level='body-sm' sx={{ color: 'text.secondary' }}>
          Loading rewards…
        </Typography>
      ) : rewards.length === 0 ? (
        <Card variant='outlined' sx={{ p: 4, textAlign: 'center' }}>
          <CardGiftcard
            sx={{ fontSize: '3rem', color: 'text.tertiary', mb: 1 }}
          />
          <Typography level='title-md' sx={{ color: 'text.secondary' }}>
            No rewards yet
          </Typography>
          {isAdmin && (
            <Typography
              level='body-sm'
              sx={{ color: 'text.tertiary', mt: 0.5 }}
            >
              Add rewards for circle members to redeem with their points.
            </Typography>
          )}
        </Card>
      ) : (
        <Grid container spacing={2}>
          {rewards.map(reward => (
            <Grid key={reward.id} xs={12} sm={6}>
              <Card variant='outlined' sx={{ height: '100%' }}>
                <Stack spacing={1}>
                  <Stack
                    direction='row'
                    alignItems='flex-start'
                    justifyContent='space-between'
                  >
                    <Typography level='title-md' sx={{ fontWeight: 600 }}>
                      {reward.name}
                    </Typography>
                    <Chip
                      size='sm'
                      variant='soft'
                      color='warning'
                      startDecorator={<Toll />}
                      sx={{ flexShrink: 0 }}
                    >
                      {reward.cost}
                    </Chip>
                  </Stack>
                  {reward.description && (
                    <Typography
                      level='body-sm'
                      sx={{ color: 'text.secondary' }}
                    >
                      {reward.description}
                    </Typography>
                  )}
                  {isAdmin && (
                    <>
                      <Divider />
                      <Stack
                        direction='row'
                        spacing={1}
                        justifyContent='flex-end'
                      >
                        <IconButton
                          size='sm'
                          variant='plain'
                          color='neutral'
                          onClick={() => openEdit(reward)}
                        >
                          <Edit />
                        </IconButton>
                        <IconButton
                          size='sm'
                          variant='plain'
                          color='danger'
                          onClick={() => handleDeleteClicked(reward)}
                        >
                          <Delete />
                        </IconButton>
                      </Stack>
                    </>
                  )}
                </Stack>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <RewardFormModal
        isOpen={formModal.isOpen}
        onClose={closeForm}
        reward={formModal.reward}
        circleID={circleID}
        onSaved={refetch}
      />
      <ConfirmationModal config={confirmModal} />
    </Container>
  )
}
