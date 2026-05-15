package com.densitycoach.auth;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {
  private final byte[] secret;

  public JwtService(@Value("${density.jwt.secret:dev-density-secret-change-me}") String secret) {
    this.secret = secret.getBytes(StandardCharsets.UTF_8);
  }

  public String createToken(AppUser user) {
    var header = base64("{\"alg\":\"HS256\",\"typ\":\"JWT\"}");
    var expiresAt = Instant.now().plusSeconds(60 * 60 * 24 * 30).getEpochSecond();
    var payload = base64("""
        {"sub":"%s","email":"%s","role":"%s","exp":%d}
        """.formatted(user.getId(), user.getEmail(), user.getRole(), expiresAt).trim());
    return header + "." + payload + "." + sign(header + "." + payload);
  }

  public UUID validateAndGetUserId(String token) {
    var parts = token.split("\\.");
    if (parts.length != 3 || !sign(parts[0] + "." + parts[1]).equals(parts[2])) {
      throw new IllegalArgumentException("Invalid token");
    }
    var payload = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
    var exp = Long.parseLong(extract(payload, "exp"));
    if (Instant.now().getEpochSecond() > exp) {
      throw new IllegalArgumentException("Expired token");
    }
    return UUID.fromString(extract(payload, "sub"));
  }

  private String extract(String json, String key) {
    var marker = "\"" + key + "\":";
    var start = json.indexOf(marker);
    if (start < 0) throw new IllegalArgumentException("Missing claim");
    start += marker.length();
    if (json.charAt(start) == '"') {
      var end = json.indexOf('"', start + 1);
      return json.substring(start + 1, end);
    }
    var end = json.indexOf(',', start);
    if (end < 0) end = json.indexOf('}', start);
    return json.substring(start, end).trim();
  }

  private String base64(String value) {
    return Base64.getUrlEncoder().withoutPadding().encodeToString(value.getBytes(StandardCharsets.UTF_8));
  }

  private String sign(String value) {
    try {
      var mac = Mac.getInstance("HmacSHA256");
      mac.init(new SecretKeySpec(secret, "HmacSHA256"));
      return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal(value.getBytes(StandardCharsets.UTF_8)));
    } catch (Exception exception) {
      throw new IllegalStateException("Could not sign token", exception);
    }
  }
}
