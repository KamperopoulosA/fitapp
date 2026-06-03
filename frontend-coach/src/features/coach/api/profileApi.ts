import { apiRequest } from '../../../shared/api/client';
import type { TrainingProfileDto, UpdateTrainingProfileRequestDto } from '../../../shared/api/dtos';
import { cacheTrainingProfile, getCachedTrainingProfile, saveOfflineMutation } from '../../../shared/offline/offlineDb';
import { createClientRequestId, NetworkError } from '../../../shared/offline/workoutQueue';

export function getTrainingProfile() {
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

export function updateTrainingProfile(input: UpdateTrainingProfileRequestDto) {
  return apiRequest<TrainingProfileDto>('/api/v1/profile/training', {
    method: 'PUT',
    body: JSON.stringify(input),
  })
    .then((profile) => {
      void cacheTrainingProfile(profile);
      return profile;
    })
    .catch(async (error) => {
      if (!(error instanceof NetworkError)) {
        throw error;
      }
      const optimisticProfile: TrainingProfileDto = {
        ...input,
        updatedAt: new Date().toISOString(),
      };
      await cacheTrainingProfile(optimisticProfile);
      await saveOfflineMutation({
        clientMutationId: createClientRequestId('update-training-profile'),
        operation: 'UPDATE_TRAINING_PROFILE',
        body: input,
        createdAt: new Date().toISOString(),
      });
      window.dispatchEvent(new Event('density-offline-queue-changed'));
      return optimisticProfile;
    });
}
