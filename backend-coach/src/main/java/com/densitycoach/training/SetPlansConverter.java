package com.densitycoach.training;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import java.util.List;

@Converter
public class SetPlansConverter implements AttributeConverter<List<SetPlan>, String> {
  private static final ObjectMapper JSON = new ObjectMapper();
  @Override public String convertToDatabaseColumn(List<SetPlan> value) {
    try { return JSON.writeValueAsString(value == null ? List.of() : value); }
    catch (Exception e) { throw new IllegalStateException("Cannot encode set plans", e); }
  }
  @Override public List<SetPlan> convertToEntityAttribute(String value) {
    try { return value == null ? List.of() : JSON.readValue(value, new TypeReference<List<SetPlan>>() { }); }
    catch (Exception e) { throw new IllegalStateException("Cannot decode set plans", e); }
  }
}
