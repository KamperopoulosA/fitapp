package com.densitycoach;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class BackendCoachApplication {
  public static void main(String[] args) {
    SpringApplication.run(BackendCoachApplication.class, args);
  }
}
