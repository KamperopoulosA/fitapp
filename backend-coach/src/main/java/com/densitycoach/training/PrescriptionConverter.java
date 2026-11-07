package com.densitycoach.training;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter
public class PrescriptionConverter implements AttributeConverter<SetPrescription, String> {
  private static final ObjectMapper JSON = new ObjectMapper();
  @Override public String convertToDatabaseColumn(SetPrescription value) {
    if (value == null) return null;
    try { return JSON.writeValueAsString(value); }
    catch (JsonProcessingException e) { throw new IllegalStateException("Cannot encode prescription", e); }
  }
  @Override public SetPrescription convertToEntityAttribute(String value) {
    if (value == null) return null;
    try { return JSON.readValue(value, SetPrescription.class); }
    catch (JsonProcessingException e) { throw new IllegalStateException("Cannot decode prescription", e); }
  }
}
