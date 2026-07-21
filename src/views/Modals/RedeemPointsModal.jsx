import { CreditCard, Person, Toll } from '@mui/icons-material'
import {
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  Divider,
  Stack,
  Typography,
} from '@mui/joy'
import { useState, useEffect } from 'react'

import { useResponsiveModal } from '../../hooks/useResponsiveModal.js'
import { resolvePhotoURL } from '../../utils/Helpers.jsx'

function RedeemPointsModal({ config }) {
  const { ResponsiveModal } = useResponsiveModal()
  const [selectedReward, setSelectedReward] = useState(null)

  useEffect(() => {
    setSelectedReward(null)
  }, [config])

  const available = config?.available || 0
  const rewards = config?.rewards || []
  const canRedeem = selectedReward !== null && selectedReward.cost <= available

  return (
    <ResponsiveModal open={config?.isOpen} onClose={config?.onClose} size='md'>
      <Stack spacing={2}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <CreditCard sx={{ fontSize: '1.5rem' }} />
          <Typography level='h4' sx={{ fontWeight: 600 }}>
            Redeem Points
          </Typography>
        </Box>

        <Divider />

        {/* User Info Card */}
        <Card variant='soft' sx={{ p: 2 }}>
          <Stack direction='row' spacing={2} alignItems='center'>
            <Avatar
              size='md'
              src={resolvePhotoURL(config?.user?.image)}
              sx={{ border: '2px solid', borderColor: 'warning.200' }}
            >
              <Person />
            </Avatar>
            <Box sx={{ flex: 1 }}>
              <Typography level='title-sm' sx={{ fontWeight: 600 }}>
                {config?.user?.displayName || 'User'}
              </Typography>
              <Chip
                size='sm'
                variant='soft'
                color='success'
                startDecorator={<Toll />}
                sx={{ mt: 0.5 }}
              >
                {available} points available
              </Chip>
            </Box>
          </Stack>
        </Card>

        {/* Reward Selection */}
        <Box>
          <Typography level='body-sm' sx={{ fontWeight: 600, mb: 1.5 }}>
            Select a Reward:
          </Typography>
          {rewards.length === 0 ? (
            <Typography level='body-sm' sx={{ color: 'text.tertiary' }}>
              No rewards defined for this circle yet.
            </Typography>
          ) : (
            <Stack spacing={1}>
              {rewards.map(reward => {
                const affordable = reward.cost <= available
                const isSelected = selectedReward?.id === reward.id
                return (
                  <Card
                    key={reward.id}
                    variant={isSelected ? 'solid' : 'outlined'}
                    color={isSelected ? 'primary' : 'neutral'}
                    onClick={() =>
                      affordable &&
                      setSelectedReward(isSelected ? null : reward)
                    }
                    sx={{
                      p: 1.5,
                      cursor: affordable ? 'pointer' : 'not-allowed',
                      opacity: affordable ? 1 : 0.4,
                      transition: 'all 0.15s ease',
                      '&:hover': affordable
                        ? { boxShadow: 'sm', transform: 'translateY(-1px)' }
                        : {},
                    }}
                  >
                    <Stack
                      direction='row'
                      alignItems='center'
                      justifyContent='space-between'
                    >
                      <Box>
                        <Typography
                          level='title-sm'
                          sx={{
                            fontWeight: 600,
                            color: isSelected ? 'common.white' : 'inherit',
                          }}
                        >
                          {reward.name}
                        </Typography>
                        {reward.description && (
                          <Typography
                            level='body-xs'
                            sx={{
                              color: isSelected
                                ? 'primary.100'
                                : 'text.secondary',
                              mt: 0.25,
                            }}
                          >
                            {reward.description}
                          </Typography>
                        )}
                      </Box>
                      <Chip
                        size='sm'
                        variant={isSelected ? 'soft' : 'soft'}
                        color={affordable ? 'warning' : 'neutral'}
                        startDecorator={<Toll />}
                        sx={{ flexShrink: 0 }}
                      >
                        {reward.cost}
                      </Chip>
                    </Stack>
                  </Card>
                )
              })}
            </Stack>
          )}
        </Box>

        {/* Summary */}
        {selectedReward && (
          <Card
            variant='soft'
            color='primary'
            sx={{
              p: 2,
              textAlign: 'center',
              background:
                'linear-gradient(135deg, rgba(25,118,210,0.1) 0%, rgba(25,118,210,0.05) 100%)',
            }}
          >
            <Typography level='body-sm' sx={{ color: 'text.secondary' }}>
              You are about to redeem
            </Typography>
            <Typography
              level='h4'
              sx={{ color: 'primary.600', fontWeight: 700 }}
            >
              {selectedReward.name}
            </Typography>
            <Typography
              level='body-xs'
              sx={{ color: 'text.secondary', mt: 0.5 }}
            >
              Cost: {selectedReward.cost} pts · Remaining:{' '}
              {available - selectedReward.cost} pts
            </Typography>
          </Card>
        )}

        <Divider />

        <Stack direction='row' spacing={2}>
          <Button
            size='lg'
            onClick={config?.onClose}
            variant='outlined'
            color='neutral'
            fullWidth
          >
            Cancel
          </Button>
          <Button
            size='lg'
            onClick={() =>
              config?.onSave({
                rewardId: selectedReward.id,
                userId: config?.user?.userId,
              })
            }
            disabled={!canRedeem}
            fullWidth
            startDecorator={<CreditCard />}
            sx={{ transition: 'all 0.2s ease' }}
          >
            Redeem
          </Button>
        </Stack>
      </Stack>
    </ResponsiveModal>
  )
}

export default RedeemPointsModal
