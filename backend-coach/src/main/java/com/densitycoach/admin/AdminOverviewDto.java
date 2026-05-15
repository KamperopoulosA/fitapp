package com.densitycoach.admin;

public record AdminOverviewDto(
    long totalUsers,
    long activeUsers,
    long completedSessions
) {
}
