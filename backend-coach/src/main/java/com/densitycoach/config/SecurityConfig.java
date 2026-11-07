package com.densitycoach.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {
  private static final List<String> CORS_ALLOWED_METHODS = List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS");
  private static final List<String> CORS_ALLOWED_HEADERS = List.of("Authorization", "Content-Type");

  @Bean
  SecurityFilterChain securityFilterChain(
      HttpSecurity http,
      JwtAuthenticationFilter jwtAuthenticationFilter,
      @Value("${density.auth.disabled:false}") boolean authDisabled
  ) throws Exception {
    var builder = http
        .cors(cors -> {})
        .csrf(csrf -> csrf.disable())
        .exceptionHandling(exceptions -> exceptions
            .authenticationEntryPoint(unauthorizedEntryPoint())
            .accessDeniedHandler(forbiddenHandler())
        )
        .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS));

    if (authDisabled) {
      return builder.authorizeHttpRequests(auth -> auth.anyRequest().permitAll()).build();
    }

    return builder
      .authorizeHttpRequests(auth -> auth
          .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
          .requestMatchers("/actuator/health", "/actuator/health/**", "/api/v1/auth/login", "/api/v1/auth/register").permitAll()
          .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
          .anyRequest().authenticated()
      )
      .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
      .build();
  }

  @Bean
  PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder();
  }

  @Bean
  AuthenticationEntryPoint unauthorizedEntryPoint() {
    return (request, response, authException) -> {
      response.setStatus(401);
      response.setContentType("application/json");
      response.getWriter().write("""
          {"status":401,"message":"Authentication required","code":"UNAUTHORIZED","fieldErrors":[]}
          """);
    };
  }

  @Bean
  AccessDeniedHandler forbiddenHandler() {
    return (request, response, accessDeniedException) -> {
      response.setStatus(403);
      response.setContentType("application/json");
      response.getWriter().write("""
          {"status":403,"message":"Admin access required","code":"FORBIDDEN","fieldErrors":[]}
          """);
    };
  }

  @Bean
  CorsConfigurationSource corsConfigurationSource(
      @Value("${density.cors.allowed-origins:http://localhost:5173,http://127.0.0.1:5173,capacitor://localhost,http://localhost,https://localhost}") String allowedOrigins
  ) {
    var configuration = new CorsConfiguration();
    configuration.setAllowedOriginPatterns(parseCorsValues(allowedOrigins));
    configuration.setAllowedMethods(CORS_ALLOWED_METHODS);
    configuration.setAllowedHeaders(CORS_ALLOWED_HEADERS);
    var source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/**", configuration);
    return source;
  }

  private List<String> parseCorsValues(String allowedOrigins) {
    return List.of(allowedOrigins.split("\\s*,\\s*"));
  }
}
