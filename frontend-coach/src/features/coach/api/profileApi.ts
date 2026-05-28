import { apiRequest } from '../../../shared/api/client';
import type { TrainingProfileDto, UpdateTrainingProfileRequestDto } from '../../../shared/api/dtos';

export function getTrainingProfile() {
  return apiRequest<TrainingProfileDto>('/api/v1/profile/training');
}

export function updateTrainingProfile(input: UpdateTrainingProfileRequestDto) {
  return apiRequest<TrainingProfileDto>('/api/v1/profile/training', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}
