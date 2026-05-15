package com.densitycoach.common.errors;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {
  @ExceptionHandler(NotFoundException.class)
  ResponseEntity<ApiErrorResponse> handleNotFound(NotFoundException exception, HttpServletRequest request) {
    return build(HttpStatus.NOT_FOUND, exception.getMessage(), "NOT_FOUND", request, List.of());
  }

  @ExceptionHandler(ConflictException.class)
  ResponseEntity<ApiErrorResponse> handleConflict(ConflictException exception, HttpServletRequest request) {
    return build(HttpStatus.CONFLICT, exception.getMessage(), "CONFLICT", request, List.of());
  }

  @ExceptionHandler(ValidationException.class)
  ResponseEntity<ApiErrorResponse> handleValidation(ValidationException exception, HttpServletRequest request) {
    return build(HttpStatus.UNPROCESSABLE_ENTITY, exception.getMessage(), "VALIDATION_ERROR", request, List.of());
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  ResponseEntity<ApiErrorResponse> handleBeanValidation(
      MethodArgumentNotValidException exception,
      HttpServletRequest request
  ) {
    var fieldErrors = exception.getBindingResult().getFieldErrors().stream()
        .map(error -> new FieldErrorResponse(error.getField(), error.getDefaultMessage()))
        .toList();
    return build(HttpStatus.UNPROCESSABLE_ENTITY, "Request validation failed", "VALIDATION_ERROR", request, fieldErrors);
  }

  @ExceptionHandler(ConstraintViolationException.class)
  ResponseEntity<ApiErrorResponse> handleConstraintViolation(
      ConstraintViolationException exception,
      HttpServletRequest request
  ) {
    var fieldErrors = exception.getConstraintViolations().stream()
        .map(error -> new FieldErrorResponse(error.getPropertyPath().toString(), error.getMessage()))
        .toList();
    return build(HttpStatus.UNPROCESSABLE_ENTITY, "Request validation failed", "VALIDATION_ERROR", request, fieldErrors);
  }

  @ExceptionHandler(Exception.class)
  ResponseEntity<ApiErrorResponse> handleUnexpected(Exception exception, HttpServletRequest request) {
    return build(HttpStatus.INTERNAL_SERVER_ERROR, "Unexpected backend error", "UNEXPECTED_ERROR", request, List.of());
  }

  private ResponseEntity<ApiErrorResponse> build(
      HttpStatus status,
      String message,
      String code,
      HttpServletRequest request,
      List<FieldErrorResponse> fieldErrors
  ) {
    return ResponseEntity.status(status).body(new ApiErrorResponse(
        Instant.now(),
        status.value(),
        status.getReasonPhrase(),
        message,
        request.getRequestURI(),
        code,
        fieldErrors
    ));
  }
}
