package com.densitycoach.templates;

import java.util.List;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/templates")
public class WorkoutTemplateController {
  private final WorkoutTemplateService service;

  public WorkoutTemplateController(WorkoutTemplateService service) {
    this.service = service;
  }

  @GetMapping
  List<TemplateDto> listTemplates() {
    return service.listTemplates();
  }

  @GetMapping("/{templateId}")
  TemplateDto getTemplate(@PathVariable String templateId) {
    return service.getTemplate(templateId);
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  TemplateDto createTemplate(@Valid @RequestBody UpsertTemplateRequest request) {
    return service.createTemplate(request);
  }

  @PatchMapping("/{templateId}")
  TemplateDto updateTemplate(@PathVariable String templateId, @Valid @RequestBody UpsertTemplateRequest request) {
    return service.updateTemplate(templateId, request);
  }

  @DeleteMapping("/{templateId}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void deleteTemplate(@PathVariable String templateId) {
    service.disableTemplate(templateId);
  }
}
