package com.densitycoach.auth;

public record AuthResponse(String token, AuthUserDto user) {
}
