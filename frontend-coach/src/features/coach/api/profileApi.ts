import { apiRequest } from '../../../shared/api/client';
import type { TrainingProfileDto, UpdateTrainingProfileRequestDto } from '../../../shared/api/dtos';
import { cacheTrainingProfile, getCachedTrainingProfile, listOfflineMutations, saveOfflineMutation } from '../../../shared/offline/offlineDb';
import { accountId } from '../../../shared/offline/accountScope';
import { syncOfflineQueue } from '../../../shared/offline/syncOfflineQueue';
import { createClientRequestId, NetworkError } from '../../../shared/offline/workoutQueue';

export async function getTrainingProfile() {
  const owner = accountId();
  if ((await listOfflineMutations()).some(m => m.operation === 'UPDATE_TRAINING_PROFILE')) {
    const cached = await getCachedTrainingProfile(); if (cached) return cached;
  }
  if (owner !== accountId()) throw new Error('Account changed. Please retry.');
  return apiRequest<TrainingProfileDto>('/api/v1/profile/training')
    .then((profile) => {
      void cacheTrainingProfile(profile);
      return profile;
    })
    .catch(async (error) => {
      if (!(error instanceof NetworkError)) {
        throw error;
      }
      const cached = await getCachedTrainingProfile();
      if (!cached) {
        throw error;
      }
      return cached;
    });
}

export async function updateTrainingProfile(input: UpdateTrainingProfileRequestDto) {
      const owner = accountId();
      const optimisticProfile: TrainingProfileDto = {
        ...input,
        updatedAt: new Date().toISOString(),
      };
      await saveOfflineMutation({
        clientMutationId: createClientRequestId('update-training-profile'),
        operation: 'UPDATE_TRAINING_PROFILE',
        body: input,
        createdAt: new Date().toISOString(),
      });
      if (owner !== accountId()) throw new Error('Account changed. Your queued profile was preserved.');
      await cacheTrainingProfile(optimisticProfile);
      window.dispatchEvent(new Event('density-offline-queue-changed'));
      void syncOfflineQueue();
      return optimisticProfile;
}
