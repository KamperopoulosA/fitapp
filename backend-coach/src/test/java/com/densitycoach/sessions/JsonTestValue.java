package com.densitycoach.sessions;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.test.web.servlet.MvcResult;

final class JsonTestValue {
  private static final ObjectMapper objectMapper = new ObjectMapper();

  private JsonTestValue() {
  }

  static String readString(MvcResult result, String fieldName) throws Exception {
    return objectMapper.readTree(result.getResponse().getContentAsString()).get(fieldName).asText();
  }

  static String readPointer(MvcResult result, String pointer) throws Exception {
    return objectMapper.readTree(result.getResponse().getContentAsString()).at(pointer).asText();
  }
}
