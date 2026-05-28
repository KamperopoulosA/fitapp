package com.densitycoach.profile;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/profile/training")
public class TrainingProfileController {
  private final TrainingProfileService service;

  public TrainingProfileController(TrainingProfileService service) {
    this.service = service;
  }

  @GetMapping
  TrainingProfileDto currentProfile() {
    return service.currentProfile();
  }

  @PutMapping
  TrainingProfileDto updateProfile(@Valid @RequestBody UpdateTrainingProfileRequest request) {
    return service.update(request);
  }
}
