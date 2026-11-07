package com.densitycoach.config;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.boot.web.client.RestClientCustomizer;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
@Configuration
public class AiHttpConfig {
  @Bean RestClientCustomizer boundedProviderTransport() {
    return builder -> { var factory = new SimpleClientHttpRequestFactory(); factory.setConnectTimeout(1000); factory.setReadTimeout(15000); builder.requestFactory(factory); };
  }
}
